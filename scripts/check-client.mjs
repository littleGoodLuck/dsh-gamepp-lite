import fs from 'node:fs'
import vm from 'node:vm'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '..')
let source = fs.readFileSync(path.join(root, 'lib/client.js'), 'utf8')
source = source.replace("return { inject: ['slots', 'locale'], apply }", "return { inject: ['slots', 'locale'], apply, ZH, EN }")
let loaded
const ReactStub = new Proxy({}, { get(_target, key) { return key === 'createElement' ? () => null : () => undefined } })
const context = {
  window: { __ModuleLoader__: { load(entry) { loaded = entry } } },
  globalThis: {},
  console,
  document: { createElement: () => ({}), head: { appendChild() {} } },
}
vm.runInNewContext(source, context, { filename: 'client.js' })
if (!loaded) throw new Error('client module did not call __ModuleLoader__.load')
const mod = loaded.factory(id => {
  if (id === 'react') return ReactStub
  throw new Error('unexpected require: ' + id)
})
const zhKeys = Object.keys(mod.ZH)
const enKeys = Object.keys(mod.EN)
const missingInEn = zhKeys.filter(key => !enKeys.includes(key))
const missingInZh = enKeys.filter(key => !zhKeys.includes(key))
console.log('locale keys:', zhKeys.length, 'zh /', enKeys.length, 'en; missing en:', missingInEn, 'missing zh:', missingInZh)
const fixedKeys = new Set()
const lines = source.split(/\r?\n/)
for (const line of lines) {
  for (const match of line.matchAll(/\bt\('([A-Za-z0-9_]+)'/g)) fixedKeys.add(match[1])
}
const missingFixed = [...fixedKeys].filter(key => !zhKeys.includes(key))
console.log('fixed t() keys used:', fixedKeys.size, 'missing:', missingFixed)
const dynamic = [
  'nav', 'searchPlaceholder', 'detailViewAria', 'adviceBadgeAria',
  'pathMissing', 'pathCustom', 'pathDefault', 'pathMissingNotice', 'pathNotDirNotice', 'pathOkNotice', 'pathNoRecordsNotice',
  'priorityHigh', 'priorityMedium', 'priorityLow', 'priorityGood',
  'statusOk', 'statusPartial', 'statusDuplicate', 'statusEmpty', 'statusIncompatible', 'statusIgnored', 'statusCorrupt', 'statusUnreadable',
  'filterAll', 'range30', 'range90', 'rangeYear', 'sortNewest', 'sortFpsLow', 'sortFpsHigh', 'sortStutter', 'sortDuration',
  'tabOverview', 'tabTrends', 'tabProcesses', 'tabAdvice', 'filterAllAdvice', 'filterHigh', 'filterMedium', 'filterLow',
  'processSortCpu', 'processSortGpu', 'processSortMem', 'processRoleGame', 'processRoleApp', 'processRoleSystem',
  'errNetwork', 'errPathNotFound', 'errPathNotDirectory', 'errConfigUnavailable', 'errConfigWrite', 'errRecordNotFound', 'errBadRequest', 'errGeneric',
  'emptyMissingTitle', 'emptyNotDirTitle', 'emptyNoSessionsTitle', 'emptyMissingSub', 'emptyNotDirSub', 'emptyNoSessionsSub',
  'msgIgnored', 'msgIncompatibleSchema', 'msgDuplicateBackup', 'msgInvalidRows', 'msgPartialRead', 'msgCorrupt', 'msgUnreadable', 'msgNoRecords', 'msgOk',
  'trendsEmptyNoColumns', 'chartFps', 'chartLoad', 'chartTemp', 'seriesAvgFps', 'seriesLow1', 'seriesLow01', 'seriesCpuLoad', 'seriesGpuLoad', 'seriesGpuLoadD3d', 'seriesCpuTemp', 'seriesGpuTemp',
  'seriesFrameTime', 'seriesFrameTimeGame', 'seriesVramLoad', 'seriesRamLoad', 'seriesCpuClock', 'seriesGpuClock', 'seriesCpuPower', 'seriesGpuPower',
  'trendPresetFps', 'trendPresetLoad', 'trendPresetTemp', 'trendPresetFreq',
  'trendGroupFps', 'trendGroupLoad', 'trendGroupTemp', 'trendGroupFreq', 'trendCloseAdd',
  'trendStatAverage', 'trendStatPeak', 'trendStatLowest', 'trendStatLatest',
  'trendMixedUnit', 'trendNormalizedHint', 'trendSampledNote', 'trendEmptyMetrics',
  'dummy',
]
const missingDynamic = dynamic.filter(key => key !== 'dummy' && !zhKeys.includes(key))
console.log('dynamic keys checked:', dynamic.length - 1, 'missing:', missingDynamic)
const relevantSource = source
const hasUnexpected = [...fixedKeys, ...dynamic].filter(key => key !== 'dummy' && (!mod.ZH[key] || !mod.EN[key]))
const emptyZh = zhKeys.filter(key => !String(mod.ZH[key]).trim())
const emptyEn = enKeys.filter(key => !String(mod.EN[key]).trim())
console.log('empty translations:', { emptyZh, emptyEn })
console.log('has dynamic keys absent:', hasUnexpected)
if (missingInEn.length || missingInZh.length || missingFixed.length || missingDynamic.length || emptyZh.length || emptyEn.length) process.exitCode = 1
