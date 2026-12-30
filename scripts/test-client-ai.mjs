import fs from 'node:fs'
import vm from 'node:vm'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const source = fs.readFileSync(path.resolve(here, '../lib/client.js'), 'utf8')
let loaded
const ReactStub = {
  createElement(type, props) { return { type, props: props || {} } },
  Fragment: Symbol('Fragment'),
  useSyncExternalStore(_subscribe, getSnapshot) { return getSnapshot() },
  useState(initial) { return [typeof initial === 'function' ? initial() : initial, () => {}] },
  useEffect() {},
  useMemo(factory) { return factory() },
  useRef(value) { return { current: value } },
}
vm.runInNewContext(source, {
  window: { __ModuleLoader__: { load(entry) { loaded = entry } } },
  console,
  AbortController,
  setTimeout,
  clearTimeout,
}, { filename: 'client.js' })
if (!loaded) throw new Error('client module did not load')
const mod = loaded.factory(id => {
  if (id === 'react') return ReactStub
  throw new Error('unexpected require ' + id)
})

function buildHarness(services) {
  const registrations = {}
  const ctx = {
    effect(fn) { return fn() },
    locale: {
      register() { return () => {} },
      bind() { return key => key },
      getSnapshot() { return { active: 'zh' } },
      subscribe() { return () => {} },
    },
    slots: {
      inject(_key, callback) { callback(); return () => {} },
      register(options, component) { registrations[options.name] = { options, component }; return () => {} },
    },
    get(name) { return services[name] },
  }
  mod.apply(ctx)
  if (!registrations.main) throw new Error('main panel was not registered')
  const element = registrations.main.component({})
  if (!element.props || typeof element.props.sendToAi !== 'function') throw new Error('sendToAi was not injected into the panel')
  return element.props
}

function check(condition, message) {
  if (!condition) throw new Error(message)
}

async function expectCode(promise, code) {
  try {
    await promise
  } catch (error) {
    check(error.code === code, `expected error ${code}, got ${error.code || error.message}`)
    return error
  }
  throw new Error(`expected rejection with ${code}`)
}

// 1. A current main conversation is never reused: a new chat is created in its Workspace and opened.
{
  const calls = { create: [], open: [], layout: [], newPrompt: [], oldPrompt: 0, retain: 0 }
  const newSession = { prompt: async (content, mode) => { calls.newPrompt.push({ content, mode }); return { ok: true } } }
  const oldSession = { prompt: async () => { calls.oldPrompt++; return { ok: true } } }
  const services = {
    layout: { selectPanel(panel) { calls.layout.push(panel) } },
    uiWorkspace: { openSession(id) { calls.open.push(id) } },
    workspaces: { list: { getSnapshot: () => ({ phase: 'ready', items: [
      { workspaceId: 'ws-other', sessionIds: ['s-other'] },
      { workspaceId: 'ws-main', sessionIds: ['s-main'] },
    ] }) } },
    sessions: {
      list: { getSnapshot: () => ({ phase: 'ready', byId: {
        's-main': { id: 's-main', updatedAt: 300, retainedBy: { mainView: 1 } },
        's-other': { id: 's-other', updatedAt: 900, retainedBy: {} },
      } }) },
      binding: id => id === 's-main' ? { session: oldSession } : id === 'new-1' ? { session: newSession } : undefined,
      create: async opts => { calls.create.push(opts); return 'new-1' },
      retain: () => { calls.retain++; throw new Error('should not retain') },
    },
  }
  const { sendToAi } = buildHarness(services)
  const result = await sendToAi('dummy performance data')
  check(result.sessionId === 'new-1' && result.createdSession === true && result.navigated === true, 'a new conversation was not created and opened')
  check(calls.create.length === 1 && calls.create[0].workspaceId === 'ws-main', 'new conversation was not created in the current conversation workspace')
  check(calls.newPrompt.length === 1 && calls.newPrompt[0].content[0].text === 'dummy performance data' && calls.newPrompt[0].mode === 'queue', 'prompt was not sent to the new conversation')
  check(calls.oldPrompt === 0, 'the current conversation received the prompt')
  check(calls.open.length === 1 && calls.open[0] === 'new-1' && calls.layout.length === 1 && calls.layout[0] === null, 'new conversation was not opened in the conversation panel')
}

// 2. With no main conversation, the latest ordinary session's Workspace owns the new conversation.
{
  const calls = { create: [], open: [], layout: [], prompt: [] }
  const newSession = { prompt: async (content, mode) => { calls.prompt.push({ content, mode }); return { ok: true } } }
  const services = {
    layout: { selectPanel(panel) { calls.layout.push(panel) } },
    uiWorkspace: { openSession(id) { calls.open.push(id) } },
    workspaces: { list: { getSnapshot: () => ({ phase: 'ready', items: [
      { workspaceId: 'ws-other', sessionIds: [] },
      { workspaceId: 'ws-latest', sessionIds: ['s-old'] },
    ] }) } },
    sessions: {
      list: { getSnapshot: () => ({ phase: 'ready', byId: {
        's-old': { id: 's-old', updatedAt: 100, retainedBy: {} },
        's-newer-subagent': { id: 's-newer-subagent', updatedAt: 200, origin: 'subagent', retainedBy: {} },
      } }) },
      binding: id => id === 'new-ws' ? { session: newSession } : undefined,
      create: async opts => { calls.create.push(opts); return 'new-ws' },
    },
  }
  const { sendToAi } = buildHarness(services)
  const result = await sendToAi('overall performance data')
  check(result.sessionId === 'new-ws' && result.createdSession === true && result.navigated === true, 'new conversation flow failed without a main session')
  check(calls.create.length === 1 && calls.create[0].workspaceId === 'ws-latest', 'new conversation did not use the latest ordinary session workspace')
  check(calls.prompt.length === 1 && calls.prompt[0].content[0].text === 'overall performance data', 'new conversation prompt was not sent')
  check(calls.open.length === 1 && calls.open[0] === 'new-ws' && calls.layout[0] === null, 'new conversation was not opened')
}

// 3. A pending session catalog is awaited briefly before choosing the workspace.
{
  let phase = 'pending'
  let ready = false
  const calls = { create: [] }
  const newSession = { prompt: async () => ({ ok: true }) }
  const services = {
    layout: { selectPanel() {} },
    uiWorkspace: { openSession() {} },
    workspaces: { list: { getSnapshot: () => ({ phase: 'ready', items: [{ workspaceId: 'ws-ready', sessionIds: [] }] }) } },
    sessions: {
      list: {
        getSnapshot: () => ready
          ? { phase, byId: {} }
          : { phase, byId: {} },
        subscribe(listener) {
          const timer = setTimeout(() => { phase = 'ready'; ready = true; listener() }, 30)
          return () => clearTimeout(timer)
        },
      },
      create: async opts => { calls.create.push(opts); return 'new-after-ready' },
      binding: () => ({ session: newSession }),
    },
  }
  const { sendToAi } = buildHarness(services)
  const result = await sendToAi('wait for ready')
  check(result.sessionId === 'new-after-ready' && calls.create.length === 1, 'pending catalog did not settle before creating the new conversation')
  check(calls.create[0].workspaceId === 'ws-ready', 'workspace was not selected after the catalog became ready')
}

// 4. An ungrouped current conversation creates the new conversation ungrouped rather than forcing another Workspace.
{
  const calls = { create: [] }
  const services = {
    layout: { selectPanel() {} },
    uiWorkspace: { openSession() {} },
    workspaces: { list: { getSnapshot: () => ({ phase: 'ready', items: [{ workspaceId: 'ws-other', sessionIds: ['s-elsewhere'] }] }) } },
    sessions: {
      list: { getSnapshot: () => ({ phase: 'ready', byId: {
        's-main': { id: 's-main', updatedAt: 300, retainedBy: { mainView: 1 } },
        's-elsewhere': { id: 's-elsewhere', updatedAt: 900, retainedBy: {} },
      } }) },
      create: async opts => { calls.create.push(opts); return 'new-ungrouped' },
      binding: () => ({ session: { prompt: async () => ({ ok: true }) } }),
    },
  }
  const { sendToAi } = buildHarness(services)
  await sendToAi('ungrouped')
  check(calls.create.length === 1 && !('workspaceId' in calls.create[0]), 'an ungrouped current conversation was forced into another workspace')
}

// 5. A newly created conversation without a borrowed binding is retained temporarily, then released.
{
  const calls = { prompt: [], open: [], layout: [], retain: [], release: 0 }
  const session = { prompt: async (content, mode) => { calls.prompt.push({ content, mode }); return { ok: true } } }
  const services = {
    layout: { selectPanel(panel) { calls.layout.push(panel) } },
    uiWorkspace: { openSession(id) { calls.open.push(id) } },
    sessions: {
      list: { getSnapshot: () => ({ phase: 'ready', byId: {} }) },
      binding: () => undefined,
      create: async () => 'new-temp',
      retain(id, opts) {
        calls.retain.push({ id, opts })
        return { ready: Promise.resolve({ session }), release() { calls.release++ } }
      },
    },
  }
  const { sendToAi } = buildHarness(services)
  const result = await sendToAi('temporary reference')
  check(result.sessionId === 'new-temp' && result.createdSession === true && result.navigated === true, 'temporary-reference flow failed')
  check(calls.retain.length === 1 && calls.retain[0].id === 'new-temp' && calls.retain[0].opts.source === 'controllerOperation', 'new conversation was not retained correctly')
  check(calls.prompt.length === 1 && calls.open[0] === 'new-temp' && calls.layout[0] === null && calls.release === 1, 'temporary-reference flow did not send, open, or release correctly')
}

// 6. Rejected prompt on a new conversation releases the temporary reference and does not switch panels.
{
  const calls = { release: 0, layout: 0 }
  const services = {
    layout: { selectPanel() { calls.layout++ } },
    uiWorkspace: { openSession() {} },
    sessions: {
      list: { getSnapshot: () => ({ phase: 'ready', byId: {} }) },
      create: async () => 'new-rejected',
      binding: () => ({ session: { prompt: async () => ({ ok: false, error: { code: 'session/writer-held', message: 'busy' } }) } }),
    },
  }
  const { sendToAi } = buildHarness(services)
  await expectCode(sendToAi('data'), 'AI_SEND_REJECTED')
  check(calls.layout === 0, 'rejected prompt unexpectedly switched panels')
}

// 7. Creation failure is explicit and never falls back to prompting the current conversation.
{
  let oldPrompt = 0
  const services = {
    layout: { selectPanel() {} },
    sessions: {
      list: { getSnapshot: () => ({ phase: 'ready', byId: { s1: { id: 's1', retainedBy: { mainView: 1 } } } }) },
      binding: id => id === 's1' ? { session: { prompt: async () => { oldPrompt++; return { ok: true } } } } : undefined,
      create: async () => { throw new Error('create failed') },
    },
  }
  const { sendToAi } = buildHarness(services)
  await expectCode(sendToAi('data'), 'AI_CREATE_FAILED')
  check(oldPrompt === 0, 'creation failure incorrectly fell back to the current conversation')
}

// 8. Missing services or a prompt transport error produce explicit error codes.
{
  const { sendToAi } = buildHarness({})
  await expectCode(sendToAi('data'), 'AI_SESSION_SERVICE')
}
{
  const services = {
    layout: { selectPanel() {} },
    sessions: {
      list: { getSnapshot: () => ({ phase: 'ready', byId: {} }) },
      create: async () => 'new-s5',
      binding: () => ({ session: { prompt: async () => { throw new Error('transport failed') } } }),
    },
  }
  const { sendToAi } = buildHarness(services)
  await expectCode(sendToAi('data'), 'AI_SEND_FAILED')
}

// 9. Once accepted by the new conversation, a navigation failure is reported as navigated: false, not a send failure.
{
  let promptCalls = 0
  const services = {
    layout: { selectPanel() { throw new Error('navigation failed') } },
    uiWorkspace: { openSession() {} },
    sessions: {
      list: { getSnapshot: () => ({ phase: 'ready', byId: { s6: { id: 's6', retainedBy: { mainView: 1 } } } }) },
      create: async () => 'new-nav-fail',
      binding: id => id === 'new-nav-fail' ? { session: { prompt: async () => { promptCalls++; return { ok: true } } } } : undefined,
    },
  }
  const { sendToAi } = buildHarness(services)
  const result = await sendToAi('navigation failure')
  check(promptCalls === 1 && result.sessionId === 'new-nav-fail' && result.navigated === false, 'navigation failure was mistaken for a send failure')
}

console.log('Client AI new-conversation tests passed (always new, workspace selection, pending catalog, temporary reference, rejected prompt, creation failure, unavailable services, navigation failure).')
