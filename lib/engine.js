/**
 * Read-only GamePP Lite performance data engine.
 *
 * No dependencies beyond Node.js built-ins. The plugin's Host route, agent
 * tool and test suite all use this module so "one operation" has one
 * implementation. User databases are opened read-only and are never changed.
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'

export const SQLITE_MAGIC = 'SQLite format 3\u0000'
export const MAX_SCAN_FILES = 6000
export const MAX_SCAN_DEPTH = 6
export const MAX_DATABASE_BYTES = 4 * 1024 * 1024 * 1024
export const MAX_PROCESS_SNAPSHOTS = 240
export const MAX_SERIES_POINTS = 180
const DEFAULT_CACHE_MS = 30_000

const CANDIDATE_EXTENSIONS = new Set(['.dll', '.db', '.sqlite', '.sqlite3'])
const SKIPPED_DIRECTORIES = new Set(['node_modules', '.git', '$recycle.bin', 'system volume information'])

const METRIC_DEFS = [
  ['fps', 'fps', 'avgFps'], ['fps1', 'low1', 'low1Fps'], ['fps01', 'low01', 'low01Fps'],
  ['fps_game', 'fpsGame', 'fpsGame'], ['fps_gen', 'fpsGen', 'fpsGen'], ['fps_fg_type', 'fpsFgType', 'fpsFgType'],
  ['fps1low_game', 'low1Game', 'low1Game'], ['fps01low_game', 'low01Game', 'low01Game'],
  ['frametime', 'frameTime', 'frameTimeMs'], ['frameTime_game', 'frameTimeGame', 'frameTimeGameMs'],
  ['mouseEventRate', 'mouseEventRate', 'mouseEventRate'],
  ['cputemperature', 'cpuTemp', 'cpuTemp'], ['cpuclock', 'cpuClock', 'cpuClockMhz'],
  ['cpuclockAVG', 'cpuClockAvg', 'cpuClockAvgMhz'], ['cpuload', 'cpuLoad', 'cpuLoad'],
  ['cpupower', 'cpuPower', 'cpuPowerW'], ['cpuvoltage', 'cpuVoltage', 'cpuVoltageV'],
  ['gputemperature', 'gpuTemp', 'gpuTemp'], ['gpuhotspottemp', 'gpuHotspot', 'gpuHotspotTemp'],
  ['gpuclock', 'gpuClock', 'gpuClockMhz'], ['gpuload', 'gpuLoad', 'gpuLoad'],
  ['gpuload1', 'gpuLoadD3d', 'gpuLoadD3d'], ['gpupower', 'gpuPower', 'gpuPowerW'],
  ['gpuvoltage', 'gpuVoltage', 'gpuVoltageV'], ['gpumemoryload', 'vramLoad', 'vramLoad'],
  ['gpumemorytemp', 'vramTemp', 'vramTemp'], ['gpumemoryclock', 'vramClock', 'vramClockMhz'],
  ['memory', 'ramLoad', 'ramLoad'], ['memorytemperature', 'ramTemp', 'ramTemp'],
  ['disk_load', 'diskLoad', 'diskLoad'], ['disk_temp', 'diskTemp', 'diskTemp'],
  ['ddr5temperature', 'ddr5Temp', 'ddr5Temp'], ['ddr5voltage', 'ddr5Voltage', 'ddr5VoltageV'],
  ['pageFaultDelta', 'pageFaultDelta', 'pageFaultDelta'],
]
const METRIC_LOOKUP = new Map(METRIC_DEFS.map(([key, short, unitKey]) => [key, [short, unitKey]]))

const SERIES_COLUMNS = [
  ['fps', 'fps'], ['fps1', 'low1'], ['fps01', 'low01'], ['cpuclock', 'cpuClock'], ['cputemperature', 'cpuTemp'],
  ['cpuload', 'cpuLoad'], ['cpupower', 'cpuPower'], ['gpuclock', 'gpuClock'], ['gputemperature', 'gpuTemp'],
  ['gpuload', 'gpuLoad'], ['gpuload1', 'gpuLoadD3d'], ['gpupower', 'gpuPower'], ['gpumemoryload', 'vramLoad'],
  ['memory', 'ramLoad'], ['frametime', 'frameTime'], ['frameTime_game', 'frameTimeGame'],
]

const SYSTEM_PROCESSES = new Set([
  'system', 'system idle process', 'idle', 'registry', 'memory compression', 'secure system', 'smss.exe',
  'csrss.exe', 'wininit.exe', 'services.exe', 'lsass.exe', 'winlogon.exe', 'fontdrvhost.exe', 'dwm.exe',
  'explorer.exe', 'svchost.exe', 'sihost.exe', 'taskhostw.exe', 'ctfmon.exe', 'runtimebroker.exe',
  'searchhost.exe', 'startmenuexperiencehost.exe', 'shellexperiencehost.exe', 'textinputhost.exe',
  'conhost.exe', 'dllhost.exe', 'audiodg.exe', 'spoolsv.exe', 'msmpeng.exe', 'nissrv.exe', 'wlanext.exe',
  'securityhealthservice.exe', 'securityhealthsystray.exe', 'smartscreen.exe', 'applicationframehost.exe',
  'gamepplite.exe', 'gamepp.exe', 'msedgewebview2.exe',
])
const PRIORITY_RANK = { high: 3, medium: 2, low: 1 }

const ADVICE_COPY = {
  frame_stability: {
    category: 'frame',
    zh: {
      title: '帧时间稳定性偏弱',
      summary: '平均帧率 {fps} FPS，但 1% Low 为 {low1} FPS，只有平均帧的 {ratio}%{low01}。',
      actions: [
        '先结合“趋势”页定位卡顿时刻，留意是否集中在加载、切图、开镜或战斗爆发时。',
        '尝试把帧率上限设在接近 1% Low 的稳定值，并开启显示器的 VRR / G-Sync / FreeSync（若支持）。',
        '关闭覆盖层、录屏和占用 CPU 的后台应用，再逐项调整阴影、人群密度、光线追踪等更吃 CPU 的画质项。',
      ],
      caveat: '1% Low 来自游戏加加的场次汇总，只能说明稳定性偏弱，不能单独证明卡顿原因。',
    },
    en: {
      title: 'Frame-time consistency is weak',
      summary: 'Average FPS is {fps}, but 1% Low is only {low1} FPS ({ratio}% of the average){low01}.',
      actions: [
        'Use the Trends tab to locate when stutters happen: loading, map transitions, scoping or combat spikes.',
        'Try a frame cap near the 1% Low value and enable VRR / G-Sync / FreeSync if your display supports it.',
        'Close overlays, recording tools and CPU-heavy background apps, then lower CPU-heavy settings such as shadows, crowd density or ray tracing.',
      ],
      caveat: 'The 1% Low is a per-session summary from GamePP Lite. It shows weak consistency, not the exact cause.',
    },
  },
  gpu_thermal: {
    category: 'thermal',
    zh: {
      title: '显卡温度偏高',
      summary: '本场 GPU 最高温度达到 {max}{avg}。持续高温可能让显卡降频，表现为帧率随时间下降。',
      actions: [
        '检查机箱进出风是否顺畅，清理显卡和机箱防尘网的积灰。',
        '确认风扇曲线随温度正常提速；可尝试给显卡做小幅降压或设定合理的功耗上限。',
        '若显卡已使用多年且硅脂老化，评估更换导热硅脂/导热垫，并确认显存与供电区域也有良好风道。',
      ],
      caveat: '温度来自游戏加加记录的传感器读数；不同型号的温控阈值不同，请以显卡规格为准。',
    },
    en: {
      title: 'GPU temperature is high',
      summary: 'The recorded GPU peak was {max}{avg}. Sustained heat can make the card reduce clocks and lose FPS over time.',
      actions: [
        'Check case intake/exhaust airflow and clean dust from the GPU cooler and case filters.',
        'Verify that the fan curve ramps up under load; consider a modest undervolt or a sensible power limit.',
        'For an older card, consider fresh thermal paste/pads and check airflow over the memory and VRM areas.',
      ],
      caveat: 'This is a sensor reading stored by GamePP Lite. Thermal limits differ by GPU model.',
    },
  },
  cpu_thermal: {
    category: 'thermal',
    zh: {
      title: '处理器温度偏高',
      summary: '本场 CPU 最高温度达到 {max}{avg}。高负载下接近温控上限时，处理器可能降频。',
      actions: [
        '检查散热器扣具是否压紧、风扇是否正常转动，并清理散热鳍片和防尘网。',
        '确认机箱有完整的前进后出风道，不要在 BIOS 中关闭 CPU 风扇温控。',
        '若使用原装或较弱的散热器，可考虑升级塔式风冷/水冷；同时避免不必要的超频或过高核心电压。',
      ],
      caveat: 'CPU 温度与室温、功耗墙和负载类型有关；建议先对比同款处理器的正常温度范围。',
    },
    en: {
      title: 'CPU temperature is high',
      summary: 'The recorded CPU peak was {max}{avg}. Close to the thermal limit under load, the processor may reduce clocks.',
      actions: [
        'Check cooler mounting and fan operation, then clean heatsink fins and dust filters.',
        'Make sure the case has a front-to-back airflow path and that BIOS fan control is working.',
        'If the cooler is small or stock, consider a tower air cooler or AIO; avoid unnecessary overclocking or excessive core voltage.',
      ],
      caveat: 'CPU temperatures depend on room temperature, power limits and workload. Compare with normal readings for your CPU.',
    },
  },
  vram_pressure: {
    category: 'gpu',
    zh: {
      title: '显存接近用满',
      summary: '本场显存占用最高 {max}{avg}。显存不足时可能突然掉帧或加载低分辨率纹理。',
      actions: [
        '优先降低纹理质量、渲染分辨率或光线追踪，直到显存峰值稳定低于上限。',
        '关闭占用显存的浏览器硬件加速、壁纸、录屏和其他后台程序。',
        '若多个游戏都反复触及显存上限，再考虑升级更高显存的显卡。',
      ],
      caveat: '显存占用峰值可能只出现于片刻；请对照“趋势”页确认是否在峰值期间同时出现掉帧。',
    },
    en: {
      title: 'VRAM is nearly full',
      summary: 'VRAM load peaked at {max}{avg}. Running short can cause sudden frame drops or lower-resolution textures.',
      actions: [
        'Lower texture quality, render resolution or ray tracing first until peak VRAM stays clearly below capacity.',
        'Close VRAM-hungry background apps such as hardware-accelerated browsers, wallpaper engines or recorders.',
        'If many games repeatedly reach the limit, a GPU with more VRAM is the durable fix.',
      ],
      caveat: 'The peak may be brief. Check the Trends tab to see whether frame drops coincide with it.',
    },
  },
  ram_pressure: {
    category: 'memory',
    zh: {
      title: '系统内存压力较大',
      summary: '本场内存占用最高 {max}{avg}（整机内存比例）。内存吃紧时，切图和后台切换更容易卡顿。',
      actions: [
        '关闭不用的浏览器标签、IDE、聊天软件、直播/录制工具等常驻程序，再观察峰值是否下降。',
        '检查开机启动项和计划任务，取消不需要的程序自启动。',
        '如果常用场景下内存占用持续高于 90%，优先升级到更大容量或增加一条同规格内存，而不是依赖“内存清理”工具。',
      ],
      caveat: 'Windows 会用空闲内存做缓存，较高的占用不一定代表问题；这里关注的是峰值接近 100% 的场次。',
    },
    en: {
      title: 'System RAM is under pressure',
      summary: 'System RAM load peaked at {max}{avg}. At this level, switching windows or loading maps can stutter.',
      actions: [
        'Close unused browser tabs, IDEs, chat clients and recording tools, then check whether the peak drops.',
        'Review startup apps and scheduled tasks and disable what you do not need at login.',
        'If RAM stays above 90% in routine use, add capacity or a matched memory module; memory “cleaner” tools are not a fix.',
      ],
      caveat: 'Windows uses spare RAM as cache, so high usage alone is not a fault. Here we flag peaks approaching 100%.',
    },
  },
  frame_cap_high: {
    category: 'frame',
    zh: {
      title: '帧率远高于刷新率',
      summary: '本场平均帧率 {fps} FPS，明显高于记录到的 {refresh} Hz 刷新率。若不限帧，帧率会带来额外功耗和发热，但肉眼收益有限。',
      actions: [
        '尝试将帧率限制在刷新率附近，或约 1.5 倍刷新率；竞技游戏可只在比赛时选择更低延迟的限帧策略。',
        '配合显示器 VRR / G-Sync / FreeSync 使用限帧，有助于减少撕裂和帧时间波动。',
        '对照限帧前后的温度、功耗和 1% Low，选择稳定性与响应速度更平衡的设置。',
      ],
      caveat: '高帧率对竞技延迟可能仍有价值；这是可选的能效与稳定性建议，不是必须限帧。',
    },
    en: {
      title: 'FPS is far above the refresh rate',
      summary: 'Average FPS was {fps}, well above the recorded {refresh} Hz refresh rate. Uncapped FPS adds power draw and heat with little visible benefit.',
      actions: [
        'Try a cap near the refresh rate or roughly 1.5x it; in competitive games, choose a lower-latency cap policy only when it matters.',
        'Combine the cap with VRR / G-Sync / FreeSync if supported to reduce tearing and frame-time variance.',
        'Compare temperature, power and 1% Low before and after the cap and pick the best balance for you.',
      ],
      caveat: 'Higher FPS can still reduce competitive latency. Treat this as an optional efficiency and consistency suggestion.',
    },
  },
  frame_cap_low: {
    category: 'frame',
    zh: {
      title: '帧率低于刷新率且显卡未跑满',
      summary: '本场平均帧率 {fps} FPS，低于记录到的 {refresh} Hz 刷新率；显卡平均负载 {gpuLoad}%。先确认是主动限帧，还是处理器/游戏引擎限制了帧率。',
      actions: [
        '检查游戏内帧率上限、垂直同步，以及显卡驱动里的最大帧率、VRR 和节能选项。',
        '如果是低负载游戏主动限帧，可保持现状；若并非有意限制，再检查后台 CPU 占用和处理器温度/功耗墙。',
        '逐项降低更吃 CPU 的设置（视野距离、人群/物理、阴影），观察显卡占用能否提高并稳定帧率。',
      ],
      caveat: '画面简单、刻意限帧或垂直同步都可能造成显卡占用低；不能仅凭这一条判定存在硬件瓶颈。',
    },
    en: {
      title: 'FPS is below refresh rate while the GPU is not saturated',
      summary: 'Average FPS was {fps}, below the recorded {refresh} Hz refresh rate, while GPU load averaged {gpuLoad}%. First check whether a cap is intentional or CPU/game-engine limits are holding it back.',
      actions: [
        'Check in-game FPS caps, V-Sync and driver limits such as Max Frame Rate, VRR and power-saving options.',
        'For a light game with an intentional cap, leaving it alone is fine. Otherwise check background CPU load and CPU thermal/power limits.',
        'Lower CPU-heavy settings (view distance, crowds/physics, shadows) and see whether GPU utilization and FPS rise.',
      ],
      caveat: 'Light scenes, deliberate caps or V-Sync can all keep GPU load low; this alone does not prove a hardware bottleneck.',
    },
  },
  gpu_bound: {
    category: 'gpu',
    zh: {
      title: '显卡负载接近满载',
      summary: '本场显卡平均负载达到 {gpuLoad}%{vram}。若同时觉得帧数或画质不够理想，优先从画质档位找余量。',
      actions: [
        '优先降低对帧率影响大、观感损失小的项目：体积云、反射、阴影距离和光线追踪。',
        '必要时启用高质量 DLSS / FSR / XeSS，并注意不要为了追帧率把基础分辨率降得过低。',
        '确认显卡功耗上限和温度正常，避免因温度或功耗墙导致频率低于预期。',
      ],
      caveat: '显卡满载本身是正常且理想的状态之一；仅在帧率或画质不满足需求时调整。',
    },
    en: {
      title: 'GPU is near full utilization',
      summary: 'Average GPU load reached {gpuLoad}%{vram}. If FPS or visual quality still falls short, adjust graphics settings first.',
      actions: [
        'Lower expensive effects with modest visual loss first: volumetric clouds, reflections, shadow distance and ray tracing.',
        'Try quality-mode upscaling (DLSS / FSR / XeSS) if available, without dropping base resolution too aggressively.',
        'Check GPU power limits and temperatures so clocks are not held back by thermal or power limits.',
      ],
      caveat: 'A fully utilized GPU is healthy; optimize only if FPS or visual quality does not meet your needs.',
    },
  },
  cpu_bound_hint: {
    category: 'cpu',
    zh: {
      title: '可能存在处理器侧瓶颈',
      summary: '本场 CPU 平均占用达到 {cpuLoad}%，而显卡平均负载只有 {gpuLoad}%。这类组合更像是处理器或游戏引擎限制了帧率。',
      actions: [
        '检查后台进程是否占用较多 CPU，尤其是浏览器、IDE、录屏和覆盖层。',
        '确认 Windows 电源计划为“平衡”或“高性能”，并检查处理器最高频率与温度是否正常。',
        '降低人群密度、物理、视野距离等吃 CPU 的画质项，再把帧率上限和 V-Sync 设置为与显示器匹配。',
      ],
      caveat: 'CPU 总占用受核心数影响较大；请结合“进程”页、处理器温度和具体游戏场景判断。',
    },
    en: {
      title: 'A CPU-side limit is plausible',
      summary: 'Average CPU load reached {cpuLoad}% while GPU load averaged only {gpuLoad}%. This pattern points more toward a CPU or game-engine limit.',
      actions: [
        'Check for CPU-heavy background apps: browsers, IDEs, recording tools and overlays.',
        'Confirm the Windows power plan is Balanced or High performance, and that CPU clocks and temperatures are normal.',
        'Lower CPU-heavy settings such as crowd density, physics and view distance, then match FPS limits and V-Sync to the display.',
      ],
      caveat: 'Total CPU load depends on core count. Interpret it together with process snapshots, CPU temperature and the game scene.',
    },
  },
  baseline_drop: {
    category: 'trend',
    zh: {
      title: '低于同游戏近期基线',
      summary: '本场平均帧率 {fps} FPS，比同游戏此前 {samples} 场的中位数 {baseline} FPS 低 {drop}%。',
      actions: [
        '对比最近是否更新过显卡驱动、游戏版本或后台软件，并观察回退这些改动后的表现。',
        '结合“进程”页检查本场是否有额外后台程序；同时留意温度是否比此前更高。',
        '确认本场画面设置、分辨率与场景负载是否和基线场次一致，避免把不同场景当成性能下降。',
      ],
      caveat: '不同地图、场景和画质设置会明显影响平均帧率；这里的基线只来自同游戏的近期场次中位数。',
    },
    en: {
      title: 'Below this game’s recent baseline',
      summary: 'Average FPS was {fps}, {drop}% below the {baseline} FPS median of the previous {samples} sessions of this game.',
      actions: [
        'Check whether a GPU driver, game patch or background app changed recently and compare after reverting it.',
        'Use the Processes tab to look for extra background apps in this session, and check whether temperatures are higher than before.',
        'Confirm that resolution, graphics settings and scene intensity match the baseline sessions before treating this as a real regression.',
      ],
      caveat: 'Map, scene and settings affect average FPS substantially. This baseline only uses recent sessions of the same game.',
    },
  },
  recent_decline: {
    category: 'trend',
    zh: {
      title: '同游戏近期表现回落',
      summary: '{game} 最近 {recentCount} 场的平均帧率中位数为 {recentFps} FPS，比此前 {previousCount} 场的 {previousFps} FPS 低 {drop}%。',
      actions: [
        '先对比两个时间段是否有游戏更新、驱动更新、后台程序变化或画质调整。',
        '查看最近场次的温度和显存/内存峰值，排除散热和容量压力带来的回落。',
        '在固定地图、画质和分辨率下复测，确认变化可重复，再决定是否回退驱动或调整设置。',
      ],
      caveat: '近期场次可能包含不同地图或玩法内容；这是趋势线索，不是严格的性能回归测试。',
    },
    en: {
      title: 'Recent results for a game have dropped',
      summary: 'The median average FPS of the latest {recentCount} sessions of {game} was {recentFps}, {drop}% below the {previousFps} FPS of the previous {previousCount} sessions.',
      actions: [
        'Compare the two periods for game updates, driver updates, background apps or graphics changes.',
        'Check recent temperature, VRAM and RAM peaks to rule out thermal or capacity pressure.',
        'Retest the same map, settings and resolution to confirm the drop is repeatable before reverting a driver or changing settings.',
      ],
      caveat: 'Recent sessions may cover different maps or content. Treat this as a trend signal, not a controlled benchmark.',
    },
  },
  process_hotspots: {
    category: 'process',
    zh: {
      title: '后台进程占用值得留意',
      summary: '游戏进程之外，{names} 在记录的进程快照中较突出{detail}。',
      actions: [
        '如果这些程序在游戏时并非必需，先通过任务管理器正常退出，再打一场对比 1% Low 和温度。',
        '只关闭你确认不需要的应用；不要结束系统关键进程，也不要为跑分盲目禁用安全软件。',
        '对浏览器和开发工具，可减少打开的标签/项目或关闭硬件加速，而不是卸载它们。',
      ],
      caveat: '进程数据只覆盖游戏加加保存的若干快照（CPU/GPU/内存占用靠前的进程），不是全场完整监控。',
    },
    en: {
      title: 'Background processes deserve a look',
      summary: 'Apart from the game, {names} stood out in the captured process snapshots{detail}.',
      actions: [
        'If these apps are not needed while playing, exit them normally through Task Manager and compare 1% Low and temperatures in another session.',
        'Close only apps you are sure you do not need; never end critical system processes or disable security software for a benchmark.',
        'For browsers and developer tools, reduce open tabs/projects or turn off hardware acceleration instead of uninstalling them.',
      ],
      caveat: 'Process data only covers the snapshots GamePP Lite saved (top CPU/GPU/memory processes), not continuous full-session monitoring.',
    },
  },
}

export class EngineError extends Error {
  constructor(code, message, details) {
    super(message)
    this.name = 'EngineError'
    this.code = code
    if (details !== undefined) this.details = details
  }
}

export function defaultDataDir() {
  if (process.platform === 'win32') {
    const base = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local')
    return path.join(base, 'GamePPLite', 'common', 'Data')
  }
  const base = process.env.XDG_DATA_HOME || path.join(os.homedir(), '.local', 'share')
  return path.join(base, 'GamePPLite', 'common', 'Data')
}

/** Normalize a user-entered path. Environment variables like %LOCALAPPDATA% are expanded. */
export function normalizeDataDirInput(raw) {
  let value = String(raw ?? '').trim()
  if (value === '') return ''
  if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
    value = value.slice(1, -1).trim()
  }
  value = value.replace(/%([^%]+)%/g, (whole, name) => {
    const envName = Object.keys(process.env).find(key => key.toLowerCase() === String(name).toLowerCase())
    return envName ? (process.env[envName] ?? whole) : whole
  })
  if (value === '~') value = os.homedir()
  else if (value.startsWith('~/') || value.startsWith('~\\')) value = path.join(os.homedir(), value.slice(2))
  return path.resolve(value)
}

export function normalizeLanguage(lang) {
  return String(lang || 'zh').toLowerCase().startsWith('zh') ? 'zh' : 'en'
}

function finite(value) {
  if (value === null || value === undefined || value === '' || typeof value === 'boolean') return null
  const n = Number(value)
  return Number.isFinite(n) ? n : null
}

function round(value, digits = 1) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return null
  const factor = 10 ** digits
  return Math.round(Number(value) * factor) / factor
}

function median(values) {
  const nums = values.filter(v => v !== null && v !== undefined && Number.isFinite(Number(v))).map(Number).sort((a, b) => a - b)
  if (!nums.length) return null
  const middle = Math.floor(nums.length / 2)
  return nums.length % 2 === 0 ? (nums[middle - 1] + nums[middle]) / 2 : nums[middle]
}

function cleanText(value, max = 160) {
  if (value === null || value === undefined) return ''
  return String(value).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max)
}

function basenameNoExt(value) {
  const text = cleanText(value, 400).replace(/[\\/]+$/, '')
  if (!text) return ''
  const base = text.split(/[\\/]/).pop() || ''
  return base.replace(/\.(exe|png|jpg|jpeg|webp|ico)$/i, '')
}

function normalizeTimestamp(value) {
  const n = finite(value)
  if (n === null || n <= 0) return null
  if (n > 1e15) return n / 1e6
  if (n > 1e12) return n / 1e3
  return n
}

export function safeDecode(value) {
  try { return decodeURIComponent(value) } catch { return value }
}

function parseEncodedJson(raw) {
  if (raw === null || raw === undefined || raw === '') return null
  const text = String(raw)
  if (text.startsWith('%')) {
    const decoded = safeDecode(text)
    try { return JSON.parse(decoded) } catch { /* try the raw text */ }
  }
  try { return JSON.parse(text) } catch { return null }
}

function metricFrom(data, key) {
  const raw = data && typeof data === 'object' ? data[key] : null
  if (!raw || typeof raw !== 'object') return null
  const out = {}
  for (const part of ['avg', 'min', 'max']) {
    const n = finite(raw[part])
    if (n !== null) out[part] = n
  }
  return Object.keys(out).length ? out : null
}

function edge(metric, field) {
  if (!metric) return null
  if (finite(metric[field]) !== null) return finite(metric[field])
  return null
}

function shortHash(text) {
  return createHash('sha1').update(String(text)).digest('hex').slice(0, 6)
}

function replaceVars(template, vars) {
  return String(template).replace(/\{(\w+)\}/g, (whole, key) => Object.hasOwn(vars, key) ? String(vars[key]) : whole)
}

function localizeNumber(value, digits = 0) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return '—'
  return Number(value).toLocaleString('en-US', { maximumFractionDigits: digits, minimumFractionDigits: 0 })
}

/**
 * Normalize hd_info into a small, privacy-safe hardware profile.
 * Raw usernames, IP/MAC addresses, serial numbers and paths are deliberately
 * not copied into the result.
 */
export function extractHardware(hi) {
  if (!hi || typeof hi !== 'object') return null
  const cpu = Array.isArray(hi.CPU?.SubNode) ? (hi.CPU.SubNode[0] || {}) : {}
  const cpuProp = hi.CPU?.Property || {}
  const gpu = Array.isArray(hi.GPU?.SubNode) ? (hi.GPU.SubNode.find(Boolean) || {}) : {}
  const memory = hi.MEMORY?.Property || {}
  const modules = Array.isArray(hi.MEMORY?.SubNode) ? hi.MEMORY.SubNode.filter(Boolean) : []
  const mobo = hi.MOBO?.Property || {}
  const monitors = Array.isArray(hi.MONITOR?.SubNode) ? hi.MONITOR.SubNode.filter(Boolean) : []
  const monitor = monitors.find(item => Number(item.IsPrimaryScreen) === 1) || monitors[0] || {}
  const computer = hi.COMPUTER || {}
  const memText = String(memory['TotalMemorySize'] || '')
  const memFromText = /([\d.]+)\s*GB/i.exec(memText)
  const memMb = finite(memory['TotalMemorySize[MB]'])
  const vramMb = finite(gpu.VideoMemoryNumber)
  const speedText = String(modules[0]?.MemorySpeed || '')
  const speedLabel = /DDR\d[^\s,;]*-\d+/.exec(speedText)?.[0] || (modules[0]?.MemoryType ? String(modules[0].MemoryType) : '')
  const driverText = String(gpu.DriverVersion || '')
  const driverName = /\((?:[^)]*?)\)\s*$/.exec(driverText)?.[0]?.replace(/[()]/g, '') || driverText
  const refreshHz = finite(monitor.RefreshFrequency) ?? finite(hi.RefreshFrequency)
  const resolution = cleanText(monitor.Resolutions || hi.Resolutions || '', 40)
  const result = {
    cpu: {
      name: cleanText(cpu.ProcessorName || ''), codename: cleanText(cpu.CPUCodeName || ''),
      cores: finite(cpuProp.NumberofCPUCores) ?? finite(cpu.NumberofCPUCores),
      threads: finite(cpuProp.NumberofLogicalProcessors) ?? finite(cpu.NumberofLogicalCPUs),
      baseClockMhz: finite(cpu['CPUHFM(Base)']), turboClockMhz: finite(cpu.CPUTurboMax),
      socket: cleanText(cpu.CPUPlatform || ''),
    },
    gpu: {
      name: cleanText(gpu.VideoCard || gpu.VideoChipset || ''), chipset: cleanText(gpu.VideoChipset || ''),
      vramMb, driverVersion: driverText, driverName: cleanText(driverName),
      driverDate: cleanText(gpu.DriverDate || ''), bus: cleanText(gpu.VideoBus || ''),
      manufacturer: cleanText(gpu.DriverManufacturer || ''),
    },
    memory: {
      totalGb: memMb !== null ? memMb / 1024 : (memFromText ? Number(memFromText[1]) : null),
      type: cleanText(modules[0]?.MemoryType || ''), speedLabel: cleanText(speedLabel || ''),
      channels: finite(memory.MemoryChannelsActive), modules: modules.length || null,
      timing: cleanText(memory['CurrentTiming(tCAS-tRCD-tRP-tRAS)'] || ''),
    },
    motherboard: {
      name: cleanText(mobo.MotherboardModel || mobo.MotherboardName || ''),
      chipset: cleanText(mobo.MotherboardChipset || ''), biosVersion: cleanText(mobo.BIOSVersion || ''),
      biosDate: cleanText(mobo.BIOSReleaseDate || ''),
    },
    monitor: {
      name: cleanText(monitor['MonitorName(Manuf)'] || monitor.MonitorName || ''), resolution,
      refreshHz, vrrRange: cleanText(monitor.VerticalFrequency || ''),
    },
    os: { name: cleanText(computer.OperatingSystem || '', 180) },
    capturedAt: cleanText(computer.ScanTime || '', 40),
  }
  const hasSomething = result.cpu.name || result.gpu.name || result.memory.totalGb || result.motherboard.name || result.os.name
  return hasSomething ? result : null
}

function summaryMetrics(data, lang) {
  const metrics = {}
  for (const [sourceKey, shortKey] of METRIC_DEFS) {
    const metric = metricFrom(data, sourceKey)
    if (metric) metrics[shortKey] = metric
  }
  const pick = (...keys) => {
    for (const key of keys) if (metrics[key]) return metrics[key]
    return null
  }
  const fps = pick('avgFps', 'fpsGame')
  const low1 = pick('low1Fps', 'low1Game')
  const low01 = pick('low01Fps', 'low01Game')
  const frameTime = pick('frameTimeGameMs', 'frameTimeMs')
  return { metrics, fps, low1, low01, frameTime }
}

function avg(metric) { return edge(metric, 'avg') }
function max(metric) { return edge(metric, 'max') }
function min(metric) { return edge(metric, 'min') }

function publicSummary(entry, lang, advice) {
  const m = entry.summary.metrics
  const counts = { high: 0, medium: 0, low: 0 }
  for (const card of advice) if (card.priority in counts) counts[card.priority]++
  const durationSec = entry.durationSec
  return {
    id: entry.id,
    startTime: entry.startTime,
    endTime: entry.endTime,
    durationSec: round(durationSec, 0),
    game: entry.game,
    executable: entry.executable,
    fps: round(avg(entry.summary.fps), 1),
    fpsMin: round(min(entry.summary.fps), 0),
    fpsMax: round(max(entry.summary.fps), 0),
    low1: round(avg(entry.summary.low1), 1),
    low01: round(avg(entry.summary.low01), 1),
    frameTimeMs: round(avg(entry.summary.frameTime), 1),
    cpuTemp: round(avg(m.cpuTemp), 1),
    cpuTempMax: round(max(m.cpuTemp), 0),
    cpuLoad: round(avg(m.cpuLoad), 1),
    cpuLoadMax: round(max(m.cpuLoad), 0),
    cpuClock: round(avg(m.cpuClockAvg) ?? avg(m.cpuClock), 0),
    cpuPower: round(avg(m.cpuPowerW), 1),
    gpuTemp: round(avg(m.gpuTemp), 1),
    gpuTempMax: round(max(m.gpuTemp), 0),
    gpuHotspotMax: round(max(m.gpuHotspotTemp), 0),
    gpuLoad: round(avg(m.gpuLoad), 1),
    gpuLoadD3d: round(avg(m.gpuLoadD3d), 1),
    gpuLoadMax: round(Math.max(max(m.gpuLoad) ?? -Infinity, max(m.gpuLoadD3d) ?? -Infinity), 0),
    gpuClock: round(avg(m.gpuClockMhz), 0),
    gpuPower: round(avg(m.gpuPowerW), 1),
    vramLoad: round(avg(m.vramLoad), 1),
    vramLoadMax: round(max(m.vramLoad), 0),
    ramLoad: round(avg(m.ramLoad), 1),
    ramLoadMax: round(max(m.ramLoad), 0),
    diskLoadMax: round(max(m.diskLoad), 0),
    diskTempMax: round(max(m.diskTemp), 0),
    refreshHz: round(entry.refreshHz, 0),
    resolution: entry.resolution || '',
    dxVersion: entry.dxVersion || '',
    adviceCounts: counts,
    dataFlags: entry.dataFlags,
  }
}

function freshAdvice(ruleId, priority, vars, lang, extraEvidence = []) {
  const def = ADVICE_COPY[ruleId]
  if (!def) throw new Error(`Unknown advice rule: ${ruleId}`)
  const copy = def[lang] || def.en
  const summary = replaceVars(copy.summary, vars)
  return {
    id: ruleId,
    rule: ruleId,
    priority,
    category: def.category,
    title: copy.title,
    summary,
    evidence: [...extraEvidence],
    actions: [...copy.actions],
    caveat: copy.caveat,
  }
}

function formatLow01(metric, lang) {
  const value = avg(metric)
  if (value === null || value <= 0) return ''
  return lang === 'zh' ? `；0.1% Low 为 ${localizeNumber(value, 0)} FPS` : `; 0.1% Low is ${localizeNumber(value, 0)} FPS`
}

/**
 * Core, data-driven advice for one record. Process-level and recent-trend
 * advice are layered on by the engine after extra data is read.
 */
export function coreAdvice(entry, hardware, lang = 'zh') {
  const cards = []
  const m = entry.summary.metrics
  const fps = avg(entry.summary.fps)
  const low1 = avg(entry.summary.low1)
  const low01 = avg(entry.summary.low01)
  const gpuTempMax = max(m.gpuTemp)
  const gpuTempAvg = avg(m.gpuTemp)
  const cpuTempMax = max(m.cpuTemp)
  const cpuTempAvg = avg(m.cpuTemp)
  const vramMax = max(m.vramLoad)
  const vramAvg = avg(m.vramLoad)
  const ramMax = max(m.ramLoad)
  const ramAvg = avg(m.ramLoad)
  const gpuLoad = avg(m.gpuLoad) ?? avg(m.gpuLoadD3d)
  const gpuLoadD3d = avg(m.gpuLoadD3d)
  const effectiveGpuLoad = gpuLoad !== null && gpuLoadD3d !== null ? Math.max(gpuLoad, gpuLoadD3d) : (gpuLoad ?? gpuLoadD3d)
  const cpuLoad = avg(m.cpuLoad)
  const refresh = finite(entry.refreshHz) ?? finite(hardware?.monitor?.refreshHz)

  if (fps !== null && fps > 0 && low1 !== null && low1 > 0) {
    const ratio = low1 / fps
    if ((ratio < 0.35 && fps >= 20) || (ratio < 0.25 && fps >= 10)) {
      cards.push(freshAdvice('frame_stability', 'high', {
        fps: localizeNumber(fps, 0), low1: localizeNumber(low1, 0), ratio: Math.round(ratio * 100), low01: formatLow01(entry.summary.low01, lang),
      }, lang))
    } else if (ratio < 0.55) {
      cards.push(freshAdvice('frame_stability', 'medium', {
        fps: localizeNumber(fps, 0), low1: localizeNumber(low1, 0), ratio: Math.round(ratio * 100), low01: formatLow01(entry.summary.low01, lang),
      }, lang))
    }
  }
  if (gpuTempMax !== null) {
    const priority = gpuTempMax >= 86 ? 'high' : gpuTempMax >= 81 ? 'medium' : null
    if (priority) cards.push(freshAdvice('gpu_thermal', priority, {
      max: `${localizeNumber(gpuTempMax, 0)}°C`, avg: gpuTempAvg !== null ? (lang === 'zh' ? `（平均 ${localizeNumber(gpuTempAvg, 0)}°C）` : ` (average ${localizeNumber(gpuTempAvg, 0)}°C)`) : '',
    }, lang))
  }
  if (cpuTempMax !== null) {
    const priority = cpuTempMax >= 90 ? 'high' : cpuTempMax >= 80 ? 'medium' : null
    if (priority) cards.push(freshAdvice('cpu_thermal', priority, {
      max: `${localizeNumber(cpuTempMax, 0)}°C`, avg: cpuTempAvg !== null ? (lang === 'zh' ? `（平均 ${localizeNumber(cpuTempAvg, 0)}°C）` : ` (average ${localizeNumber(cpuTempAvg, 0)}°C)`) : '',
    }, lang))
  }
  if (vramMax !== null) {
    const priority = vramMax >= 97 ? 'high' : vramMax >= 90 ? 'medium' : null
    if (priority) cards.push(freshAdvice('vram_pressure', priority, {
      max: `${localizeNumber(vramMax, 0)}%`, avg: vramAvg !== null ? (lang === 'zh' ? `（平均 ${localizeNumber(vramAvg, 0)}%）` : ` (average ${localizeNumber(vramAvg, 0)}%)`) : '',
    }, lang))
  }
  if (ramMax !== null) {
    const priority = ramMax >= 97 ? 'high' : ramMax >= 90 ? 'medium' : null
    if (priority) cards.push(freshAdvice('ram_pressure', priority, {
      max: `${localizeNumber(ramMax, 0)}%`, avg: ramAvg !== null ? (lang === 'zh' ? `（平均 ${localizeNumber(ramAvg, 0)}%）` : ` (average ${localizeNumber(ramAvg, 0)}%)`) : '',
    }, lang))
  }
  if (refresh && refresh > 0 && fps !== null && fps > 0) {
    if (fps > refresh * 1.5) {
      cards.push(freshAdvice('frame_cap_high', 'low', {
        fps: localizeNumber(fps, 0), refresh: localizeNumber(refresh, 0),
      }, lang))
    } else if (fps < refresh * 0.8 && effectiveGpuLoad !== null && effectiveGpuLoad < 70) {
      const priority = fps < refresh * 0.65 && effectiveGpuLoad < 55 ? 'medium' : 'low'
      cards.push(freshAdvice('frame_cap_low', priority, {
        fps: localizeNumber(fps, 0), refresh: localizeNumber(refresh, 0), gpuLoad: localizeNumber(effectiveGpuLoad, 0),
      }, lang))
    }
  }
  if (effectiveGpuLoad !== null && effectiveGpuLoad >= 88) {
    cards.push(freshAdvice('gpu_bound', 'low', {
      gpuLoad: localizeNumber(effectiveGpuLoad, 0),
      vram: vramMax !== null ? (lang === 'zh' ? `，显存峰值 ${localizeNumber(vramMax, 0)}%` : `, with VRAM peaking at ${localizeNumber(vramMax, 0)}%`) : '',
    }, lang))
  }
  if (cpuLoad !== null && effectiveGpuLoad !== null && cpuLoad >= 75 && effectiveGpuLoad <= 65) {
    cards.push(freshAdvice('cpu_bound_hint', 'medium', {
      cpuLoad: localizeNumber(cpuLoad, 0), gpuLoad: localizeNumber(effectiveGpuLoad, 0),
    }, lang))
  }
  const baseline = entry.baseline
  if (baseline && baseline.sampleCount >= 3 && baseline.fps > 0 && fps !== null && fps > 0) {
    const drop = (baseline.fps - fps) / baseline.fps
    if (drop >= 0.15) {
      cards.push(freshAdvice('baseline_drop', drop >= 0.28 ? 'high' : 'medium', {
        fps: localizeNumber(fps, 0), baseline: localizeNumber(baseline.fps, 0), samples: baseline.sampleCount, drop: Math.round(drop * 100),
      }, lang))
    }
  }
  return cards
}

function summarizeCounts(cards) {
  const counts = { high: 0, medium: 0, low: 0 }
  for (const card of cards) if (card.priority in counts) counts[card.priority]++
  return counts
}

function classifyProcess(name, gameExecutable) {
  const lower = name.toLowerCase()
  if (gameExecutable && (lower === gameExecutable.toLowerCase() || lower === `${gameExecutable.toLowerCase()}.exe`)) return 'game'
  if (SYSTEM_PROCESSES.has(lower) || lower.endsWith('idle')) return 'system'
  return 'app'
}

function makeProcessAdvice(processInfo, lang) {
  if (!processInfo || !Array.isArray(processInfo.hotspots) || !processInfo.hotspots.length) return null
  const top = processInfo.hotspots.slice(0, 3)
  const names = top.map(p => p.name).join(lang === 'zh' ? '、' : ', ')
  const details = []
  for (const p of top) {
    if (p.maxCpuPp >= 5) details.push(`CPU ${localizeNumber(p.maxCpuPp, 1)}%`)
    if (p.maxMemPp >= 10) details.push(lang === 'zh' ? `内存 ${localizeNumber(p.maxMemPp, 1)}%` : `RAM ${localizeNumber(p.maxMemPp, 1)}%`)
    if (p.maxGpuPp >= 5) details.push(`GPU ${localizeNumber(p.maxGpuPp, 1)}%`)
  }
  const detail = details.length ? (lang === 'zh' ? `（${details.join(' / ')}，为快照中的峰值）` : ` (${details.join(' / ')}; peaks within captured snapshots)`) : ''
  return freshAdvice('process_hotspots', 'low', { names, detail }, lang, [])
}

export class GamePPEngine {
  constructor(options = {}) {
    this.customDataDir = normalizeDataDirInput(options.customDataDir || '')
    this.ttlMs = options.ttlMs ?? DEFAULT_CACHE_MS
    this.now = options.now || (() => Date.now())
    this.scanCache = null
    this.publicCache = new Map()
    this.seriesCache = new Map()
  }

  get defaultDataDir() { return defaultDataDir() }
  get effectiveDataDir() { return this.customDataDir || this.defaultDataDir }
  get dataDirSource() { return this.customDataDir ? 'custom' : 'default' }

  setCustomDataDir(value) {
    const next = normalizeDataDirInput(value)
    if (next !== this.customDataDir) {
      this.customDataDir = next
      this.invalidate()
    }
    return this.effectiveDataDir
  }

  invalidate() {
    this.scanCache = null
    this.publicCache.clear()
    this.seriesCache.clear()
  }

  ensureScan(force = false) {
    if (!force && this.scanCache && this.now() - this.scanCache.scannedAtMs < this.ttlMs) return this.scanCache
    const scan = this.scan()
    this.scanCache = scan
    this.publicCache.clear()
    this.seriesCache.clear()
    return scan
  }

  scan() {
    const started = Date.now()
    const dataDir = this.effectiveDataDir
    const scan = {
      scannedAtMs: started,
      dataDir,
      defaultDataDir: this.defaultDataDir,
      dataDirSource: this.dataDirSource,
      status: 'ok',
      entries: [],
      byId: new Map(),
      hardware: null,
      sources: [],
      filesystemDiagnostics: [],
      stats: { matchedFiles: 0, nonSqliteFiles: 0, sqliteFiles: 0, candidatesTruncated: false, readErrors: 0, preferenceRows: 0, validRows: 0, invalidRows: 0, duplicates: 0, totalRows: 0 },
    }
    let stat
    try { stat = fs.statSync(dataDir) } catch { scan.status = 'missing'; scan.stats.elapsedMs = Date.now() - started; return scan }
    if (!stat.isDirectory()) { scan.status = 'not_directory'; scan.stats.elapsedMs = Date.now() - started; return scan }

    const candidates = []
    const stats = scan.stats
    const walk = (dir, depth) => {
      if (stats.candidatesTruncated) return
      let items
      try { items = fs.readdirSync(dir, { withFileTypes: true }) } catch (error) {
        stats.readErrors++
        if (scan.filesystemDiagnostics.length < 12) scan.filesystemDiagnostics.push({ code: 'DIRECTORY_UNREADABLE', name: path.relative(dataDir, dir) || '.', detail: cleanText(error.code || error.message, 80) })
        return
      }
      items.sort((a, b) => a.name.localeCompare(b.name, 'en'))
      for (const item of items) {
        if (stats.candidatesTruncated) break
        const full = path.join(dir, item.name)
        if (item.isSymbolicLink()) continue
        if (item.isDirectory()) { if (depth < MAX_SCAN_DEPTH && !SKIPPED_DIRECTORIES.has(item.name.toLowerCase())) walk(full, depth + 1); continue }
        if (!item.isFile()) continue
        const ext = path.extname(item.name).toLowerCase()
        if (!CANDIDATE_EXTENSIONS.has(ext)) continue
        if (stats.matchedFiles >= MAX_SCAN_FILES) { stats.candidatesTruncated = true; break }
        stats.matchedFiles++
        let fileStat
        try { fileStat = fs.statSync(full) } catch { stats.readErrors++; continue }
        if (!fileStat.isFile() || fileStat.size < 16 || fileStat.size > MAX_DATABASE_BYTES) { stats.nonSqliteFiles++; continue }
        let header
        try {
          const fd = fs.openSync(full, 'r')
          try {
            header = Buffer.alloc(16)
            fs.readSync(fd, header, 0, 16, 0)
          } finally { fs.closeSync(fd) }
        } catch { stats.readErrors++; continue }
        if (header.toString('utf8') !== SQLITE_MAGIC) { stats.nonSqliteFiles++; continue }
        stats.sqliteFiles++
        candidates.push({
          path: full, relativePath: path.relative(dataDir, full).split(path.sep).join('/'),
          sizeBytes: fileStat.size, modifiedAtMs: Math.round(fileStat.mtimeMs),
        })
      }
    }
    walk(dataDir, 0)

    const seen = new Map()
    const sourceByKey = new Map()
    for (const candidate of candidates) {
      const source = {
        key: candidate.relativePath, relativePath: candidate.relativePath, name: path.basename(candidate.path),
        sizeBytes: candidate.sizeBytes, modifiedAtMs: candidate.modifiedAtMs,
        status: 'empty', messageKey: null, detail: null, missingColumns: [], kind: 'unknown',
        totalRows: 0, validRows: 0, uniqueRows: 0, duplicates: 0, invalidRows: 0,
      }
      scan.sources.push(source)
      sourceByKey.set(source.key, source)
      let db = null
      try {
        db = new DatabaseSync(candidate.path, { readOnly: true })
        db.exec('PRAGMA busy_timeout = 1500')
        db.exec('PRAGMA query_only = ON')
        const table = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'GamePP_BaseInfo'").get()
        if (!table) {
          source.status = 'ignored'
          source.kind = 'other'
          source.messageKey = 'noBaseTable'
          continue
        }
        source.kind = 'performance'
        const columns = db.prepare('PRAGMA table_info("GamePP_BaseInfo")').all().map(row => String(row.name))
        const columnSet = new Set(columns)
        const missing = ['starttime', 'hd_list_data'].filter(name => !columnSet.has(name))
        if (missing.length) {
          source.status = 'incompatible'
          source.messageKey = 'incompatibleSchema'
          source.missingColumns = missing
          continue
        }
        const wanted = ['id', 'starttime', 'endtime', 'gametime', 'processpath', 'exec_path', 'hd_info', 'hd_list_data', 'data_type', 'resolutions', 'dx_version', 'icon']
        const selected = wanted.filter(name => columnSet.has(name))
        const where = ["hd_list_data IS NOT NULL", "hd_list_data <> ''"]
        if (columnSet.has('data_type')) where.push('(data_type IS NULL OR data_type = \'\')')
        const sql = `SELECT ${selected.map(name => `"${name}"`).join(', ')} FROM "GamePP_BaseInfo" WHERE ${where.join(' AND ')} ORDER BY starttime DESC`
        let rowsRead = 0
        try {
          for (const row of db.prepare(sql).iterate()) {
            rowsRead++
            source.totalRows++
            stats.totalRows++
            const startTime = normalizeTimestamp(row.starttime)
            const data = parseEncodedJson(row.hd_list_data)
            if (startTime === null || !data || typeof data !== 'object' || Array.isArray(data)) {
              source.invalidRows++
              stats.invalidRows++
              continue
            }
            const summary = summaryMetrics(data, 'zh')
            const processPath = cleanText(row.processpath, 400)
            const executable = processPath ? path.basename(processPath.replace(/\\/g, '/')) : ''
            const game = basenameNoExt(processPath) || basenameNoExt(row.icon)
            const processKey = (executable || processPath || 'unknown').toLowerCase()
            const hdInfo = parseEncodedJson(row.hd_info)
            const hardwareProfile = extractHardware(hdInfo)
            const endTime = normalizeTimestamp(row.endtime)
            let durationSec = finite(row.gametime)
            if (durationSec === null || durationSec < 0) durationSec = endTime !== null && endTime > startTime ? endTime - startTime : null
            if (durationSec !== null) durationSec = round(durationSec, 2)
            const resolution = cleanText(row.resolutions || hardwareProfile?.monitor?.resolution || '', 40)
            const refreshHz = finite(hardwareProfile?.monitor?.refreshHz) ?? finite(hdInfo?.RefreshFrequency)
            const dataFlags = []
            if (!summary.fps) dataFlags.push('no_fps')
            if (!summary.low1) dataFlags.push('no_low1')
            if (endTime === null) dataFlags.push('incomplete_end')
            if (!hdInfo) dataFlags.push('no_hd_info')
            const candidateEntry = {
              startTime, startRaw: String(row.starttime ?? Math.trunc(startTime)), endTime, durationSec, game, executable, processKey,
              sourceKey: source.key, icon: cleanText(row.icon || '', 80), dxVersion: cleanText(row.dx_version || '', 12),
              resolution, refreshHz, hardwareProfile, summary, data, dataFlags,
              richness: (hdInfo ? 4 : 0) + (endTime !== null ? 2 : 0) + (row.exec_path ? 1 : 0) + (row.resolutions ? 1 : 0) + (row.icon ? 1 : 0),
              modifiedAtMs: candidate.modifiedAtMs,
            }
            source.validRows++
            stats.validRows++
            const dedupeKey = `${startTime}|${processKey}`
            const current = seen.get(dedupeKey)
            const candidateDepth = candidate.relativePath.split('/').length
            const currentDepth = current?.sourceDepth ?? Number.MAX_SAFE_INTEGER
            // Prefer the richer copy; for equal copies prefer the database nearer
            // the configured root (the active store) over a nested backup folder.
            if (!current || candidateEntry.richness > current.richness
              || (candidateEntry.richness === current.richness && (candidateDepth < currentDepth
                || (candidateDepth === currentDepth && candidateEntry.modifiedAtMs > current.modifiedAtMs)))) {
              candidateEntry.sourceDepth = candidateDepth
              seen.set(dedupeKey, candidateEntry)
            }
          }
        } catch (error) {
          source.status = 'partial'
          source.messageKey = /malformed|corrupt/i.test(String(error.message || '')) ? 'corrupt' : 'readError'
          source.detail = cleanText(error.message, 180)
          if (rowsRead === 0) source.status = source.messageKey === 'corrupt' ? 'corrupt' : 'unreadable'
        }
      } catch (error) {
        source.status = /malformed|not a database|corrupt/i.test(String(error.message || '')) ? 'corrupt' : 'unreadable'
        source.messageKey = source.status === 'corrupt' ? 'corrupt' : 'unreadable'
        source.detail = cleanText(error.message, 180)
      } finally {
        if (db) { try { db.close() } catch { /* already closed */ } }
      }
    }

    const entries = [...seen.values()]
    entries.sort((a, b) => b.startTime - a.startTime || a.game.localeCompare(b.game, 'en'))
    const baseIds = new Map()
    for (const entry of entries) {
      const base = `r${Math.trunc(entry.startTime)}`
      baseIds.set(base, (baseIds.get(base) || 0) + 1)
    }
    for (const entry of entries) {
      const base = `r${Math.trunc(entry.startTime)}`
      const startId = baseIds.get(base) > 1 ? `${base}-${shortHash(`${entry.processKey}|${entry.endTime ?? ''}`)}` : base
      entry.id = startId
      scan.byId.set(startId, entry)
    }

    // Hardware profile for advice: newest record that actually carries hd_info.
    for (const entry of entries) {
      if (entry.hardwareProfile) { scan.hardware = entry.hardwareProfile; break }
    }
    for (const entry of entries) {
      if (entry.refreshHz === null || entry.refreshHz === undefined) entry.refreshHz = scan.hardware?.monitor?.refreshHz ?? null
      if (!entry.resolution) entry.resolution = scan.hardware?.monitor?.resolution || ''
    }

    // Personal baseline: the previous (up to) five valid sessions of the same game.
    const byGame = new Map()
    for (const entry of entries) {
      const key = entry.game.toLowerCase() || 'unknown'
      if (!byGame.has(key)) byGame.set(key, [])
      byGame.get(key).push(entry)
    }
    for (const group of byGame.values()) {
      group.sort((a, b) => a.startTime - b.startTime)
      const previous = []
      for (const entry of group) {
        const prior = previous.filter(item => avg(item.summary.fps) !== null && avg(item.summary.fps) > 0).slice(-5)
        if (prior.length >= 3) {
          entry.baseline = {
            sampleCount: prior.length,
            fps: median(prior.map(item => avg(item.summary.fps))),
            low1: median(prior.map(item => avg(item.summary.low1))),
            fromTime: prior[0].startTime,
            toTime: prior[prior.length - 1].startTime,
          }
        }
        previous.push(entry)
      }
    }

    for (const source of scan.sources) {
      let unique = 0
      for (const entry of entries) if (entry.sourceKey === source.key) unique++
      source.uniqueRows = unique
      source.duplicates = Math.max(0, source.validRows - unique)
      if (source.status === 'partial' || source.status === 'corrupt' || source.status === 'unreadable' || source.status === 'incompatible' || source.status === 'ignored') continue
      if (unique > 0) source.status = source.invalidRows > 0 ? 'partial' : 'ok'
      else if (source.invalidRows > 0) { source.status = 'corrupt'; source.messageKey = 'invalidRows' }
      else if (source.duplicates > 0) { source.status = 'duplicate'; source.messageKey = 'duplicateBackup' }
      else { source.status = 'empty'; source.messageKey = 'noRecords' }
    }
    stats.duplicates = Math.max(0, stats.validRows - entries.length)
    stats.uniqueRows = entries.length
    stats.elapsedMs = Date.now() - started
    scan.entries = entries
    return scan
  }

  adviceFor(entry, scan, lang) {
    const language = normalizeLanguage(lang)
    entry._adviceCache ??= {}
    if (!entry._adviceCache[language]) entry._adviceCache[language] = coreAdvice(entry, scan.hardware, language)
    return entry._adviceCache[language]
  }

  aggregateAdvice(scan, lang) {
    const language = normalizeLanguage(lang)
    const groups = new Map()
    const total = scan.entries.length
    for (const entry of scan.entries) {
      const cards = this.adviceFor(entry, scan, language)
      for (const card of cards) {
        const groupKey = card.rule
        if (!groups.has(groupKey)) {
          groups.set(groupKey, {
            id: groupKey, rule: groupKey, priority: card.priority, category: card.category, title: card.title,
            summary: card.summary, actions: card.actions, caveat: card.caveat,
            affectedCount: 0, priorityCounts: { high: 0, medium: 0, low: 0 }, recordIds: [], examples: [], worstExample: null,
          })
        }
        const group = groups.get(groupKey)
        group.affectedCount++
        group.priorityCounts[card.priority]++
        group.recordIds.push(entry.id)
        const example = { recordId: entry.id, game: entry.game, startTime: entry.startTime, summary: card.summary }
        if (group.examples.length < 4 && !group.examples.some(item => item.recordId === entry.id)) group.examples.push(example)
        if (PRIORITY_RANK[card.priority] > PRIORITY_RANK[group.priority]) {
          group.priority = card.priority
          group.summary = card.summary
          group.worstExample = example
        }
      }
    }
    const aggregated = [...groups.values()].map(({ worstExample, ...group }) => ({
      ...group,
      examples: worstExample
        ? [worstExample, ...group.examples.filter(item => item.recordId !== worstExample.recordId)].slice(0, 4)
        : group.examples.slice(0, 4),
      recordIds: group.recordIds.slice(0, 24),
      affectedRatio: total ? round((group.affectedCount / total) * 100, 0) : 0,
    }))

    // Cross-session trend rule per game. These cards are already aggregated.
    const byGame = new Map()
    for (const entry of scan.entries) {
      if (avg(entry.summary.fps) === null || avg(entry.summary.fps) <= 0) continue
      const key = entry.game.toLowerCase() || 'unknown'
      if (!byGame.has(key)) byGame.set(key, [])
      byGame.get(key).push(entry)
    }
    for (const group of byGame.values()) {
      if (group.length < 6) continue
      group.sort((a, b) => b.startTime - a.startTime)
      const recent = group.slice(0, 5)
      const previous = group.slice(5, 10)
      if (recent.length < 4 || previous.length < 3) continue
      const recentFps = median(recent.map(item => avg(item.summary.fps)))
      const previousFps = median(previous.map(item => avg(item.summary.fps)))
      if (!recentFps || !previousFps || previousFps <= 0) continue
      const drop = (previousFps - recentFps) / previousFps
      if (drop < 0.12) continue
      const priority = drop >= 0.25 ? 'high' : 'medium'
      const game = recent[0].game || (language === 'zh' ? '未命名游戏' : 'Unnamed game')
      const copy = ADVICE_COPY.recent_decline[language]
      const summary = replaceVars(copy.summary, {
        game, recentCount: recent.length, previousCount: previous.length,
        recentFps: localizeNumber(recentFps, 0), previousFps: localizeNumber(previousFps, 0), drop: Math.round(drop * 100),
      })
      const key = `recent_decline:${game.toLowerCase()}`
      aggregated.push({
        id: key, rule: 'recent_decline', aggregateKey: key, priority, category: copy.category, title: copy.title, summary,
        actions: [...copy.actions], caveat: copy.caveat, affectedCount: recent.length,
        priorityCounts: { high: priority === 'high' ? recent.length : 0, medium: priority === 'medium' ? recent.length : 0, low: 0 },
        recordIds: recent.map(item => item.id),
        examples: recent.slice(0, 3).map(item => ({ recordId: item.id, game: item.game, startTime: item.startTime, summary: language === 'zh' ? `平均帧率 ${localizeNumber(avg(item.summary.fps), 0)} FPS` : `Average FPS ${localizeNumber(avg(item.summary.fps), 0)}` })),
        affectedRatio: total ? round((recent.length / total) * 100, 0) : 0,
      })
    }
    aggregated.sort((a, b) => (PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority]) || (b.affectedCount - a.affectedCount) || a.title.localeCompare(b.title, 'en'))
    return aggregated
  }

  getSnapshot(options = {}) {
    const scan = this.ensureScan(Boolean(options.force))
    const lang = normalizeLanguage(options.lang)
    if (!options.force && this.publicCache.has(lang)) return this.publicCache.get(lang)
    const sessions = scan.entries.map(entry => publicSummary(entry, lang, this.adviceFor(entry, scan, lang)))
    const advice = this.aggregateAdvice(scan, lang)
    const validDurations = sessions.map(item => item.durationSec).filter(value => typeof value === 'number' && value > 0)
    const totalDurationSec = validDurations.reduce((sum, value) => sum + value, 0)
    const fpsValues = sessions.map(item => item.fps).filter(value => typeof value === 'number' && value > 0)
    const priorityCounts = { high: 0, medium: 0, low: 0 }
    for (const card of advice) if (card.priority in priorityCounts) priorityCounts[card.priority]++
    const affected = { high: 0, medium: 0, low: 0 }
    for (const session of sessions) for (const key of Object.keys(affected)) if (session.adviceCounts[key] > 0) affected[key]++
    const games = new Map()
    for (const session of sessions) {
      const key = (session.game || 'unknown').toLowerCase()
      if (!games.has(key)) games.set(key, { game: session.game, sessions: 0, durationSec: 0, fpsValues: [], lastPlayed: session.startTime })
      const group = games.get(key)
      group.sessions++
      if (session.durationSec > 0) group.durationSec += session.durationSec
      if (session.fps !== null && session.fps > 0) group.fpsValues.push(session.fps)
      if (session.startTime > group.lastPlayed) group.lastPlayed = session.startTime
    }
    const gameSummaries = [...games.values()].map(group => ({
      game: group.game, sessions: group.sessions, durationSec: round(group.durationSec, 0),
      medianFps: round(median(group.fpsValues), 1), lastPlayed: group.lastPlayed,
    })).sort((a, b) => b.lastPlayed - a.lastPlayed).slice(0, 8)
    const sourceStatusCounts = {}
    for (const source of scan.sources) sourceStatusCounts[source.status] = (sourceStatusCounts[source.status] || 0) + 1
    const latest = sessions[0] || null
    const snapshot = {
      ok: true,
      generatedAt: new Date(scan.scannedAtMs).toISOString(),
      scannedAtMs: scan.scannedAtMs,
      language: lang,
      dataDir: scan.dataDir,
      dataDirSource: scan.dataDirSource,
      defaultDataDir: scan.defaultDataDir,
      defaultDataDirLabel: '%LOCALAPPDATA%\\GamePPLite\\common\\Data',
      status: scan.status,
      hardware: scan.hardware,
      overview: {
        sessions: sessions.length,
        gameCount: games.size,
        totalDurationSec: round(totalDurationSec, 0),
        totalDurationHours: round(totalDurationSec / 3600, 1),
        medianFps: round(median(fpsValues), 1),
        sessionsWithFps: fpsValues.length,
        firstStartTime: sessions.length ? sessions[sessions.length - 1].startTime : null,
        lastStartTime: latest?.startTime ?? null,
        priorityCounts,
        affectedBySession: affected,
        adviceCount: advice.length,
      },
      games: gameSummaries,
      sessions,
      advice,
      sources: scan.sources,
      diagnostics: scan.filesystemDiagnostics,
      scan: {
        ...scan.stats,
        sourceStatusCounts,
        databaseCount: scan.sources.length,
        performanceDatabaseCount: scan.sources.filter(source => source.kind === 'performance').length,
        ttlMs: this.ttlMs,
      },
    }
    this.publicCache.set(lang, snapshot)
    return snapshot
  }

  getRecord(recordId, options = {}) {
    const scan = this.ensureScan(false)
    const lang = normalizeLanguage(options.lang)
    const entry = scan.byId.get(String(recordId || ''))
    if (!entry) throw new EngineError('RECORD_NOT_FOUND', `Performance record not found: ${recordId ?? ''}`)
    const summary = publicSummary(entry, lang, this.adviceFor(entry, scan, lang))
    const source = scan.sources.find(item => item.key === entry.sourceKey) || null
    const processInfo = this.readProcessInfo(entry, lang)
    const advice = [...this.adviceFor(entry, scan, lang)]
    const processCard = makeProcessAdvice(processInfo, lang)
    if (processCard) advice.push(processCard)
    // Order high -> medium -> low for a stable, readable list.
    advice.sort((a, b) => PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority])
    const metrics = {}
    for (const [shortKey, metric] of Object.entries(entry.summary.metrics)) {
      metrics[shortKey] = { avg: round(metric.avg, 2), min: round(metric.min, 2), max: round(metric.max, 2) }
    }
    return {
      ok: true,
      generatedAt: new Date(scan.scannedAtMs).toISOString(),
      language: lang,
      record: summary,
      metrics,
      hardware: scan.hardware,
      baseline: entry.baseline ? {
        sampleCount: entry.baseline.sampleCount, fps: round(entry.baseline.fps, 1), low1: round(entry.baseline.low1, 1),
        fromTime: entry.baseline.fromTime, toTime: entry.baseline.toTime,
      } : null,
      advice,
      assessment: advice.some(card => card.priority === 'high') ? 'high' : advice.some(card => card.priority === 'medium') ? 'medium' : advice.length ? 'low' : 'good',
      source: source ? {
        relativePath: source.relativePath, status: source.status, sizeBytes: source.sizeBytes,
        modifiedAtMs: source.modifiedAtMs, duplicates: source.duplicates,
      } : null,
      process: processInfo,
      series: this.seriesAvailability(entry),
      hardwareCapturedAt: scan.hardware?.capturedAt || null,
    }
  }

  openReadOnly(entry) {
    const scan = this.ensureScan(false)
    const fullPath = path.join(scan.dataDir, entry.sourceKey.split('/').join(path.sep))
    const db = new DatabaseSync(fullPath, { readOnly: true })
    db.exec('PRAGMA busy_timeout = 1500')
    db.exec('PRAGMA query_only = ON')
    return db
  }

  tableNames(db) {
    return db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all().map(row => String(row.name))
  }

  tableCandidates(entry, suffix) {
    const raw = String(entry.startRaw ?? Math.trunc(entry.startTime))
    const integer = raw.split('.')[0]
    const names = [`${raw}${suffix}`, `${Math.trunc(entry.startTime)}${suffix}`]
    if (integer && !names.includes(`${integer}${suffix}`)) names.push(`${integer}${suffix}`)
    return [...new Set(names)]
  }

  findTable(entry, suffix, names) {
    const wanted = this.tableCandidates(entry, suffix)
    for (const name of wanted) if (names.includes(name)) return name
    return null
  }

  seriesAvailability(entry) {
    const scan = this.ensureScan(false)
    const fullPath = path.join(scan.dataDir, entry.sourceKey.split('/').join(path.sep))
    let db
    try {
      db = new DatabaseSync(fullPath, { readOnly: true })
      const table = this.findTable(entry, '', this.tableNames(db))
      if (!table) return { available: false, table: null, reason: 'noDetailTable' }
      const cols = db.prepare(`PRAGMA table_info("${table.replaceAll('"', '""')}")`).all().map(row => String(row.name))
      const usable = SERIES_COLUMNS.some(([column]) => cols.includes(column))
      return usable ? { available: true, table, reason: null } : { available: false, table, reason: 'noSeriesColumns' }
    } catch {
      return { available: false, table: null, reason: 'readError' }
    } finally {
      if (db) { try { db.close() } catch { /* noop */ } }
    }
  }

  getSeries(recordId) {
    const scan = this.ensureScan(false)
    const entry = scan.byId.get(String(recordId || ''))
    if (!entry) throw new EngineError('RECORD_NOT_FOUND', `Performance record not found: ${recordId ?? ''}`)
    if (this.seriesCache.has(entry.id)) return this.seriesCache.get(entry.id)
    let db
    try {
      db = this.openReadOnly(entry)
      const table = this.findTable(entry, '', this.tableNames(db))
      if (!table) {
        const result = { ok: true, available: false, reason: 'noDetailTable', points: [], totalRows: 0, note: null }
        this.seriesCache.set(entry.id, result)
        return result
      }
      const escaped = table.replaceAll('"', '""')
      const columns = db.prepare(`PRAGMA table_info("${escaped}")`).all().map(row => String(row.name))
      const columnSet = new Set(columns)
      const valueColumns = SERIES_COLUMNS.filter(([column]) => columnSet.has(column))
      if (!valueColumns.length) {
        const result = { ok: true, available: false, reason: 'noSeriesColumns', points: [], totalRows: 0, note: null }
        this.seriesCache.set(entry.id, result)
        return result
      }
      const hasRecordTime = columnSet.has('recordTime')
      const usableCols = ['id', ...(hasRecordTime ? ['recordTime'] : []), ...valueColumns.map(([column]) => column)].filter(name => columnSet.has(name))
      const selectList = [...new Set(usableCols)].map(name => `"${name}"`).join(', ')
      const totalRows = Number(db.prepare(`SELECT COUNT(*) AS n FROM "${escaped}"`).get().n) || 0
      if (!totalRows) {
        const result = { ok: true, available: false, reason: 'emptyDetailTable', points: [], totalRows: 0, note: null }
        this.seriesCache.set(entry.id, result)
        return result
      }
      const stride = Math.max(1, Math.ceil(totalRows / MAX_SERIES_POINTS))
      let rows = []
      if (columnSet.has('id')) {
        try {
          rows = db.prepare(`SELECT ${selectList} FROM "${escaped}" WHERE ("id" % ?) = 0 ORDER BY "id" ASC LIMIT ?`).all(stride, MAX_SERIES_POINTS + 4)
        } catch { rows = [] }
      }
      if (rows.length < 2) rows = db.prepare(`SELECT ${selectList} FROM "${escaped}" ORDER BY ${columnSet.has('id') ? '"id"' : 'rowid'} ASC LIMIT ?`).all(MAX_SERIES_POINTS + 4)
      const baseStart = entry.startTime
      const duration = entry.durationSec ?? (entry.endTime && entry.endTime > baseStart ? entry.endTime - baseStart : 0)
      const firstId = finite(rows[0]?.id)
      const lastId = finite(rows[rows.length - 1]?.id)
      const points = []
      for (const row of rows) {
        const tRaw = hasRecordTime ? normalizeTimestamp(row.recordTime) : null
        let t = tRaw !== null && tRaw >= baseStart - 2 && tRaw <= baseStart + Math.max(duration, 60) + 2 ? tRaw - baseStart : null
        if (t === null) {
          const rowId = finite(row.id)
          t = rowId !== null && firstId !== null && lastId !== null && lastId > firstId && duration > 0
            ? Math.max(0, Math.min(duration, ((rowId - firstId) / (lastId - firstId)) * duration))
            : points.length
        }
        const point = { t: round(t, 1) }
        for (const [column, shortKey] of valueColumns) {
          const value = parseSeriesValue(row[column])
          if (value !== null) point[shortKey] = round(value, 2)
        }
        points.push(point)
      }
      const result = {
        ok: true, available: points.length > 0, reason: null, points, totalRows, sampledRows: points.length,
        table, sampledEvery: stride, durationSec: round(duration, 0), columns: valueColumns.map(([, shortKey]) => shortKey),
        note: stride > 1 ? `downsampled: every ${stride} rows` : null,
      }
      this.seriesCache.set(entry.id, result)
      return result
    } catch (error) {
      return { ok: true, available: false, reason: 'readError', points: [], totalRows: 0, note: cleanText(error.message, 160) }
    } finally {
      if (db) { try { db.close() } catch { /* noop */ } }
    }
  }

  readProcessInfo(entry, lang = 'zh') {
    const scan = this.ensureScan(false)
    const gameExecutable = entry.executable || (entry.game ? `${entry.game}.exe` : '')
    let db
    try {
      db = this.openReadOnly(entry)
      const names = this.tableNames(db)
      const processTable = this.findTable(entry, '_process', names)
      if (!processTable) return { available: false, snapshots: 0, top: [], hotspots: [], reason: 'noProcessTable' }
      const escaped = processTable.replaceAll('"', '""')
      const cols = db.prepare(`PRAGMA table_info("${escaped}")`).all().map(row => String(row.name))
      if (!cols.includes('cpupp') && !cols.includes('mempp') && !cols.includes('gpupp')) return { available: false, snapshots: 0, top: [], hotspots: [], reason: 'noProcessColumns' }
      const totalSnapshots = Number(db.prepare(`SELECT COUNT(*) AS n FROM "${escaped}"`).get().n) || 0
      if (!totalSnapshots) return { available: false, snapshots: 0, top: [], hotspots: [], reason: 'emptyProcessTable' }
      const fields = ['cpupp', 'gpupp', 'mempp'].filter(name => cols.includes(name))
      const rows = db.prepare(`SELECT ${fields.map(name => `"${name}"`).join(', ')} FROM "${escaped}" ORDER BY "id" DESC LIMIT ?`).all(MAX_PROCESS_SNAPSHOTS).reverse()
      const processes = new Map()
      let parsedRows = 0
      let invalidRows = 0
      for (const row of rows) {
        const seenThisSnapshot = new Set()
        let parsedAtLeastOne = false
        const lists = [
          ['cpupp', 'maxCpuPp', 'cpu'], ['gpupp', 'maxGpuPp', 'gpu'], ['mempp', 'maxMemPp', 'mem'],
        ]
        for (const [column, targetField] of lists) {
          if (!fields.includes(column)) continue
          const list = parseProcessList(row[column])
          if (!list) continue
          parsedAtLeastOne = true
          for (const item of list.slice(0, 100)) {
            if (!item || typeof item !== 'object') continue
            const name = cleanText(item.name || '', 100)
            const pid = finite(item.pid)
            if (!name || pid === 0 || /idle/i.test(name)) continue
            const value = finite(item[targetField === 'maxCpuPp' ? 'cpu_pp' : targetField === 'maxGpuPp' ? 'gpu_pp' : 'mem_pp'])
            if (value === null) continue
            const key = name.toLowerCase()
            if (!processes.has(key)) processes.set(key, { name, role: classifyProcess(name, gameExecutable), maxCpuPp: 0, maxGpuPp: 0, maxMemPp: 0, snapshots: 0 })
            const process = processes.get(key)
            process[targetField] = Math.max(process[targetField], value)
            if (!seenThisSnapshot.has(key)) { seenThisSnapshot.add(key); process.snapshots++ }
          }
        }
        if (parsedAtLeastOne) parsedRows++
        else if (row.cpupp || row.gpupp || row.mempp) invalidRows++
      }
      let all = [...processes.values()].map(process => ({
        ...process, maxCpuPp: round(process.maxCpuPp, 2), maxGpuPp: round(process.maxGpuPp, 2), maxMemPp: round(process.maxMemPp, 2),
      }))
      all.sort((a, b) => (b.maxCpuPp - a.maxCpuPp) || (b.maxMemPp - a.maxMemPp))
      // Keep the leaders of every dimension so the Client can sort the table
      // by CPU, GPU or memory without losing memory-only hot processes.
      const leaders = new Map()
      for (const field of ['maxCpuPp', 'maxGpuPp', 'maxMemPp']) {
        for (const process of [...all].sort((a, b) => b[field] - a[field]).slice(0, 8)) leaders.set(process.name.toLowerCase(), process)
      }
      const top = [...leaders.values()].sort((a, b) => (b.maxCpuPp - a.maxCpuPp) || (b.maxMemPp - a.maxMemPp))
      const hotspots = all.filter(p => p.role === 'app' && (p.maxCpuPp >= 8 || p.maxMemPp >= 15 || p.maxGpuPp >= 15))
        .sort((a, b) => Math.max(b.maxCpuPp, b.maxMemPp) - Math.max(a.maxCpuPp, a.maxMemPp)).slice(0, 8)
      return {
        available: parsedRows > 0, snapshots: totalSnapshots, sampledSnapshots: rows.length, parsedSnapshots: parsedRows,
        invalidSnapshots: invalidRows, truncated: totalSnapshots > rows.length,
        top, hotspots,
        reason: parsedRows > 0 ? null : 'processFormatUnsupported',
      }
    } catch {
      return { available: false, snapshots: 0, top: [], hotspots: [], reason: 'readError' }
    } finally {
      if (db) { try { db.close() } catch { /* noop */ } }
    }
  }
}

function parseSeriesValue(value) {
  const direct = finite(value)
  if (direct !== null) return direct
  if (typeof value !== 'string') return null
  const first = value.split('|')[0]?.trim()
  if (!first) return null
  const cleaned = first.replace(',', '.')
  const n = Number(cleaned)
  return Number.isFinite(n) ? n : null
}

function parseProcessList(raw) {
  if (Array.isArray(raw)) return raw
  if (raw === null || raw === undefined || raw === '') return null
  const text = String(raw).trim()
  if (!text) return null
  try { const value = JSON.parse(text); return Array.isArray(value) ? value : null } catch { /* try decoded JSON */ }
  if (text.startsWith('%') || text.startsWith('%5B')) {
    try { const value = JSON.parse(safeDecode(text)); return Array.isArray(value) ? value : null } catch { /* try TOON */ }
  }
  return parseToonTabularArray(text)
}

/**
 * GamePP Lite stores newer process snapshots as a TOON tabular array:
 *   [30]{name,pid,cpu_pp,gpu_pp,mem_pp,cpu_usage,gpu_usage,mem_usage}:
 *     electron.exe,2596,"0.56","0.00","0.66",0.5,0,0.67
 * Older databases contain the same data as JSON. This small parser covers the
 * tabular form used by cpupp / gpupp / mempp; unsupported shapes return null.
 */
export function parseToonTabularArray(text) {
  const source = String(text || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim()
  if (!source) return null
  const lines = source.split('\n')
  const header = /^\[(\d+)\]\{([^}]+)\}:\s*$/.exec(lines[0].trim())
  if (!header) return null
  const expected = Number(header[1])
  const fields = header[2].split(',').map(name => name.trim().replace(/^"|"$/g, '')).filter(Boolean)
  if (!fields.length) return null
  const rows = []
  for (let index = 1; index < lines.length && rows.length < expected; index++) {
    const line = lines[index].trim()
    if (!line) continue
    // A new header or an indentation change would mean a more complex TOON
    // document than the process tables use; do not guess at that shape.
    if (line.startsWith('[')) break
    const cells = splitToonRow(line)
    if (!cells || cells.length !== fields.length) return null
    const row = {}
    for (let i = 0; i < fields.length; i++) row[fields[i]] = parseToonCell(cells[i])
    rows.push(row)
  }
  return rows.length ? rows : null
}

function splitToonRow(line) {
  const cells = []
  let current = ''
  let inQuotes = false
  for (let i = 0; i < line.length; i++) {
    const char = line[i]
    if (char === '\\' && inQuotes && i + 1 < line.length) {
      current += char + line[i + 1]
      i++
      continue
    }
    if (char === '"') { inQuotes = !inQuotes; current += char; continue }
    if (char === ',' && !inQuotes) { cells.push(current.trim()); current = ''; continue }
    current += char
  }
  if (inQuotes) return null
  cells.push(current.trim())
  return cells
}

function parseToonCell(token) {
  const value = String(token).trim()
  if (value.startsWith('"')) {
    try {
      const closing = value.lastIndexOf('"')
      if (closing <= 0) return value
      return JSON.parse(value.slice(0, closing + 1).replace(/\\'/g, "'"))
    } catch { return value.replace(/^"|"$/g, '') }
  }
  if (value === 'true') return true
  if (value === 'false') return false
  if (value === 'null' || value === '') return null
  if (/^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/.test(value)) return Number(value)
  return value
}

export function adviceToMarkdown(snapshot, lang = 'zh') {
  const language = normalizeLanguage(lang)
  const cards = snapshot.advice || []
  if (!cards.length) return language === 'zh' ? '暂无需要优先处理的性能异常。' : 'No performance issues currently need attention.'
  const labels = language === 'zh'
    ? { high: '优先处理', medium: '建议排查', low: '可选优化' }
    : { high: 'High priority', medium: 'Investigate', low: 'Optional' }
  const lines = []
  for (const card of cards.slice(0, 12)) {
    lines.push(`- [${labels[card.priority] || card.priority}] ${card.title}（${card.affectedCount}/${snapshot.overview.sessions} 场）: ${card.summary}`)
    if (card.examples?.[0]) lines.push(`  - 例：${card.examples[0].game || '未命名游戏'} @ ${formatDateTime(card.examples[0].startTime, 'zh')}，记录 ${card.examples[0].recordId}`)
  }
  return lines.join('\n')
}

const dateFormatterCache = new Map()
export function formatDateTime(unixSeconds, lang = 'zh') {
  if (!unixSeconds) return '—'
  const locale = normalizeLanguage(lang) === 'zh' ? 'zh-CN' : 'en-GB'
  const key = `${locale}|${lang}`
  if (!dateFormatterCache.has(key)) {
    dateFormatterCache.set(key, new Intl.DateTimeFormat(locale, {
      timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false,
    }))
  }
  return dateFormatterCache.get(key).format(new Date(unixSeconds * 1000))
}
