import { GamePPEngine, adviceToMarkdown } from '../lib/engine.js'

const dataDir = process.argv[2] || 'E:\\123456'
const engine = new GamePPEngine({ dataDir, customDataDir: dataDir, ttlMs: 30000 })
const started = Date.now()
const snapshot = engine.getSnapshot({ force: true, lang: 'zh' })
console.log('scan ms', Date.now() - started)
console.log('overview', JSON.stringify(snapshot.overview))
console.log('hardware', snapshot.hardware?.cpu?.name, snapshot.hardware?.gpu?.name, snapshot.hardware?.memory?.totalGb)
console.log('sources', snapshot.sources.map(s => `${s.relativePath}:${s.status}:${s.uniqueRows}/${s.validRows}`).join(' | '))
console.log('scan', JSON.stringify(snapshot.scan))
console.log('advice', snapshot.advice.map(a => `${a.priority}:${a.id}:${a.affectedCount}: ${a.summary}`).join('\n'))
console.log('latest session', JSON.stringify(snapshot.sessions[0]))
const latest = snapshot.sessions[0]
if (latest) {
  const record = engine.getRecord(latest.id, { lang: 'zh' })
  console.log('record', latest.id, JSON.stringify({ baseline: record.baseline, assessment: record.assessment, process: { available: record.process.available, snapshots: record.process.snapshots, parsed: record.process.parsedSnapshots, top: record.process.top.slice(0, 5), hotspots: record.process.hotspots.slice(0, 4) }, series: record.series, advice: record.advice }))
  const series = engine.getSeries(latest.id)
  console.log('series', JSON.stringify({ available: series.available, totalRows: series.totalRows, sampledRows: series.sampledRows, reason: series.reason }))
}
console.log('markdown advice:\n' + adviceToMarkdown(snapshot, 'zh').slice(0, 1200))
