import { Readable } from 'node:stream'
import { EventEmitter } from 'node:events'
import { apply } from '../lib/index.js'

const captured = { tool: null, route: null, config: { dataDir: 'E:\\123456' }, edits: [] }
const ctx = {
  effect(fn) { return fn() },
  tools: { register(tool) { captured.tool = tool; return () => {} } },
  webServer: { register(route) { captured.route = route; return () => {} } },
  fiber: { entry: { id: 'gamepp-lite-test' } },
  get(name) {
    if (name !== 'configEditor') return undefined
    return {
      async edit(entry, change) {
        captured.edits.push(change({ ...captured.config }))
      },
    }
  },
}
apply(ctx, { dataDir: 'E:\\123456' })
if (!captured.tool || !captured.route) throw new Error('tool or route was not registered')
const signal = new AbortController().signal
const call = async args => {
  const result = await captured.tool.execute(args, { signal })
  console.log('\n###', args.action, JSON.stringify(args), '->', result.markdown.length, 'chars; data keys:', Object.keys(result.data || {}).join(','))
  console.log(result.markdown.slice(0, args.action === 'overview' ? 900 : 420).replace(/\n/g, ' | '))
  return result
}
const overview = await call({ action: 'overview', forceRefresh: true })
if (overview.data.overview.sessions !== 247) throw new Error('expected 247 sessions')
const list = await call({ action: 'list', limit: 3, search: 'dota' })
if (!list.data.records.length) throw new Error('dota list empty')
const record = await call({ action: 'record', recordId: list.data.records[0].id, includeSeries: true })
if (!record.data.series.points?.length) throw new Error('expected sampled series points')
if (!record.data.advice.length) throw new Error('expected advice for sample record')
await call({ action: 'advice', severity: 'high' })
await call({ action: 'compare', recordId: list.data.records[0].id })
await call({ action: 'data_sources' })
await call({ action: 'list', fromDate: '2026-12-01', toDate: '2026-12-31', sort: 'fps_desc', limit: 2 })
// Negative test: bad action must throw.
let rejected = false
try { await captured.tool.execute({ action: 'nope' }, { signal }) } catch { rejected = true }
if (!rejected) throw new Error('invalid action was accepted')

// Exercise the HTTP surface with synthetic request/response objects.
function fakeResponse() {
  const res = new EventEmitter()
  res.statusCode = 200
  res.headers = {}
  res.writableEnded = false
  res.body = ''
  res.setHeader = (k, v) => { res.headers[k] = v }
  res.end = chunk => { res.body += chunk || ''; res.writableEnded = true; res.emit('done') }
  return res
}
async function request(method, url, body) {
  const req = Readable.from(body === undefined ? [] : [Buffer.from(JSON.stringify(body))])
  req.method = method
  req.url = url
  req.headers = { host: 'localhost' }
  const res = fakeResponse()
  const done = new Promise(resolve => res.once('done', resolve))
  await captured.route.handler(req, res)
  await done
  return { status: res.statusCode, headers: res.headers, body: JSON.parse(res.body) }
}
const snapshot = await request('GET', '/api/gamepp-lite/snapshot?lang=en')
if (snapshot.status !== 200 || snapshot.body.overview.sessions !== 247 || snapshot.body.language !== 'en') throw new Error('snapshot HTTP failed')
console.log('\nHTTP snapshot en:', snapshot.status, snapshot.body.overview.sessions, snapshot.body.sessions[0].game)
const badPath = await request('POST', '/api/gamepp-lite/config', { dataDir: 'Z:\\definitely-not-a-real-folder-xyz' })
if (badPath.status !== 400 || badPath.body.error.code !== 'PATH_NOT_FOUND') throw new Error('bad path was not refused')
console.log('HTTP bad path:', badPath.status, badPath.body.error.code)
const reset = await request('POST', '/api/gamepp-lite/config', { dataDir: '' })
if (reset.status !== 200 || reset.body.dataDirSource !== 'default' || captured.edits.at(-1).dataDir !== '') throw new Error('default reset failed')
console.log('HTTP reset default:', reset.status, reset.body.dataDir, 'editor edits:', captured.edits.length)
const custom = await request('POST', '/api/gamepp-lite/config', { dataDir: 'E:\\123456' })
if (custom.status !== 200 || custom.body.dataDirSource !== 'custom' || captured.edits.at(-1).dataDir !== 'E:\\123456') throw new Error('custom path save failed')
console.log('HTTP custom path:', custom.status, custom.body.dataDir, custom.body.dataDirSource)
const series = await request('GET', `/api/gamepp-lite/series?id=${encodeURIComponent(list.data.records[0].id)}`)
if (series.status !== 200 || !series.body.available) throw new Error('series HTTP failed')
console.log('HTTP series:', series.status, series.body.sampledRows, '/', series.body.totalRows)
const exportRecord = await request('GET', `/api/gamepp-lite/export?scope=record&id=${encodeURIComponent(list.data.records[0].id)}&lang=zh`)
if (exportRecord.status !== 200 || !exportRecord.body.prompt.includes(list.data.records[0].id) || !exportRecord.body.prompt.includes('【数据开始】')) throw new Error('record AI export failed')
if (exportRecord.body.characters < 2000 || exportRecord.body.characters > 40000) throw new Error('record AI export has unexpected size: ' + exportRecord.body.characters)
if (!exportRecord.body.prompt.includes('| 平均帧率 |') || !exportRecord.body.prompt.includes('| 1% Low |')) throw new Error('record AI export is missing fallback FPS metrics')
for (const privateToken of ['pc1234545453467', 'PC123', '00-E0-4C', '192.168.123.69', 'ASICSerialNumber']) {
  if (exportRecord.body.prompt.includes(privateToken)) throw new Error('AI export leaked private hardware data: ' + privateToken)
}
console.log('HTTP export record zh:', exportRecord.status, exportRecord.body.characters, 'chars')
const exportLatest = await request('GET', `/api/gamepp-lite/export?scope=record&id=${encodeURIComponent(overview.data.latestSessions[0].id)}&lang=zh`)
if (exportLatest.status !== 200 || !exportLatest.body.prompt.includes('| CPU 频率 |') || !exportLatest.body.prompt.includes('| 磁盘负载 |')) throw new Error('record AI export is missing mapped clock/disk sensor rows')
const exportOverview = await request('GET', '/api/gamepp-lite/export?scope=overview&lang=en')
if (exportOverview.status !== 200 || !exportOverview.body.prompt.includes('[DATA START]') || !exportOverview.body.prompt.includes('High priority')) throw new Error('overview AI export failed')
if (exportOverview.body.characters < 2000 || exportOverview.body.characters > 60000) throw new Error('overview AI export has unexpected size: ' + exportOverview.body.characters)
console.log('HTTP export overview en:', exportOverview.status, exportOverview.body.characters, 'chars')
const badExport = await request('GET', '/api/gamepp-lite/export?scope=invalid')
if (badExport.status !== 400 || badExport.body.error.code !== 'INVALID_SCOPE') throw new Error('invalid AI export scope was accepted')
let missingDirRefused = false
try { await captured.tool.execute({ action: 'set_data_dir' }, { signal }) } catch { missingDirRefused = true }
if (!missingDirRefused) throw new Error('set_data_dir without dataDir was accepted')
const toolReset = await captured.tool.execute({ action: 'set_data_dir', dataDir: '' }, { signal })
if (toolReset.data.dataDirSource !== 'default' || captured.edits.at(-1).dataDir !== '') throw new Error('tool default restore failed')
const toolCustom = await captured.tool.execute({ action: 'set_data_dir', dataDir: 'E:\\123456' }, { signal })
if (toolCustom.data.dataDirSource !== 'custom' || captured.edits.at(-1).dataDir !== 'E:\\123456') throw new Error('tool custom save failed')
console.log('tool set_data_dir: missing refused, default restored, custom saved')
console.log('\nHost tests passed.')
