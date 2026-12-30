import fs from 'node:fs'
import vm from 'node:vm'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const sourcePath = path.resolve(here, '../lib/client.js')
let source = fs.readFileSync(sourcePath, 'utf8')
const exportLine = "return { inject: ['slots', 'locale'], apply }"
if (!source.includes(exportLine)) throw new Error('client export line not found')
source = source.replace(exportLine, "return { inject: ['slots', 'locale'], apply, ZH, EN, __trend: { TREND_METRICS, TREND_PRESETS, TrendsWorkbench, InteractiveTrendChart, trendDomain, smoothTrendSegments, formatElapsed, formatTrendValue, trendValue } }")

function check(condition, message) {
  if (!condition) throw new Error(message)
}

function createHookRuntime() {
  let hooks = []
  let cursor = 0
  let last = null
  const ReactStub = {
    createElement(type, props, ...children) {
      const nextProps = { ...(props || {}) }
      if (children.length) nextProps.children = children.flat(Infinity).filter(child => child !== null && child !== undefined && child !== false && child !== true)
      return { type, props: nextProps }
    },
    Fragment: Symbol('Fragment'),
    useRef(initial) {
      const index = cursor++
      if (!(index in hooks)) hooks[index] = { current: initial }
      return hooks[index]
    },
    useState(initial) {
      const index = cursor++
      if (!(index in hooks)) hooks[index] = typeof initial === 'function' ? initial() : initial
      const setState = value => {
        const next = typeof value === 'function' ? value(hooks[index]) : value
        if (!Object.is(next, hooks[index])) hooks[index] = next
      }
      return [hooks[index], setState]
    },
    useMemo(factory, deps) {
      const index = cursor++
      const previous = hooks[index]
      if (previous && deps && previous.deps && deps.length === previous.deps.length && deps.every((value, i) => Object.is(value, previous.deps[i]))) return previous.value
      const value = factory()
      hooks[index] = { value, deps }
      return value
    },
    useEffect() {},
    useSyncExternalStore(_subscribe, getSnapshot) { return getSnapshot() },
  }
  return {
    ReactStub,
    render(Component, props) {
      hooks = []
      cursor = 0
      last = { Component, props }
      return Component(props)
    },
    rerender() {
      if (!last) throw new Error('nothing has been rendered')
      cursor = 0
      return last.Component(last.props)
    },
  }
}

const runtime = createHookRuntime()
let loaded
vm.runInNewContext(source, {
  window: { __ModuleLoader__: { load(entry) { loaded = entry } } },
  console,
  AbortController,
  setTimeout,
  clearTimeout,
}, { filename: 'client.js' })
if (!loaded) throw new Error('client module did not load')
const mod = loaded.factory(id => {
  if (id === 'react') return runtime.ReactStub
  throw new Error('unexpected require ' + id)
})
const { TrendsWorkbench, InteractiveTrendChart, TREND_METRICS, TREND_PRESETS, trendDomain, smoothTrendSegments, formatElapsed, formatTrendValue } = mod.__trend

const t = (key, vars) => {
  let text = mod.ZH[key] || key
  if (vars) for (const [name, value] of Object.entries(vars)) text = text.split(`{${name}}`).join(String(value))
  return text
}
const textOf = node => {
  if (node === null || node === undefined || typeof node === 'boolean') return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(textOf).join('')
  if (node.props) return textOf(node.props.children)
  return ''
}
const collect = (node, predicate, out = []) => {
  if (!node || typeof node !== 'object') return out
  if (Array.isArray(node)) { for (const child of node) collect(child, predicate, out); return out }
  if (predicate(node)) out.push(node)
  if (node.props) collect(node.props.children, predicate, out)
  return out
}
const buttons = tree => collect(tree, node => node.type === 'button')
const findButton = (tree, text, className) => {
  const found = buttons(tree).find(button => textOf(button).includes(text) && (!className || String(button.props.className || '').includes(className)))
  if (!found) throw new Error(`button not found: ${text} (${className || 'any'})`)
  return found
}
const findSelectedChip = (tree, text) => {
  const found = buttons(tree).find(button => button.props['aria-pressed'] === 'true' && textOf(button).includes(text))
  if (!found) throw new Error(`selected chip not found: ${text}`)
  return found
}
const addToggle = tree => buttons(tree).find(button => button.props['aria-expanded'] !== undefined)
const chartElement = tree => collect(tree, node => node.type === InteractiveTrendChart)[0]
const assertNoBadNumbers = tree => {
  const nodes = collect(tree, () => true)
  for (const node of nodes) {
    for (const [key, value] of Object.entries(node.props || {})) {
      if (typeof value === 'string' && /NaN|Infinity|undefined/.test(value)) throw new Error(`bad value in ${String(node.type)}.${key}: ${value}`)
      if (typeof value === 'number' && !Number.isFinite(value)) throw new Error(`non-finite ${String(node.type)}.${key}: ${value}`)
    }
  }
}

// Pure helpers: axes, smoothing, clock formatting, value formatting.
{
  const fpsDomain = trendDomain(TREND_METRICS[0], [118, 119, 120])
  check(fpsDomain.min === 0 && fpsDomain.max >= 120 && fpsDomain.ticks.length >= 4, 'FPS domain should be zero-based and cover the data')
  const tempDomain = trendDomain(TREND_METRICS.find(item => item.key === 'cpuTemp'), [35, 38, 46])
  check(tempDomain.min > 0 && tempDomain.min < 35 && tempDomain.max > 46, 'temperature domain should add padding around data')
  const loadDomain = trendDomain(TREND_METRICS.find(item => item.key === 'cpuLoad'), [5, 30])
  check(loadDomain.min === 0 && loadDomain.max === 100 && loadDomain.ticks.join(',') === '0,25,50,75,100', 'percentage domain should be fixed to 0-100')
  const smooth = smoothTrendSegments([
    [{ x: 0, y: 50 }, { x: 10, y: 20 }, { x: 20, y: 40 }],
    [{ x: 40, y: 30 }],
  ], 10, 100)
  check(smooth.line.startsWith('M 0.00 50.00 C') && !/NaN|Infinity/.test(smooth.line), 'smooth line path is invalid')
  check(smooth.area.endsWith('Z') && !/NaN|Infinity/.test(smooth.area), 'smooth area path is invalid')
  check(formatElapsed(0) === '00:00' && formatElapsed(2570) === '42:50' && formatElapsed(3661) === '1:01:01', 'elapsed formatting is wrong')
  check(formatTrendValue(30.5, TREND_METRICS.find(item => item.key === 'cpuLoad'), 'zh') === '30.5%', 'percent formatting is wrong')
  check(formatTrendValue(120, TREND_METRICS[0], 'zh') === '120 FPS', 'FPS formatting is wrong')
}

const points = [
  { t: 0, fps: 120, low1: 90, low01: 80, cpuLoad: 12, gpuLoad: 20, cpuTemp: 35, gpuTemp: 38 },
  { t: 30, fps: 118, low1: 75, low01: 60, cpuLoad: 15, gpuLoad: 30, cpuTemp: 40, gpuTemp: 44 },
  { t: 60, fps: 120, low1: 100, low01: 95, cpuLoad: 10, gpuLoad: 25, cpuTemp: 42, gpuTemp: 45 },
  { t: 90, fps: 105, low1: 18, low01: 15, cpuLoad: 8, gpuLoad: 12, cpuTemp: 36, gpuTemp: 40 },
]
const series = { available: true, totalRows: 1237, points, reason: null }

// 1. Default workbench: FPS preset, three actual-unit curves, stats, no NaN paths.
{
  let tree = runtime.render(TrendsWorkbench, { series, t, lang: 'zh' })
  assertNoBadNumbers(tree)
  let chart = chartElement(tree)
  check(chart && chart.props.activeMetrics.map(item => item.key).join(',') === 'fps,low1,low01', 'default metrics should be FPS / 1% Low / 0.1% Low')
  check(chart.props.mode === 'normalized', 'multi-curve overlay should start in relative-to-peak mode like GamePP')
  check(findButton(tree, '实际值', 'gpl-trend-seg').props.disabled === false, 'actual mode should be available for the same-unit FPS preset')
  check(textOf(tree).includes('明细 1,237 行 · 抽样 4 点'), 'sample metadata is missing')
  check(collect(tree, node => node.props && node.props.className === 'gpl-trend-stat').length === 4, 'primary metric should show four summary stats')
  check(textOf(findButton(tree, '帧率', 'gpl-trend-seg')).includes('帧率'), 'FPS preset should be present')
  check(textOf(tree).includes('120 FPS'), 'selected chip should show its latest value')
  check(addToggle(tree) && addToggle(tree).props['aria-expanded'] === 'false', 'add-metric panel should start collapsed')
  check(!buttons(tree).some(button => button.props.className && String(button.props.className).includes('gpl-trend-chip--add') && textOf(button).includes('CPU 负载')), 'add chips should be hidden before expanding')

  // Preset switch to load: only available load metrics remain, still actual (%).
  findButton(tree, '负载', 'gpl-trend-seg').props.onClick()
  tree = runtime.rerender()
  chart = chartElement(tree)
  check(chart.props.activeMetrics.map(item => item.key).join(',') === 'cpuLoad,gpuLoad', 'load preset should select available load metrics')
  check(chart.props.mode === 'normalized', 'load preset should keep the current relative-to-peak mode')
  assertNoBadNumbers(tree)
  findButton(tree, '实际值', 'gpl-trend-seg').props.onClick()
  tree = runtime.rerender()
  check(chartElement(tree).props.mode === 'actual', 'actual mode should be selectable for same-unit load metrics')

  // Remove CPU load, add CPU temp -> mixed units force normalized mode.
  findSelectedChip(tree, 'CPU 负载').props.onClick()
  tree = runtime.rerender()
  addToggle(tree).props.onClick()
  tree = runtime.rerender()
  findButton(tree, 'CPU 温度', 'gpl-trend-chip--add').props.onClick()
  tree = runtime.rerender()
  chart = chartElement(tree)
  check(chart.props.activeMetrics.map(item => item.key).join(',') === 'gpuLoad,cpuTemp', 'adding a mixed-unit metric should append it')
  check(chart.props.mode === 'normalized', 'mixed units should force normalized comparison')
  const actualButton = findButton(tree, '实际值', 'gpl-trend-seg')
  check(actualButton.props.disabled === true, 'actual mode should be disabled for mixed units')
  check(textOf(tree).includes('所选指标包含不同单位'), 'mixed-unit hint should be shown')
  assertNoBadNumbers(tree)

  // Remove mixed metric -> actual mode becomes available again; normalized toggle still works.
  findSelectedChip(tree, 'CPU 温度').props.onClick()
  tree = runtime.rerender()
  chart = chartElement(tree)
  check(chart.props.activeMetrics.map(item => item.key).join(',') === 'gpuLoad' && chart.props.mode === 'actual', 'single-unit selection should return to the chosen actual mode')
  findButton(tree, '相对峰值', 'gpl-trend-seg').props.onClick()
  tree = runtime.rerender()
  check(chartElement(tree).props.mode === 'normalized', 'normalized mode toggle should work')
  findButton(tree, '实际值', 'gpl-trend-seg').props.onClick()
  tree = runtime.rerender()
  check(chartElement(tree).props.mode === 'actual', 'actual mode toggle should work for a single unit')

  // Four-curve cap and add hint.
  findButton(tree, '帧率', 'gpl-trend-seg').props.onClick()
  tree = runtime.rerender()
  if (addToggle(tree).props['aria-expanded'] !== 'true') {
    addToggle(tree).props.onClick()
    tree = runtime.rerender()
  }
  findButton(tree, 'CPU 负载', 'gpl-trend-chip--add').props.onClick()
  tree = runtime.rerender()
  check(chartElement(tree).props.activeMetrics.length === 4, 'four metrics should be selectable')
  const disabledAdds = buttons(tree).filter(button => String(button.props.className || '').includes('gpl-trend-chip--add') && button.props['aria-expanded'] === undefined)
  check(disabledAdds.length > 0 && disabledAdds.every(button => button.props.disabled === true), 'add buttons should be disabled at four selected metrics')
  check(textOf(tree).includes('最多同时显示 4 条曲线'), 'max-curves hint should be shown')
  addToggle(tree).props.onClick()
  tree = runtime.rerender()
  check(addToggle(tree).props['aria-expanded'] === 'false' && !textOf(tree).includes('最多同时显示 4 条曲线'), 'add panel should collapse again')
  assertNoBadNumbers(tree)
}

// 2. Fallback selection when FPS data is absent.
{
  const tempOnly = { available: true, totalRows: 12, points: [{ t: 0, cpuTemp: 40, gpuTemp: 44 }, { t: 10, cpuTemp: 42, gpuTemp: 46 }] }
  const tree = runtime.render(TrendsWorkbench, { series: tempOnly, t, lang: 'zh' })
  const chart = chartElement(tree)
  check(chart.props.activeMetrics.map(item => item.key).join(',') === 'cpuTemp,gpuTemp', 'fallback should use the first available metrics')
  check(chart.props.mode === 'normalized', 'fallback should start in relative-to-peak mode')
  check(textOf(findButton(tree, '温度', 'gpl-trend-seg')).length > 0, 'temperature preset should be available')
}

// 3. Single sample and isolated samples remain visible.
{
  const single = { available: true, totalRows: 1, points: [{ t: 5, fps: 119 }] }
  let tree = runtime.render(TrendsWorkbench, { series: single, t, lang: 'zh' })
  assertNoBadNumbers(tree)
  let chart = chartElement(tree)
  check(chart.props.activeMetrics.map(item => item.key).join(',') === 'fps', 'single FPS sample should select one metric')
  check(chart.props.mode === 'actual', 'a single selected metric should default to actual values')
  const singleTree = runtime.render(InteractiveTrendChart, { points: single.points, activeMetrics: chart.props.activeMetrics, mode: 'actual', t, lang: 'zh' })
  assertNoBadNumbers(singleTree)
  const circles = collect(singleTree, node => node.type === 'circle')
  check(circles.length >= 1, 'single-point chart should render a visible dot')
  check(collect(singleTree, node => node.type === 'text' && textOf(node) === '00:05').length === 1, 'single-point chart should show its timestamp')

  const gapSeries = { available: true, totalRows: 5, points: [{ t: 0, fps: 120 }, { t: 10, fps: null }, { t: 20, fps: 110 }] }
  tree = runtime.render(TrendsWorkbench, { series: gapSeries, t, lang: 'zh' })
  chart = chartElement(tree)
  const gapTree = runtime.render(InteractiveTrendChart, { points: gapSeries.points, activeMetrics: chart.props.activeMetrics, mode: 'actual', t, lang: 'zh' })
  assertNoBadNumbers(gapTree)
}

// 4. Interactive hover, tooltip rows and touch persistence.
{
  const tree0 = runtime.render(TrendsWorkbench, { series, t, lang: 'zh' })
  const chart = chartElement(tree0)
  let chartTree = runtime.render(InteractiveTrendChart, { points, activeMetrics: chart.props.activeMetrics, mode: 'actual', t, lang: 'zh' })
  assertNoBadNumbers(chartTree)
  const svg = collect(chartTree, node => node.type === 'svg')[0]
  check(svg && typeof svg.props.onPointerMove === 'function', 'chart should render an interactive SVG')
  const eventFor = (clientX, pointerType = 'mouse') => ({
    clientX,
    pointerType,
    currentTarget: { getBoundingClientRect: () => ({ left: 0, width: 760 }) },
  })
  svg.props.onPointerMove(eventFor(500))
  chartTree = runtime.rerender()
  assertNoBadNumbers(chartTree)
  const tooltip = collect(chartTree, node => node.props && node.props.className === 'gpl-trend-tooltip')[0]
  check(tooltip, 'hovering should show the tooltip')
  const rows = collect(tooltip, node => node.props && node.props.className === 'gpl-trend-tooltip-row')
  check(rows.length === 3, 'tooltip should list every active series')
  check(textOf(tooltip).includes('时刻 01:00') && textOf(tooltip).includes('120 FPS') && textOf(tooltip).includes('100 FPS') && textOf(tooltip).includes('95 FPS'), 'tooltip should show the nearest time and all actual readings')
  check(collect(chartTree, node => node.props && node.props.className === 'gpl-trend-tooltip-pct').length === 0, 'actual mode tooltip should not show relative percentages')
  const svg2 = collect(chartTree, node => node.type === 'svg')[0]
  svg2.props.onPointerLeave(eventFor(500, 'touch'))
  chartTree = runtime.rerender()
  check(collect(chartTree, node => node.props && node.props.className === 'gpl-trend-tooltip').length === 1, 'touch leave should keep the tooltip visible')
  const svg3 = collect(chartTree, node => node.type === 'svg')[0]
  svg3.props.onPointerLeave(eventFor(500, 'mouse'))
  chartTree = runtime.rerender()
  check(collect(chartTree, node => node.props && node.props.className === 'gpl-trend-tooltip').length === 0, 'mouse leave should hide the tooltip')
  const svg4 = collect(chartTree, node => node.type === 'svg')[0]
  check(svg4.props.tabIndex === 0 && typeof svg4.props.onKeyDown === 'function', 'chart should be keyboard focusable')
  const keyEvent = key => ({ key, preventDefault() {} })
  svg4.props.onFocus({ target: svg4, currentTarget: svg4 })
  chartTree = runtime.rerender()
  check(textOf(collect(chartTree, node => node.props && node.props.className === 'gpl-trend-tooltip')[0]).includes('时刻 00:00'), 'focus should reveal the first reading')
  collect(chartTree, node => node.type === 'svg')[0].props.onKeyDown(keyEvent('ArrowRight'))
  chartTree = runtime.rerender()
  check(textOf(collect(chartTree, node => node.props && node.props.className === 'gpl-trend-tooltip')[0]).includes('时刻 00:30'), 'ArrowRight should move to the next sample')
  collect(chartTree, node => node.type === 'svg')[0].props.onKeyDown(keyEvent('End'))
  chartTree = runtime.rerender()
  check(textOf(collect(chartTree, node => node.props && node.props.className === 'gpl-trend-tooltip')[0]).includes('时刻 01:30'), 'End should jump to the last sample')
  collect(chartTree, node => node.type === 'svg')[0].props.onKeyDown(keyEvent('Escape'))
  chartTree = runtime.rerender()
  check(collect(chartTree, node => node.props && node.props.className === 'gpl-trend-tooltip').length === 0, 'Escape should hide the keyboard tooltip')
}

// 5. Normalized mode: percentage axis and percentage annotations in tooltip.
{
  const tree0 = runtime.render(TrendsWorkbench, { series, t, lang: 'zh' })
  const chart = chartElement(tree0)
  const metrics = [chart.props.activeMetrics[0], TREND_METRICS.find(item => item.key === 'cpuLoad')]
  let chartTree = runtime.render(InteractiveTrendChart, { points, activeMetrics: metrics, mode: 'normalized', t, lang: 'zh' })
  assertNoBadNumbers(chartTree)
  const labels = collect(chartTree, node => node.type === 'text').map(textOf)
  check(['0%', '25%', '50%', '75%', '100%'].every(label => labels.includes(label)), 'normalized axis should show percentage ticks')
  const svg = collect(chartTree, node => node.type === 'svg')[0]
  svg.props.onPointerMove({ clientX: 500, pointerType: 'mouse', currentTarget: { getBoundingClientRect: () => ({ left: 0, width: 760 }) } })
  chartTree = runtime.rerender()
  const tooltip = collect(chartTree, node => node.props && node.props.className === 'gpl-trend-tooltip')[0]
  check(textOf(tooltip).includes('120 FPS') && textOf(tooltip).includes('100%') && textOf(tooltip).includes('10%') && textOf(tooltip).includes('67%'), 'normalized tooltip should keep actual values and add peak percentages')
}

console.log('Client trend chart tests passed (axes, smoothing, defaults, presets, chips, mixed units, normalization, 4-curve cap, single/gap points, hover tooltip, touch persistence, keyboard navigation).')
