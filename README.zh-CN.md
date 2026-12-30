# 性能档案 · 游戏加加轻量版（`dsh-gamepp-lite`）

<p align="center">
  <a href="https://github.com/littleGoodLuck/dsh-gamepp-lite/releases/tag/v0.1.0"><img src="https://img.shields.io/badge/version-V0.1-blue" alt="版本 V0.1"></a>
  <img src="https://img.shields.io/badge/DSH-%5E0.4.0--rc.1-4D6BFE" alt="DSH ^0.4.0-rc.1">
  <img src="https://img.shields.io/badge/Node.js-%E2%89%A524-339933" alt="Node.js >= 24">
  <img src="https://img.shields.io/badge/license-MIT-green" alt="MIT 许可证">
  <img src="https://img.shields.io/badge/runtime%20dependencies-0-brightgreen" alt="零运行时依赖">
</p>

<p align="center">
  <a href="README.md">English</a> · <strong>简体中文</strong>
</p>

一个本地、只读的 DeepSeek Harness 插件：把游戏加加轻量版保存在 SQLite 中的性能统计，变成可筛选、可复盘的性能档案，并提供可交互的逐秒趋势、进程快照和基于真实记录的电脑优化建议。

<p align="center">
  <img src="docs/screenshots/trend-light.png" alt="浅色主题下的性能曲线页面，按相对峰值叠加帧率曲线" width="100%">
</p>

> **V0.1** 是首个公开版本（包 SemVer 为 `0.1.0`，发布标签为 `v0.1.0`）。数据在本机读取；只有在你明确点击 AI 分析按钮时，整理并脱敏后的性能摘要才会发送到一个新建的 DSH 对话。

## 功能

- **性能台账**：按游戏名 / exe 搜索，按时间范围筛选，按最新、平均帧率、1% Low 比例或时长排序；左侧选择场次，右侧查看单场复盘。
- **单场复盘**：
  - **总览**：平均帧率、1% Low / 0.1% Low、峰值温度、CPU / GPU 负载、显存与内存、同游戏近期基线、硬件画像和其余传感器。
  - **趋势**：优先读取该场次对应的逐秒明细表（等距抽样，最多约 180 点），参考游戏加加的单图叠加逻辑做成一张可交互的「性能曲线」卡片。默认显示平均帧率 / 1% Low / 0.1% Low，可切换帧率、负载、温度、频率 / 功耗预设，或按分组添加最多 4 条自定义指标。默认使用相对峰值对比（每条曲线按自身峰值换算为 0–100%，和游戏加加一样便于比较形状）；同单位指标可切换为实际值，混合单位时自动使用相对峰值。主曲线带渐变面积，坐标轴带刻度，悬停 / 轻触 / 键盘可查看十字线和该时刻全部指标读数；卡片同时给出主指标的均值、峰值、谷值和末值。
  - **进程**：解析 `<starttime>_process` 表（兼容 JSON 与新版 TOON 表格编码），按 CPU / GPU / 内存列出快照热点。这些是游戏加加在游戏中保存的取样，不是全程监控。
  - **建议**：结合帧率稳定性、温度、显存 / 内存压力、CPU / GPU 利用率、同游戏基线和进程快照生成分优先级的操作建议。
- **优化中心**：把所有有效场次的规则结果按严重度和影响范围聚合，展示受影响场次数、代表场次，并支持一键跳转复盘。
- **交给 DSH AI 深度分析**：
  - 单场复盘右上角的 **「用 DSH AI 分析本场（新对话）」** 会新建一个 DSH 对话，把该场关键指标、硬件快照、进程热点、逐秒趋势抽样和本地规则初筛整理成提示词发送到新对话，并自动打开它；当前对话不会被写入任何内容。
  - 优化中心的 **「用 DSH AI 生成整体方案（新对话）」** 同样会新建一个 DSH 对话，发送全部场次的概览、设备画像、聚合规则和最近场次。
  - 新对话优先归属当前主对话所在的 Workspace；没有主对话时，使用最近活跃普通对话所在的 Workspace，仍不可用时退回默认位置。发送或切换对话失败都会在面板内提示；若消息已被新对话接受但面板无法切换过去，会明确提示“已发送”，避免重复发送。
  - 这是显式的用户操作：只有点击 AI 分析按钮后，整理并脱敏后的性能摘要才会进入新建的 DSH 对话，由 DSH 当前配置的 AI 模型处理。不会发送原始数据库、主机名、用户名、IP / MAC、序列号或安装路径。
- **数据源与设置**：默认扫描 `%LOCALAPPDATA%\GamePPLite\common\Data`。目录输入框默认留空，可点击「选择目录」或手动填写路径，再点击「保存并扫描」持久化到当前 DSH profile；支持 `%LOCALAPPDATA%` 等环境变量。空库、重复备份、结构不兼容、损坏和非性能数据库都会单独说明。
- **Agent 工具**：`gamepp_lite` 支持 `overview`、`list`、`record`、`advice`、`compare`、`data_sources` 和 `set_data_dir`。可以在对话里直接让 DSH 查询某款游戏、某段时间或某个记录 ID，并在你明确要求时保存新的数据目录。

### 深色主题与悬停读数

<p align="center">
  <img src="docs/screenshots/trend-dark.png" alt="深色主题下的性能曲线页面，显示悬停提示框" width="100%">
</p>

## 环境要求

- DeepSeek Harness **`^0.4.0-rc.1`**（带插件管理的 Desktop 或 Web 版本）。
- Node.js **≥ 24**（DSH 自带兼容的 Node.js 运行时；正常使用无需单独安装 Node）。
- 真实使用需要 Windows 和游戏加加轻量版 Rebound 数据；非 Windows 平台在开发测试时使用 `$XDG_DATA_HOME` / `~/.local/share` 下的回退路径。
- 无第三方运行时依赖，无原生模块；使用 Node 内置的 `node:sqlite`。

## 安装

### 从 GitHub 安装（V0.1）

在 DSH 中打开 **Plugins → Add plugin**，输入：

```text
github:littleGoodLuck/dsh-gamepp-lite
```

或者使用 DSH CLI（把 `desktop` 换成你的 profile 名称，如 `web`）：

```sh
dsh plugin --profile desktop add github:littleGoodLuck/dsh-gamepp-lite
```

也可以固定到某个 commit：

```sh
dsh plugin --profile desktop add github:littleGoodLuck/dsh-gamepp-lite#<commit-sha>
```

插件直接发布纯 JavaScript 代码，没有构建步骤，因此通过 Git 安装不需要配置 `prepare` 构建白名单。

### 从本地目录安装

在 **Plugins → Add plugin** 中填写本目录的绝对路径，或使用 DSH CLI 安装。包名为 `dsh-gamepp-lite`，插件行 id 为 `gamepp-lite`。

安装后刷新 DSH 页面，左侧导航会出现 **性能档案**。

## 使用

1. 点击左侧 **性能档案**。首次打开会扫描默认数据目录。
2. 如果游戏加加把数据保存到了别处（例如 `E:\123456`），进入 **数据源与设置**，点击 **选择目录** 选中文件夹（或手动输入路径），再点击 **保存并扫描**。路径支持引号和 `%LOCALAPPDATA%` 等环境变量；点击 **使用默认路径** 会清空输入框并恢复默认。配置保存在 DSH profile 的插件配置中，不会写入游戏加加目录。
3. 在 **性能台账** 里选择场次，或切到 **优化中心** 直接看聚合建议。
4. 在单场的 **趋势** 页中，可以切换预设、添加最多 4 条指标；同单位指标可在 **实际值 / 相对峰值** 之间切换。悬停、轻触或聚焦图表后使用方向键、Home、End、Esc 可查看各时刻读数。
5. 需要更深入的分析时，点击 **用 DSH AI 分析本场（新对话）** 或 **用 DSH AI 生成整体方案（新对话）**；原对话不会收到内容。
6. 也可以直接让对话中的 agent 使用 `gamepp_lite` 工具，例如：

```text
先列出最近 10 场游戏，再详细分析最近一场的帧率、温度、进程和优化建议。
```

```text
帮我比较 dota2 最近一次和它前一场的表现，重点关注 1% Low 和温度。
```

AI 生成的内容属于推断性建议，不会自动执行任何系统修改；如果模型具备 `gamepp_lite` 工具，它还可以按记录 ID 复核更多明细。

## 配置

插件配置位于当前 profile 的 bundle patch 中：

```yaml
- id: gamepp-lite
  name: dsh-gamepp-lite
  config:
    dataDir: ''        # 空 = 默认目录；也可以在面板中保存自定义目录
```

Windows 默认目录为 `%LOCALAPPDATA%\GamePPLite\common\Data`。在界面保存路径时，DSH 会通过配置编辑服务持久化，并以新配置重新激活插件；面板会在保存后自动重试扫描。

## 数据来源与口径

游戏加加轻量版把每个 Rebound 数据库保存为 `.dll` 文件，它们实际是 SQLite 数据库：

- `GamePP_BaseInfo`：每场游戏一条基本记录。`starttime` 是秒级时间戳；`hd_list_data` 是 URL 编码的 JSON，按指标保存 `{ min, max, avg }`。
- `fps` / `fps1` / `fps01`：分别对应游戏加加界面中的平均帧率、1% Low、0.1% Low。字段缺失时，插件会回退到 `fps_game` / `fps1low_game` / `fps01low_game`。
- `<starttime>`：该场次的逐秒明细表，包含 `recordTime` 及 `fps`、`cpuload`、`gputemperature` 等传感器列。
- `<starttime>_process`：游戏加加在游戏中保存的进程取样，包含 `cpupp` / `gpupp` / `mempp`。它不是全程监控，因此页面只把它展示为“进程快照热点”。
- `hd_info`：硬件信息。插件只保留 CPU、显卡、主板、内存、显示器与系统规格；不会向界面、AI 提示词或工具结果返回用户名、主机名、IP / MAC、序列号、安装路径等个人或设备标识。

读取前会先排除调试工具、非 SQLite 文件和与性能统计无关的数据库，然后：

1. 逐库只读检查 Schema 和记录；损坏、空库、不兼容库、非性能库都会单独说明，不会让整个页面失败。
2. 按 `starttime + 进程名` 去重。同一场次出现在主目录和备份目录时，优先保留信息更完整、位置更靠近所配置根目录的副本；备份库里被去掉的记录计入“重复”。
3. 以每场实际记录为准。对缺失的指标显示“—”，不把缺失误写成 0，也不会用平均值填补。

## 隐私与边界

- **只读**：数据库以 SQLite `readOnly` 模式打开，并设置 `PRAGMA query_only = ON`；不执行写入、删除、修复或迁移语句。
- **本地分析，显式 AI 交接**：扫描、统计和页面数据都在 DSH Host 本机完成；插件没有自建外部分析接口、遥测、CDN 或远程资源。只有点击 AI 分析按钮时，整理后的性能摘要才会进入一个新建的 DSH 对话，由 DSH 当前配置的模型服务商处理；原对话不会收到内容，不点击也不会把数据发给 AI。
- **规则初筛，不是诊断**：优化建议由固定阈值与同游戏基线生成，不会自动调整 BIOS、驱动、超频、风扇或系统设置。硬件故障、蓝屏、严重过热请使用专业诊断工具。
- **数据口径限制**：1% Low / 0.1% Low 是游戏加加保存的场次汇总，不能定位每一个卡顿瞬间。不同地图、画质、场景和进程负载会自然影响帧率。趋势图使用等距抽样的明细行，摘要卡片基于这些抽样点计算。
- **文件格式限制**：当前针对游戏加加轻量版 Rebound 数据库的 `GamePP_BaseInfo` / 明细表 / `*_process` 表结构实现。若游戏加加未来更换字段或编码，插件会将对应库标为不兼容或无法解析，而不会猜测或修改数据库。

## 开发与验证

源码位于 `lib/`：

- `lib/engine.js`：扫描、去重、指标归一化、建议规则、明细趋势与进程快照解析（零第三方依赖）。
- `lib/index.js`：Host 工具 `gamepp_lite` 与认证 HTTP API（`/api/gamepp-lite/snapshot|record|series|config|export`）；`export` 生成发送给 DSH AI 的脱敏分析提示词。
- `lib/client.js`：浏览器 Module Loader 面板，包含中英文文案和 SVG 性能曲线。
- `locale/en.json`、`locale/zh.json`：DSH 插件页使用的元数据。
- `docs/screenshots/`：README 使用的预览图。

开发检查脚本放在 `scripts/`，使用 DSH 自带的 Node.js 运行：

```powershell
$env:ELECTRON_RUN_AS_NODE = '1'
& $env:DSH_NODE_EXECUTABLE scripts/check-client.mjs
& $env:DSH_NODE_EXECUTABLE scripts/test-client-ai.mjs
& $env:DSH_NODE_EXECUTABLE scripts/test-client-trends.mjs
& $env:DSH_NODE_EXECUTABLE scripts/test-host.mjs
& $env:DSH_NODE_EXECUTABLE scripts/test-engine.mjs 'C:\path\to\GamePP\Data'
```

`test-client-trends.mjs` 覆盖默认指标、预设、混合单位、4 条上限、相对峰值 / 实际值模式、单点与断点、悬停 / 触控提示和键盘导航。`scripts/` 不包含在发布文件列表中，仅用于离线验证。安装后若需重新加载已修改的本地插件文件，可在 **Plugins** 中重新启用插件行或重启 DSH。

## 版本

| 展示版本 | 包 SemVer | Git 标签 | 说明 |
|---|---|---|---|
| **V0.1** | `0.1.0` | `v0.1.0` | 首个公开版本 |

DSH 和 npm 要求 SemVer 格式的版本号，因此包版本为 `0.1.0`，而 README 和 GitHub Release 使用 **V0.1**。

发布说明见 [CHANGELOG.md](CHANGELOG.md)。

## 许可证

[MIT](LICENSE) © 2026 LittleGoodLuck。

本项目是独立的社区插件，与游戏加加（GamePP）或 DeepSeek 官方无关联，也未获得其背书。GamePP 和 DeepSeek 是其各自权利人的商标。
