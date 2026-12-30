/**
 * Browser half of the GamePP Lite performance archive.
 *
 * The artifact is a hand-authored Module Loader factory (no build step, no
 * bundled React). It registers one sidebar entry and one global main panel.
 */
window.__ModuleLoader__.load({
  id: 'dsh-gamepp-lite',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useMemo, useRef, useSyncExternalStore } = React
    const NS = 'gameppLite'
    const PANEL_ID = 'gamepp-lite'
    const API = '/api/gamepp-lite'

    const ZH = {
      nav: '性能档案',
      eyebrow: 'GAMEPP LITE × DEEPSEEK HARNESS',
      title: '游戏性能档案',
      subtitle: '把游戏加加的本地性能统计变成可读的复盘与可执行的电脑优化建议。数据只在本机读取；只有你点击 AI 分析时，整理后的摘要才会发送到一个新建的 DSH 对话。',
      tabLedger: '性能台账', tabAdvice: '优化中心', tabSources: '数据源与设置',
      refresh: '刷新数据', refreshing: '扫描中…', refreshTitle: '重新扫描当前目录下的 SQLite 数据库',
      loading: '正在扫描游戏加加数据库…', retryScan: '重试扫描', retry: '重试',
      pathCustom: '自定义目录', pathDefault: '默认目录', pathMissing: '目录不可用', pathNotSet: '尚未设置',
      kpiSessions: '有效场次', kpiHours: '累计时长', kpiMedianFps: '场次帧率中位数', kpiAttention: '待关注建议',
      kpiSessionsSub: '{games} 款游戏 · 去重 {duplicates} 条', kpiHoursSub: '平均每场 {duration}', kpiFpsSub: '{withFps}/{total} 场有平均帧率',
      kpiAttentionSub: '优先 {high} · 排查 {medium} · 可选 {low}', kpiAttentionCalm: '当前没有高/中优先级建议',
      unitHours: '小时', unitFps: 'FPS',
      listTitle: '性能场次', listCount: '{count} 场', searchPlaceholder: '搜索游戏或 exe…',
      filterAll: '全部时间', range30: '近 30 天', range90: '近 90 天', rangeYear: '今年', rangeAria: '时间范围', sortAria: '排序方式',
      sortNewest: '最新优先', sortFpsLow: '帧率从低到高', sortFpsHigh: '帧率从高到低', sortStutter: '1% Low 比例最差', sortDuration: '时长最长',
      listEmptyTitle: '没有匹配的场次', listEmptyHint: '调整搜索、时间范围或排序条件试试。',
      loadMore: '加载更多（还有 {count} 场）', listEnd: '已显示全部 {count} 场', noFps: '无帧率',
      durHoursMin: '{h} 小时 {m} 分', durMinSec: '{m} 分 {s} 秒', durSec: '{s} 秒',
      durShortH: '{h}时{m}分', durShortM: '{m}分', durShortS: '{s}秒', unknownGame: '未命名游戏',
      detailLoading: '正在读取这一场的数据…', detailEmptyTitle: '选择一场游戏', detailEmptyHint: '从左侧列表选择场次，查看帧率、温度、负载、趋势和本场建议。',
      detailErrorTitle: '读取场次失败', detailMissing: '当前筛选条件下没有可显示的场次。',
      tabOverview: '总览', tabTrends: '趋势', tabProcesses: '进程', tabAdvice: '建议',
      priorityHigh: '优先处理', priorityMedium: '建议排查', priorityLow: '可选优化', priorityGood: '运行平稳',
      cardFrameTitle: '平均帧率', cardThermalTitle: '温度峰值', cardResourceTitle: '占用峰值', cardSystemTitle: '本场时长',
      labelCpu: 'CPU', labelGpu: 'GPU', labelRam: '系统内存', labelVram: '显存',
      metricLow1: '1% Low {value} FPS', metricLow01: '0.1% Low {value} FPS', metricRange: '范围 {min}–{max} FPS', metricLowRatio: '1% Low / 平均帧率 {value}%',
      metricAvgUnit: '平均 {value}{unit}', metricPeakUnit: '峰值 {value}{unit}', metricNoData: '暂无这项传感器数据', metricFrameTime: '游戏帧时间 {value} ms',
      tempCpuSub: 'CPU 峰值 {max}°C · 平均 {avg}°C', tempGpuSub: 'GPU 峰值 {max}°C · 平均 {avg}°C', tempCpuMissing: 'CPU 温度：暂无数据', tempGpuMissing: 'GPU 温度：暂无数据',
      loadSub: '平均 {avg}% · 峰值 {max}%', resVramSub: '显存 平均 {avg}% · 峰值 {max}%', resRamSub: '内存 平均 {avg}% · 峰值 {max}%', resMissing: '{label}：暂无数据',
      cpuLoadSub: 'CPU 平均 {avg}% · 峰值 {max}%', gpuLoadSub: 'GPU 平均 {avg}% · D3D {d3d}% · 峰值 {max}%', cpuLoadMissing: 'CPU 负载：暂无数据', gpuLoadMissing: 'GPU 负载：暂无数据',
      systemSub: '{resolution} · DX {dx}', systemSubNoDx: '{resolution}', systemSubUnknown: '设置信息未记录', systemDurationFallback: '时长未记录',
      hwCpu: '处理器', hwGpu: '显卡', hwMemory: '内存', hwMobo: '主板', hwDisplay: '显示', hwOs: '系统',
      hwCores: '{cores} 核 / {threads} 线程', hwVram: '{gb} GB 显存', hwMemoryDetail: '{gb} GB · {speed}', hwRefresh: '{hz} Hz', hwUnknown: '—',
      overviewHardware: '硬件画像', overviewOther: '其余传感器', overviewAdvice: '本场建议', viewAllAdvice: '查看全部本场建议',
      otherCpuClock: 'CPU 平均频率', otherCpuPower: 'CPU 平均功耗', otherGpuClock: 'GPU 平均频率', otherGpuPower: 'GPU 平均功耗', otherCpuVoltage: 'CPU 平均电压',
      otherGpuVoltage: 'GPU 平均电压', otherVramTemp: '显存温度峰值', otherDiskTemp: '磁盘温度峰值', otherDiskLoad: '磁盘负载峰值',
      baselineTitle: '同游戏基线', baselineGood: '较此前 {n} 场中位数 {value} FPS 高 {pct}%', baselineLow: '较此前 {n} 场中位数 {value} FPS 低 {pct}%',
      baselineSame: '与此前 {n} 场中位数 {value} FPS 基本持平', baselineLow1: '1% Low 基线 {value} FPS', baselineNoFps: '本场未记录平均帧率，无法比较；同游戏此前 {n} 场中位数是 {value} FPS。', noBaseline: '该游戏此前不足 3 场，暂无个人基线。',
      noFpsWarning: '本场记录里没有平均帧率字段，可能是游戏结束得很快、未完成统计，或游戏加加没有记录到 FPS。其他传感器数据仍可供参考。',
      sourceLine: '来源数据库', 
      fallbackNoAdviceTitle: '本场表现平稳', fallbackNoAdviceText: '核心指标未触发异常规则。可保持当前设置，继续留意后续场次的温度与 1% Low。',
      adviceActions: '建议操作', adviceCaveat: '判断依据与局限', adviceCollapse: '收起',
      processTitle: '进程快照热点', processSub: '游戏加加在游戏中保存的进程取样，不是全程监控。本场记录 {total} 条快照，分析最近 {sampled} 条。',
      processTruncated: '（仅取最近快照）', processEmpty: '本场没有保存进程快照。', processUnsupported: '进程快照使用了暂不支持的编码，无法解析。',
      processReadError: '读取进程快照失败。', processSortCpu: '按 CPU', processSortGpu: '按 GPU', processSortMem: '按内存', processColName: '进程', processColRole: '类型',
      processColCpu: 'CPU 峰值', processColGpu: 'GPU 峰值', processColMem: '内存峰值', processColSeen: '出现快照', processRoleGame: '游戏', processRoleApp: '应用', processRoleSystem: '系统',
      processNote: '峰值来自所分析的快照样本；CPU / GPU / 内存为游戏加加记录的占比口径。', processHotspots: '值得注意的后台进程', processNoHotspots: '没有突出的非系统后台进程。',
      processTopCount: '前 {count} 项',
      trendsLoading: '正在读取逐秒明细…', trendsSub: '来自游戏加加的逐秒明细表，分析时已按行等距抽样，不会改动原始数据。',
      trendsEmpty: '本场只有场次汇总，没有逐秒明细表。', trendsEmptyNoColumns: '明细表缺少可展示的传感器列。', trendsError: '读取逐秒明细失败。', trendsDownloading: '正在载入趋势…',
      chartFps: '帧率', chartLoad: '负载 (%)', chartTemp: '温度 (°C)', seriesAvgFps: '平均帧率', seriesLow1: '1% Low', seriesLow01: '0.1% Low',
      seriesCpuLoad: 'CPU 负载', seriesGpuLoad: 'GPU 负载', seriesGpuLoadD3d: 'GPU D3D 负载', seriesCpuTemp: 'CPU 温度', seriesGpuTemp: 'GPU 温度',
      seriesLatest: '末值 {value}', axisStart: '开始', axisEnd: '结束', chartAria: '{title}折线图', chartNoData: '该图表缺少可绘制数据', seriesPeakRange: '{min} – {max}',
      trendTitle: '性能曲线', trendRowsSamples: '明细 {rows} 行 · 抽样 {points} 点',
      trendPresetFps: '帧率', trendPresetLoad: '负载', trendPresetTemp: '温度', trendPresetFreq: '频率 / 功耗',
      trendGroupFps: '帧率与帧时间', trendGroupLoad: '负载与占用', trendGroupTemp: '温度', trendGroupFreq: '频率与功耗',
      trendCloseAdd: '收起指标',
      trendModeActual: '实际值', trendModeNormalized: '相对峰值', trendModeActualHint: '所选指标使用同一单位，按实际数值显示。',
      trendMixedUnit: '所选指标包含不同单位，已自动使用相对峰值对比。', trendNormalizedHint: '各曲线按自身峰值换算为 0–100%，便于比较形状；悬停可查看实际值。',
      trendSelected: '已显示 {count}/4 条曲线', trendAddMetric: '添加指标', trendMaxSelected: '最多同时显示 4 条曲线，先取消一项再添加。',
      trendEmptyMetrics: '请至少选择一项指标。', trendHoverHint: '悬停或轻触曲线，查看该时刻全部读数', trendSampledNote: '均值 / 峰值 / 谷值基于抽样点计算',
      trendStatAverage: '均值', trendStatPeak: '峰值', trendStatLowest: '谷值', trendStatLatest: '末值', trendTooltipTitle: '时刻 {time}', trendChartAria: '性能趋势图：{metrics}',
      seriesFrameTime: '平均帧时间', seriesFrameTimeGame: '游戏原始帧时间', seriesVramLoad: '显存占用', seriesRamLoad: '系统内存占用',
      seriesCpuClock: 'CPU 频率', seriesGpuClock: 'GPU 频率', seriesCpuPower: 'CPU 功耗', seriesGpuPower: 'GPU 功耗',
      adviceCenterTitle: '电脑优化建议', adviceCenterSub: '按影响范围和严重度聚合所有场次的规则分析结果。先处理优先项，再逐场复盘验证。',
      aiAnalyzeRecord: '用 DSH AI 分析本场（新对话）', aiAnalyzeOverview: '用 DSH AI 生成整体方案（新对话）', aiSending: '正在新建对话并发送…',
      aiHintRecord: '点击后会新建一个 DSH 对话，把本场关键指标、进程快照、趋势摘要和本地规则初筛发送给新对话中的 AI 模型处理；原对话不会被插入内容。',
      aiHintShort: '会新建一个 DSH 对话并发送摘要，由当前 AI 模型分析并回复。',
      aiHintOverview: '点击后会新建一个 DSH 对话，把全部场次的概览、设备画像、聚合建议和最近场次发送给新对话中的 AI 模型处理；原对话不会被插入内容。',
      aiFailed: '未能交给 DSH AI', aiDismiss: '关闭',
      aiErrSessionService: '无法访问 DSH 会话服务，请刷新后重试。', aiErrNoSession: '当前没有可用的 DSH 对话，请先在左侧打开或新建一个对话后再试。',
      aiErrCreateFailed: '创建新的 DSH 对话失败，请稍后重试。', aiErrPromptRejected: 'DSH AI 没有接受这次请求，请稍后重试。', aiErrSendFailed: '发送失败，请稍后重试。',
      aiErrTimeout: '等待 DSH 超时，请检查连接后重试。', aiErrSessionListPending: 'DSH 对话列表还没有准备好，请稍后重试。',
      aiSentNoNav: '数据已发送到新建的 DSH 对话，但无法自动切换过去。请在左侧手动打开新建的对话查看回复。',
      aiErrNoData: '当前没有可导出的性能数据，请先在数据源设置中选择包含记录的数据库目录。', aiErrGeneric: '生成或发送数据时出现问题，请稍后重试。',
      filterAllAdvice: '全部', filterHigh: '优先处理', filterMedium: '建议排查', filterLow: '可选优化',
      affectedSessions: '影响 {count} 场（占 {percent}%）', exampleSessions: '代表场次', viewRecord: '查看这场的复盘',
      adviceCenterEmpty: '当前筛选下没有建议', adviceCenterEmptySub: '可以切换到其他优先级，或继续积累几场游戏后再来看趋势。',
      adviceFootnote: '这些建议是本地阈值规则的初筛结果，不会自动修改硬件、驱动或系统设置；遇到硬件故障或蓝屏请使用专业诊断工具。',
      localRuleBadge: '本地规则初筛', readOnlyBadge: '数据库只读 · 本地规则不上传', hardwareStripTitle: '硬件画像', adviceCenterSource: '基于 {sessions} 场有效记录 · {hours} 小时数据',
      adviceScopeHeading: '影响范围', adviceMoreReasons: '查看判断依据与操作建议',
      focusedAdviceBadge: '来自优化中心', backToAdviceCenter: '返回优化中心', sessionAdviceHeading: '本场规则结果',
      sourcesTitle: '数据源与设置', sourcesSub: '默认路径是 {default}；如果游戏加加改过保存位置，在这里填写自定义目录即可。',
      dataDirTitle: '数据库目录', dataDirHelp: '支持环境变量（如 %LOCALAPPDATA%），留空表示使用默认路径。保存后插件会重新扫描；不会移动或修改游戏加加文件。',
      dataDirFieldLabel: '数据库目录（留空使用默认）',
      dataDirPlaceholder: '留空使用默认：{default}', savePath: '保存并扫描', saving: '保存中…', useDefault: '使用默认路径',
      pickFolder: '选择目录', pickFolderFailed: '无法打开目录选择窗口，请手动输入路径。', pickFolderHint: '点击“选择目录”可浏览文件夹；选择后会填入上方，再点“保存并扫描”生效。',
      currentUsing: '当前使用：{path}', currentUsingCustom: '当前使用自定义路径', currentUsingDefault: '当前使用默认路径',
      customPathSaved: '自定义路径已保存，数据已更新。', defaultPathRestored: '默认路径已恢复，数据已更新。', configSaved: '路径已保存，数据已更新。', pathSavedScanFailed: '路径已保存，但重新扫描失败；请稍后点击顶部“刷新数据”重试。',
      pathMissingNotice: '当前路径不存在。', pathNotDirNotice: '当前路径指向文件，不是文件夹。', pathOkNotice: '当前路径可用，已扫描到性能数据。', pathNoRecordsNotice: '文件夹可用，但还没有已完成的性能记录。',
      readOnlyTitle: '只读与隐私', readOnlyBody: '插件只以 SQLite 只读模式打开游戏加加的 .dll / .db / .sqlite 文件，不会写入、删除、修复或迁移任何游戏数据。',
      privacyBody: '本地规则分析完全在 DSH 本机完成，不会上传数据库。只有在你点击 AI 分析按钮时，整理后的性能摘要才会发送到一个新建的 DSH 对话，由你配置的模型服务商处理；原对话不会收到内容。硬件快照只提取 CPU、显卡、主板、内存、显示器和系统规格，不返回主机名、用户名、IP、MAC、序列号或安装路径。',
      dedupeBody: '同一场次如果同时出现在主库和备份目录，以主目录 / 信息更完整的副本为准，只计一次。',
      sourceTableFile: '数据库文件', sourceTableStatus: '状态', sourceTableRecords: '有效记录', sourceTableUnique: '唯一场次', sourceTableDuplicates: '重复', sourceTableNote: '说明',
      sourceScanSummary: '共检查 {matched} 个候选文件，其中 {sqlite} 个是 SQLite；识别 {dbs} 个相关数据库。扫描耗时 {ms} ms。', sourceDefaultPath: '默认路径：{path}', scanTruncated: '候选文件超过扫描上限，结果可能不完整。',
      diagnosticsTitle: '目录读取提示', diagnosticsEmpty: '目录读取正常。', currentPathLabel: '当前生效路径',
      statusOk: '可用', statusPartial: '部分可读', statusDuplicate: '重复备份', statusEmpty: '空库', statusIncompatible: '结构不兼容', statusIgnored: '非性能库', statusCorrupt: '损坏', statusUnreadable: '无法读取',
      msgOk: '已纳入统计。', msgIgnored: '没有 GamePP_BaseInfo 表，不是性能统计库，已跳过。', msgIncompatibleSchema: '缺少性能字段：{columns}。',
      msgInvalidRows: '有 {count} 行记录无法解析。', msgDuplicateBackup: '{count} 条有效记录均已在其他库中，作为重复备份跳过。', msgNoRecords: '可读，但暂无已完成的性能统计记录。',
      msgCorrupt: 'SQLite 结构损坏，无法完整读取。', msgUnreadable: '无法打开或读取该数据库。', msgReadError: '读取过程中发生 SQLite 错误。', msgPartialRead: '部分记录可读，读取时有错误。',
      emptyMissingTitle: '还没有找到默认数据目录', emptyNotDirTitle: '配置的路径不是文件夹', emptyNoSessionsTitle: '目录里还没有性能记录',
      emptyMissingCustomTitle: '配置的自定义路径不存在', emptyMissingCustomSub: '自定义路径 {path} 不存在。请回到“数据源与设置”检查路径，或改用默认目录。',
      emptyMissingSub: '默认路径 {path} 不存在。请前往“数据源与设置”，填写游戏加加保存数据的文件夹。', emptyNotDirSub: '路径 {path} 指向的是文件，请改填数据库所在文件夹。',
      emptyNoSessionsSub: '如果游戏加加改过保存位置，请在“数据源与设置”中填写自定义目录；也可以先完成一场游戏再回来刷新。',
      emptyActionSources: '前往数据源设置', emptyActionRefresh: '重新扫描', openSourcesShort: '更改路径',
      errNetwork: '无法连接到插件后端，请稍后重试。', errPathNotFound: '找不到这个文件夹，请检查路径是否存在。', errPathNotDirectory: '请填写数据库所在的文件夹，而不是文件。',
      errConfigUnavailable: '当前 profile 不支持持久化插件配置，无法保存路径。', errConfigWrite: '保存路径失败，请查看 DSH 日志或稍后重试。',
      errRecordNotFound: '记录不存在，可能数据库已经变化，请刷新数据。', errBadRequest: '请求参数不正确。', errGeneric: '操作失败，请稍后重试。',
      footerNote: '只读本地分析 · 本地规则不上传 · 仅点击 AI 分析才会新建对话并发送摘要 · 规则建议不会自动执行', snapshotTime: '上次扫描 {time}',
      adviceBadgeAria: '待关注建议 {count} 项', refreshErrorTitle: '数据刷新失败', detailViewAria: '场次详情标签',
    }

    const EN = {
      nav: 'Performance archive',
      eyebrow: 'GAMEPP LITE × DEEPSEEK HARNESS',
      title: 'Game performance archive',
      subtitle: 'Turn GamePP Lite’s local performance statistics into readable session reviews and practical PC optimization advice. Data is read locally; only when you click an AI analysis button is a curated summary sent to a new DSH conversation.',
      tabLedger: 'Sessions', tabAdvice: 'Optimization', tabSources: 'Data source & settings',
      refresh: 'Refresh', refreshing: 'Scanning…', refreshTitle: 'Rescan SQLite databases in the current directory',
      loading: 'Scanning GamePP Lite databases…', retryScan: 'Retry scan', retry: 'Retry',
      pathCustom: 'Custom folder', pathDefault: 'Default folder', pathMissing: 'Folder unavailable', pathNotSet: 'Not set',
      kpiSessions: 'Valid sessions', kpiHours: 'Total play time', kpiMedianFps: 'Median session FPS', kpiAttention: 'Advice to review',
      kpiSessionsSub: '{games} games · {duplicates} duplicates removed', kpiHoursSub: '{duration} per session on average', kpiFpsSub: '{withFps}/{total} sessions have average FPS',
      kpiAttentionSub: '{high} high · {medium} investigate · {low} optional', kpiAttentionCalm: 'No high- or medium-priority findings',
      unitHours: 'h', unitFps: 'FPS',
      listTitle: 'Sessions', listCount: '{count} sessions', searchPlaceholder: 'Search games or executables…',
      filterAll: 'All time', range30: 'Last 30 days', range90: 'Last 90 days', rangeYear: 'This year', rangeAria: 'Time range', sortAria: 'Sort order',
      sortNewest: 'Newest first', sortFpsLow: 'FPS low to high', sortFpsHigh: 'FPS high to low', sortStutter: 'Worst 1% Low ratio', sortDuration: 'Longest first',
      listEmptyTitle: 'No matching sessions', listEmptyHint: 'Try a different search, date range or sort order.',
      loadMore: 'Load more ({count} remaining)', listEnd: 'All {count} sessions shown', noFps: 'No FPS',
      durHoursMin: '{h}h {m}m', durMinSec: '{m}m {s}s', durSec: '{s}s',
      durShortH: '{h}h {m}m', durShortM: '{m}m', durShortS: '{s}s', unknownGame: 'Unnamed game',
      detailLoading: 'Loading this session…', detailEmptyTitle: 'Choose a session', detailEmptyHint: 'Select a session from the list to review FPS, temperatures, load, trends and advice.',
      detailErrorTitle: 'Could not load this session', detailMissing: 'No session is visible with the current filters.',
      tabOverview: 'Overview', tabTrends: 'Trends', tabProcesses: 'Processes', tabAdvice: 'Advice',
      priorityHigh: 'High priority', priorityMedium: 'Investigate', priorityLow: 'Optional', priorityGood: 'Steady',
      cardFrameTitle: 'Average FPS', cardThermalTitle: 'Peak temperature', cardResourceTitle: 'Peak utilisation', cardSystemTitle: 'Session length',
      labelCpu: 'CPU', labelGpu: 'GPU', labelRam: 'System RAM', labelVram: 'VRAM',
      metricLow1: '1% Low {value} FPS', metricLow01: '0.1% Low {value} FPS', metricRange: 'Range {min}–{max} FPS', metricLowRatio: '1% Low / average FPS {value}%',
      metricAvgUnit: 'Avg {value}{unit}', metricPeakUnit: 'Peak {value}{unit}', metricNoData: 'No sensor data recorded', metricFrameTime: 'Game frame time {value} ms',
      tempCpuSub: 'CPU peak {max}°C · avg {avg}°C', tempGpuSub: 'GPU peak {max}°C · avg {avg}°C', tempCpuMissing: 'CPU temperature: no data', tempGpuMissing: 'GPU temperature: no data',
      loadSub: 'Avg {avg}% · peak {max}%', resVramSub: 'VRAM avg {avg}% · peak {max}%', resRamSub: 'RAM avg {avg}% · peak {max}%', resMissing: '{label}: no data',
      cpuLoadSub: 'CPU avg {avg}% · peak {max}%', gpuLoadSub: 'GPU avg {avg}% · D3D {d3d}% · peak {max}%', cpuLoadMissing: 'CPU load: no data', gpuLoadMissing: 'GPU load: no data',
      systemSub: '{resolution} · DX {dx}', systemSubNoDx: '{resolution}', systemSubUnknown: 'Display settings not recorded', systemDurationFallback: 'Duration not recorded',
      hwCpu: 'CPU', hwGpu: 'GPU', hwMemory: 'Memory', hwMobo: 'Motherboard', hwDisplay: 'Display', hwOs: 'OS',
      hwCores: '{cores} cores / {threads} threads', hwVram: '{gb} GB VRAM', hwMemoryDetail: '{gb} GB · {speed}', hwRefresh: '{hz} Hz', hwUnknown: '—',
      overviewHardware: 'Hardware profile', overviewOther: 'Other sensors', overviewAdvice: 'Advice for this session', viewAllAdvice: 'View all advice for this session',
      otherCpuClock: 'Average CPU clock', otherCpuPower: 'Average CPU power', otherGpuClock: 'Average GPU clock', otherGpuPower: 'Average GPU power', otherCpuVoltage: 'Average CPU voltage',
      otherGpuVoltage: 'Average GPU voltage', otherVramTemp: 'Peak VRAM temperature', otherDiskTemp: 'Peak disk temperature', otherDiskLoad: 'Peak disk load',
      baselineTitle: 'Same-game baseline', baselineGood: '{pct}% above the {value} FPS median of the previous {n} sessions', baselineLow: '{pct}% below the {value} FPS median of the previous {n} sessions',
      baselineSame: 'About the same as the {value} FPS median of the previous {n} sessions', baselineLow1: '1% Low baseline {value} FPS', baselineNoFps: 'This session has no average FPS, so it cannot be compared. The previous {n} sessions had a median of {value} FPS.', noBaseline: 'Fewer than three earlier sessions of this game; no personal baseline yet.',
      noFpsWarning: 'This record has no average FPS field. The session may have ended too quickly, statistics may be incomplete, or GamePP Lite did not capture FPS. Other sensors are still available.',
      sourceLine: 'Source database',
      fallbackNoAdviceTitle: 'This session looks steady', fallbackNoAdviceText: 'No core rule was triggered. Keep the current settings and keep watching temperatures and 1% Low in future sessions.',
      adviceActions: 'Suggested actions', adviceCaveat: 'Evidence and limits', adviceCollapse: 'Hide',
      processTitle: 'Process snapshot highlights', processSub: 'GamePP Lite stores sampled process lists during play, not continuous monitoring. This session has {total} snapshots; the latest {sampled} were analysed.',
      processTruncated: ' (latest snapshots only)', processEmpty: 'No process snapshots were saved for this session.', processUnsupported: 'The process snapshots use an encoding this plugin cannot parse yet.',
      processReadError: 'Could not read the process snapshots.', processSortCpu: 'By CPU', processSortGpu: 'By GPU', processSortMem: 'By memory', processColName: 'Process', processColRole: 'Role',
      processColCpu: 'CPU peak', processColGpu: 'GPU peak', processColMem: 'RAM peak', processColSeen: 'Snapshots seen', processRoleGame: 'Game', processRoleApp: 'App', processRoleSystem: 'System',
      processNote: 'Peaks come from the analysed snapshot sample. CPU / GPU / memory are the usage percentages recorded by GamePP Lite.', processHotspots: 'Background apps worth checking', processNoHotspots: 'No standout non-system background app.',
      processTopCount: 'Top {count}',
      trendsLoading: 'Loading per-sample detail…', trendsSub: 'From GamePP Lite’s per-sample detail table, evenly sampled while analysing; source data is untouched.',
      trendsEmpty: 'Only a session summary exists; no per-sample detail table was found.', trendsEmptyNoColumns: 'The detail table has no supported sensor columns.', trendsError: 'Could not load per-sample detail.', trendsDownloading: 'Loading trends…',
      chartFps: 'Frame rate', chartLoad: 'Load (%)', chartTemp: 'Temperature (°C)', seriesAvgFps: 'Average FPS', seriesLow1: '1% Low', seriesLow01: '0.1% Low',
      seriesCpuLoad: 'CPU load', seriesGpuLoad: 'GPU load', seriesGpuLoadD3d: 'GPU D3D load', seriesCpuTemp: 'CPU temp', seriesGpuTemp: 'GPU temp',
      seriesLatest: 'last {value}', axisStart: 'Start', axisEnd: 'End', chartAria: '{title} line chart', chartNoData: 'No plottable data for this chart', seriesPeakRange: '{min} – {max}',
      trendTitle: 'Performance curves', trendRowsSamples: '{rows} rows · {points} sampled points',
      trendPresetFps: 'Frame rate', trendPresetLoad: 'Load', trendPresetTemp: 'Temperature', trendPresetFreq: 'Clock / power',
      trendGroupFps: 'Frame rate & time', trendGroupLoad: 'Load & usage', trendGroupTemp: 'Temperature', trendGroupFreq: 'Clock & power',
      trendCloseAdd: 'Hide metrics',
      trendModeActual: 'Actual', trendModeNormalized: 'Relative to peak', trendModeActualHint: 'Selected metrics share one unit, so actual values are shown.',
      trendMixedUnit: 'Selected metrics use different units, so relative-to-peak comparison is active.', trendNormalizedHint: 'Each curve is scaled to 0–100% of its own peak to compare shapes; hover to see actual values.',
      trendSelected: '{count}/4 curves shown', trendAddMetric: 'Add metric', trendMaxSelected: 'Up to 4 curves can be shown. Remove one before adding another.',
      trendEmptyMetrics: 'Select at least one metric.', trendHoverHint: 'Hover or touch the chart to inspect all readings at that moment', trendSampledNote: 'Average / peak / lowest are computed from sampled points',
      trendStatAverage: 'Average', trendStatPeak: 'Peak', trendStatLowest: 'Lowest', trendStatLatest: 'Latest', trendTooltipTitle: 'At {time}', trendChartAria: 'Performance trend chart: {metrics}',
      seriesFrameTime: 'Average frame time', seriesFrameTimeGame: 'Game frame time', seriesVramLoad: 'VRAM load', seriesRamLoad: 'System RAM load',
      seriesCpuClock: 'CPU clock', seriesGpuClock: 'GPU clock', seriesCpuPower: 'CPU power', seriesGpuPower: 'GPU power',
      adviceCenterTitle: 'PC optimization advice', adviceCenterSub: 'Rule-based findings aggregated across sessions by severity and scope. Handle the priorities first, then verify in individual session reviews.',
      aiAnalyzeRecord: 'Analyze this session in a new chat', aiAnalyzeOverview: 'Generate an overall plan in a new chat', aiSending: 'Creating a new chat…',
      aiHintRecord: 'Opens a new DSH conversation and sends this session’s key metrics, process snapshots, trend summary and local rule triage there for your configured AI model to process. The current conversation is left untouched.',
      aiHintShort: 'Opens a new DSH conversation and sends the summary for your configured AI model to analyze and answer.',
      aiHintOverview: 'Opens a new DSH conversation and sends the archive overview, hardware profile, aggregated findings and recent sessions there for your configured AI model to process. The current conversation is left untouched.',
      aiFailed: 'Could not hand off to DSH AI', aiDismiss: 'Dismiss',
      aiErrSessionService: 'Could not access DSH sessions. Refresh and try again.', aiErrNoSession: 'No DSH conversation is available. Open or create one first.',
      aiErrCreateFailed: 'Could not create a new DSH conversation. Try again shortly.', aiErrPromptRejected: 'DSH AI did not accept this request. Try again shortly.', aiErrSendFailed: 'Sending failed. Try again shortly.',
      aiErrTimeout: 'Timed out waiting for DSH. Check the connection and try again.', aiErrSessionListPending: 'The DSH conversation list is not ready yet. Try again shortly.',
      aiSentNoNav: 'The data was sent to the newly created DSH conversation, but this panel could not switch to it. Open the new conversation from the sidebar to see the reply.',
      aiErrNoData: 'There is no performance data to export. Choose a database folder containing records first.', aiErrGeneric: 'Something went wrong while preparing or sending the data. Try again shortly.',
      filterAllAdvice: 'All', filterHigh: 'High priority', filterMedium: 'Investigate', filterLow: 'Optional',
      affectedSessions: 'Affects {count} sessions ({percent}% of sessions)', exampleSessions: 'Example sessions', viewRecord: 'Review this session',
      adviceCenterEmpty: 'No advice for this filter', adviceCenterEmptySub: 'Switch to another priority level, or play a few more sessions and check the trends again.',
      adviceFootnote: 'These suggestions are threshold-based triage from local data and never modify hardware, drivers or system settings. Use dedicated diagnostics for hardware faults or blue screens.',
      localRuleBadge: 'Local rule-based triage', readOnlyBadge: 'Read-only database · local rules stay local', hardwareStripTitle: 'Hardware profile', adviceCenterSource: 'Based on {sessions} valid sessions · {hours} hours of data',
      adviceScopeHeading: 'Scope', adviceMoreReasons: 'Evidence, limits and suggested actions',
      focusedAdviceBadge: 'From the Optimization Center', backToAdviceCenter: 'Back to Optimization', sessionAdviceHeading: 'Session-specific rule findings',
      sourcesTitle: 'Data source & settings', sourcesSub: 'The default folder is {default}. If GamePP Lite saves data elsewhere, enter your custom folder here.',
      dataDirTitle: 'Database folder', dataDirHelp: 'Environment variables such as %LOCALAPPDATA% are supported; leave empty to use the default folder. Saving rescans the folder and never moves or edits GamePP Lite files.',
      dataDirFieldLabel: 'Database folder (leave empty for default)',
      dataDirPlaceholder: 'Leave empty for default: {default}', savePath: 'Save and scan', saving: 'Saving…', useDefault: 'Use default folder',
      pickFolder: 'Choose folder', pickFolderFailed: 'Could not open the folder picker. Enter the path manually.', pickFolderHint: 'Use “Choose folder” to browse; the selection fills the field above, then click “Save and scan” to apply it.',
      currentUsing: 'Currently using: {path}', currentUsingCustom: 'Using a custom folder', currentUsingDefault: 'Using the default folder',
      customPathSaved: 'Custom folder saved and data refreshed.', defaultPathRestored: 'Default folder restored and data refreshed.', configSaved: 'Folder saved and data refreshed.', pathSavedScanFailed: 'The folder was saved, but the rescan failed. Use Refresh at the top to try again.',
      pathMissingNotice: 'The current folder does not exist.', pathNotDirNotice: 'The current path is a file, not a folder.', pathOkNotice: 'The current folder is available and contains performance data.', pathNoRecordsNotice: 'The folder is available, but there are no completed performance records yet.',
      readOnlyTitle: 'Read-only & privacy', readOnlyBody: 'The plugin opens GamePP Lite’s .dll / .db / .sqlite files read-only via SQLite. It never writes, deletes, repairs or migrates game data.',
      privacyBody: 'Local rule analysis runs entirely inside DSH and databases are never uploaded. Only when you click an AI analysis button does a curated performance summary get sent to a new DSH conversation for your configured model provider to process; the current conversation receives nothing. Hardware snapshots are reduced to CPU, GPU, motherboard, memory, display and OS specs; hostnames, usernames, IP/MAC addresses, serial numbers and install paths are not returned.',
      dedupeBody: 'If a session appears in both the main store and a backup folder, the main / more complete copy is kept and the session is counted once.',
      sourceTableFile: 'Database file', sourceTableStatus: 'Status', sourceTableRecords: 'Readable', sourceTableUnique: 'Unique sessions', sourceTableDuplicates: 'Duplicates', sourceTableNote: 'Note',
      sourceScanSummary: 'Inspected {matched} candidate files, {sqlite} were SQLite, and {dbs} related databases were identified. Scan took {ms} ms.', sourceDefaultPath: 'Default folder: {path}', scanTruncated: 'The file limit was reached; results may be incomplete.',
      diagnosticsTitle: 'Directory diagnostics', diagnosticsEmpty: 'The directory was read normally.', currentPathLabel: 'Effective folder',
      statusOk: 'Ready', statusPartial: 'Partially readable', statusDuplicate: 'Duplicate backup', statusEmpty: 'Empty', statusIncompatible: 'Incompatible schema', statusIgnored: 'Not a stats DB', statusCorrupt: 'Corrupt', statusUnreadable: 'Unreadable',
      msgOk: 'Included in the analysis.', msgIgnored: 'No GamePP_BaseInfo table; not a performance statistics database. Skipped.', msgIncompatibleSchema: 'Missing performance fields: {columns}.',
      msgInvalidRows: '{count} rows could not be parsed.', msgDuplicateBackup: 'All {count} readable records already exist elsewhere; skipped as a duplicate backup.', msgNoRecords: 'Readable, but no completed performance records yet.',
      msgCorrupt: 'The SQLite structure is corrupt and could not be read completely.', msgUnreadable: 'The database could not be opened or read.', msgReadError: 'SQLite reported an error while reading.', msgPartialRead: 'Some records were readable; an error occurred during reading.',
      emptyMissingTitle: 'The default data folder was not found', emptyNotDirTitle: 'The configured path is not a folder', emptyNoSessionsTitle: 'No performance records yet',
      emptyMissingCustomTitle: 'The configured custom folder does not exist', emptyMissingCustomSub: 'The custom folder {path} does not exist. Check it in Data source & settings or switch back to the default folder.',
      emptyMissingSub: 'The default folder {path} does not exist. Open “Data source & settings” and enter the folder where GamePP Lite saves its data.', emptyNotDirSub: 'The path {path} points to a file. Enter the folder that contains the databases.',
      emptyNoSessionsSub: 'If GamePP Lite saves data elsewhere, set a custom folder in “Data source & settings”. Or finish a game session first and refresh.',
      emptyActionSources: 'Open data source settings', emptyActionRefresh: 'Rescan', openSourcesShort: 'Change folder',
      errNetwork: 'Could not reach the plugin backend. Try again shortly.', errPathNotFound: 'That folder does not exist. Check the path.', errPathNotDirectory: 'Enter the folder that contains the databases, not a file.',
      errConfigUnavailable: 'This profile cannot persist plugin configuration, so the folder cannot be saved.', errConfigWrite: 'Could not save the folder. Check the DSH log or try again.',
      errRecordNotFound: 'The record no longer exists. The database may have changed; refresh the data.', errBadRequest: 'The request was invalid.', errGeneric: 'The operation failed. Try again shortly.',
      footerNote: 'Read-only local analysis · local rules stay local · only an AI click opens a new chat and sends a summary · rule advice is never applied automatically', snapshotTime: 'Last scanned {time}',
      adviceBadgeAria: '{count} advice items to review', refreshErrorTitle: 'Refresh failed', detailViewAria: 'Session detail tabs',
    }

    const CSS = `
      .gpl-shell{height:100%;min-height:0;overflow-y:auto;overflow-x:hidden;container-type:inline-size;container-name:gpl;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-size:13px;line-height:1.55;-webkit-font-smoothing:antialiased;scrollbar-color:var(--dsw-alias-border-l2) transparent}
      .gpl-shell *{box-sizing:border-box}
      .gpl-wrap{max-width:1460px;margin:0 auto;padding:calc(var(--dsh-frame-top-clearance, 0px) + 22px) clamp(12px, 2.8vw, 32px) 30px}
      .gpl-header{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;flex-wrap:wrap;margin-bottom:16px}
      .gpl-brand{display:flex;align-items:flex-start;gap:13px;min-width:0}
      .gpl-mark{width:46px;height:46px;flex:none;display:grid;place-items:center;border-radius:14px;color:var(--dsw-alias-brand-primary);background:color-mix(in srgb, var(--dsw-alias-brand-primary) 11%, var(--dsw-alias-bg-layer-1));border:1px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 24%, var(--dsw-alias-border-l1))}
      .gpl-eyebrow{margin:0 0 3px;font-size:10.5px;line-height:1.4;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:var(--dsw-alias-brand-primary)}
      .gpl-title{margin:0;font-size:clamp(23px, 2.2vw, 30px);line-height:1.2;font-weight:700;letter-spacing:-.025em}
      .gpl-subtitle{margin:6px 0 0;max-width:760px;font-size:12.5px;line-height:1.6;color:var(--dsw-alias-label-secondary)}
      .gpl-header-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding-top:2px;min-width:0}
      .gpl-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:34px;padding:0 12px;border-radius:9px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:12.5px;font-weight:600;line-height:1.2;cursor:pointer;transition:background .15s ease,border-color .15s ease,color .15s ease,transform .15s ease;white-space:nowrap}
      .gpl-btn:hover{background:var(--dsw-alias-bg-layer-2);border-color:color-mix(in srgb, var(--dsw-alias-brand-primary) 35%, var(--dsw-alias-border-l2))}
      .gpl-btn:active{transform:translateY(1px)}
      .gpl-btn:focus-visible,.gpl-input:focus-visible,.gpl-select:focus-visible,.gpl-session:focus-visible,.gpl-tab:focus-visible,.gpl-subtab:focus-visible,.gpl-advice-summary:focus-visible,.gpl-chipbtn:focus-visible,.gpl-pathchip:focus-visible,.gpl-filterbtn:focus-visible,.gpl-segment-btn:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}
      .gpl-btn:disabled{opacity:.55;cursor:default;transform:none}
      .gpl-btn--primary{color:var(--dsw-alias-brand-primary);border-color:color-mix(in srgb, var(--dsw-alias-brand-primary) 32%, var(--dsw-alias-border-l1));background:color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, var(--dsw-alias-bg-layer-1))}
      .gpl-btn--primary:hover{background:color-mix(in srgb, var(--dsw-alias-brand-primary) 19%, var(--dsw-alias-bg-layer-1));border-color:color-mix(in srgb, var(--dsw-alias-brand-primary) 48%, var(--dsw-alias-border-l1))}
      .gpl-btn--tiny{min-height:28px;padding:0 9px;border-radius:7px;font-size:11.5px}
      .gpl-btn--link{border-color:transparent;background:transparent;color:var(--dsw-alias-brand-primary);padding:0 3px;min-height:24px}
      .gpl-btn--link:hover{background:color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, transparent);border-color:transparent}
      .gpl-pathchip{display:inline-flex;align-items:center;gap:7px;min-height:34px;max-width:min(310px, 46vw);padding:0 11px;border-radius:9px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);font:inherit;font-size:11.5px;cursor:pointer;transition:border-color .15s ease,background .15s ease}
      .gpl-pathchip:hover{border-color:var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}
      .gpl-pathchip-text{display:flex;flex-direction:column;align-items:flex-start;min-width:0;line-height:1.25}
      .gpl-pathchip-label{font-size:10px;color:var(--dsw-alias-label-secondary);white-space:nowrap}
      .gpl-pathchip-path{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11.5px;color:var(--dsw-alias-label-primary)}
      .gpl-pathchip .gpl-pathchip-icon{color:var(--dsw-alias-brand-primary)}
      .gpl-spin{width:14px;height:14px;border-radius:50%;display:inline-block;flex:none;border:2px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 24%, transparent);border-top-color:var(--dsw-alias-brand-primary);animation:gpl-rotate .75s linear infinite}
      .gpl-spin--lg{width:24px;height:24px;border-width:2.5px}
      @keyframes gpl-rotate{to{transform:rotate(360deg)}}
      .gpl-tabs{display:inline-flex;align-items:center;gap:3px;padding:3px;border:1px solid var(--dsw-alias-border-l1);border-radius:11px;background:var(--dsw-alias-bg-layer-1);max-width:100%;overflow-x:auto;margin-bottom:14px;scrollbar-width:none}
      .gpl-tabs::-webkit-scrollbar{display:none}
      .gpl-tab{display:inline-flex;align-items:center;gap:7px;min-height:32px;padding:0 13px;border:0;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12.5px;font-weight:600;white-space:nowrap;cursor:pointer;transition:background .15s ease,color .15s ease}
      .gpl-tab:hover{color:var(--dsw-alias-label-primary);background:color-mix(in srgb, var(--dsw-alias-bg-layer-2) 70%, transparent)}
      .gpl-tab[aria-selected="true"]{color:var(--dsw-alias-brand-primary);background:color-mix(in srgb, var(--dsw-alias-brand-primary) 13%, var(--dsw-alias-bg-layer-1))}
      .gpl-tab-badge{display:inline-flex;align-items:center;justify-content:center;min-width:18px;height:18px;padding:0 5px;border-radius:999px;font-size:10.5px;font-weight:700;line-height:1;background:color-mix(in srgb, var(--dsw-alias-state-warn-primary) 16%, transparent);color:var(--dsw-alias-state-warn-primary)}
      .gpl-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:11px;margin-bottom:15px}
      .gpl-kpi{position:relative;min-width:0;padding:14px 15px 13px;border:1px solid var(--dsw-alias-border-l1);border-radius:13px;background:var(--dsw-alias-bg-layer-1);overflow:hidden}
      .gpl-kpi::before{content:"";position:absolute;left:0;top:15px;bottom:15px;width:3px;border-radius:0 3px 3px 0;background:var(--gpl-kpi-accent, var(--dsw-alias-brand-primary));opacity:.85}
      .gpl-kpi-top{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:7px}
      .gpl-kpi-label{font-size:11.5px;font-weight:600;color:var(--dsw-alias-label-secondary)}
      .gpl-kpi-icon{color:var(--gpl-kpi-accent, var(--dsw-alias-brand-primary));opacity:.95}
      .gpl-kpi-value{display:flex;align-items:baseline;gap:5px;font-size:27px;line-height:1.12;font-weight:700;letter-spacing:-.025em;font-variant-numeric:tabular-nums;white-space:nowrap}
      .gpl-kpi-unit{font-size:12px;font-weight:600;letter-spacing:0;color:var(--dsw-alias-label-secondary)}
      .gpl-kpi-sub{margin-top:5px;font-size:11.5px;line-height:1.45;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
      .gpl-kpi--warn{--gpl-kpi-accent:var(--dsw-alias-state-warn-primary)}
      .gpl-kpi--ok{--gpl-kpi-accent:var(--dsw-alias-state-success-primary)}
      .gpl-workspace{display:grid;grid-template-columns:minmax(240px, 310px) minmax(0, 1fr);gap:14px;align-items:start;min-width:0}
      .gpl-panel{min-width:0;border:1px solid var(--dsw-alias-border-l1);border-radius:14px;background:var(--dsw-alias-bg-layer-1);overflow:hidden}
      .gpl-panel-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:13px 14px 11px;border-bottom:1px solid var(--dsw-alias-border-l1)}
      .gpl-panel-title{display:flex;align-items:center;gap:7px;margin:0;font-size:13px;font-weight:650;letter-spacing:-.005em}
      .gpl-panel-count{font-size:11.5px;color:var(--dsw-alias-label-secondary);white-space:nowrap;font-variant-numeric:tabular-nums}
      .gpl-list-controls{display:flex;flex-direction:column;gap:8px;padding:11px 12px;border-bottom:1px solid var(--dsw-alias-border-l1);background:color-mix(in srgb, var(--dsw-alias-bg-layer-2) 38%, transparent)}
      .gpl-search{position:relative;display:flex;align-items:center}
      .gpl-search-icon{position:absolute;left:9px;color:var(--dsw-alias-label-secondary);pointer-events:none}
      .gpl-input,.gpl-select{width:100%;min-height:33px;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;line-height:1.3;padding:6px 9px;transition:border-color .15s ease,box-shadow .15s ease}
      .gpl-input::placeholder{color:var(--dsw-alias-label-secondary);opacity:.8}
      .gpl-input:hover,.gpl-select:hover{border-color:color-mix(in srgb, var(--dsw-alias-brand-primary) 34%, var(--dsw-alias-border-l2))}
      .gpl-search .gpl-input{padding-left:29px}
      .gpl-select{appearance:auto;cursor:pointer}
      .gpl-control-row{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:7px}
      .gpl-session-list{max-height:585px;overflow-y:auto;padding:5px;scrollbar-width:thin}
      .gpl-session{position:relative;display:flex;justify-content:space-between;align-items:center;gap:10px;width:100%;text-align:left;padding:9px 9px 9px 11px;margin-bottom:2px;border:1px solid transparent;border-radius:9px;background:transparent;color:inherit;font:inherit;cursor:pointer;transition:background .12s ease,border-color .12s ease}
      .gpl-session:hover{background:color-mix(in srgb, var(--dsw-alias-bg-layer-2) 78%, transparent)}
      .gpl-session[aria-pressed="true"]{background:color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, var(--dsw-alias-bg-layer-1));border-color:color-mix(in srgb, var(--dsw-alias-brand-primary) 30%, var(--dsw-alias-border-l1))}
      .gpl-session[aria-pressed="true"]::before{content:"";position:absolute;left:0;top:11px;bottom:11px;width:3px;border-radius:0 3px 3px 0;background:var(--dsw-alias-brand-primary)}
      .gpl-session-main{min-width:0;flex:1}
      .gpl-session-game{display:flex;align-items:center;gap:6px;font-size:12.5px;font-weight:650;line-height:1.4;color:var(--dsw-alias-label-primary)}
      .gpl-session-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .gpl-prio-dot{width:6px;height:6px;border-radius:50%;flex:none;background:var(--gpl-prio,var(--dsw-alias-brand-primary))}
      .gpl-session-meta{display:block;margin-top:2px;font-size:11px;line-height:1.45;color:var(--dsw-alias-label-secondary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .gpl-session-side{flex:none;text-align:right;font-variant-numeric:tabular-nums}
      .gpl-session-fps{display:block;font-size:14px;font-weight:700;line-height:1.3;letter-spacing:-.01em;color:var(--dsw-alias-label-primary);white-space:nowrap}
      .gpl-session-fps--none{font-size:11.5px;font-weight:600;color:var(--dsw-alias-label-secondary)}
      .gpl-session-low{display:block;margin-top:2px;font-size:10.5px;line-height:1.4;color:var(--dsw-alias-label-secondary);white-space:nowrap}
      .gpl-list-more{padding:9px 12px 11px;border-top:1px solid var(--dsw-alias-border-l1);text-align:center}
      .gpl-list-end{font-size:11px;color:var(--dsw-alias-label-secondary);padding:8px 0 2px}
      .gpl-list-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:28px 18px;text-align:center;color:var(--dsw-alias-label-secondary)}
      .gpl-list-empty strong{color:var(--dsw-alias-label-primary);font-size:12.5px}
      .gpl-list-empty span{font-size:11.5px;line-height:1.55}
      .gpl-detail{min-height:420px}
      .gpl-detail-head{display:flex;align-items:flex-start;justify-content:space-between;flex-wrap:wrap;gap:12px;padding:15px 17px 12px}
      .gpl-detail-title{margin:0;font-size:clamp(18px, 1.8vw, 22px);font-weight:700;line-height:1.25;letter-spacing:-.02em;overflow-wrap:anywhere}
      .gpl-detail-meta{display:flex;align-items:center;gap:6px 8px;flex-wrap:wrap;margin-top:6px;font-size:11.5px;color:var(--dsw-alias-label-secondary);line-height:1.5}
      .gpl-detail-meta .gpl-meta-sep{opacity:.45}
      .gpl-detail-head-right{display:flex;flex-direction:column;align-items:flex-end;gap:7px;flex:none}
      .gpl-ai-block{display:flex;flex-direction:column;align-items:flex-end;gap:7px;max-width:380px}
      .gpl-ai-hint{margin:0;font-size:10.5px;line-height:1.55;color:var(--dsw-alias-label-secondary);text-align:right}
      .gpl-subtabs{display:flex;align-items:center;gap:2px;padding:0 15px;border-bottom:1px solid var(--dsw-alias-border-l1);overflow-x:auto;scrollbar-width:none}
      .gpl-subtabs::-webkit-scrollbar{display:none}
      .gpl-subtab{position:relative;display:inline-flex;align-items:center;gap:5px;padding:9px 10px 10px;border:0;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12.5px;font-weight:600;white-space:nowrap;cursor:pointer}
      .gpl-subtab:hover{color:var(--dsw-alias-label-primary)}
      .gpl-subtab[aria-selected="true"]{color:var(--dsw-alias-brand-primary)}
      .gpl-subtab[aria-selected="true"]::after{content:"";position:absolute;left:8px;right:8px;bottom:-1px;height:2px;border-radius:2px 2px 0 0;background:var(--dsw-alias-brand-primary)}
      .gpl-subtab-count{display:inline-flex;align-items:center;justify-content:center;min-width:17px;height:17px;padding:0 4px;border-radius:999px;background:color-mix(in srgb, var(--dsw-alias-bg-layer-2) 85%, transparent);font-size:10px;line-height:1}
      .gpl-detail-body{padding:16px 17px 18px;min-width:0}
      .gpl-detail-placeholder{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:9px;min-height:390px;padding:30px;text-align:center;color:var(--dsw-alias-label-secondary)}
      .gpl-detail-placeholder strong{font-size:14px;color:var(--dsw-alias-label-primary)}
      .gpl-detail-placeholder span{max-width:390px;font-size:12px;line-height:1.6}
      .gpl-detail-placeholder .gpl-btn{margin-top:5px}
      .gpl-metric-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
      .gpl-metric{min-width:0;padding:12px 12px 11px;border:1px solid var(--dsw-alias-border-l1);border-radius:11px;background:color-mix(in srgb, var(--dsw-alias-bg-layer-2) 44%, transparent)}
      .gpl-metric-top{display:flex;align-items:center;gap:6px;color:var(--dsw-alias-label-secondary);font-size:11.5px;font-weight:600;line-height:1.4}
      .gpl-metric-top .gpl-icon{color:var(--gpl-metric-color,var(--dsw-alias-brand-primary))}
      .gpl-metric-value{display:flex;align-items:baseline;gap:4px;margin-top:6px;font-size:clamp(21px, 1.9vw, 26px);font-weight:700;line-height:1.15;letter-spacing:-.025em;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
      .gpl-metric--compact .gpl-metric-value{font-size:clamp(17px, 1.7vw, 22px)}
      .gpl-metric-unit{font-size:11.5px;font-weight:600;letter-spacing:0;color:var(--dsw-alias-label-secondary)}
      .gpl-metric-sub{margin-top:8px;font-size:11px;line-height:1.55;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
      .gpl-metric-sub-line{display:block}
      .gpl-metric-sub-line + .gpl-metric-sub-line{margin-top:2px}
      .gpl-metric--brand{--gpl-metric-color:var(--dsw-alias-brand-primary)}
      .gpl-metric--warn{--gpl-metric-color:var(--dsw-alias-state-warn-primary)}
      .gpl-metric--success{--gpl-metric-color:var(--dsw-alias-state-success-primary)}
      .gpl-metric--error{--gpl-metric-color:var(--dsw-alias-state-error-primary)}
      .gpl-metric--idle{--gpl-metric-color:var(--dsw-alias-state-idle-primary)}
      .gpl-section{margin-top:17px;min-width:0}
      .gpl-section-head{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px}
      .gpl-section-title{display:flex;align-items:center;gap:7px;margin:0;font-size:12.5px;font-weight:650;letter-spacing:-.005em}
      .gpl-section-title .gpl-icon{color:var(--dsw-alias-label-secondary)}
      .gpl-section-note{font-size:11px;line-height:1.55;color:var(--dsw-alias-label-secondary)}
      .gpl-baseline{display:flex;align-items:flex-start;gap:9px;padding:10px 12px;border-radius:10px;border:1px solid var(--dsw-alias-border-l1);background:color-mix(in srgb, var(--dsw-alias-bg-layer-2) 40%, transparent);font-size:12px;line-height:1.55}
      .gpl-baseline-icon{flex:none;margin-top:2px;color:var(--dsw-alias-brand-primary)}
      .gpl-baseline-main{min-width:0}
      .gpl-baseline-main strong{font-weight:650}
      .gpl-baseline-sub{margin-top:2px;font-size:11.5px;color:var(--dsw-alias-label-secondary)}
      .gpl-warning{display:flex;align-items:flex-start;gap:8px;padding:10px 12px;border-radius:10px;border:1px solid color-mix(in srgb, var(--dsw-alias-state-warn-primary) 30%, var(--dsw-alias-border-l1));background:color-mix(in srgb, var(--dsw-alias-state-warn-primary) 9%, transparent);color:var(--dsw-alias-label-primary);font-size:12px;line-height:1.6}
      .gpl-warning .gpl-icon{flex:none;margin-top:2px;color:var(--dsw-alias-state-warn-primary)}
      .gpl-warning--error{border-color:color-mix(in srgb, var(--dsw-alias-state-error-primary) 32%, var(--dsw-alias-border-l1));background:color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, transparent)}
      .gpl-warning--error .gpl-icon{color:var(--dsw-alias-state-error-primary)}
      .gpl-hardware-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px}
      .gpl-hw{display:flex;align-items:flex-start;gap:9px;min-width:0;padding:10px 11px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:color-mix(in srgb, var(--dsw-alias-bg-layer-2) 35%, transparent)}
      .gpl-hw-icon{width:27px;height:27px;flex:none;display:grid;place-items:center;border-radius:8px;color:var(--dsw-alias-brand-primary);background:color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, transparent)}
      .gpl-hw--gpu .gpl-hw-icon{color:var(--dsw-alias-state-success-primary);background:color-mix(in srgb, var(--dsw-alias-state-success-primary) 11%, transparent)}
      .gpl-hw--memory .gpl-hw-icon{color:var(--dsw-alias-state-warn-primary);background:color-mix(in srgb, var(--dsw-alias-state-warn-primary) 11%, transparent)}
      .gpl-hw--display .gpl-hw-icon{color:var(--dsw-alias-brand-primary)}
      .gpl-hw-content{min-width:0;flex:1}
      .gpl-hw-label{margin:0;font-size:10.5px;font-weight:600;line-height:1.4;color:var(--dsw-alias-label-secondary)}
      .gpl-hw-value{margin:2px 0 0;font-size:12px;font-weight:600;line-height:1.5;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere}
      .gpl-hw-sub{margin:2px 0 0;font-size:10.5px;line-height:1.45;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
      .gpl-other-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px 10px;padding:10px 12px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:color-mix(in srgb, var(--dsw-alias-bg-layer-2) 25%, transparent)}
      .gpl-other{display:flex;justify-content:space-between;align-items:baseline;gap:8px;min-width:0;padding:2px 0;font-size:11.5px;line-height:1.55}
      .gpl-other-label{min-width:0;color:var(--dsw-alias-label-secondary)}
      .gpl-other-value{flex:none;font-weight:650;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-primary);white-space:nowrap}
      .gpl-advice{min-width:0;padding:12px 13px 12px 14px;border:1px solid var(--dsw-alias-border-l1);border-left:3px solid var(--gpl-prio-color,var(--dsw-alias-brand-primary));border-radius:11px;background:linear-gradient(90deg, color-mix(in srgb, var(--gpl-prio-color,var(--dsw-alias-brand-primary)) 8%, transparent), transparent 24%), var(--dsw-alias-bg-layer-1)}
      .gpl-advice + .gpl-advice{margin-top:9px}
      .gpl-advice-head{display:flex;align-items:flex-start;justify-content:space-between;gap:9px;flex-wrap:wrap}
      .gpl-advice-title{margin:0;font-size:13px;font-weight:650;line-height:1.45;letter-spacing:-.005em;overflow-wrap:anywhere}
      .gpl-advice-summary{margin:6px 0 0;font-size:12.5px;line-height:1.65;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere}
      .gpl-advice-actions{margin:8px 0 0;padding-left:19px;font-size:12px;line-height:1.7;color:var(--dsw-alias-label-secondary)}
      .gpl-advice-actions li{margin:2px 0;overflow-wrap:anywhere}
      .gpl-advice-actions li::marker{color:var(--dsw-alias-label-secondary);font-weight:600}
      .gpl-advice-caveat{margin-top:9px;padding-top:8px;border-top:1px dashed var(--dsw-alias-border-l1);font-size:11.5px;line-height:1.6;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
      .gpl-advice-details{margin-top:8px}
      .gpl-advice-details summary{cursor:pointer;font-size:11.5px;font-weight:600;color:var(--dsw-alias-brand-primary);width:fit-content;border-radius:5px}
      .gpl-advice-details summary:hover{text-decoration:underline}
      .gpl-pill{display:inline-flex;align-items:center;gap:5px;min-height:21px;padding:1px 8px;border-radius:999px;border:1px solid color-mix(in srgb, var(--gpl-prio-color, var(--dsw-alias-brand-primary)) 26%, transparent);background:color-mix(in srgb, var(--gpl-prio-color, var(--dsw-alias-brand-primary)) 10%, transparent);color:var(--gpl-prio-color, var(--dsw-alias-brand-primary));font-size:10.5px;font-weight:650;line-height:1.5;white-space:nowrap}
      .gpl-prio-high{--gpl-prio-color:var(--dsw-alias-state-error-primary);--gpl-prio:var(--dsw-alias-state-error-primary)}
      .gpl-prio-medium{--gpl-prio-color:var(--dsw-alias-state-warn-primary);--gpl-prio:var(--dsw-alias-state-warn-primary)}
      .gpl-prio-low{--gpl-prio-color:var(--dsw-alias-brand-primary);--gpl-prio:var(--dsw-alias-brand-primary)}
      .gpl-prio-good{--gpl-prio-color:var(--dsw-alias-state-success-primary);--gpl-prio:var(--dsw-alias-state-success-primary)}
      .gpl-st{--gpl-st-color:var(--dsw-alias-label-secondary);display:inline-flex;align-items:center;gap:4px;padding:1px 7px;border-radius:999px;border:1px solid color-mix(in srgb, var(--gpl-st-color) 28%, transparent);background:color-mix(in srgb, var(--gpl-st-color) 9%, transparent);color:var(--gpl-st-color);font-size:10.5px;font-weight:650;line-height:1.55;white-space:nowrap}
      .gpl-st--ok{--gpl-st-color:var(--dsw-alias-state-success-primary)}
      .gpl-st--idle{--gpl-st-color:var(--dsw-alias-state-idle-primary)}
      .gpl-st--warn{--gpl-st-color:var(--dsw-alias-state-warn-primary)}
      .gpl-st--err{--gpl-st-color:var(--dsw-alias-state-error-primary)}
      .gpl-st--brand{--gpl-st-color:var(--dsw-alias-brand-primary)}
      .gpl-advice-footnote{display:flex;align-items:flex-start;gap:7px;margin-top:14px;font-size:11.5px;line-height:1.6;color:var(--dsw-alias-label-secondary)}
      .gpl-advice-footnote .gpl-icon{flex:none;margin-top:2px}
      .gpl-advice-scope{display:flex;align-items:center;gap:8px;margin-top:8px;font-size:11.5px;color:var(--dsw-alias-label-secondary);flex-wrap:wrap}
      .gpl-scope-bar{width:72px;height:4px;border-radius:99px;background:color-mix(in srgb, var(--dsw-alias-border-l2) 70%, transparent);overflow:hidden;flex:none}
      .gpl-scope-fill{display:block;height:100%;border-radius:inherit;background:var(--gpl-prio-color,var(--dsw-alias-brand-primary))}
      .gpl-example-row{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:10px}
      .gpl-example-label{font-size:11px;color:var(--dsw-alias-label-secondary);margin-right:1px}
      .gpl-chipbtn{display:inline-flex;align-items:center;gap:5px;min-height:26px;min-width:0;max-width:100%;padding:0 8px;border-radius:7px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:11px;line-height:1.2;cursor:pointer;transition:border-color .15s ease,background .15s ease}
      .gpl-chipbtn span{min-width:0;overflow-wrap:anywhere;text-align:left}
      .gpl-chipbtn:hover{border-color:color-mix(in srgb, var(--dsw-alias-brand-primary) 35%, var(--dsw-alias-border-l1));background:color-mix(in srgb, var(--dsw-alias-brand-primary) 8%, var(--dsw-alias-bg-layer-1))}
      .gpl-chipbtn .gpl-icon{color:var(--dsw-alias-label-secondary)}
      .gpl-filter-row{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:12px}
      .gpl-filterbtn{display:inline-flex;align-items:center;gap:6px;min-height:29px;padding:0 10px;border-radius:8px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);font:inherit;font-size:11.5px;font-weight:600;cursor:pointer}
      .gpl-filterbtn:hover{color:var(--dsw-alias-label-primary);border-color:var(--dsw-alias-border-l2)}
      .gpl-filterbtn[aria-pressed="true"]{color:var(--dsw-alias-brand-primary);border-color:color-mix(in srgb, var(--dsw-alias-brand-primary) 30%, var(--dsw-alias-border-l1));background:color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, var(--dsw-alias-bg-layer-1))}
      .gpl-filter-count{font-size:10.5px;font-weight:650;opacity:.75;font-variant-numeric:tabular-nums}
      .gpl-badges{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
      .gpl-badge-soft{display:inline-flex;align-items:center;gap:5px;padding:2px 8px;border-radius:7px;border:1px solid var(--dsw-alias-border-l1);background:color-mix(in srgb, var(--dsw-alias-bg-layer-2) 45%, transparent);font-size:11px;color:var(--dsw-alias-label-secondary);line-height:1.5;white-space:nowrap}
      .gpl-badge-soft .gpl-icon{color:var(--dsw-alias-brand-primary)}
      .gpl-trend-card{position:relative;min-width:0;padding:14px 15px 11px;border:1px solid var(--dsw-alias-border-l1);border-radius:13px;background:linear-gradient(180deg,color-mix(in srgb,var(--dsw-alias-bg-layer-2) 32%,transparent),color-mix(in srgb,var(--dsw-alias-bg-layer-2) 16%,transparent));box-shadow:inset 0 1px 0 color-mix(in srgb,var(--dsw-alias-bg-layer-3) 45%,transparent);overflow:hidden}
      .gpl-trend-top{display:flex;align-items:flex-start;justify-content:space-between;gap:9px 14px;flex-wrap:wrap}
      .gpl-trend-heading{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;min-width:0}
      .gpl-trend-title-wrap{display:inline-flex;align-items:center;gap:6px}
      .gpl-trend-title-wrap .gpl-icon{color:var(--dsw-alias-brand-primary)}
      .gpl-trend-title{margin:0;font-size:13px;font-weight:650;letter-spacing:-.01em;color:var(--dsw-alias-label-primary)}
      .gpl-trend-meta{font-size:10.5px;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums;white-space:nowrap}
      .gpl-trend-toolbar{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
      .gpl-trend-presets,.gpl-trend-modes{display:inline-flex;align-items:center;gap:2px;padding:2px;border-radius:9px;border:1px solid var(--dsw-alias-border-l1);background:color-mix(in srgb,var(--dsw-alias-bg-layer-2) 52%,transparent)}
      .gpl-trend-seg{appearance:none;border:0;background:transparent;color:var(--dsw-alias-label-secondary);height:25px;padding:0 9px;border-radius:7px;font:inherit;font-size:11px;font-weight:550;line-height:1;white-space:nowrap;cursor:pointer;transition:background .15s ease,color .15s ease,box-shadow .15s ease}
      .gpl-trend-seg:hover:not(:disabled){color:var(--dsw-alias-label-primary);background:color-mix(in srgb,var(--dsw-alias-bg-layer-3) 38%,transparent)}
      .gpl-trend-seg[aria-pressed="true"]{color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-1);box-shadow:0 1px 2px color-mix(in srgb,var(--dsw-alias-label-primary) 10%,transparent),inset 0 0 0 1px var(--dsw-alias-border-l1);font-weight:650}
      .gpl-trend-seg:disabled{opacity:.42;cursor:not-allowed}
      .gpl-trend-seg:focus-visible{outline:2px solid color-mix(in srgb,var(--dsw-alias-brand-primary) 55%,transparent);outline-offset:1px}
      .gpl-trend-chiprow{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:10px}
      .gpl-trend-rowlabel{flex:none;font-size:10.5px;font-weight:600;color:var(--dsw-alias-label-secondary);letter-spacing:.01em;white-space:nowrap}
      .gpl-trend-chip{appearance:none;display:inline-flex;align-items:center;gap:6px;min-height:27px;padding:0 9px;border-radius:8px;border:1px solid var(--dsw-alias-border-l1);background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:11px;font-weight:550;line-height:1;white-space:nowrap;cursor:pointer;transition:border-color .15s ease,background .15s ease,color .15s ease}
      .gpl-trend-chip:hover{border-color:color-mix(in srgb,var(--gpl-chip-color,var(--dsw-alias-brand-primary)) 42%,var(--dsw-alias-border-l1));color:var(--dsw-alias-label-primary);background:color-mix(in srgb,var(--gpl-chip-color,var(--dsw-alias-brand-primary)) 7%,transparent)}
      .gpl-trend-chip[aria-pressed="true"]{color:var(--dsw-alias-label-primary);font-weight:650;border-color:color-mix(in srgb,var(--gpl-chip-color,var(--dsw-alias-brand-primary)) 48%,var(--dsw-alias-border-l1));background:color-mix(in srgb,var(--gpl-chip-color,var(--dsw-alias-brand-primary)) 11%,var(--dsw-alias-bg-layer-1))}
      .gpl-trend-chip--add{border-style:dashed;color:var(--dsw-alias-label-secondary)}
      .gpl-trend-chip:disabled{opacity:.45;cursor:not-allowed}
      .gpl-trend-chip:focus-visible{outline:2px solid color-mix(in srgb,var(--gpl-chip-color,var(--dsw-alias-brand-primary)) 55%,transparent);outline-offset:1px}
      .gpl-trend-chip-dot{width:7px;height:7px;border-radius:50%;flex:none;background:var(--gpl-chip-color,var(--dsw-alias-brand-primary));box-shadow:0 0 0 2px color-mix(in srgb,var(--gpl-chip-color,var(--dsw-alias-brand-primary)) 16%,transparent)}
      .gpl-trend-chip-val{font-size:10.5px;font-weight:500;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums}
      .gpl-trend-chip-x{font-size:12px;line-height:1;opacity:.55;margin-left:1px}
      .gpl-trend-chip-plus{font-size:12px;line-height:1;opacity:.65}
      .gpl-trend-chip-count{font-size:9.5px;font-weight:600;color:var(--dsw-alias-label-secondary);opacity:.78;font-variant-numeric:tabular-nums}
      .gpl-trend-addhint{font-size:10.5px;line-height:1.5;color:var(--dsw-alias-label-secondary)}
      .gpl-trend-addpanel{display:flex;flex-direction:column;gap:7px;margin-top:8px;padding:9px 10px 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:color-mix(in srgb,var(--dsw-alias-bg-layer-2) 30%,transparent)}
      .gpl-trend-addgroup{display:flex;align-items:flex-start;gap:9px;min-width:0}
      .gpl-trend-addgroup-label{flex:none;width:100px;padding-top:7px;font-size:10px;font-weight:600;letter-spacing:.01em;color:var(--dsw-alias-label-secondary);white-space:nowrap}
      .gpl-trend-addchips{display:flex;align-items:center;gap:5px;flex-wrap:wrap;min-width:0}
      .gpl-trend-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;margin-top:10px}
      .gpl-trend-stat{min-width:0;padding:8px 10px 7px;border:1px solid var(--dsw-alias-border-l1);border-radius:9px;background:color-mix(in srgb,var(--dsw-alias-bg-layer-1) 72%,transparent)}
      .gpl-trend-stat-label{display:block;font-size:10px;line-height:1.4;color:var(--dsw-alias-label-secondary);letter-spacing:.02em}
      .gpl-trend-stat-val{display:block;margin-top:1px;font-size:14px;font-weight:650;line-height:1.35;color:var(--dsw-alias-label-primary);font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
      .gpl-trend-stat-val small{font-size:10.5px;font-weight:550;color:var(--dsw-alias-label-secondary);margin-left:2px}
      .gpl-trend-plot-wrap{position:relative;margin-top:8px;min-width:0;user-select:none}
      .gpl-trend-svg{display:block;width:100%;height:auto;overflow:visible;touch-action:pan-y;cursor:crosshair;font-family:inherit}
      .gpl-trend-svg:focus-visible{outline:2px solid color-mix(in srgb,var(--dsw-alias-state-business-primary) 55%,transparent);outline-offset:3px;border-radius:8px}
      .gpl-trend-svg text{font-family:inherit;font-variant-numeric:tabular-nums;user-select:none}
      .gpl-trend-tooltip{position:absolute;z-index:4;top:10px;box-sizing:border-box;padding:9px 10px 8px;border:1px solid var(--dsw-alias-border-l2);border-radius:10px;background:color-mix(in srgb,var(--dsw-alias-bg-layer-1) 95%,transparent);box-shadow:0 8px 24px color-mix(in srgb,var(--dsw-alias-label-primary) 16%,transparent);pointer-events:none;backdrop-filter:blur(8px)}
      .gpl-trend-tooltip-title{margin:0 0 5px;padding-bottom:5px;border-bottom:1px solid var(--dsw-alias-border-l1);font-size:10.5px;font-weight:650;line-height:1.35;color:var(--dsw-alias-label-primary);font-variant-numeric:tabular-nums}
      .gpl-trend-tooltip-row{display:flex;align-items:baseline;justify-content:space-between;gap:12px;font-size:10.5px;line-height:1.7;color:var(--dsw-alias-label-secondary)}
      .gpl-trend-tooltip-name{display:inline-flex;align-items:center;gap:5px;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .gpl-trend-tooltip-dot{width:6px;height:6px;border-radius:50%;flex:none;background:var(--gpl-chip-color,var(--dsw-alias-brand-primary))}
      .gpl-trend-tooltip-val{flex:none;font-weight:650;color:var(--dsw-alias-label-primary);font-variant-numeric:tabular-nums;white-space:nowrap}
      .gpl-trend-tooltip-pct{font-weight:500;color:var(--dsw-alias-label-secondary);margin-left:3px}
      .gpl-trend-foot{display:flex;align-items:center;justify-content:space-between;gap:5px 12px;flex-wrap:wrap;margin-top:4px;font-size:10.5px;line-height:1.55;color:var(--dsw-alias-label-secondary)}
      .gpl-trend-foot-note{display:inline-flex;align-items:center;gap:5px;min-width:0}
      .gpl-trend-foot-note .gpl-icon{color:var(--dsw-alias-brand-primary)}
      .gpl-trend-sub{margin:0 0 10px;font-size:11px;line-height:1.6;color:var(--dsw-alias-label-secondary)}
      .gpl-trend-empty{display:flex;align-items:center;justify-content:center;min-height:150px;padding:18px;border:1px dashed var(--dsw-alias-border-l2);border-radius:10px;font-size:11.5px;color:var(--dsw-alias-label-secondary);text-align:center}
      .gpl-table-wrap{width:100%;overflow-x:auto;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;scrollbar-width:thin}
      .gpl-table{width:100%;min-width:560px;border-collapse:collapse;font-size:11.5px;line-height:1.5}
      .gpl-table th{padding:8px 10px;text-align:left;font-size:10.5px;font-weight:650;letter-spacing:.02em;color:var(--dsw-alias-label-secondary);background:color-mix(in srgb, var(--dsw-alias-bg-layer-2) 42%, transparent);border-bottom:1px solid var(--dsw-alias-border-l1);white-space:nowrap}
      .gpl-table td{padding:8px 10px;border-bottom:1px solid color-mix(in srgb, var(--dsw-alias-border-l1) 75%, transparent);vertical-align:middle}
      .gpl-table tr:last-child td{border-bottom:0}
      .gpl-table tbody tr:hover td{background:color-mix(in srgb, var(--dsw-alias-bg-layer-2) 30%, transparent)}
      .gpl-table .gpl-num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
      .gpl-table .gpl-process-name{font-weight:600;max-width:230px;overflow-wrap:anywhere}
      .gpl-meter{display:flex;align-items:center;justify-content:flex-end;gap:7px;min-width:88px}
      .gpl-meter-track{width:46px;height:4px;border-radius:99px;background:color-mix(in srgb, var(--dsw-alias-border-l2) 70%, transparent);overflow:hidden;flex:none}
      .gpl-meter-fill{display:block;height:100%;border-radius:inherit;background:var(--dsw-alias-brand-primary)}
      .gpl-meter-fill--warn{background:var(--dsw-alias-state-warn-primary)}
      .gpl-meter-fill--success{background:var(--dsw-alias-state-success-primary)}
      .gpl-meter-val{font-variant-numeric:tabular-nums;white-space:nowrap}
      .gpl-process-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:9px}
      .gpl-segment{display:inline-flex;align-items:center;gap:2px;padding:2px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-layer-1)}
      .gpl-segment-btn{display:inline-flex;align-items:center;min-height:25px;padding:0 8px;border:0;border-radius:6px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:11px;font-weight:600;white-space:nowrap;cursor:pointer}
      .gpl-segment-btn:hover{color:var(--dsw-alias-label-primary)}
      .gpl-segment-btn[aria-pressed="true"]{color:var(--dsw-alias-brand-primary);background:color-mix(in srgb, var(--dsw-alias-brand-primary) 11%, transparent)}
      .gpl-process-note{margin-top:9px;font-size:11px;line-height:1.6;color:var(--dsw-alias-label-secondary)}
      .gpl-process-alert{display:flex;align-items:flex-start;gap:8px;margin-bottom:11px;padding:9px 11px;border-radius:9px;border:1px solid color-mix(in srgb, var(--dsw-alias-state-warn-primary) 26%, var(--dsw-alias-border-l1));background:color-mix(in srgb, var(--dsw-alias-state-warn-primary) 7%, transparent);font-size:11.5px;line-height:1.6}
      .gpl-process-alert .gpl-icon{flex:none;margin-top:2px;color:var(--dsw-alias-state-warn-primary)}
      .gpl-process-alert strong{font-weight:650}
      .gpl-role{display:inline-flex;align-items:center;padding:1px 6px;border-radius:5px;font-size:10px;font-weight:600;line-height:1.5;white-space:nowrap;border:1px solid var(--dsw-alias-border-l1);color:var(--dsw-alias-label-secondary);background:color-mix(in srgb, var(--dsw-alias-bg-layer-2) 50%, transparent)}
      .gpl-role--game{color:var(--dsw-alias-brand-primary);border-color:color-mix(in srgb, var(--dsw-alias-brand-primary) 25%, transparent);background:color-mix(in srgb, var(--dsw-alias-brand-primary) 9%, transparent)}
      .gpl-role--app{color:var(--dsw-alias-state-warn-primary);border-color:color-mix(in srgb, var(--dsw-alias-state-warn-primary) 25%, transparent);background:color-mix(in srgb, var(--dsw-alias-state-warn-primary) 8%, transparent)}
      .gpl-form-row{display:flex;align-items:stretch;gap:8px;flex-wrap:wrap;margin-top:11px}
      .gpl-form-row .gpl-input{flex:1 1 260px;width:auto;min-height:36px;font-size:12.5px;font-family:ui-monospace,"Cascadia Mono",Consolas,monospace}
      .gpl-form-actions{display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin-top:9px}
      .gpl-form-message{display:flex;align-items:flex-start;gap:7px;margin-top:9px;font-size:12px;line-height:1.55;overflow-wrap:anywhere}
      .gpl-form-message--ok{color:var(--dsw-alias-state-success-primary)}
      .gpl-form-message--err{color:var(--dsw-alias-state-error-primary)}
      .gpl-form-message .gpl-icon{flex:none;margin-top:2px}
      .gpl-field-label{display:block;font-size:11.5px;font-weight:650;color:var(--dsw-alias-label-primary)}
      .gpl-field-help{margin:5px 0 0;font-size:11.5px;line-height:1.6;color:var(--dsw-alias-label-secondary)}
      .gpl-effective-path{display:flex;align-items:flex-start;gap:8px;margin-top:10px;padding:9px 10px;border-radius:9px;border:1px solid var(--dsw-alias-border-l1);background:color-mix(in srgb, var(--dsw-alias-bg-layer-2) 40%, transparent);font-size:11.5px;line-height:1.55}
      .gpl-effective-path .gpl-icon{flex:none;margin-top:2px;color:var(--dsw-alias-brand-primary)}
      .gpl-effective-path strong{display:block;margin-bottom:1px;font-size:10.5px;font-weight:650;color:var(--dsw-alias-label-secondary)}
      .gpl-effective-path code{font-family:ui-monospace,"Cascadia Mono",Consolas,monospace;font-size:11px;overflow-wrap:anywhere;color:var(--dsw-alias-label-primary)}
      .gpl-settings-grid{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:13px;align-items:stretch}
      .gpl-card{min-width:0;padding:15px 16px;border:1px solid var(--dsw-alias-border-l1);border-radius:13px;background:var(--dsw-alias-bg-layer-1)}
      .gpl-card-title{display:flex;align-items:center;gap:7px;margin:0 0 8px;font-size:13px;font-weight:650}
      .gpl-card-title .gpl-icon{color:var(--dsw-alias-brand-primary)}
      .gpl-note-list{display:flex;flex-direction:column;gap:9px;margin:0;padding:0;list-style:none}
      .gpl-note-item{display:flex;align-items:flex-start;gap:8px;font-size:11.5px;line-height:1.65;color:var(--dsw-alias-label-secondary)}
      .gpl-note-item .gpl-icon{flex:none;margin-top:2px;color:var(--dsw-alias-state-success-primary)}
      .gpl-source-card{margin-top:13px}
      .gpl-source-file{display:flex;flex-direction:column;gap:1px;min-width:170px}
      .gpl-source-file code{font-family:ui-monospace,"Cascadia Mono",Consolas,monospace;font-size:11px;line-height:1.5;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere}
      .gpl-source-file small{font-size:10.5px;line-height:1.45;color:var(--dsw-alias-label-secondary);white-space:nowrap}
      .gpl-source-note{min-width:165px;max-width:360px;font-size:11.5px;line-height:1.55;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
      .gpl-source-summary{margin:0 0 10px;font-size:11.5px;line-height:1.65;color:var(--dsw-alias-label-secondary)}
      .gpl-scan-foot{display:flex;justify-content:space-between;align-items:center;gap:9px;flex-wrap:wrap;margin-top:10px;font-size:11px;line-height:1.55;color:var(--dsw-alias-label-secondary)}
      .gpl-scan-foot code{font-family:ui-monospace,"Cascadia Mono",Consolas,monospace;font-size:10.5px;overflow-wrap:anywhere}
      .gpl-diag{margin-top:10px;padding:9px 11px;border:1px solid var(--dsw-alias-border-l1);border-radius:9px;font-size:11.5px;line-height:1.6;color:var(--dsw-alias-label-secondary)}
      .gpl-diag strong{display:block;margin-bottom:3px;color:var(--dsw-alias-label-primary);font-weight:650}
      .gpl-diag ul{margin:0;padding-left:17px}
      .gpl-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:9px;min-height:310px;padding:34px 22px;text-align:center}
      .gpl-empty-icon{width:48px;height:48px;display:grid;place-items:center;border-radius:15px;border:1px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 22%, var(--dsw-alias-border-l1));background:color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, transparent);color:var(--dsw-alias-brand-primary)}
      .gpl-empty-icon--warn{color:var(--dsw-alias-state-warn-primary);border-color:color-mix(in srgb, var(--dsw-alias-state-warn-primary) 24%, var(--dsw-alias-border-l1));background:color-mix(in srgb, var(--dsw-alias-state-warn-primary) 9%, transparent)}
      .gpl-empty-icon--ok{color:var(--dsw-alias-state-success-primary);border-color:color-mix(in srgb, var(--dsw-alias-state-success-primary) 24%, var(--dsw-alias-border-l1));background:color-mix(in srgb, var(--dsw-alias-state-success-primary) 9%, transparent)}
      .gpl-empty h2,.gpl-empty h3{margin:2px 0 0;font-size:15px;font-weight:650;line-height:1.45;letter-spacing:-.01em;color:var(--dsw-alias-label-primary)}
      .gpl-empty p{max-width:520px;margin:0;font-size:12px;line-height:1.7;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
      .gpl-empty-actions{display:flex;align-items:center;justify-content:center;gap:7px;flex-wrap:wrap;margin-top:5px}
      .gpl-empty--inline{min-height:150px;padding:22px 16px}
      .gpl-empty--inline .gpl-empty-icon{width:38px;height:38px;border-radius:11px}
      .gpl-empty--inline h3{font-size:13px}
      .gpl-loading-block{display:flex;align-items:center;justify-content:center;gap:9px;min-height:220px;padding:24px;color:var(--dsw-alias-label-secondary);font-size:12.5px;text-align:center}
      .gpl-loading-block--tall{min-height:390px}
      .gpl-alert-panel{margin-bottom:13px;display:flex;align-items:flex-start;justify-content:space-between;gap:10px;flex-wrap:wrap}
      .gpl-alert-panel .gpl-warning{flex:1 1 280px}
      .gpl-footer{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-top:16px;padding:0 2px;font-size:10.5px;line-height:1.55;color:var(--dsw-alias-label-secondary)}
      .gpl-footer-main{display:inline-flex;align-items:center;gap:5px}
      .gpl-footer .gpl-icon{color:var(--dsw-alias-state-success-primary)}
      .gpl-mono{font-family:ui-monospace,"Cascadia Mono",Consolas,monospace}
      .gpl-sr{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
      .gpl-icon{display:inline-block;flex:none;vertical-align:middle}
      .gpl-panel-inner{display:flex;flex-direction:column;gap:0}
      @media (max-width:1120px){.gpl-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.gpl-metric-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.gpl-hardware-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.gpl-other-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}
      @media (max-width:900px){.gpl-workspace{grid-template-columns:minmax(0,1fr)}.gpl-session-list{max-height:285px}.gpl-settings-grid{grid-template-columns:minmax(0,1fr)}}
      @media (max-width:620px){.gpl-wrap{padding-left:11px;padding-right:11px;padding-bottom:22px}.gpl-mark{width:40px;height:40px;border-radius:12px}.gpl-header{gap:10px;margin-bottom:12px}.gpl-header-actions{width:100%;justify-content:flex-start}.gpl-pathchip{flex:1 1 180px;max-width:100%}.gpl-tabs{display:flex;width:100%}.gpl-tab{flex:1;justify-content:center;padding:0 8px;font-size:12px}.gpl-kpis{gap:8px;margin-bottom:11px}.gpl-kpi{padding:11px 11px 10px}.gpl-kpi-value{font-size:22px}.gpl-kpi-label{font-size:10.5px}.gpl-kpi-sub{font-size:10.5px}.gpl-detail-head{padding:13px 13px 10px;flex-wrap:wrap}.gpl-detail-head-right{flex-direction:row;align-items:center;flex-wrap:wrap}.gpl-subtabs{padding:0 7px}.gpl-detail-body{padding:12px 12px 15px}.gpl-hardware-grid{grid-template-columns:minmax(0,1fr)}.gpl-other-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.gpl-card{padding:13px}.gpl-metric{padding:10px}.gpl-metric-value{font-size:21px}.gpl-advice{padding:11px}.gpl-session-list{max-height:260px}.gpl-segment-btn{padding:0 7px}.gpl-trend-card{padding:12px 11px 10px}.gpl-trend-top{flex-direction:column;align-items:stretch}.gpl-trend-toolbar{justify-content:space-between}.gpl-trend-meta{white-space:normal}.gpl-trend-stats{grid-template-columns:repeat(2,minmax(0,1fr))}.gpl-trend-seg{padding:0 7px}.gpl-trend-addgroup{flex-direction:column;gap:4px}.gpl-trend-addgroup-label{width:auto;padding-top:0}}
      @container gpl (max-width:1120px){.gpl-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.gpl-metric-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.gpl-hardware-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.gpl-other-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}
      @container gpl (max-width:900px){.gpl-workspace{grid-template-columns:minmax(0,1fr)}.gpl-session-list{max-height:285px}.gpl-settings-grid{grid-template-columns:minmax(0,1fr)}}
      @container gpl (max-width:620px){.gpl-wrap{padding-left:11px;padding-right:11px;padding-bottom:22px}.gpl-mark{width:40px;height:40px;border-radius:12px}.gpl-header{gap:10px;margin-bottom:12px}.gpl-header-actions{width:100%;justify-content:flex-start}.gpl-pathchip{flex:1 1 180px;max-width:100%}.gpl-tabs{display:flex;width:100%}.gpl-tab{flex:1;justify-content:center;padding:0 8px;font-size:12px}.gpl-kpis{gap:8px;margin-bottom:11px}.gpl-kpi{padding:11px 11px 10px}.gpl-kpi-value{font-size:22px}.gpl-kpi-label{font-size:10.5px}.gpl-kpi-sub{font-size:10.5px}.gpl-detail-head{padding:13px 13px 10px;flex-wrap:wrap}.gpl-detail-head-right{flex-direction:row;align-items:center;flex-wrap:wrap}.gpl-subtabs{padding:0 7px}.gpl-detail-body{padding:12px 12px 15px}.gpl-hardware-grid{grid-template-columns:minmax(0,1fr)}.gpl-other-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.gpl-card{padding:13px}.gpl-metric{padding:10px}.gpl-metric-value{font-size:21px}.gpl-advice{padding:11px}.gpl-session-list{max-height:260px}.gpl-segment-btn{padding:0 7px}.gpl-trend-card{padding:12px 11px 10px}.gpl-trend-top{flex-direction:column;align-items:stretch}.gpl-trend-toolbar{justify-content:space-between}.gpl-trend-meta{white-space:normal}.gpl-trend-stats{grid-template-columns:repeat(2,minmax(0,1fr))}.gpl-trend-seg{padding:0 7px}.gpl-trend-addgroup{flex-direction:column;gap:4px}.gpl-trend-addgroup-label{width:auto;padding-top:0}}
      @media (prefers-reduced-motion:reduce){.gpl-shell *,.gpl-shell *::before,.gpl-shell *::after{animation-duration:.001ms !important;animation-iteration-count:1 !important;transition-duration:.001ms !important}}
    `

    const ICON_PATHS = {
      pulse: [['path', { d: 'M2 12h4l2.5-7 4.5 14 2.5-7H22' }]],
      refresh: [['path', { d: 'M20 11a8 8 0 0 0-14.9-3M4 4v4h4M4 13a8 8 0 0 0 14.9 3M20 20v-4h-4' }]],
      folder: [['path', { d: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z' }]],
      search: [['circle', { cx: 11, cy: 11, r: 7 }], ['path', { d: 'm16.5 16.5 4.5 4.5' }]],
      spark: [['path', { d: 'm12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7ZM19 16l.7 2.3L22 19l-2.3.7L19 22l-.7-2.3L16 19l2.3-.7Z' }]],
      cpu: [['rect', { x: 6, y: 6, width: 12, height: 12, rx: 2 }], ['rect', { x: 9.5, y: 9.5, width: 5, height: 5, rx: 0.6 }], ['path', { d: 'M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4' }]],
      gpu: [['rect', { x: 2, y: 6, width: 20, height: 12, rx: 2 }], ['circle', { cx: 8.5, cy: 12, r: 2.5 }], ['path', { d: 'M13 10h5M13 14h3M6 18v2M10 18v2M14 18v2M18 18v2' }]],
      thermo: [['path', { d: 'M14 14.8V5a2 2 0 0 0-4 0v9.8a4 4 0 1 0 4 0Z' }], ['path', { d: 'M12 9v7' }]],
      memory: [['rect', { x: 6, y: 7, width: 12, height: 10, rx: 1.5 }], ['path', { d: 'M9 3v4M15 3v4M9 17v4M15 17v4M9 11h6M9 14h4' }]],
      clock: [['circle', { cx: 12, cy: 12, r: 9 }], ['path', { d: 'M12 7v5l3 2' }]],
      shield: [['path', { d: 'M12 3 4.5 6v5.5c0 4.5 3.1 7.6 7.5 9.5 4.4-1.9 7.5-5 7.5-9.5V6Z' }], ['path', { d: 'm8.7 12.2 2.3 2.3 4.5-5' }]],
      database: [['ellipse', { cx: 12, cy: 5.5, rx: 7.5, ry: 3 }], ['path', { d: 'M4.5 5.5v6c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3v-6M4.5 11.5v6c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3v-6' }]],
      check: [['path', { d: 'm5 12.5 5 5L19 6.5' }]],
      chevron: [['path', { d: 'm9 6 6 6-6 6' }]],
      arrow: [['path', { d: 'M5 12h14M13 6l6 6-6 6' }]],
      alert: [['path', { d: 'M12 3.5 22 20.5H2Z' }], ['path', { d: 'M12 9.5v4.5' }], ['circle', { cx: 12, cy: 17.1, r: 1, fill: 'currentColor', stroke: 'none' }]],
      target: [['circle', { cx: 12, cy: 12, r: 8 }], ['circle', { cx: 12, cy: 12, r: 4 }], ['circle', { cx: 12, cy: 12, r: 1, fill: 'currentColor', stroke: 'none' }]],
      chart: [['path', { d: 'M4 20V10M10 20V4M16 20v-7M22 20H2' }]],
      display: [['rect', { x: 3, y: 4, width: 18, height: 12, rx: 2 }], ['path', { d: 'M8 20h8M12 16v4' }]],
      desktop: [['rect', { x: 3, y: 4, width: 18, height: 12, rx: 2 }], ['path', { d: 'M8 20h8M12 16v4' }]],
      list: [['path', { d: 'M8 6h13M8 12h13M8 18h13' }], ['circle', { cx: 3.5, cy: 6, r: 1, fill: 'currentColor', stroke: 'none' }], ['circle', { cx: 3.5, cy: 12, r: 1, fill: 'currentColor', stroke: 'none' }], ['circle', { cx: 3.5, cy: 18, r: 1, fill: 'currentColor', stroke: 'none' }]],
      info: [['circle', { cx: 12, cy: 12, r: 9 }], ['path', { d: 'M12 11v6' }], ['circle', { cx: 12, cy: 7.5, r: 1, fill: 'currentColor', stroke: 'none' }]],
    }

    function Icon({ name, size = 16, strokeWidth = 1.75, className = '' }) {
      const shapes = ICON_PATHS[name] || ICON_PATHS.info
      return h('svg', {
        className: `gpl-icon ${className}`.trim(), width: size, height: size, viewBox: '0 0 24 24', fill: 'none',
        stroke: 'currentColor', strokeWidth, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: false,
      }, shapes.map(([tag, props], index) => h(tag, { key: index, ...props })))
    }

    function BrandMark({ size = 40 }) {
      return h('svg', { width: size, height: size, viewBox: '0 0 36 36', fill: 'none', 'aria-hidden': true, focusable: false },
        h('path', { d: 'M29.2 22.1A12.8 12.8 0 1 1 23.2 6.7', stroke: 'var(--dsw-alias-brand-primary)', strokeWidth: 2.5, strokeLinecap: 'round' }),
        h('path', { d: 'M7.2 18.2h5.9l2.8-6.9 4.1 12.7 2.8-5.8h5.8', stroke: 'var(--dsw-alias-state-success-primary)', strokeWidth: 2.4, strokeLinecap: 'round', strokeLinejoin: 'round' }),
        h('circle', { cx: 29.2, cy: 22.1, r: 1.6, fill: 'var(--dsw-alias-brand-primary)' }))
    }

    function Spinner({ large = false }) {
      return h('span', { className: `gpl-spin${large ? ' gpl-spin--lg' : ''}`, 'aria-hidden': true })
    }

    function KeyValue({ label, value }) {
      return h('div', { className: 'gpl-other' }, h('span', { className: 'gpl-other-label' }, label), h('span', { className: 'gpl-other-value' }, value))
    }

    // Data and formatting helpers shared by the components below.
    const numberLocales = { zh: 'zh-CN', en: 'en-US' }
    function fmt(value, digits = 0, lang = 'zh') {
      if (value === null || value === undefined || !Number.isFinite(Number(value))) return '—'
      return Number(value).toLocaleString(numberLocales[lang] || 'en-US', { maximumFractionDigits: digits, minimumFractionDigits: 0 })
    }
    function fmtBytes(bytes) {
      if (!Number.isFinite(Number(bytes)) || Number(bytes) <= 0) return '—'
      if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(1)} GB`
      if (bytes >= 1024 ** 2) return `${(bytes / 1024 ** 2).toFixed(1)} MB`
      if (bytes >= 1024) return `${(bytes / 1024).toFixed(0)} KB`
      return `${bytes} B`
    }
    function interpolate(template, vars) {
      return String(template).replace(/\{(\w+)\}/g, (whole, key) => (vars && Object.prototype.hasOwnProperty.call(vars, key) ? String(vars[key]) : whole))
    }
    function clockText(unixSeconds) {
      if (!unixSeconds) return '—'
      const date = new Date(unixSeconds * 1000)
      return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
    }
    function dateText(unixSeconds, lang, short = false) {
      if (!unixSeconds) return '—'
      const date = new Date(unixSeconds * 1000)
      const y = date.getFullYear()
      const m = String(date.getMonth() + 1).padStart(2, '0')
      const d = String(date.getDate()).padStart(2, '0')
      const time = clockText(unixSeconds)
      if (short) return lang === 'zh' ? `${m}/${d} ${time}` : `${m}/${d} ${time}`
      return lang === 'zh' ? `${y}/${m}/${d} ${time}` : `${d}/${m}/${y} ${time}`
    }
    function formatDuration(seconds, t, short = false) {
      const total = Number(seconds)
      if (!Number.isFinite(total) || total <= 0) return '—'
      const value = Math.round(total)
      const h = Math.floor(value / 3600)
      const m = Math.floor((value % 3600) / 60)
      const s = value % 60
      if (short) {
        if (h > 0) return t('durShortH', { h, m })
        if (m > 0) return t('durShortM', { m })
        return t('durShortS', { s })
      }
      if (h > 0) return t('durHoursMin', { h, m })
      if (m > 0) return t('durMinSec', { m, s })
      return t('durSec', { s })
    }
    function resolutionText(value) {
      return String(value || '').replace('*', '×')
    }
    function translated(t, key, vars) {
      const value = vars === undefined ? t(key) : t(key, vars)
      return typeof value === 'string' ? value : key
    }
    function PrioPill({ priority, t }) {
      const key = priority === 'high' ? 'priorityHigh' : priority === 'medium' ? 'priorityMedium' : priority === 'low' ? 'priorityLow' : 'priorityGood'
      return h('span', { className: `gpl-pill gpl-prio-${priority || 'good'}` }, h('span', { className: 'gpl-prio-dot', style: { background: 'var(--gpl-prio-color)' } }), t(key))
    }
    function statusTone(status) {
      if (status === 'ok') return 'ok'
      if (status === 'duplicate') return 'brand'
      if (status === 'partial' || status === 'incompatible') return 'warn'
      if (status === 'corrupt' || status === 'unreadable') return 'err'
      return 'idle'
    }
    function StatusPill({ status, t }) {
      const key = status === 'ok' ? 'statusOk' : status === 'partial' ? 'statusPartial' : status === 'duplicate' ? 'statusDuplicate'
        : status === 'empty' ? 'statusEmpty' : status === 'incompatible' ? 'statusIncompatible' : status === 'ignored' ? 'statusIgnored'
          : status === 'corrupt' ? 'statusCorrupt' : status === 'unreadable' ? 'statusUnreadable' : 'statusEmpty'
      return h('span', { className: `gpl-st gpl-st--${statusTone(status)}` }, t(key))
    }
    function errorKey(error) {
      const code = error && error.code
      if (code === 'NETWORK' || code === 'BACKEND_UNAVAILABLE') return 'errNetwork'
      if (code === 'PATH_NOT_FOUND') return 'errPathNotFound'
      if (code === 'PATH_NOT_DIRECTORY') return 'errPathNotDirectory'
      if (code === 'CONFIG_UNAVAILABLE') return 'errConfigUnavailable'
      if (code === 'CONFIG_WRITE_FAILED') return 'errConfigWrite'
      if (code === 'RECORD_NOT_FOUND') return 'errRecordNotFound'
      if (code === 'INVALID_BODY' || code === 'BAD_REQUEST' || code === 'INVALID_JSON' || code === 'INVALID_DATE' || code === 'INVALID_DATE_RANGE') return 'errBadRequest'
      return 'errGeneric'
    }
    function aiErrorKey(error) {
      const code = error && error.code
      if (code === 'AI_SESSION_SERVICE') return 'aiErrSessionService'
      if (code === 'AI_NO_SESSION') return 'aiErrNoSession'
      if (code === 'AI_CREATE_FAILED') return 'aiErrCreateFailed'
      if (code === 'AI_SEND_REJECTED') return 'aiErrPromptRejected'
      if (code === 'AI_SEND_FAILED') return 'aiErrSendFailed'
      if (code === 'AI_TIMEOUT' || code === 'AI_SESSION_LIST_TIMEOUT') return 'aiErrTimeout'
      if (code === 'AI_SESSION_LIST_PENDING') return 'aiErrSessionListPending'
      if (code === 'NO_DATA' || code === 'RECORD_NOT_FOUND') return 'aiErrNoData'
      if (code === 'NETWORK' || code === 'BACKEND_UNAVAILABLE') return 'errNetwork'
      return 'aiErrGeneric'
    }
    function sleep(ms) { return new Promise(resolve => setTimeout(resolve, ms)) }
    async function apiGet(path, lang, signal) {
      let response
      try {
        response = await fetch(`${API}${path}`, { method: 'GET', credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' }, signal })
      } catch (error) {
        if (error && error.name === 'AbortError') throw error
        const err = new Error('Plugin backend unavailable'); err.code = 'NETWORK'; throw err
      }
      let body = null
      try { body = await response.json() } catch { /* non-JSON response */ }
      if (!body || typeof body !== 'object') {
        const err = new Error(`Unexpected response (${response.status})`); err.code = 'BACKEND_UNAVAILABLE'; err.status = response.status; throw err
      }
      if (!response.ok || body.ok === false) {
        const err = new Error(body?.error?.message || `Request failed (${response.status})`)
        err.code = body?.error?.code || `HTTP_${response.status}`; err.status = response.status; throw err
      }
      return body
    }
    async function apiPost(path, payload) {
      let response
      try {
        response = await fetch(`${API}${path}`, { method: 'POST', credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json', 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      } catch {
        const err = new Error('Plugin backend unavailable'); err.code = 'NETWORK'; throw err
      }
      let body = null
      try { body = await response.json() } catch { /* non-JSON response */ }
      if (!body || typeof body !== 'object') {
        const err = new Error(`Unexpected response (${response.status})`); err.code = 'BACKEND_UNAVAILABLE'; err.status = response.status; throw err
      }
      if (!response.ok || body.ok === false) {
        const err = new Error(body?.error?.message || `Request failed (${response.status})`)
        err.code = body?.error?.code || `HTTP_${response.status}`; err.status = response.status; throw err
      }
      return body
    }
    function sourceNote(source, t) {
      if (source.status === 'ignored') return t('msgIgnored')
      if (source.status === 'incompatible') return t('msgIncompatibleSchema', { columns: (source.missingColumns || []).join(', ') || '—' })
      if (source.status === 'duplicate' || source.messageKey === 'duplicateBackup') return t('msgDuplicateBackup', { count: source.duplicates })
      if (source.status === 'partial') return source.invalidRows > 0 ? t('msgInvalidRows', { count: source.invalidRows }) : t('msgPartialRead')
      if (source.status === 'corrupt') return t('msgCorrupt')
      if (source.status === 'unreadable') return t('msgUnreadable')
      if (source.status === 'empty') return t('msgNoRecords')
      if (source.status === 'ok') return t('msgOk')
      return source.detail || '—'
    }
    function hardwareItems(hardware, t) {
      const h = hardware
      if (!h) return []
      const hw = h
      const cpuSub = [hw.cpu?.cores && hw.cpu?.threads ? t('hwCores', { cores: hw.cpu.cores, threads: hw.cpu.threads }) : '', hw.cpu?.socket || ''].filter(Boolean).join(' · ')
      const gpuSub = [hw.gpu?.vramMb ? t('hwVram', { gb: Math.round(hw.gpu.vramMb / 1024) }) : '', hw.gpu?.driverName || ''].filter(Boolean).join(' · ')
      const memSub = [hw.memory?.totalGb ? `${hw.memory.totalGb} GB` : '', hw.memory?.speedLabel || '', hw.memory?.channels ? `${hw.memory.channels}×` : ''].filter(Boolean).join(' · ')
      const monitor = hw.monitor || {}
      return [
        { key: 'cpu', icon: 'cpu', tone: 'cpu', label: t('hwCpu'), value: hw.cpu?.name || t('hwUnknown'), sub: cpuSub },
        { key: 'gpu', icon: 'gpu', tone: 'gpu', label: t('hwGpu'), value: hw.gpu?.name || t('hwUnknown'), sub: gpuSub },
        { key: 'memory', icon: 'memory', tone: 'memory', label: t('hwMemory'), value: memSub || t('hwUnknown'), sub: hw.memory?.timing ? `CL ${hw.memory.timing}` : '' },
        { key: 'mobo', icon: 'cpu', tone: 'cpu', label: t('hwMobo'), value: hw.motherboard?.name || t('hwUnknown'), sub: [hw.motherboard?.chipset, hw.motherboard?.biosVersion ? `BIOS ${hw.motherboard.biosVersion}` : ''].filter(Boolean).join(' · ') },
        { key: 'display', icon: 'display', tone: 'display', label: t('hwDisplay'), value: [resolutionText(monitor.resolution), monitor.refreshHz ? t('hwRefresh', { hz: monitor.refreshHz }) : ''].filter(Boolean).join(' · ') || t('hwUnknown'), sub: [monitor.name, monitor.vrrRange].filter(Boolean).join(' · ') },
        { key: 'os', icon: 'desktop', tone: 'cpu', label: t('hwOs'), value: hw.os?.name || t('hwUnknown'), sub: hw.capturedAt || '' },
      ]
    }

    function AdviceCard({ card, t, lang, collapsible = false, defaultOpen = false, showScope = false, onViewRecord = null, simplified = false }) {
      const [open, setOpen] = useState(defaultOpen)
      const percent = Math.max(3, Math.min(100, Number(card.affectedRatio || 0)))
      const bodyVisible = !collapsible || open
      return h('article', { className: `gpl-advice gpl-prio-${card.priority}` },
        h('div', { className: 'gpl-advice-head' },
          h('h4', { className: 'gpl-advice-title' }, card.title),
          h(PrioPill, { priority: card.priority, t })),
        h('p', { className: 'gpl-advice-summary' }, card.summary),
        showScope ? h(React.Fragment, null,
          h('div', { className: 'gpl-advice-scope' },
            h('span', { className: 'gpl-prio-dot gpl-prio-' + card.priority, style: { background: 'var(--gpl-prio-color)' } }),
            h('span', null, t('affectedSessions', { count: card.affectedCount, percent: card.affectedRatio ?? 0 })),
            h('span', { className: 'gpl-scope-bar', 'aria-hidden': true }, h('i', { className: 'gpl-scope-fill', style: { width: percent + '%' } })))) : null,
        simplified ? null : (collapsible && !open
          ? h('button', { type: 'button', className: 'gpl-btn gpl-btn--link gpl-btn--tiny', style: { marginTop: '6px' }, 'aria-expanded': false, onClick: () => setOpen(true) }, t('adviceMoreReasons'), h(Icon, { name: 'chevron', size: 13 }))
          : null),
        bodyVisible && !simplified ? h(React.Fragment, null,
          card.actions && card.actions.length ? h('ol', { className: 'gpl-advice-actions' }, card.actions.map((action, index) => h('li', { key: index }, action))) : null,
          card.caveat ? h('div', { className: 'gpl-advice-caveat' }, h('strong', null, t('adviceCaveat')), ' · ', card.caveat) : null,
          collapsible ? h('button', { type: 'button', className: 'gpl-btn gpl-btn--link gpl-btn--tiny', style: { marginTop: '7px' }, 'aria-expanded': true, onClick: () => setOpen(false) }, t('adviceCollapse'), ' ↑') : null) : null,
        !simplified && onViewRecord && card.examples && card.examples.length ? h('div', { className: 'gpl-example-row' },
          h('span', { className: 'gpl-example-label' }, t('exampleSessions')),
          card.examples.slice(0, 4).map(example => h('button', {
            key: example.recordId, type: 'button', className: 'gpl-chipbtn', title: t('viewRecord'),
            onClick: () => onViewRecord(example.recordId, card),
          }, h('span', null, `${example.game || t('unknownGame')} · ${dateText(example.startTime, lang, true)}`), h(Icon, { name: 'chevron', size: 12 })))) : null)
    }

    function HardwareStrip({ hardware, t }) {
      const items = hardwareItems(hardware, t)
      if (!items.length) return null
      return h('div', { className: 'gpl-hardware-grid' }, items.map(item => h('div', { key: item.key, className: `gpl-hw gpl-hw--${item.tone}` },
        h('div', { className: 'gpl-hw-icon' }, h(Icon, { name: item.icon, size: 15 })),
        h('div', { className: 'gpl-hw-content' },
          h('p', { className: 'gpl-hw-label' }, item.label),
          h('p', { className: 'gpl-hw-value' }, item.value),
          item.sub ? h('p', { className: 'gpl-hw-sub' }, item.sub) : null))))
    }

    function EmptyBlock({ icon = 'info', title, text, tone = '', inline = false, children }) {
      return h('div', { className: `gpl-empty${inline ? ' gpl-empty--inline' : ''}` },
        h('div', { className: `gpl-empty-icon${tone ? ' gpl-empty-icon--' + tone : ''}` }, h(Icon, { name: icon, size: inline ? 19 : 24 })),
        h(inline ? 'h3' : 'h2', null, title),
        text ? h('p', null, text) : null,
        children ? h('div', { className: 'gpl-empty-actions' }, children) : null)
    }

    function MetricCard({ icon, label, value, unit, variant = 'brand', compact = false, subLines = [] }) {
      return h('div', { className: `gpl-metric gpl-metric--${variant}${compact ? ' gpl-metric--compact' : ''}` },
        h('div', { className: 'gpl-metric-top' }, h(Icon, { name: icon, size: 14 }), h('span', null, label)),
        h('div', { className: 'gpl-metric-value' }, h('span', null, value), unit ? h('span', { className: 'gpl-metric-unit' }, unit) : null),
        subLines.filter(Boolean).length ? h('div', { className: 'gpl-metric-sub' }, subLines.filter(Boolean).map((line, index) => h('span', { key: index, className: 'gpl-metric-sub-line' }, line))) : null)
    }

    const TREND_TONES = {
      brand: 'var(--dsw-alias-state-business-primary)',
      success: 'var(--dsw-alias-state-success-primary)',
      warn: 'var(--dsw-alias-state-warn-primary)',
      error: 'var(--dsw-alias-state-error-primary)',
      idle: 'var(--dsw-alias-state-idle-primary)',
      teal: 'color-mix(in srgb, var(--dsw-alias-state-business-primary) 50%, var(--dsw-alias-state-success-primary))',
      violet: 'var(--dsw-alias-state-done-primary)',
    }
    const TREND_METRICS = [
      { key: 'fps', labelKey: 'seriesAvgFps', unit: 'FPS', digits: 0, tone: 'success', zeroBased: true, group: 'fps' },
      { key: 'low1', labelKey: 'seriesLow1', unit: 'FPS', digits: 0, tone: 'brand', zeroBased: true, group: 'fps' },
      { key: 'low01', labelKey: 'seriesLow01', unit: 'FPS', digits: 0, tone: 'warn', zeroBased: true, group: 'fps' },
      { key: 'frameTimeGame', labelKey: 'seriesFrameTimeGame', unit: 'ms', digits: 1, tone: 'teal', zeroBased: true, group: 'fps' },
      { key: 'frameTime', labelKey: 'seriesFrameTime', unit: 'ms', digits: 1, tone: 'violet', zeroBased: true, group: 'fps' },
      { key: 'cpuLoad', labelKey: 'seriesCpuLoad', unit: '%', digits: 1, tone: 'brand', zeroBased: true, percent: true, group: 'load' },
      { key: 'gpuLoad', labelKey: 'seriesGpuLoad', unit: '%', digits: 1, tone: 'success', zeroBased: true, percent: true, group: 'load' },
      { key: 'gpuLoadD3d', labelKey: 'seriesGpuLoadD3d', unit: '%', digits: 1, tone: 'warn', zeroBased: true, percent: true, group: 'load' },
      { key: 'vramLoad', labelKey: 'seriesVramLoad', unit: '%', digits: 1, tone: 'teal', zeroBased: true, percent: true, group: 'load' },
      { key: 'ramLoad', labelKey: 'seriesRamLoad', unit: '%', digits: 1, tone: 'violet', zeroBased: true, percent: true, group: 'load' },
      { key: 'cpuTemp', labelKey: 'seriesCpuTemp', unit: '°C', digits: 0, tone: 'brand', zeroBased: false, group: 'temp' },
      { key: 'gpuTemp', labelKey: 'seriesGpuTemp', unit: '°C', digits: 0, tone: 'success', zeroBased: false, group: 'temp' },
      { key: 'cpuClock', labelKey: 'seriesCpuClock', unit: 'MHz', digits: 0, tone: 'brand', zeroBased: true, group: 'freq' },
      { key: 'gpuClock', labelKey: 'seriesGpuClock', unit: 'MHz', digits: 0, tone: 'success', zeroBased: true, group: 'freq' },
      { key: 'cpuPower', labelKey: 'seriesCpuPower', unit: 'W', digits: 1, tone: 'warn', zeroBased: true, group: 'freq' },
      { key: 'gpuPower', labelKey: 'seriesGpuPower', unit: 'W', digits: 1, tone: 'teal', zeroBased: true, group: 'freq' },
    ]
    const TREND_PRESETS = {
      fps: ['fps', 'low1', 'low01'],
      load: ['cpuLoad', 'gpuLoad', 'vramLoad', 'ramLoad'],
      temp: ['cpuTemp', 'gpuTemp'],
      freq: ['cpuClock', 'gpuClock', 'cpuPower', 'gpuPower'],
    }
    const TREND_PRESET_LABELS = { fps: 'trendPresetFps', load: 'trendPresetLoad', temp: 'trendPresetTemp', freq: 'trendPresetFreq' }
    const TREND_GROUP_ORDER = ['fps', 'load', 'temp', 'freq']
    const TREND_GROUP_LABELS = { fps: 'trendGroupFps', load: 'trendGroupLoad', temp: 'trendGroupTemp', freq: 'trendGroupFreq' }
    let trendChartSeq = 0

    const trendValue = (point, key) => {
      if (!point || point[key] === null || point[key] === undefined || point[key] === '') return null
      const value = Number(point[key])
      return Number.isFinite(value) ? value : null
    }
    const trendFiniteValues = (points, key) => {
      const values = []
      for (const point of points) {
        const value = trendValue(point, key)
        if (value !== null) values.push(value)
      }
      return values
    }
    const formatTrendValue = (value, def, lang) => {
      if (value === null || value === undefined || !Number.isFinite(Number(value))) return '—'
      const text = fmt(Number(value), def.digits, lang)
      return def.unit === '%' ? `${text}%` : `${text} ${def.unit}`
    }
    const formatElapsed = seconds => {
      const total = Math.max(0, Math.round(Number(seconds) || 0))
      const hours = Math.floor(total / 3600)
      const minutes = Math.floor((total % 3600) / 60)
      const secs = total % 60
      const tail = `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
      return hours > 0 ? `${hours}:${tail}` : tail
    }
    const niceTrendStep = raw => {
      if (!Number.isFinite(raw) || raw <= 0) return 1
      const exponent = Math.floor(Math.log10(raw))
      const fraction = raw / Math.pow(10, exponent)
      const nice = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find(step => fraction <= step + 1e-9) || 10
      return nice * Math.pow(10, exponent)
    }
    const trendDomain = (def, values) => {
      if (def.percent) return { min: 0, max: 100, ticks: [0, 25, 50, 75, 100], step: 25 }
      const dataMin = values.length ? Math.min(...values) : 0
      const dataMax = values.length ? Math.max(...values) : 1
      if (def.zeroBased) {
        const topValue = Math.max(dataMax, 1)
        const step = niceTrendStep(topValue / 4)
        const max = Math.max(step, Math.ceil((topValue * 1.04) / step) * step)
        const count = Math.max(1, Math.round(max / step))
        return { min: 0, max, ticks: Array.from({ length: count + 1 }, (_, index) => Number((index * step).toFixed(6))), step }
      }
      const span = Math.max(dataMax - dataMin, Math.abs(dataMax) * 0.03, 1)
      const pad = span * 0.18
      const step = niceTrendStep((span + pad * 2) / 4)
      let min = Math.max(0, Math.floor((dataMin - pad) / step) * step)
      let max = Math.ceil((dataMax + pad) / step) * step
      if (max <= min) max = min + step
      let count = Math.round((max - min) / step)
      if (count > 6) { max = min + step * 5; count = 5 }
      return { min, max, ticks: Array.from({ length: count + 1 }, (_, index) => Number((min + index * step).toFixed(6))), step }
    }
    const smoothTrendSegments = (segments, top, bottom) => {
      const smoothSegment = segment => {
        if (!segment.length) return ''
        if (segment.length === 1) return `M ${segment[0].x.toFixed(2)} ${segment[0].y.toFixed(2)}`
        let path = `M ${segment[0].x.toFixed(2)} ${segment[0].y.toFixed(2)}`
        for (let index = 0; index < segment.length - 1; index++) {
          const p0 = segment[index - 1] || segment[index]
          const p1 = segment[index]
          const p2 = segment[index + 1]
          const p3 = segment[index + 2] || segment[index + 1]
          const minX = Math.min(p1.x, p2.x)
          const maxX = Math.max(p1.x, p2.x)
          const clampX = value => Math.min(maxX, Math.max(minX, value))
          const clampY = value => Math.min(bottom, Math.max(top, value))
          const c1x = clampX(p1.x + (p2.x - p0.x) / 6)
          const c1y = clampY(p1.y + (p2.y - p0.y) / 6)
          const c2x = clampX(p2.x - (p3.x - p1.x) / 6)
          const c2y = clampY(p2.y - (p3.y - p1.y) / 6)
          path += ` C ${c1x.toFixed(2)} ${c1y.toFixed(2)}, ${c2x.toFixed(2)} ${c2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`
        }
        return path
      }
      const line = segments.map(smoothSegment).filter(Boolean).join(' ')
      const area = segments.map(segment => {
        if (!segment.length) return ''
        if (segment.length === 1) {
          const point = segment[0]
          return `M ${point.x.toFixed(2)} ${bottom.toFixed(2)} L ${point.x.toFixed(2)} ${point.y.toFixed(2)} L ${point.x.toFixed(2)} ${bottom.toFixed(2)} Z`
        }
        const first = segment[0]
        const last = segment[segment.length - 1]
        return `${smoothSegment(segment)} L ${last.x.toFixed(2)} ${bottom.toFixed(2)} L ${first.x.toFixed(2)} ${bottom.toFixed(2)} Z`
      }).filter(Boolean).join(' ')
      return { line, area }
    }

    function InteractiveTrendChart({ points, activeMetrics, mode, t, lang }) {
      const wrapRef = useRef(null)
      const gradientRef = useRef(null)
      if (!gradientRef.current) {
        trendChartSeq += 1
        gradientRef.current = `gpl-trend-area-${trendChartSeq}`
      }
      const [width, setWidth] = useState(760)
      const [hoverIndex, setHoverIndex] = useState(null)
      const activeSignature = activeMetrics.map(item => item.key).join('|')
      useEffect(() => {
        const element = wrapRef.current
        if (!element) return undefined
        const update = () => {
          const next = Math.max(280, Math.round(element.clientWidth || 760))
          setWidth(previous => (previous === next ? previous : next))
        }
        update()
        let observer = null
        if (typeof ResizeObserver !== 'undefined') {
          observer = new ResizeObserver(update)
          observer.observe(element)
        }
        if (typeof window !== 'undefined') window.addEventListener('resize', update)
        return () => {
          if (observer) observer.disconnect()
          if (typeof window !== 'undefined') window.removeEventListener('resize', update)
        }
      }, [])
      useEffect(() => { setHoverIndex(null) }, [points, activeSignature, mode])
      if (!points.length || !activeMetrics.length) {
        return h('div', { className: 'gpl-trend-plot-wrap', ref: wrapRef },
          h('div', { className: 'gpl-trend-empty' }, t('trendEmptyMetrics')))
      }
      const height = width < 420 ? 226 : width < 620 ? 248 : 300
      const P = { left: width < 420 ? 38 : 48, right: 14, top: 18, bottom: 30 }
      const plotW = Math.max(20, width - P.left - P.right)
      const plotH = Math.max(20, height - P.top - P.bottom)
      const bottomY = P.top + plotH
      const timeValues = points.map((point, index) => {
        const value = trendValue(point, 't')
        return value === null ? index : value
      })
      const minT = Math.min(...timeValues)
      const maxT = Math.max(...timeValues)
      const spanT = maxT - minT
      const xForIndex = index => {
        if (points.length <= 1) return P.left + plotW / 2
        if (spanT <= 0) return P.left + (index / (points.length - 1)) * plotW
        return P.left + ((timeValues[index] - minT) / spanT) * plotW
      }
      const units = new Set(activeMetrics.map(item => item.unit))
      const normalized = mode === 'normalized' || units.size > 1
      const primary = activeMetrics[0]
      const allValues = []
      for (const item of activeMetrics) for (const point of points) {
        const value = trendValue(point, item.key)
        if (value !== null) allValues.push(value)
      }
      const domain = normalized ? { min: 0, max: 100, ticks: [0, 25, 50, 75, 100], step: 25 } : trendDomain(primary, allValues)
      const maxByKey = new Map(activeMetrics.map(item => {
        let max = 0
        for (const point of points) {
          const value = trendValue(point, item.key)
          if (value !== null && value > max) max = value
        }
        return [item.key, max]
      }))
      const scaledValue = (item, value) => {
        if (!normalized) return value
        const max = maxByKey.get(item.key) || 0
        return max > 0 ? (value / max) * 100 : 0
      }
      const yForValue = value => P.top + plotH - ((value - domain.min) / Math.max(domain.max - domain.min, 1e-9)) * plotH
      const series = activeMetrics.map(item => {
        const segments = []
        const singlePoints = []
        let current = []
        points.forEach((point, index) => {
          const value = trendValue(point, item.key)
          if (value === null) {
            if (current.length) {
              segments.push(current)
              if (current.length === 1) singlePoints.push(current[0])
              current = []
            }
            return
          }
          const scaled = scaledValue(item, value)
          current.push({ x: xForIndex(index), y: yForValue(scaled), value, scaled, index })
        })
        if (current.length) {
          segments.push(current)
          if (current.length === 1) singlePoints.push(current[0])
        }
        const { line, area } = smoothTrendSegments(segments, P.top, bottomY)
        return { ...item, segments, singlePoints, line, area }
      })
      const handlePointer = event => {
        const rect = event.currentTarget.getBoundingClientRect()
        if (!rect.width) return
        const localX = ((event.clientX - rect.left) * width) / rect.width
        if (localX < P.left - 10 || localX > width - P.right + 10) { setHoverIndex(null); return }
        let nearest = 0
        let nearestDistance = Infinity
        for (let index = 0; index < points.length; index++) {
          const distance = Math.abs(xForIndex(index) - localX)
          if (distance < nearestDistance) { nearestDistance = distance; nearest = index }
        }
        setHoverIndex(previous => (previous === nearest ? previous : nearest))
      }
      const clearHover = event => {
        if (event && event.pointerType === 'touch') return
        setHoverIndex(null)
      }
      const moveHover = delta => setHoverIndex(previous => {
        if (previous === null) return delta > 0 ? 0 : points.length - 1
        return Math.max(0, Math.min(points.length - 1, previous + delta))
      })
      const handleKeyDown = event => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault()
          moveHover(event.key === 'ArrowLeft' ? -1 : 1)
        } else if (event.key === 'Home') {
          event.preventDefault()
          setHoverIndex(0)
        } else if (event.key === 'End') {
          event.preventDefault()
          setHoverIndex(points.length - 1)
        } else if (event.key === 'Escape') {
          event.preventDefault()
          setHoverIndex(null)
        }
      }
      const hoverPoint = hoverIndex === null ? null : points[hoverIndex]
      const hoverX = hoverPoint ? xForIndex(hoverIndex) : null
      const xTickFractions = spanT > 0 && points.length > 1 ? [0, 0.25, 0.5, 0.75, 1] : [0.5]
      const xTicks = xTickFractions.map((fraction, index) => ({
        fraction,
        index,
        x: P.left + fraction * plotW,
        label: formatElapsed(points.length <= 1 ? (trendValue(points[0], 't') ?? 0) : minT + fraction * spanT),
        anchor: xTickFractions.length === 1 ? 'middle' : index === 0 ? 'start' : index === xTickFractions.length - 1 ? 'end' : 'middle',
      }))
      const yTickDecimals = domain.step >= 1 ? (Number.isInteger(domain.step) ? 0 : 1) : 2
      const axisLabel = value => (normalized ? `${Math.round(value)}%` : fmt(value, yTickDecimals, lang))
      const unitLabel = normalized ? '%' : primary.unit
      const tooltipWidth = Math.max(150, Math.min(224, Math.round(width * 0.58)))
      let tooltipLeft = 8
      if (hoverX !== null) {
        const desired = hoverX > P.left + plotW * 0.58 ? hoverX - tooltipWidth - 16 : hoverX + 16
        tooltipLeft = Math.max(8, Math.min(width - tooltipWidth - 8, desired))
      }
      return h('div', { className: 'gpl-trend-plot-wrap', ref: wrapRef },
        h('svg', {
          className: 'gpl-trend-svg', width, height, viewBox: `0 0 ${width} ${height}`, role: 'img',
          tabIndex: 0,
          'aria-label': t('trendChartAria', { metrics: activeMetrics.map(item => t(item.labelKey)).join(', ') }),
          onPointerMove: handlePointer, onPointerDown: handlePointer, onPointerLeave: clearHover, onPointerCancel: () => setHoverIndex(null),
          onKeyDown: handleKeyDown, onFocus: event => { if (event && event.target === event.currentTarget && hoverIndex === null) setHoverIndex(0) }, onBlur: () => setHoverIndex(null),
        },
          h('defs', null, h('linearGradient', { id: gradientRef.current, x1: '0', y1: '0', x2: '0', y2: '1' },
            h('stop', { offset: '0%', style: { stopColor: TREND_TONES[primary.tone], stopOpacity: 0.26 } }),
            h('stop', { offset: '100%', style: { stopColor: TREND_TONES[primary.tone], stopOpacity: 0.02 } }))),
          domain.ticks.map(tick => {
            const y = yForValue(tick)
            return h(React.Fragment, { key: 'y-' + tick },
              h('line', { x1: P.left, x2: width - P.right, y1: y, y2: y, strokeWidth: 1, strokeDasharray: tick === domain.min ? '0' : '3 4', opacity: tick === domain.min ? 0.9 : 0.75, style: { stroke: 'var(--dsw-alias-border-l1)' } }),
              h('text', { x: P.left - 8, y: y + 3.5, textAnchor: 'end', fontSize: 10.5, style: { fill: 'var(--dsw-alias-label-secondary)' } }, axisLabel(tick)))
          }),
          h('text', { x: P.left - 8, y: P.top - 6, textAnchor: 'end', fontSize: 9.5, fontWeight: 600, opacity: 0.8, style: { fill: 'var(--dsw-alias-label-secondary)' } }, unitLabel),
          xTicks.map(tick => h(React.Fragment, { key: 'x-' + tick.index },
            h('line', { x1: tick.x, x2: tick.x, y1: P.top, y2: bottomY, strokeWidth: 1, strokeDasharray: '2 5', opacity: 0.55, style: { stroke: 'var(--dsw-alias-border-l1)' } }),
            h('text', { x: tick.x, y: height - 9, textAnchor: tick.anchor, fontSize: 10.5, style: { fill: 'var(--dsw-alias-label-secondary)' } }, tick.label))),
          series[0] && series[0].area ? h('path', { d: series[0].area, fill: `url(#${gradientRef.current})`, stroke: 'none', pointerEvents: 'none' }) : null,
          series.map((item, index) => item.line ? h('path', { key: 'line-' + item.key, d: item.line, fill: 'none', strokeWidth: index === 0 ? 2.5 : 1.9, strokeLinecap: 'round', strokeLinejoin: 'round', opacity: index === 0 ? 1 : 0.92, pointerEvents: 'none', style: { stroke: TREND_TONES[item.tone] } }) : null),
          series.map(item => item.singlePoints.map(point => h('circle', { key: 'single-' + item.key + '-' + point.index, cx: point.x, cy: point.y, r: 3.8, strokeWidth: 1.5, pointerEvents: 'none', style: { fill: TREND_TONES[item.tone], stroke: 'var(--dsw-alias-bg-layer-1)' } }))),
          hoverPoint && hoverX !== null ? h(React.Fragment, null,
            h('line', { x1: hoverX, x2: hoverX, y1: P.top, y2: bottomY, strokeWidth: 1, strokeDasharray: '3 3', opacity: 0.65, pointerEvents: 'none', style: { stroke: 'var(--dsw-alias-label-secondary)' } }),
            series.map((item, index) => {
              const value = trendValue(hoverPoint, item.key)
              if (value === null) return null
              return h('circle', { key: 'hover-' + item.key, cx: hoverX, cy: yForValue(scaledValue(item, value)), r: index === 0 ? 4.4 : 3.6, strokeWidth: 2, pointerEvents: 'none', style: { fill: TREND_TONES[item.tone], stroke: 'var(--dsw-alias-bg-layer-1)' } })
            })) : null,
          h('rect', { x: 0, y: 0, width, height, fill: 'transparent', pointerEvents: 'all' })
        ),
        hoverPoint && hoverX !== null ? h('div', { className: 'gpl-trend-tooltip', style: { left: `${tooltipLeft}px`, width: `${tooltipWidth}px` } },
          h('div', { className: 'gpl-trend-tooltip-title' }, t('trendTooltipTitle', { time: formatElapsed(trendValue(hoverPoint, 't') ?? minT) })),
          activeMetrics.map(item => {
            const value = trendValue(hoverPoint, item.key)
            const max = maxByKey.get(item.key) || 0
            const pct = normalized && value !== null && max > 0 ? Math.round((value / max) * 100) : null
            return h('div', { key: 'tip-' + item.key, className: 'gpl-trend-tooltip-row' },
              h('span', { className: 'gpl-trend-tooltip-name', style: { '--gpl-chip-color': TREND_TONES[item.tone] } }, h('i', { className: 'gpl-trend-tooltip-dot' }), t(item.labelKey)),
              h('span', { className: 'gpl-trend-tooltip-val' }, value === null ? '—' : formatTrendValue(value, item, lang),
                pct !== null ? h('span', { className: 'gpl-trend-tooltip-pct' }, `${pct}%`) : null))
          })) : null)
    }

    function TrendsWorkbench({ series, t, lang }) {
      const points = Array.isArray(series.points) ? series.points : []
      const available = useMemo(() => TREND_METRICS.filter(item => points.some(point => trendValue(point, item.key) !== null)), [points])
      const availableByKey = new Map(available.map(item => [item.key, item]))
      const defaultKeys = useMemo(() => {
        const availableSet = new Set(available.map(item => item.key))
        const fpsKeys = TREND_PRESETS.fps.filter(key => availableSet.has(key))
        return fpsKeys.length ? fpsKeys : available.slice(0, 3).map(item => item.key)
      }, [available])
      const [chosenKeys, setChosenKeys] = useState(null)
      const [chosenMode, setChosenMode] = useState(null)
      const [addOpen, setAddOpen] = useState(false)
      const activeKeys = (chosenKeys === null ? defaultKeys : chosenKeys).filter(key => availableByKey.has(key))
      const selectedDefs = activeKeys.map(key => availableByKey.get(key)).filter(Boolean)
      const selectedKeys = selectedDefs.map(item => item.key)
      const selectedSet = new Set(selectedKeys)
      const unselected = available.filter(item => !selectedSet.has(item.key))
      const selectedCount = selectedDefs.length
      const units = new Set(selectedDefs.map(item => item.unit))
      const canActual = selectedCount > 0 && units.size <= 1
      const requestedMode = chosenMode === null ? (selectedCount === 1 && canActual ? 'actual' : 'normalized') : chosenMode
      const effectiveMode = canActual ? requestedMode : 'normalized'
      const primary = selectedDefs[0] || null
      const primaryStats = useMemo(() => {
        if (!primary) return null
        const values = trendFiniteValues(points, primary.key)
        if (!values.length) return null
        const sum = values.reduce((total, value) => total + value, 0)
        return { average: sum / values.length, peak: Math.max(...values), lowest: Math.min(...values), latest: values[values.length - 1] }
      }, [points, primary ? primary.key : ''])
      const latestByKey = useMemo(() => {
        const map = new Map()
        for (const item of selectedDefs) {
          const values = trendFiniteValues(points, item.key)
          map.set(item.key, values.length ? values[values.length - 1] : null)
        }
        return map
      }, [points, selectedKeys.join('|')])
      const applyPreset = presetKey => {
        const keys = (TREND_PRESETS[presetKey] || []).filter(key => availableByKey.has(key)).slice(0, 4)
        if (!keys.length) return
        setChosenKeys(keys)
        setAddOpen(false)
      }
      const toggleMetric = key => {
        setChosenKeys(previous => {
          const current = (previous === null ? defaultKeys : previous).filter(item => availableByKey.has(item))
          if (current.includes(key)) return current.filter(item => item !== key)
          if (current.length >= 4) return current
          return [...current, key]
        })
      }
      const activePreset = Object.keys(TREND_PRESETS).find(presetKey => {
        const expected = TREND_PRESETS[presetKey].filter(key => availableByKey.has(key))
        return expected.length > 0 && expected.length === selectedKeys.length && expected.every((key, index) => key === selectedKeys[index])
      }) || null
      if (!available.length) return h(EmptyBlock, { icon: 'chart', inline: true, title: t('trendsEmptyNoColumns'), text: null })
      const footerHint = selectedCount === 0
        ? t('trendEmptyMetrics')
        : !canActual
          ? t('trendMixedUnit')
          : effectiveMode === 'normalized'
            ? t('trendNormalizedHint')
            : t('trendSampledNote')
      return h('div', null,
        h('p', { className: 'gpl-trend-sub' }, t('trendsSub')),
        h('div', { className: 'gpl-trend-card' },
          h('div', { className: 'gpl-trend-top' },
            h('div', { className: 'gpl-trend-heading' },
              h('span', { className: 'gpl-trend-title-wrap' }, h(Icon, { name: 'chart', size: 14 }), h('h3', { className: 'gpl-trend-title' }, t('trendTitle'))),
              h('span', { className: 'gpl-trend-meta' }, t('trendRowsSamples', { rows: fmt(series.totalRows, 0, lang), points: fmt(points.length, 0, lang) }))),
            h('div', { className: 'gpl-trend-toolbar' },
              h('div', { className: 'gpl-trend-presets', role: 'group', 'aria-label': t('trendTitle') },
                Object.keys(TREND_PRESETS).filter(presetKey => TREND_PRESETS[presetKey].some(key => availableByKey.has(key))).map(presetKey =>
                  h('button', { key: presetKey, type: 'button', className: 'gpl-trend-seg', 'aria-pressed': activePreset === presetKey ? 'true' : 'false', onClick: () => applyPreset(presetKey) }, t(TREND_PRESET_LABELS[presetKey])))),
              h('div', { className: 'gpl-trend-modes', role: 'group', 'aria-label': t('trendTitle') },
                h('button', { type: 'button', className: 'gpl-trend-seg', 'aria-pressed': effectiveMode === 'actual' ? 'true' : 'false', disabled: selectedCount === 0 || !canActual, title: selectedCount === 0 ? t('trendEmptyMetrics') : canActual ? t('trendModeActualHint') : t('trendMixedUnit'), onClick: () => { if (canActual) setChosenMode('actual') } }, t('trendModeActual')),
                h('button', { type: 'button', className: 'gpl-trend-seg', 'aria-pressed': selectedCount > 0 && effectiveMode === 'normalized' ? 'true' : 'false', disabled: selectedCount === 0, title: t('trendNormalizedHint'), onClick: () => setChosenMode('normalized') }, t('trendModeNormalized'))))),
          h('div', { className: 'gpl-trend-chiprow' },
            h('span', { className: 'gpl-trend-rowlabel' }, t('trendSelected', { count: selectedCount })),
            selectedDefs.map(item => {
              const latest = latestByKey.get(item.key)
              return h('button', { key: 'sel-' + item.key, type: 'button', className: 'gpl-trend-chip', 'aria-pressed': 'true', style: { '--gpl-chip-color': TREND_TONES[item.tone] }, title: latest === null || latest === undefined ? t(item.labelKey) : t('seriesLatest', { value: formatTrendValue(latest, item, lang) }), onClick: () => toggleMetric(item.key) },
                h('i', { className: 'gpl-trend-chip-dot' }),
                h('span', null, t(item.labelKey)),
                latest !== null && latest !== undefined ? h('span', { className: 'gpl-trend-chip-val' }, formatTrendValue(latest, item, lang)) : null,
                h('span', { className: 'gpl-trend-chip-x', 'aria-hidden': true }, '×'))
            }),
            unselected.length ? h('button', { type: 'button', className: 'gpl-trend-chip gpl-trend-chip--add', 'aria-expanded': addOpen ? 'true' : 'false', title: selectedCount >= 4 ? t('trendMaxSelected') : addOpen ? t('trendCloseAdd') : t('trendAddMetric'), onClick: () => setAddOpen(open => !open) },
              h('span', { className: 'gpl-trend-chip-plus', 'aria-hidden': true }, addOpen ? '−' : '+'),
              h('span', null, t(addOpen ? 'trendCloseAdd' : 'trendAddMetric')),
              h('span', { className: 'gpl-trend-chip-count' }, fmt(unselected.length, 0, lang))) : null),
          addOpen && unselected.length ? h('div', { className: 'gpl-trend-addpanel' },
            TREND_GROUP_ORDER.map(groupKey => {
              const items = unselected.filter(item => item.group === groupKey)
              if (!items.length) return null
              return h('div', { key: groupKey, className: 'gpl-trend-addgroup' },
                h('span', { className: 'gpl-trend-addgroup-label' }, t(TREND_GROUP_LABELS[groupKey])),
                h('div', { className: 'gpl-trend-addchips' }, items.map(item => h('button', { key: 'add-' + item.key, type: 'button', className: 'gpl-trend-chip gpl-trend-chip--add', disabled: selectedCount >= 4, style: { '--gpl-chip-color': TREND_TONES[item.tone] }, onClick: () => toggleMetric(item.key) },
                  h('span', { className: 'gpl-trend-chip-plus', 'aria-hidden': true }, '+'),
                  h('span', null, t(item.labelKey))))))
            }),
            selectedCount >= 4 ? h('span', { className: 'gpl-trend-addhint' }, t('trendMaxSelected')) : null) : null,
          primaryStats ? h('div', { className: 'gpl-trend-stats' },
            [
              ['trendStatAverage', primaryStats.average],
              ['trendStatPeak', primaryStats.peak],
              ['trendStatLowest', primaryStats.lowest],
              ['trendStatLatest', primaryStats.latest],
            ].map(([labelKey, value]) => h('div', { key: labelKey, className: 'gpl-trend-stat', title: t('trendSampledNote') },
              h('span', { className: 'gpl-trend-stat-label' }, t(labelKey)),
              h('span', { className: 'gpl-trend-stat-val' }, formatTrendValue(value, primary, lang))))) : null,
          h(InteractiveTrendChart, { points, activeMetrics: selectedDefs, mode: effectiveMode, t, lang }),
          h('div', { className: 'gpl-trend-foot' },
            h('span', { className: 'gpl-trend-foot-note' }, h(Icon, { name: 'chart', size: 13 }), t('trendHoverHint')),
            h('span', null, footerHint)))
      )
    }

    function OverviewTab({ record, snapshot, t, lang, onShowAdvice }) {
      const r = record.record
      const baseline = record.baseline
      const peakTemp = Math.max(r.cpuTempMax ?? -Infinity, r.gpuTempMax ?? -Infinity)
      const hasTemp = Number.isFinite(peakTemp)
      const peakResource = Math.max(r.vramLoadMax ?? -Infinity, r.ramLoadMax ?? -Infinity)
      const hasResource = Number.isFinite(peakResource)
      const lowRatio = r.fps > 0 && r.low1 > 0 ? (r.low1 / r.fps) * 100 : null
      const rootRef = useRef(null)
      const frameSub = []
      if (r.fps !== null && r.fps !== undefined) {
        frameSub.push(`${t('metricLow1', { value: fmt(r.low1, 1, lang) })} · ${t('metricLow01', { value: fmt(r.low01, 1, lang) })}`)
        frameSub.push(lowRatio !== null ? t('metricLowRatio', { value: fmt(lowRatio, 0, lang) }) : t('metricRange', { min: fmt(r.fpsMin, 0, lang), max: fmt(r.fpsMax, 0, lang) }))
      } else {
        frameSub.push(t('noFps'))
      }
      const tempVariant = !hasTemp ? 'idle' : peakTemp >= 86 ? 'error' : peakTemp >= 81 ? 'warn' : 'brand'
      const resourceVariant = !hasResource ? 'idle' : peakResource >= 97 ? 'error' : peakResource >= 90 ? 'warn' : 'brand'
      const displaySettings = r.resolution || r.dxVersion
        ? (r.dxVersion ? t('systemSub', { resolution: r.resolution ? resolutionText(r.resolution) : t('hwUnknown'), dx: r.dxVersion })
          : t('systemSubNoDx', { resolution: resolutionText(r.resolution) }))
        : t('systemSubUnknown')
      const otherSensors = [
        ['cpuClockAvg', 'cpuClock', 'avg', 'MHz', 0, 'otherCpuClock'],
        ['cpuPowerW', 'cpuPower', 'avg', 'W', 1, 'otherCpuPower'],
        ['cpuVoltageV', 'cpuVoltage', 'avg', 'V', 2, 'otherCpuVoltage'],
        ['gpuClockMhz', 'gpuClock', 'avg', 'MHz', 0, 'otherGpuClock'],
        ['gpuPowerW', 'gpuPower', 'avg', 'W', 1, 'otherGpuPower'],
        ['gpuVoltageV', 'gpuVoltage', 'avg', 'V', 2, 'otherGpuVoltage'],
        ['vramTemp', 'vramTemp', 'max', '°C', 0, 'otherVramTemp'],
        ['diskTemp', 'diskTemp', 'max', '°C', 0, 'otherDiskTemp'],
        ['diskLoad', 'diskLoad', 'max', '%', 0, 'otherDiskLoad'],
      ].map(([metricKey, shortKey, field, unit, digits, labelKey]) => {
        const metric = record.metrics?.[metricKey] || record.metrics?.[shortKey]
        const value = metric ? metric[field] : null
        return value === null || value === undefined ? null : { key: labelKey, label: t(labelKey), value: `${fmt(value, digits, lang)} ${unit}` }
      }).filter(Boolean)

      let baselineBlock
      if (baseline && baseline.fps > 0) {
        let main
        if (r.fps > 0) {
          const pct = Math.round(((r.fps - baseline.fps) / baseline.fps) * 100)
          if (Math.abs(pct) <= 2) main = t('baselineSame', { n: baseline.sampleCount, value: fmt(baseline.fps, 1, lang) })
          else if (pct > 0) main = t('baselineGood', { n: baseline.sampleCount, value: fmt(baseline.fps, 1, lang), pct })
          else main = t('baselineLow', { n: baseline.sampleCount, value: fmt(baseline.fps, 1, lang), pct: Math.abs(pct) })
        } else {
          main = t('baselineNoFps', { n: baseline.sampleCount, value: fmt(baseline.fps, 1, lang) })
        }
        baselineBlock = h('div', { className: 'gpl-baseline' },
          h('span', { className: 'gpl-baseline-icon' }, h(Icon, { name: 'target', size: 17 })),
          h('div', { className: 'gpl-baseline-main' },
            h('strong', null, t('baselineTitle')), ' · ', main,
            h('div', { className: 'gpl-baseline-sub' }, t('baselineLow1', { value: fmt(baseline.low1, 1, lang) }))))
      } else {
        baselineBlock = h('div', { className: 'gpl-baseline' },
          h('span', { className: 'gpl-baseline-icon' }, h(Icon, { name: 'target', size: 17 })),
          h('div', { className: 'gpl-baseline-main' }, h('strong', null, t('baselineTitle')), h('div', { className: 'gpl-baseline-sub' }, t('noBaseline'))))
      }

      const previewAdvice = (record.advice || []).slice(0, 2)
      return h('div', { ref: rootRef },
        r.dataFlags && r.dataFlags.includes('no_fps') ? h('div', { className: 'gpl-warning', style: { marginBottom: '12px' } }, h(Icon, { name: 'alert', size: 16 }), h('span', null, t('noFpsWarning'))) : null,
        h('div', { className: 'gpl-metric-grid' },
          h(MetricCard, { icon: 'chart', label: t('cardFrameTitle'), value: r.fps !== null && r.fps !== undefined ? fmt(r.fps, 0, lang) : '—', unit: r.fps !== null && r.fps !== undefined ? 'FPS' : '', variant: 'brand', subLines: frameSub }),
          h(MetricCard, { icon: 'thermo', label: t('cardThermalTitle'), value: hasTemp ? fmt(peakTemp, 0, lang) : '—', unit: hasTemp ? '°C' : '', variant: tempVariant, subLines: [
            r.cpuTempMax !== null && r.cpuTempMax !== undefined ? t('tempCpuSub', { max: fmt(r.cpuTempMax, 0, lang), avg: fmt(r.cpuTemp, 1, lang) }) : t('tempCpuMissing'),
            r.gpuTempMax !== null && r.gpuTempMax !== undefined ? t('tempGpuSub', { max: fmt(r.gpuTempMax, 0, lang), avg: fmt(r.gpuTemp, 1, lang) }) : t('tempGpuMissing'),
          ] }),
          h(MetricCard, { icon: 'memory', label: t('cardResourceTitle'), value: hasResource ? fmt(peakResource, 0, lang) : '—', unit: hasResource ? '%' : '', variant: resourceVariant, subLines: [
            r.vramLoadMax !== null && r.vramLoadMax !== undefined ? t('resVramSub', { avg: fmt(r.vramLoad, 1, lang), max: fmt(r.vramLoadMax, 0, lang) }) : t('resMissing', { label: t('labelVram') }),
            r.ramLoadMax !== null && r.ramLoadMax !== undefined ? t('resRamSub', { avg: fmt(r.ramLoad, 1, lang), max: fmt(r.ramLoadMax, 0, lang) }) : t('resMissing', { label: t('labelRam') }),
            r.cpuLoad !== null && r.cpuLoad !== undefined ? t('cpuLoadSub', { avg: fmt(r.cpuLoad, 1, lang), max: fmt(r.cpuLoadMax, 0, lang) }) : t('cpuLoadMissing'),
            r.gpuLoad !== null && r.gpuLoad !== undefined ? t('gpuLoadSub', { avg: fmt(r.gpuLoad, 1, lang), d3d: r.gpuLoadD3d !== null && r.gpuLoadD3d !== undefined ? fmt(r.gpuLoadD3d, 1, lang) : '—', max: fmt(r.gpuLoadMax, 0, lang) }) : t('gpuLoadMissing'),
          ] }),
          h(MetricCard, { icon: 'clock', label: t('cardSystemTitle'), value: r.durationSec ? formatDuration(r.durationSec, t) : t('systemDurationFallback'), unit: '', variant: 'success', compact: true, subLines: [displaySettings] })),
        h('div', { className: 'gpl-section' }, baselineBlock),
        h('div', { className: 'gpl-section' },
          h('div', { className: 'gpl-section-head' }, h('h4', { className: 'gpl-section-title' }, h(Icon, { name: 'cpu', size: 15 }), t('overviewHardware'))),
          h(HardwareStrip, { hardware: snapshot.hardware, t })),
        otherSensors.length ? h('div', { className: 'gpl-section' },
          h('div', { className: 'gpl-section-head' }, h('h4', { className: 'gpl-section-title' }, h(Icon, { name: 'chart', size: 15 }), t('overviewOther'))),
          h('div', { className: 'gpl-other-grid' }, otherSensors.map(item => h(KeyValue, { key: item.key, label: item.label, value: item.value })))) : null,
        h('div', { className: 'gpl-section' },
          h('div', { className: 'gpl-section-head' },
            h('h4', { className: 'gpl-section-title' }, h(Icon, { name: 'spark', size: 15 }), t('overviewAdvice')),
            record.advice && record.advice.length ? h('button', { type: 'button', className: 'gpl-btn gpl-btn--link gpl-btn--tiny', onClick: onShowAdvice }, t('viewAllAdvice'), h(Icon, { name: 'arrow', size: 13 })) : null),
          previewAdvice.length
            ? previewAdvice.map(card => h(AdviceCard, { key: card.id + (card.priority || ''), card, t, lang, simplified: true }))
            : h(EmptyBlock, { icon: 'check', tone: 'ok', inline: true, title: t('fallbackNoAdviceTitle'), text: t('fallbackNoAdviceText') })),
        record.source ? h('div', { className: 'gpl-scan-foot' },
          h('span', null, t('sourceLine')),
          h('code', { title: record.source.relativePath }, record.source.relativePath)) : null)
    }

    function TrendsTab({ selectedId, scanStamp, t, lang }) {
      const [nonce, setNonce] = useState(0)
      const [state, setState] = useState({ loading: true, data: null, error: null })
      useEffect(() => {
        let alive = true
        const controller = new AbortController()
        setState(previous => ({ loading: true, data: previous.data, error: null }))
        apiGet(`/series?id=${encodeURIComponent(selectedId)}`, lang, controller.signal)
          .then(data => { if (alive) setState({ loading: false, data, error: null }) })
          .catch(error => { if (alive && error.name !== 'AbortError') setState({ loading: false, data: null, error }) })
        return () => { alive = false; controller.abort() }
      }, [selectedId, scanStamp, nonce])
      if (state.loading && !state.data) return h('div', { className: 'gpl-loading-block' }, h(Spinner, null), h('span', null, t('trendsLoading')))
      if (state.error) return h('div', null,
        h('div', { className: 'gpl-warning gpl-warning--error' }, h(Icon, { name: 'alert', size: 16 }), h('span', null, t(errorKey(state.error) === 'errGeneric' ? 'trendsError' : errorKey(state.error)))),
        h('div', { style: { marginTop: '10px' } }, h('button', { type: 'button', className: 'gpl-btn gpl-btn--tiny', onClick: () => setNonce(value => value + 1) }, t('retry'))))
      const series = state.data
      if (series?.reason === 'readError' || (series?.reason && !['noDetailTable', 'noSeriesColumns', 'emptyDetailTable'].includes(series.reason))) {
        return h('div', null,
          h('div', { className: 'gpl-warning gpl-warning--error' }, h(Icon, { name: 'alert', size: 16 }), h('span', null, t('trendsError'))),
          h('div', { style: { marginTop: '10px' } }, h('button', { type: 'button', className: 'gpl-btn gpl-btn--tiny', onClick: () => setNonce(value => value + 1) }, t('retry'))))
      }
      if (!series || !series.available || !series.points || !series.points.length) {
        const title = series?.reason === 'noSeriesColumns' ? t('trendsEmptyNoColumns') : t('trendsEmpty')
        return h(EmptyBlock, { icon: 'chart', inline: true, title, text: null })
      }
      return h(TrendsWorkbench, { series, t, lang })
    }

    function ProcessRole({ role, t }) {
      const key = role === 'game' ? 'processRoleGame' : role === 'system' ? 'processRoleSystem' : 'processRoleApp'
      return h('span', { className: `gpl-role gpl-role--${role || 'app'}` }, t(key))
    }

    function ProcessMeter({ value, max, tone = 'brand' }) {
      const safeMax = Math.max(1, Number(max) || 0)
      const width = Math.max(0, Math.min(100, ((Number(value) || 0) / safeMax) * 100))
      return h('td', { className: 'gpl-num' }, h('div', { className: 'gpl-meter' },
        h('span', { className: 'gpl-meter-track', 'aria-hidden': true }, h('i', { className: 'gpl-meter-fill' + (tone === 'brand' ? '' : ' gpl-meter-fill--' + tone), style: { width: `${width}%` } })),
        h('span', { className: 'gpl-meter-val' }, `${fmt(value, 1)}%`)))
    }

    function ProcessesTab({ record, t, lang }) {
      const [sortBy, setSortBy] = useState('maxCpuPp')
      const process = record.process
      if (!process || !process.available) {
        const reason = process?.reason
        const title = reason === 'processUnsupported' || reason === 'processFormatUnsupported' || reason === 'noProcessColumns'
          ? t('processUnsupported') : reason === 'readError' ? t('processReadError') : t('processEmpty')
        return h(EmptyBlock, { icon: 'list', inline: true, title, text: null })
      }
      const rows = [...(process.top || [])].sort((a, b) => (Number(b[sortBy]) || 0) - (Number(a[sortBy]) || 0) || (Number(b.maxCpuPp) || 0) - (Number(a.maxCpuPp) || 0))
      const maxCpu = Math.max(1, ...rows.map(row => Number(row.maxCpuPp) || 0))
      const maxGpu = Math.max(1, ...rows.map(row => Number(row.maxGpuPp) || 0))
      const maxMem = Math.max(1, ...rows.map(row => Number(row.maxMemPp) || 0))
      const sortOptions = [
        ['maxCpuPp', 'processSortCpu'], ['maxGpuPp', 'processSortGpu'], ['maxMemPp', 'processSortMem'],
      ]
      return h('div', null,
        h('p', { className: 'gpl-section-note', style: { margin: '0 0 11px' } }, t('processSub', { total: fmt(process.snapshots, 0, lang), sampled: fmt(process.sampledSnapshots, 0, lang) }) + (process.truncated ? t('processTruncated') : '')),
        process.hotspots && process.hotspots.length ? h('div', { className: 'gpl-process-alert' },
          h(Icon, { name: 'alert', size: 16 }),
          h('div', null, h('strong', null, t('processHotspots')), lang === 'zh' ? '：' : ': ', process.hotspots.slice(0, 3).map(item => `${item.name} (CPU ${fmt(item.maxCpuPp, 1)}%, GPU ${fmt(item.maxGpuPp, 1)}%, ${t('labelRam')} ${fmt(item.maxMemPp, 1)}%)`).join(lang === 'zh' ? '；' : '; '))) : null,
        h('div', { className: 'gpl-process-bar' },
          h('div', { className: 'gpl-badges' }, h('span', { className: 'gpl-badge-soft' }, h(Icon, { name: 'list', size: 13 }), t('processTopCount', { count: rows.length }))),
          h('div', { className: 'gpl-segment', role: 'group' }, sortOptions.map(([key, labelKey]) => h('button', {
            key, type: 'button', className: 'gpl-segment-btn', 'aria-pressed': sortBy === key, onClick: () => setSortBy(key),
          }, t(labelKey))))),
        h('div', { className: 'gpl-table-wrap' },
          h('table', { className: 'gpl-table' },
            h('thead', null, h('tr', null,
              h('th', { scope: 'col' }, t('processColName')), h('th', { scope: 'col' }, t('processColRole')), h('th', { scope: 'col', className: 'gpl-num' }, t('processColCpu')),
              h('th', { scope: 'col', className: 'gpl-num' }, t('processColGpu')), h('th', { scope: 'col', className: 'gpl-num' }, t('processColMem')), h('th', { scope: 'col', className: 'gpl-num' }, t('processColSeen')))),
            h('tbody', null, rows.map((row, index) => h('tr', { key: row.name.toLowerCase() + '-' + index },
              h('td', { className: 'gpl-process-name' }, row.name),
              h('td', null, h(ProcessRole, { role: row.role, t })),
              h(ProcessMeter, { value: row.maxCpuPp, max: maxCpu, tone: 'brand' }),
              h(ProcessMeter, { value: row.maxGpuPp, max: maxGpu, tone: 'success' }),
              h(ProcessMeter, { value: row.maxMemPp, max: maxMem, tone: 'warn' }),
              h('td', { className: 'gpl-num' }, fmt(row.snapshots, 0, lang))))))),
        h('p', { className: 'gpl-process-note' }, t('processNote')))
    }

    function AdviceTab({ record, t, lang, focusedAdvice = null, onBackToAdviceCenter = null }) {
      const advice = record.advice || []
      if (!focusedAdvice && !advice.length) {
        return h(EmptyBlock, { icon: 'check', tone: 'ok', inline: true, title: t('fallbackNoAdviceTitle'), text: t('fallbackNoAdviceText') })
      }
      const others = (focusedAdvice ? advice.filter(card => card.rule !== focusedAdvice.rule) : advice)
      return h('div', null,
        focusedAdvice ? h('div', { className: 'gpl-section-head', style: { marginBottom: '8px' } },
          h('span', { className: 'gpl-badge-soft' }, h(Icon, { name: 'spark', size: 13 }), t('focusedAdviceBadge')),
          onBackToAdviceCenter ? h('button', { type: 'button', className: 'gpl-btn gpl-btn--link gpl-btn--tiny', onClick: onBackToAdviceCenter }, t('backToAdviceCenter'), h(Icon, { name: 'arrow', size: 13 })) : null) : null,
        focusedAdvice ? h(AdviceCard, { key: 'focused-' + focusedAdvice.id, card: focusedAdvice, t, lang, collapsible: false }) : null,
        focusedAdvice && others.length ? h('div', { className: 'gpl-section', style: { marginTop: '15px' } },
          h('h4', { className: 'gpl-section-title', style: { marginBottom: '8px' } }, h(Icon, { name: 'list', size: 15 }), t('sessionAdviceHeading'))) : null,
        others.map((card, index) => h(AdviceCard, { key: card.id + '-' + card.priority + '-' + index, card, t, lang, collapsible: false })))
    }

    function SessionDetail({ record, snapshot, detailTab, setDetailTab, t, lang, focusedAdvice = null, onBackToAdviceCenter = null, onAnalyzeRecord = null, aiBusyScope = null }) {
      const r = record.record
      const tabs = [
        ['overview', 'tabOverview', 'chart'],
        ['trends', 'tabTrends', 'pulse'],
        ['processes', 'tabProcesses', 'list'],
        ['advice', 'tabAdvice', 'spark'],
      ]
      return h('section', { className: 'gpl-panel gpl-detail' },
        h('div', { className: 'gpl-detail-head' },
          h('div', { style: { minWidth: 0 } },
            h('h3', { className: 'gpl-detail-title' }, r.game || t('unknownGame')),
            h('div', { className: 'gpl-detail-meta' },
              h('span', null, dateText(r.startTime, lang)),
              h('span', { className: 'gpl-meta-sep' }, '·'),
              h('span', null, formatDuration(r.durationSec, t)),
              r.resolution ? h('span', { className: 'gpl-meta-sep' }, '·') : null,
              r.resolution ? h('span', null, resolutionText(r.resolution)) : null,
              r.dxVersion ? h('span', { className: 'gpl-meta-sep' }, '·') : null,
              r.dxVersion ? h('span', null, `DX ${r.dxVersion}`) : null,
              r.refreshHz ? h('span', { className: 'gpl-meta-sep' }, '·') : null,
              r.refreshHz ? h('span', null, `${fmt(r.refreshHz, 0, lang)} Hz`) : null)),
          h('div', { className: 'gpl-detail-head-right' },
            h('div', { className: 'gpl-badges' },
              h(PrioPill, { priority: record.assessment, t }),
              onAnalyzeRecord ? h('button', {
                type: 'button', className: 'gpl-btn gpl-btn--primary gpl-btn--tiny', disabled: Boolean(aiBusyScope),
                title: t('aiHintRecord'), 'aria-label': t('aiHintRecord'), onClick: onAnalyzeRecord,
              }, aiBusyScope === 'record' ? h(Spinner, null) : h(Icon, { name: 'spark', size: 14 }), aiBusyScope === 'record' ? t('aiSending') : t('aiAnalyzeRecord')) : null),
            h('code', { className: 'gpl-mono', style: { fontSize: '10.5px', color: 'var(--dsw-alias-label-secondary)' }, title: r.id }, r.id),
            onAnalyzeRecord ? h('p', { className: 'gpl-ai-hint', style: { maxWidth: '300px' } }, t('aiHintShort')) : null)),
        h('div', { className: 'gpl-subtabs', role: 'tablist', 'aria-label': t('detailViewAria') },
          tabs.map(([key, labelKey, icon]) => h('button', {
            key, type: 'button', role: 'tab', className: 'gpl-subtab', 'aria-selected': detailTab === key,
            onClick: () => setDetailTab(key),
          }, h(Icon, { name: icon, size: 14 }), t(labelKey),
          key === 'advice' && record.advice && record.advice.length ? h('span', { className: 'gpl-subtab-count' }, record.advice.length) : null))),
        h('div', { className: 'gpl-detail-body' },
          detailTab === 'overview' ? h(OverviewTab, { record, snapshot, t, lang, onShowAdvice: () => setDetailTab('advice') }) : null,
          detailTab === 'trends' ? h(TrendsTab, { selectedId: r.id, scanStamp: snapshot.scannedAtMs, t, lang }) : null,
          detailTab === 'processes' ? h(ProcessesTab, { record, t, lang }) : null,
          detailTab === 'advice' ? h(AdviceTab, { record, t, lang, focusedAdvice, onBackToAdviceCenter }) : null))
    }

    function AdviceCenter({ snapshot, t, lang, onOpenRecord, onAnalyzeOverview = null, aiBusyScope = null }) {
      const [severity, setSeverity] = useState('all')
      const counts = snapshot.overview.priorityCounts || {}
      const allCards = snapshot.advice || []
      const cards = severity === 'all' ? allCards : allCards.filter(card => card.priority === severity)
      const filters = [
        ['all', 'filterAllAdvice', allCards.length],
        ['high', 'filterHigh', counts.high || 0],
        ['medium', 'filterMedium', counts.medium || 0],
        ['low', 'filterLow', counts.low || 0],
      ]
      return h('section', { className: 'gpl-panel' },
        h('div', { style: { padding: '17px 18px 18px' } },
          h('div', { className: 'gpl-detail-head', style: { padding: 0, marginBottom: '7px' } },
            h('div', { style: { minWidth: 0 } },
              h('h2', { className: 'gpl-detail-title' }, t('adviceCenterTitle')),
              h('p', { className: 'gpl-subtitle', style: { marginTop: '5px' } }, t('adviceCenterSub'))),
            h('div', { className: 'gpl-ai-block' },
              h('div', { className: 'gpl-badges' },
                h('span', { className: 'gpl-badge-soft' }, h(Icon, { name: 'spark', size: 13 }), t('localRuleBadge')),
                h('span', { className: 'gpl-badge-soft' }, h(Icon, { name: 'shield', size: 13 }), t('readOnlyBadge'))),
              onAnalyzeOverview ? h('button', {
                type: 'button', className: 'gpl-btn gpl-btn--primary gpl-btn--tiny', disabled: Boolean(aiBusyScope),
                title: t('aiHintOverview'), onClick: onAnalyzeOverview,
              }, aiBusyScope === 'overview' ? h(Spinner, null) : h(Icon, { name: 'spark', size: 14 }), aiBusyScope === 'overview' ? t('aiSending') : t('aiAnalyzeOverview')) : null,
              onAnalyzeOverview ? h('p', { className: 'gpl-ai-hint' }, t('aiHintOverview')) : null)),
          h('div', { className: 'gpl-section', style: { marginTop: '12px' } },
            h('div', { className: 'gpl-section-head' },
              h('h4', { className: 'gpl-section-title' }, h(Icon, { name: 'cpu', size: 15 }), t('hardwareStripTitle')),
              h('span', { className: 'gpl-section-note' }, t('adviceCenterSource', { sessions: snapshot.overview.sessions, hours: snapshot.overview.totalDurationHours }))),
            snapshot.hardware ? h(HardwareStrip, { hardware: snapshot.hardware, t }) : null),
          h('div', { className: 'gpl-section', style: { marginTop: '16px' } },
            h('div', { className: 'gpl-filter-row', role: 'group' },
              filters.map(([key, labelKey, count]) => h('button', {
                key, type: 'button', className: 'gpl-filterbtn', 'aria-pressed': severity === key,
                onClick: () => setSeverity(key),
              }, t(labelKey), h('span', { className: 'gpl-filter-count' }, count)))),
            cards.length
              ? cards.map((card, index) => h(AdviceCard, {
                key: card.id, card, t, lang, collapsible: true, defaultOpen: index === 0,
                showScope: true, onViewRecord: (recordId, sourceCard) => onOpenRecord(recordId, sourceCard || card),
              }))
              : h(EmptyBlock, { icon: 'check', tone: 'ok', inline: true, title: t('adviceCenterEmpty'), text: t('adviceCenterEmptySub') })),
          h('div', { className: 'gpl-advice-footnote' }, h(Icon, { name: 'shield', size: 14 }), h('span', null, t('adviceFootnote')))))
    }

    function SourcesSettings({ snapshot, t, lang, onRefresh, pickDirectory }) {
      const serverCustom = snapshot.dataDirSource === 'custom' ? snapshot.dataDir : ''
      const [dir, setDir] = useState(serverCustom)
      const [busy, setBusy] = useState(false)
      const [message, setMessage] = useState(null)
      useEffect(() => { setDir(serverCustom) }, [snapshot.dataDir, snapshot.dataDirSource])
      const save = async value => {
        if (busy) return
        setBusy(true)
        setMessage(null)
        const before = `${snapshot.dataDirSource}|${snapshot.dataDir}`
        const wantedDefault = String(value || '').trim() === ''
        const reportSaved = async savedSource => {
          const outcome = await onRefresh(true)
          if (outcome && outcome.error) {
            setMessage({ kind: 'err', key: 'pathSavedScanFailed' })
            return
          }
          const source = outcome?.snapshot?.dataDirSource || savedSource
          setMessage({ kind: 'ok', key: source === 'default' ? 'defaultPathRestored' : 'customPathSaved' })
        }
        try {
          const saved = await apiPost('/config', { dataDir: String(value ?? '') })
          await reportSaved(saved.dataDirSource)
        } catch (error) {
          const uncertain = error.code === 'NETWORK' || error.code === 'BACKEND_UNAVAILABLE' || error.status === 404 || error.status === 502 || error.status === 503
          if (uncertain) {
            await sleep(700)
            try {
              const data = await apiGet(`/snapshot?lang=${lang}`, lang)
              const now = `${data.dataDirSource}|${data.dataDir}`
              if (now !== before || (wantedDefault && data.dataDirSource === 'default')) {
                await reportSaved(data.dataDirSource)
              } else {
                setMessage({ kind: 'err', key: errorKey(error) })
              }
            } catch {
              setMessage({ kind: 'err', key: 'errConfigWrite' })
            }
          } else {
            setMessage({ kind: 'err', key: errorKey(error) })
          }
        } finally {
          setBusy(false)
        }
      }
      const submit = event => { event.preventDefault(); void save(dir) }
      const chooseFolder = async () => {
        if (busy) return
        setMessage(null)
        try {
          if (typeof pickDirectory !== 'function') throw new Error('Directory picker unavailable')
          const picked = await pickDirectory()
          if (typeof picked === 'string' && picked.trim()) setDir(picked)
        } catch {
          setMessage({ kind: 'err', key: 'pickFolderFailed' })
        }
      }
      const statusNotice = snapshot.status === 'missing' ? 'pathMissingNotice' : snapshot.status === 'not_directory' ? 'pathNotDirNotice' : null
      const hasRecords = snapshot.overview.sessions > 0
      const pillTone = snapshot.status !== 'ok' ? 'warn' : hasRecords ? 'ok' : 'idle'
      const pillText = snapshot.status !== 'ok' ? t(statusNotice || 'pathMissingNotice') : hasRecords ? t('pathOkNotice') : t('pathNoRecordsNotice')
      const statusPill = h('span', { className: `gpl-st gpl-st--${pillTone}`, style: { marginLeft: '2px' } }, pillText)
      return h('div', null,
        h('div', { className: 'gpl-section', style: { marginTop: 0 } },
          h('div', { className: 'gpl-section-head', style: { marginBottom: '11px' } },
            h('div', null,
              h('h2', { className: 'gpl-detail-title', style: { fontSize: '19px' } }, t('sourcesTitle')),
              h('p', { className: 'gpl-subtitle', style: { marginTop: '4px' } }, t('sourcesSub', { default: snapshot.defaultDataDirLabel || snapshot.defaultDataDir }))),
            h('span', { className: 'gpl-badge-soft' }, h(Icon, { name: 'shield', size: 13 }), t('readOnlyBadge'))),
          h('div', { className: 'gpl-settings-grid' },
            h('section', { className: 'gpl-card' },
              h('h3', { className: 'gpl-card-title' }, h(Icon, { name: 'folder', size: 16 }), t('dataDirTitle')),
              h('form', { onSubmit: submit },
                h('label', { className: 'gpl-field-label', htmlFor: 'gpl-data-dir' }, t('dataDirFieldLabel')),
                h('div', { className: 'gpl-form-row', style: { marginTop: '5px' } },
                  h('input', {
                    id: 'gpl-data-dir', className: 'gpl-input', type: 'text', value: dir, disabled: busy,
                    onChange: event => setDir(event.target.value), placeholder: t('dataDirPlaceholder', { default: snapshot.defaultDataDir }),
                    autoComplete: 'off', spellCheck: false, 'aria-label': t('dataDirFieldLabel'),
                    style: { marginTop: 0, minHeight: '37px', fontFamily: 'ui-monospace, "Cascadia Mono", Consolas, monospace' },
                  }),
                  h('button', { type: 'button', className: 'gpl-btn', disabled: busy, onClick: () => { void chooseFolder() } }, h(Icon, { name: 'folder', size: 15 }), t('pickFolder'))),
                h('p', { className: 'gpl-field-help' }, t('pickFolderHint')),
                h('p', { className: 'gpl-field-help' }, t('dataDirHelp')),
                h('div', { className: 'gpl-effective-path' },
                  h(Icon, { name: 'folder', size: 15 }),
                  h('div', { style: { minWidth: 0 } },
                    h('strong', null, snapshot.dataDirSource === 'custom' ? t('currentUsingCustom') : t('currentUsingDefault')),
                    h('code', null, snapshot.dataDir))),
                h('div', { className: 'gpl-form-actions' },
                  h('button', { type: 'submit', className: 'gpl-btn gpl-btn--primary', disabled: busy }, busy ? h(Spinner, null) : h(Icon, { name: 'check', size: 15 }), busy ? t('saving') : t('savePath')),
                  h('button', { type: 'button', className: 'gpl-btn', disabled: busy, onClick: () => { setDir(''); void save('') } }, h(Icon, { name: 'refresh', size: 14 }), t('useDefault'))),
                message ? h('div', { className: `gpl-form-message gpl-form-message--${message.kind === 'ok' ? 'ok' : 'err'}`, role: 'status' },
                  h(Icon, { name: message.kind === 'ok' ? 'check' : 'alert', size: 15 }), h('span', null, t(message.key))) : null)),
            h('section', { className: 'gpl-card' },
              h('h3', { className: 'gpl-card-title' }, h(Icon, { name: 'shield', size: 16 }), t('readOnlyTitle')),
              h('ul', { className: 'gpl-note-list' },
                h('li', { className: 'gpl-note-item' }, h(Icon, { name: 'database', size: 15 }), h('span', null, t('readOnlyBody'))),
                h('li', { className: 'gpl-note-item' }, h(Icon, { name: 'shield', size: 15 }), h('span', null, t('privacyBody'))),
                h('li', { className: 'gpl-note-item' }, h(Icon, { name: 'check', size: 15 }), h('span', null, t('dedupeBody'))),
                h('li', { className: 'gpl-note-item' }, h(Icon, { name: 'folder', size: 15 }), h('span', null, t('sourceDefaultPath', { path: snapshot.defaultDataDir })))))),
        h('section', { className: 'gpl-card gpl-source-card' },
          h('div', { className: 'gpl-section-head', style: { marginBottom: '8px' } },
            h('h3', { className: 'gpl-card-title', style: { marginBottom: 0 } }, h(Icon, { name: 'database', size: 16 }), t('sourcesTitle')),
            statusPill),
          statusNotice ? h('div', { className: 'gpl-warning', style: { marginBottom: '10px' } }, h(Icon, { name: 'alert', size: 16 }), h('span', null, t(statusNotice))) : null,
          h('p', { className: 'gpl-source-summary' }, t('sourceScanSummary', { matched: snapshot.scan.matchedFiles, sqlite: snapshot.scan.sqliteFiles, dbs: snapshot.scan.databaseCount, ms: snapshot.scan.elapsedMs })),
          snapshot.scan.candidatesTruncated ? h('div', { className: 'gpl-warning', style: { marginBottom: '10px' } }, h(Icon, { name: 'alert', size: 16 }), h('span', null, t('scanTruncated'))) : null,
          h('div', { className: 'gpl-table-wrap' },
            h('table', { className: 'gpl-table', style: { minWidth: '780px' } },
              h('thead', null, h('tr', null,
                h('th', { scope: 'col' }, t('sourceTableFile')), h('th', { scope: 'col' }, t('sourceTableStatus')), h('th', { scope: 'col', className: 'gpl-num' }, t('sourceTableRecords')),
                h('th', { scope: 'col', className: 'gpl-num' }, t('sourceTableUnique')), h('th', { scope: 'col', className: 'gpl-num' }, t('sourceTableDuplicates')), h('th', { scope: 'col' }, t('sourceTableNote')))),
              h('tbody', null, (snapshot.sources || []).map((source, index) => h('tr', { key: source.key + '-' + index },
                h('td', null, h('div', { className: 'gpl-source-file' },
                  h('code', { title: source.relativePath }, source.relativePath),
                  h('small', null, fmtBytes(source.sizeBytes)))),
                h('td', null, h(StatusPill, { status: source.status, t })),
                h('td', { className: 'gpl-num' }, fmt(source.validRows, 0, lang)),
                h('td', { className: 'gpl-num' }, fmt(source.uniqueRows, 0, lang)),
                h('td', { className: 'gpl-num' }, fmt(source.duplicates, 0, lang)),
                h('td', null, h('div', { className: 'gpl-source-note' }, sourceNote(source, t)))))))),
          h('div', { className: 'gpl-scan-foot' },
            h('span', null, t('snapshotTime', { time: dateText(snapshot.scannedAtMs / 1000, lang) })),
            h('code', { title: snapshot.dataDir }, snapshot.dataDir))),
        snapshot.diagnostics && snapshot.diagnostics.length ? h('div', { className: 'gpl-diag' },
          h('strong', null, t('diagnosticsTitle')),
          h('ul', null, snapshot.diagnostics.map((item, index) => h('li', { key: index }, `${item.name || '.'}: ${item.code}`)))) : null))
    }

    function EmptySnapshot({ snapshot, t, onOpenSources, onRefresh, refreshing }) {
      const path = snapshot.dataDir
      const status = snapshot.status
      const customMissing = status === 'missing' && snapshot.dataDirSource === 'custom'
      const titleKey = status === 'missing' ? (customMissing ? 'emptyMissingCustomTitle' : 'emptyMissingTitle') : status === 'not_directory' ? 'emptyNotDirTitle' : 'emptyNoSessionsTitle'
      const subKey = status === 'missing' ? (customMissing ? 'emptyMissingCustomSub' : 'emptyMissingSub') : status === 'not_directory' ? 'emptyNotDirSub' : 'emptyNoSessionsSub'
      const subText = status === 'ok'
        ? t(subKey)
        : interpolate(t(subKey), { path })
      return h('section', { className: 'gpl-panel' },
        h(EmptyBlock, { icon: 'folder', tone: 'warn', title: t(titleKey), text: subText },
          h('button', { type: 'button', className: 'gpl-btn gpl-btn--primary', onClick: onOpenSources }, h(Icon, { name: 'folder', size: 15 }), t('emptyActionSources')),
          h('button', { type: 'button', className: 'gpl-btn', onClick: onRefresh, disabled: refreshing }, refreshing ? h(Spinner, null) : h(Icon, { name: 'refresh', size: 14 }), t('emptyActionRefresh'))))
    }

    function GamePPPanel({ t, lang, pickDirectory, sendToAi }) {
      const rootRef = useRef(null)
      const detailRef = useRef(null)
      const hasSnapshotRef = useRef(false)
      const forceNextRef = useRef(false)
      const pendingResolversRef = useRef([])
      const [view, setView] = useState('ledger')
      const [snapshot, setSnapshot] = useState(null)
      const [initialLoading, setInitialLoading] = useState(true)
      const [refreshing, setRefreshing] = useState(false)
      const [snapshotError, setSnapshotError] = useState(null)
      const [refreshNonce, setRefreshNonce] = useState(0)
      const [selectedId, setSelectedId] = useState(null)
      const [selectedRecord, setSelectedRecord] = useState(null)
      const [recordLoading, setRecordLoading] = useState(false)
      const [recordError, setRecordError] = useState(null)
      const [recordRetry, setRecordRetry] = useState(0)
      const [detailTab, setDetailTab] = useState('overview')
      const [focusedAdvice, setFocusedAdvice] = useState(null)
      const [aiBusyScope, setAiBusyScope] = useState(null)
      const [aiError, setAiError] = useState(null)
      const [aiNotice, setAiNotice] = useState(null)
      const [search, setSearch] = useState('')
      const [range, setRange] = useState('all')
      const [sort, setSort] = useState('newest')
      const [listLimit, setListLimit] = useState(30)

      const triggerRefresh = (force = true) => {
        forceNextRef.current = force
        setRefreshNonce(value => value + 1)
        return new Promise(resolve => { pendingResolversRef.current.push(resolve) })
      }

      useEffect(() => {
        const force = forceNextRef.current
        forceNextRef.current = false
        let alive = true
        const controller = new AbortController()
        if (hasSnapshotRef.current) setRefreshing(true)
        else setInitialLoading(true)
        setSnapshotError(null)
        const run = async () => {
          let attempt = 0
          let outcomeSnapshot = null
          let outcomeError = null
          while (alive) {
            try {
              const data = await apiGet(`/snapshot?force=${force ? 1 : 0}&lang=${lang}`, lang, controller.signal)
              if (!alive) return
              hasSnapshotRef.current = true
              outcomeSnapshot = data
              setSnapshot(data)
              setSnapshotError(null)
              setSelectedId(previous => previous && data.sessions.some(item => item.id === previous) ? previous : (data.sessions[0]?.id ?? null))
              break
            } catch (error) {
              if (!alive || error.name === 'AbortError') return
              const retriable = error.code === 'NETWORK' || error.code === 'BACKEND_UNAVAILABLE' || error.status === 404 || error.status === 502 || error.status === 503
              if (retriable && attempt < 4) {
                attempt++
                await sleep(320 * attempt)
                continue
              }
              setSnapshotError(error)
              outcomeError = error
              break
            }
          }
          if (alive) {
            setInitialLoading(false)
            setRefreshing(false)
            const waiters = pendingResolversRef.current.splice(0)
            for (const resolve of waiters) resolve({ snapshot: outcomeSnapshot, error: outcomeError })
          }
        }
        void run()
        return () => { alive = false; controller.abort() }
      }, [lang, refreshNonce])

      useEffect(() => {
        if (!selectedId) {
          setSelectedRecord(null)
          setRecordError(null)
          setRecordLoading(false)
          return
        }
        let alive = true
        const controller = new AbortController()
        setRecordLoading(true)
        setRecordError(null)
        apiGet(`/record?id=${encodeURIComponent(selectedId)}&lang=${lang}`, lang, controller.signal)
          .then(data => { if (alive) setSelectedRecord(data) })
          .catch(error => { if (alive && error.name !== 'AbortError') setRecordError(error) })
          .finally(() => { if (alive) setRecordLoading(false) })
        return () => { alive = false; controller.abort() }
      }, [selectedId, lang, snapshot?.scannedAtMs, recordRetry])

      const filteredSessions = useMemo(() => {
        if (!snapshot || !snapshot.sessions) return []
        let start = null
        const now = Date.now() / 1000
        if (range === '30d') start = now - 30 * 86400
        else if (range === '90d') start = now - 90 * 86400
        else if (range === 'year') start = new Date(new Date().getFullYear(), 0, 1, 0, 0, 0).getTime() / 1000
        const query = search.trim().toLowerCase()
        const filtered = snapshot.sessions.filter(item => {
          if (start !== null && item.startTime < start) return false
          if (query && !`${item.game || ''} ${item.executable || ''}`.toLowerCase().includes(query)) return false
          return true
        })
        const lowRatio = item => (item.fps > 0 && item.low1 > 0 ? item.low1 / item.fps : Number.POSITIVE_INFINITY)
        const sorted = [...filtered]
        if (sort === 'oldest') sorted.sort((a, b) => a.startTime - b.startTime)
        else if (sort === 'fps_asc') sorted.sort((a, b) => (a.fps ?? Number.POSITIVE_INFINITY) - (b.fps ?? Number.POSITIVE_INFINITY) || b.startTime - a.startTime)
        else if (sort === 'fps_desc') sorted.sort((a, b) => (b.fps ?? -1) - (a.fps ?? -1) || b.startTime - a.startTime)
        else if (sort === 'stutter_desc') sorted.sort((a, b) => lowRatio(a) - lowRatio(b) || b.startTime - a.startTime)
        else if (sort === 'duration_desc') sorted.sort((a, b) => (b.durationSec ?? -1) - (a.durationSec ?? -1) || b.startTime - a.startTime)
        else sorted.sort((a, b) => b.startTime - a.startTime)
        return sorted
      }, [snapshot, search, range, sort])
      const visibleSessions = filteredSessions.slice(0, listLimit)

      const usable = Boolean(snapshot && snapshot.status === 'ok' && snapshot.overview.sessions > 0)
      const currentRecord = selectedRecord && selectedId && selectedRecord.record.id === selectedId ? selectedRecord : null
      const counts = snapshot?.overview?.priorityCounts || { high: 0, medium: 0, low: 0 }
      const attention = (counts.high || 0) + (counts.medium || 0)

      useEffect(() => {
        if (view !== 'ledger' || !usable) return
        if (!filteredSessions.length) {
          setSelectedId(null)
          setDetailTab('overview')
          setFocusedAdvice(null)
          return
        }
        const exists = Boolean(selectedId) && filteredSessions.some(item => item.id === selectedId)
        if (!exists) {
          setSelectedId(filteredSessions[0].id)
          setDetailTab('overview')
          setFocusedAdvice(null)
        }
      }, [filteredSessions, view, usable])

      useEffect(() => {
        if (view !== 'ledger' || !selectedId || !rootRef.current) return
        const row = rootRef.current.querySelector('[data-selected-row="true"]')
        if (row && typeof row.scrollIntoView === 'function') row.scrollIntoView({ block: 'nearest' })
      }, [selectedId, listLimit, view])

      const scrollDetail = (delay = 110) => {
        setTimeout(() => {
          if (detailRef.current && typeof detailRef.current.scrollIntoView === 'function') {
            detailRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
          }
        }, delay)
      }
      const switchView = next => {
        if (next !== 'ledger') setFocusedAdvice(null)
        setAiError(null)
        setAiNotice(null)
        setView(next)
        if (rootRef.current) rootRef.current.scrollTo({ top: 0, behavior: 'smooth' })
      }
      const selectSession = id => {
        setFocusedAdvice(null)
        setAiError(null)
        setAiNotice(null)
        setSelectedId(id)
        setDetailTab('overview')
        if (rootRef.current && rootRef.current.clientWidth <= 900) scrollDetail()
      }
      const openRecord = (recordId, sourceCard = null) => {
        const targetIndex = snapshot ? snapshot.sessions.findIndex(item => item.id === recordId) : -1
        setSearch('')
        setRange('all')
        setSort('newest')
        setListLimit(Math.max(30, targetIndex + 1))
        setDetailTab('advice')
        setFocusedAdvice(sourceCard || null)
        setAiError(null)
        setAiNotice(null)
        setSelectedId(recordId)
        setView('ledger')
        if (rootRef.current) rootRef.current.scrollTo({ top: 0, behavior: 'auto' })
        scrollDetail(140)
      }
      const backToAdviceCenter = () => {
        setFocusedAdvice(null)
        setAiError(null)
        setAiNotice(null)
        setView('advice')
        if (rootRef.current) rootRef.current.scrollTo({ top: 0, behavior: 'smooth' })
      }
      const runAi = async scope => {
        if (aiBusyScope) return
        setAiError(null)
        setAiNotice(null)
        setAiBusyScope(scope)
        try {
          if (scope === 'record') {
            if (!selectedId) {
              const error = new Error('No record selected')
              error.code = 'NO_DATA'
              throw error
            }
            const exported = await apiGet(`/export?scope=record&id=${encodeURIComponent(selectedId)}&lang=${lang}`, lang)
            if (!exported || typeof exported.prompt !== 'string' || !exported.prompt.trim()) {
              const error = new Error('Empty export')
              error.code = 'NO_DATA'
              throw error
            }
            if (typeof sendToAi !== 'function') {
              const error = new Error('AI transport is unavailable')
              error.code = 'AI_SESSION_SERVICE'
              throw error
            }
            const delivery = await sendToAi(exported.prompt, lang)
            if (delivery && delivery.navigated === false) setAiNotice('aiSentNoNav')
          } else {
            if (!usable) {
              const error = new Error('No data to export')
              error.code = 'NO_DATA'
              throw error
            }
            const exported = await apiGet(`/export?scope=overview&lang=${lang}`, lang)
            if (!exported || typeof exported.prompt !== 'string' || !exported.prompt.trim()) {
              const error = new Error('Empty export')
              error.code = 'NO_DATA'
              throw error
            }
            if (typeof sendToAi !== 'function') {
              const error = new Error('AI transport is unavailable')
              error.code = 'AI_SESSION_SERVICE'
              throw error
            }
            const delivery = await sendToAi(exported.prompt, lang)
            if (delivery && delivery.navigated === false) setAiNotice('aiSentNoNav')
          }
        } catch (error) {
          setAiError({ key: aiErrorKey(error) })
        } finally {
          setAiBusyScope(null)
        }
      }

      const header = h('header', { className: 'gpl-header' },
        h('div', { className: 'gpl-brand' },
          h('div', { className: 'gpl-mark' }, h(BrandMark, { size: 31 })),
          h('div', { style: { minWidth: 0 } },
            h('p', { className: 'gpl-eyebrow' }, t('eyebrow')),
            h('h1', { className: 'gpl-title' }, t('title')),
            h('p', { className: 'gpl-subtitle' }, t('subtitle')))),
        h('div', { className: 'gpl-header-actions' },
          snapshot ? h('button', {
            type: 'button', className: 'gpl-pathchip', title: `${t('currentPathLabel')}：${snapshot.dataDir}`.replace('：', lang === 'zh' ? '：' : ': '),
            onClick: () => switchView('sources'),
          }, h(Icon, { name: 'folder', size: 16, className: 'gpl-pathchip-icon' }),
          h('span', { className: 'gpl-pathchip-text' },
            h('span', { className: 'gpl-pathchip-label' }, snapshot.status === 'ok' ? (snapshot.dataDirSource === 'custom' ? t('pathCustom') : t('pathDefault')) : t('pathMissing')),
            h('span', { className: 'gpl-pathchip-path' }, snapshot.dataDir))) : null,
          h('button', {
            type: 'button', className: 'gpl-btn gpl-btn--primary', disabled: refreshing || (initialLoading && !snapshot),
            title: t('refreshTitle'), onClick: () => triggerRefresh(true),
          }, refreshing ? h(Spinner, null) : h(Icon, { name: 'refresh', size: 15 }), refreshing ? t('refreshing') : t('refresh'))))

      const tabBar = h('div', { className: 'gpl-tabs', role: 'tablist', 'aria-label': t('nav') },
        h('button', { type: 'button', role: 'tab', className: 'gpl-tab', 'aria-selected': view === 'ledger', onClick: () => switchView('ledger') },
          h(Icon, { name: 'list', size: 15 }), t('tabLedger')),
        h('button', { type: 'button', role: 'tab', className: 'gpl-tab', 'aria-selected': view === 'advice', onClick: () => switchView('advice') },
          h(Icon, { name: 'spark', size: 15 }), t('tabAdvice'),
          attention > 0 ? h('span', { className: 'gpl-tab-badge', 'aria-label': t('adviceBadgeAria', { count: attention }) }, attention) : null),
        h('button', { type: 'button', role: 'tab', className: 'gpl-tab', 'aria-selected': view === 'sources', onClick: () => switchView('sources') },
          h(Icon, { name: 'folder', size: 15 }), t('tabSources')))

      let kpis = null
      if (snapshot && usable && view !== 'sources') {
        const overview = snapshot.overview
        const attentionVariant = attention === 0 ? 'ok' : 'warn'
        kpis = h('div', { className: 'gpl-kpis' },
          h('div', { className: 'gpl-kpi' },
            h('div', { className: 'gpl-kpi-top' }, h('span', { className: 'gpl-kpi-label' }, t('kpiSessions')), h(Icon, { name: 'list', size: 16, className: 'gpl-kpi-icon' })),
            h('div', { className: 'gpl-kpi-value' }, fmt(overview.sessions, 0, lang)),
            h('div', { className: 'gpl-kpi-sub' }, t('kpiSessionsSub', { games: overview.gameCount, duplicates: snapshot.scan.duplicates }))),
          h('div', { className: 'gpl-kpi' },
            h('div', { className: 'gpl-kpi-top' }, h('span', { className: 'gpl-kpi-label' }, t('kpiHours')), h(Icon, { name: 'clock', size: 16, className: 'gpl-kpi-icon' })),
            h('div', { className: 'gpl-kpi-value' }, fmt(overview.totalDurationHours, 1, lang), h('span', { className: 'gpl-kpi-unit' }, t('unitHours'))),
            h('div', { className: 'gpl-kpi-sub' }, t('kpiHoursSub', { duration: formatDuration(overview.totalDurationSec / Math.max(1, overview.sessions), t, true) }))),
          h('div', { className: 'gpl-kpi' },
            h('div', { className: 'gpl-kpi-top' }, h('span', { className: 'gpl-kpi-label' }, t('kpiMedianFps')), h(Icon, { name: 'chart', size: 16, className: 'gpl-kpi-icon' })),
            h('div', { className: 'gpl-kpi-value' }, overview.medianFps !== null ? fmt(overview.medianFps, 1, lang) : '—', overview.medianFps !== null ? h('span', { className: 'gpl-kpi-unit' }, t('unitFps')) : null),
            h('div', { className: 'gpl-kpi-sub' }, t('kpiFpsSub', { withFps: overview.sessionsWithFps, total: overview.sessions }))),
          h('div', { className: `gpl-kpi gpl-kpi--${attentionVariant}` },
            h('div', { className: 'gpl-kpi-top' }, h('span', { className: 'gpl-kpi-label' }, t('kpiAttention')), h(Icon, { name: 'spark', size: 16, className: 'gpl-kpi-icon' })),
            h('div', { className: 'gpl-kpi-value' }, fmt(attention, 0, lang)),
            h('div', { className: 'gpl-kpi-sub' }, attention === 0 ? t('kpiAttentionCalm') : t('kpiAttentionSub', { high: counts.high || 0, medium: counts.medium || 0, low: counts.low || 0 }))))
      }

      let mainContent
      if (initialLoading && !snapshot) {
        mainContent = h('section', { className: 'gpl-panel' }, h('div', { className: 'gpl-loading-block gpl-loading-block--tall' }, h(Spinner, { large: true }), h('span', null, t('loading'))))
      } else if (!snapshot) {
        mainContent = h('section', { className: 'gpl-panel' },
          h(EmptyBlock, { icon: 'alert', tone: 'warn', title: t('refreshErrorTitle'), text: t(errorKey(snapshotError)) },
            h('button', { type: 'button', className: 'gpl-btn gpl-btn--primary', onClick: () => triggerRefresh(true) }, h(Icon, { name: 'refresh', size: 14 }), t('retryScan'))))
      } else if (view === 'sources') {
        mainContent = h(SourcesSettings, { snapshot, t, lang, onRefresh: triggerRefresh, pickDirectory })
      } else if (!usable) {
        mainContent = h(EmptySnapshot, { snapshot, t, onOpenSources: () => switchView('sources'), onRefresh: () => triggerRefresh(true), refreshing })
      } else if (view === 'advice') {
        mainContent = h(AdviceCenter, {
          snapshot, t, lang, onOpenRecord: openRecord, aiBusyScope,
          onAnalyzeOverview: () => { void runAi('overview') },
        })
      } else {
        const selectedVisible = Boolean(selectedId) && filteredSessions.some(item => item.id === selectedId)
        let detailContent
        if (!filteredSessions.length) {
          detailContent = h('section', { className: 'gpl-panel gpl-detail' },
            h('div', { className: 'gpl-detail-placeholder' },
              h('div', { className: 'gpl-empty-icon' }, h(Icon, { name: 'search', size: 23 })),
              h('strong', null, t('listEmptyTitle')),
              h('span', null, t('detailMissing'))))
        } else if (recordError) {
          detailContent = h('section', { className: 'gpl-panel gpl-detail' },
            h('div', { className: 'gpl-detail-placeholder' },
              h('div', { className: 'gpl-empty-icon gpl-empty-icon--warn' }, h(Icon, { name: 'alert', size: 23 })),
              h('strong', null, t('detailErrorTitle')),
              h('span', null, t(errorKey(recordError))),
              h('button', { type: 'button', className: 'gpl-btn gpl-btn--primary gpl-btn--tiny', onClick: () => setRecordRetry(value => value + 1) }, h(Icon, { name: 'refresh', size: 13 }), t('retry'))))
        } else if (selectedId && (recordLoading || !selectedVisible) && !(currentRecord && selectedVisible)) {
          detailContent = h('section', { className: 'gpl-panel gpl-detail' },
            h('div', { className: 'gpl-detail-placeholder' }, h(Spinner, { large: true }), h('span', null, t('detailLoading'))))
        } else if (currentRecord && selectedVisible) {
          detailContent = h(SessionDetail, {
            key: currentRecord.record.id, record: currentRecord, snapshot, detailTab, setDetailTab, t, lang,
            focusedAdvice, onBackToAdviceCenter: backToAdviceCenter,
            onAnalyzeRecord: () => { void runAi('record') }, aiBusyScope,
          })
        } else {
          detailContent = h('section', { className: 'gpl-panel gpl-detail' },
            h('div', { className: 'gpl-detail-placeholder' },
              h('div', { className: 'gpl-empty-icon' }, h(Icon, { name: 'chart', size: 23 })),
              h('strong', null, t('detailEmptyTitle')),
              h('span', null, t('detailEmptyHint'))))
        }
        const listPanel = h('section', { className: 'gpl-panel gpl-list-panel' },
          h('div', { className: 'gpl-panel-head' },
            h('h2', { className: 'gpl-panel-title' }, h(Icon, { name: 'list', size: 15 }), t('listTitle')),
            h('span', { className: 'gpl-panel-count' }, t('listCount', { count: filteredSessions.length }))),
          h('div', { className: 'gpl-list-controls' },
            h('div', { className: 'gpl-search' },
              h(Icon, { name: 'search', size: 14, className: 'gpl-search-icon' }),
              h('input', {
                type: 'search', className: 'gpl-input', value: search, placeholder: t('searchPlaceholder'), 'aria-label': t('searchPlaceholder'),
                autoComplete: 'off', spellCheck: false, onChange: event => { setSearch(event.target.value); setListLimit(30) },
              })),
            h('div', { className: 'gpl-control-row' },
              h('select', { className: 'gpl-select', value: range, 'aria-label': t('rangeAria'), onChange: event => { setRange(event.target.value); setListLimit(30) } },
                [['all', 'filterAll'], ['30d', 'range30'], ['90d', 'range90'], ['year', 'rangeYear']].map(([value, key]) => h('option', { key, value }, t(key)))),
              h('select', { className: 'gpl-select', value: sort, 'aria-label': t('sortAria'), onChange: event => { setSort(event.target.value); setListLimit(30) } },
                [['newest', 'sortNewest'], ['fps_asc', 'sortFpsLow'], ['fps_desc', 'sortFpsHigh'], ['stutter_desc', 'sortStutter'], ['duration_desc', 'sortDuration']].map(([value, key]) => h('option', { key, value }, t(key)))))),
          filteredSessions.length
            ? h(React.Fragment, null,
              h('div', { className: 'gpl-session-list' },
                visibleSessions.map(item => {
                  const priority = item.adviceCounts.high > 0 ? 'high' : item.adviceCounts.medium > 0 ? 'medium' : null
                  return h('button', {
                    key: item.id, type: 'button', className: 'gpl-session', 'aria-pressed': selectedId === item.id,
                    'data-selected-row': selectedId === item.id ? 'true' : undefined,
                    onClick: () => selectSession(item.id),
                  },
                  h('span', { className: 'gpl-session-main' },
                    h('span', { className: 'gpl-session-game' },
                      h('span', { className: 'gpl-session-name', title: item.game || t('unknownGame') }, item.game || t('unknownGame')),
                      priority ? h('span', { className: `gpl-prio-dot gpl-prio-${priority}` }) : null),
                    h('span', { className: 'gpl-session-meta' }, `${dateText(item.startTime, lang, true)} · ${formatDuration(item.durationSec, t, true)}`)),
                  h('span', { className: 'gpl-session-side' },
                    h('span', { className: 'gpl-session-fps' + (item.fps === null || item.fps === undefined ? ' gpl-session-fps--none' : '') }, item.fps !== null && item.fps !== undefined ? `${fmt(item.fps, 0, lang)} FPS` : t('noFps')),
                    h('span', { className: 'gpl-session-low' }, item.low1 !== null && item.low1 !== undefined ? `1% Low ${fmt(item.low1, 0, lang)}` : '1% Low —')))
                })),
              visibleSessions.length < filteredSessions.length
                ? h('div', { className: 'gpl-list-more' }, h('button', { type: 'button', className: 'gpl-btn gpl-btn--tiny', onClick: () => setListLimit(value => value + 30) }, t('loadMore', { count: filteredSessions.length - visibleSessions.length })))
                : null)
            : h('div', { className: 'gpl-list-empty' }, h(Icon, { name: 'search', size: 21 }), h('strong', null, t('listEmptyTitle')), h('span', null, t('listEmptyHint'))))
        mainContent = h('div', { className: 'gpl-workspace' }, listPanel,
          h('div', { ref: detailRef, style: { minWidth: 0, scrollMarginTop: '14px' } }, detailContent))
      }

      const refreshBanner = snapshot && snapshotError ? h('div', { className: 'gpl-warning gpl-warning--error gpl-alert-panel', role: 'alert' },
        h(Icon, { name: 'alert', size: 16 }),
        h('span', null, `${t('refreshErrorTitle')}：${t(errorKey(snapshotError))}`.replace('：', lang === 'zh' ? '：' : ': ')),
        h('button', { type: 'button', className: 'gpl-btn gpl-btn--tiny', disabled: refreshing, onClick: () => triggerRefresh(true) }, refreshing ? h(Spinner, null) : h(Icon, { name: 'refresh', size: 13 }), t('retry'))) : null
      const aiBanner = aiError ? h('div', { className: 'gpl-warning gpl-warning--error gpl-alert-panel', role: 'alert' },
        h(Icon, { name: 'alert', size: 16 }),
        h('span', null, `${t('aiFailed')}${lang === 'zh' ? '：' : ': '}${t(aiError.key)}`),
        h('button', { type: 'button', className: 'gpl-btn gpl-btn--tiny', onClick: () => setAiError(null) }, t('aiDismiss'))) : null
      const aiNoticeBanner = aiNotice ? h('div', { className: 'gpl-warning gpl-alert-panel', role: 'status' },
        h(Icon, { name: 'info', size: 16 }),
        h('span', null, t(aiNotice)),
        h('button', { type: 'button', className: 'gpl-btn gpl-btn--tiny', onClick: () => setAiNotice(null) }, t('aiDismiss'))) : null

      return h('div', { className: 'gpl-shell', ref: rootRef },
        h('style', null, CSS),
        h('div', { className: 'gpl-wrap' },
          header, tabBar, kpis,
          refreshBanner, aiBanner, aiNoticeBanner,
          mainContent,
          h('footer', { className: 'gpl-footer' },
            h('span', { className: 'gpl-footer-main' }, h(Icon, { name: 'shield', size: 13 }), t('footerNote')),
            snapshot ? h('span', null, t('snapshotTime', { time: dateText(snapshot.scannedAtMs / 1000, lang) })) : null)))
    }

    function SidebarPanelIcon({ size }) {
      return h('span', { style: { display: 'grid', placeItems: 'center', width: '100%', height: '100%' }, 'aria-hidden': true },
        h(Icon, { name: 'pulse', size: typeof size === 'number' && size > 0 ? size : 20, strokeWidth: 1.85 }))
    }

    function apply(ctx) {
      ctx.effect(() => ctx.locale.register(NS, { zh: ZH, en: EN }), 'gamepp-lite: locale')
      const boundT = ctx.locale.bind(NS)
      const subscribeLocale = listener => ctx.locale.subscribe(listener)
      const readLocale = () => ctx.locale.getSnapshot().active
      const pickDirectory = async () => {
        const service = ctx.get('uiWorkspace')
        if (!service || typeof service.pickDirectory !== 'function') throw new Error('Directory picker is unavailable')
        const picked = await service.pickDirectory()
        return typeof picked === 'string' ? picked : null
      }
      const aiFailure = (code, message) => {
        const error = new Error(message || code)
        error.code = code
        return error
      }
      const withTimeout = (promise, ms, code = 'AI_TIMEOUT') => new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(aiFailure(code, 'Timed out waiting for DSH')), ms)
        Promise.resolve(promise).then(value => {
          clearTimeout(timer)
          resolve(value)
        }, error => {
          clearTimeout(timer)
          reject(error)
        })
      })
      const readMainSession = service => {
        try {
          const state = service.list.getSnapshot()
          const rows = state && state.byId && typeof state.byId === 'object' ? Object.values(state.byId) : []
          const mainRow = rows.find(row => row && ((row.retainedBy && row.retainedBy.mainView) || 0) > 0)
          const phase = state ? state.phase : undefined
          return {
            id: mainRow && mainRow.id ? mainRow.id : null,
            rows,
            ready: phase === 'ready' || (phase === undefined && rows.length > 0),
          }
        } catch {
          return { id: null, rows: [], ready: false }
        }
      }
      const waitForMainSession = (service, timeoutMs) => new Promise(resolve => {
        let finished = false
        let timer = null
        let unsubscribe = null
        const finish = result => {
          if (finished) return
          finished = true
          if (timer !== null) clearTimeout(timer)
          if (typeof unsubscribe === 'function') {
            try { unsubscribe() } catch { /* already removed */ }
          }
          resolve(result)
        }
        const check = () => {
          const state = readMainSession(service)
          if (state.id || state.ready) finish(state)
        }
        try {
          const off = typeof service.list.subscribe === 'function' ? service.list.subscribe(check) : null
          if (typeof off === 'function') {
            if (finished) {
              try { off() } catch { /* already removed */ }
            } else {
              unsubscribe = off
            }
          }
        } catch {
          unsubscribe = null
        }
        if (finished) return
        check()
        if (!finished) timer = setTimeout(() => finish(readMainSession(service)), timeoutMs)
      })
      const newSessionOptions = (rows, mainId) => {
        try {
          const workspacesService = ctx.get('workspaces')
          const workspaceState = workspacesService && workspacesService.list ? workspacesService.list.getSnapshot() : null
          const items = workspaceState && Array.isArray(workspaceState.items) ? workspaceState.items.filter(Boolean) : []
          if (!items.length) return {}
          const mainRow = mainId ? rows.find(row => row && row.id === mainId) : null
          if (mainRow) {
            const mainWorkspace = items.find(item => Array.isArray(item.sessionIds) && item.sessionIds.includes(mainRow.id))
            return mainWorkspace && mainWorkspace.workspaceId ? { workspaceId: mainWorkspace.workspaceId } : {}
          }
          const latest = rows
            .filter(row => row && row.id && row.origin !== 'subagent')
            .sort((a, b) => (Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0))[0]
          const inWorkspace = latest ? items.find(item => Array.isArray(item.sessionIds) && item.sessionIds.includes(latest.id)) : null
          const target = inWorkspace || items[0]
          return target && target.workspaceId ? { workspaceId: target.workspaceId } : {}
        } catch {
          return {}
        }
      }
      const sendToAi = async prompt => {
        const sessionsService = ctx.get('sessions')
        if (!sessionsService || !sessionsService.list) throw aiFailure('AI_SESSION_SERVICE', 'DSH sessions service is unavailable')
        if (typeof sessionsService.create !== 'function') throw aiFailure('AI_CREATE_FAILED', 'Creating a new DSH conversation is unavailable')
        let state = readMainSession(sessionsService)
        if (!state.ready) {
          try {
            state = await withTimeout(waitForMainSession(sessionsService, 1500), 2000, 'AI_SESSION_LIST_TIMEOUT')
          } catch {
            // A new conversation can still be created when the catalog is slow;
            // workspace selection simply falls back to the Workspace list.
          }
        }
        // Every AI analysis click creates its own conversation. The currently
        // selected conversation is never modified; it is only used to choose
        // which Workspace should own the new conversation.
        let targetId = null
        try {
          targetId = await withTimeout(sessionsService.create(newSessionOptions(state.rows, state.id)), 10000)
        } catch (error) {
          if (error && error.code === 'AI_TIMEOUT') throw error
          throw aiFailure('AI_CREATE_FAILED', String((error && error.message) || error))
        }
        if (!targetId) throw aiFailure('AI_CREATE_FAILED', 'No new DSH conversation was created')
        let temporary = null
        try {
          let session = null
          try {
            const borrowed = typeof sessionsService.binding === 'function' ? sessionsService.binding(targetId) : null
            session = borrowed && borrowed.session ? borrowed.session : null
          } catch {
            session = null
          }
          if (!session) {
            if (typeof sessionsService.retain !== 'function') throw new Error('Session reference API is unavailable')
            const controller = new AbortController()
            const timer = setTimeout(() => controller.abort(), 8000)
            try {
              temporary = sessionsService.retain(targetId, { source: 'controllerOperation', connection: true, signal: controller.signal })
              const binding = await temporary.ready
              session = binding && binding.session ? binding.session : null
            } catch (error) {
              if (controller.signal.aborted) throw aiFailure('AI_TIMEOUT', 'Timed out opening the DSH conversation')
              throw error
            } finally {
              clearTimeout(timer)
            }
          }
          if (!session || typeof session.prompt !== 'function') throw new Error('Session binding is unavailable')
          let result
          const promptController = new AbortController()
          const promptTimer = setTimeout(() => promptController.abort(), 20000)
          try {
            result = await session.prompt([{ type: 'text', text: prompt }], 'queue', promptController.signal)
          } catch (error) {
            if (promptController.signal.aborted) throw aiFailure('AI_TIMEOUT', 'Timed out sending the DSH AI request')
            throw aiFailure('AI_SEND_FAILED', String((error && error.message) || error))
          } finally {
            clearTimeout(promptTimer)
          }
          if (!result || result.ok !== true) {
            throw aiFailure('AI_SEND_REJECTED', result && result.error ? (result.error.code || result.error.message) : 'Prompt was not accepted')
          }
          // The prompt is accepted from here on; never report a later navigation
          // problem as a send failure, or the user may send it twice.
          const uiWorkspace = ctx.get('uiWorkspace')
          let openedNew = false
          try {
            if (uiWorkspace && typeof uiWorkspace.openSession === 'function') {
              uiWorkspace.openSession(targetId)
              openedNew = true
            }
          } catch {
            openedNew = false
          }
          const layout = ctx.get('layout')
          let panelSwitched = false
          try {
            if (layout && typeof layout.selectPanel === 'function') {
              layout.selectPanel(null)
              panelSwitched = true
            }
          } catch {
            panelSwitched = false
          }
          return { sessionId: targetId, createdSession: true, navigated: openedNew && panelSwitched }
        } catch (error) {
          if (error && typeof error.code === 'string' && error.code.startsWith('AI_')) throw error
          throw aiFailure('AI_SEND_FAILED', String((error && error.message) || error))
        } finally {
          if (temporary) {
            try { temporary.release() } catch { /* already released */ }
          }
        }
      }
      function MainEntry(props) {
        const active = useSyncExternalStore(subscribeLocale, readLocale)
        const lang = String(active || 'zh').toLowerCase().startsWith('zh') ? 'zh' : 'en'
        return h(GamePPPanel, Object.assign({}, props, { lang, pickDirectory, sendToAi, t: typeof props.t === 'function' ? props.t : boundT }))
      }
      ctx.slots.inject('main', () => ctx.slots.register({
        name: 'main', key: PANEL_ID, locale: NS,
      }, MainEntry))
      ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
        name: 'sidebar.panellist', id: PANEL_ID, order: 30, label: () => boundT('nav'), locale: NS,
      }, SidebarPanelIcon))
    }

    return { inject: ['slots', 'locale'], apply }
  },
})
