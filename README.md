# Performance Archive · GamePP Lite (`dsh-gamepp-lite`)

<p align="center">
  <a href="https://github.com/littleGoodLuck/dsh-gamepp-lite/releases/tag/v0.1.0"><img src="https://img.shields.io/badge/version-V0.1-blue" alt="Version V0.1"></a>
  <img src="https://img.shields.io/badge/DSH-%5E0.4.0--rc.1-4D6BFE" alt="DSH ^0.4.0-rc.1">
  <img src="https://img.shields.io/badge/Node.js-%E2%89%A524-339933" alt="Node.js >= 24">
  <img src="https://img.shields.io/badge/license-MIT-green" alt="License MIT">
  <img src="https://img.shields.io/badge/runtime%20dependencies-0-brightgreen" alt="Zero runtime dependencies">
</p>

<p align="center">
  <strong>English</strong> · <a href="README.zh-CN.md">简体中文</a>
</p>

A local, read-only DeepSeek Harness plugin that turns GamePP Lite (游戏加加轻量版) performance records into a searchable review workspace, interactive per-sample trends, process snapshots, and evidence-based PC optimization advice.

<p align="center">
  <img src="docs/screenshots/trend-light.png" alt="Performance Archive trend view with normalized FPS curves in the light theme" width="100%">
</p>

> **V0.1** is the first public release (package semver `0.1.0`, release tag `v0.1.0`). Data is read locally. Only when you explicitly click an AI analysis button is a curated, redacted summary sent to a new DSH conversation.

## Features

- **Performance ledger** — search by game name or executable, filter by date range, and sort by newest, average FPS, 1% Low ratio, or duration. Pick a session on the left and review it on the right.
- **Session review**
  - **Overview** — average FPS, 1% Low / 0.1% Low, peak temperatures, CPU / GPU load, VRAM / RAM usage, same-game baseline, hardware snapshot, and remaining sensors.
  - **Trends** — reads the per-sample detail table (evenly sampled, up to about 180 points) and presents a single interactive **Performance curves** card inspired by GamePP's overlay charts. It defaults to Average FPS / 1% Low / 0.1% Low, offers Frame rate, Load, Temperature, and Clock / power presets, and lets you add up to four custom metrics from grouped selectors. Relative-to-peak mode scales each curve to 0–100% of its own peak (the default, matching GamePP's comparison logic); same-unit metrics can switch to Actual values. The chart has smooth curves, a gradient area under the primary metric, labeled axes, a hover/touch crosshair with a unified tooltip, and keyboard navigation. Summary cards show the primary metric's average, peak, lowest, and latest sampled values.
  - **Processes** — parses `<starttime>_process` tables (both JSON and newer TOON table encoding) and lists snapshot hotspots by CPU, GPU, and memory. These are sampled snapshots, not continuous monitoring.
  - **Advice** — local threshold rules combine frame pacing, temperatures, VRAM / RAM pressure, CPU / GPU utilization, same-game baseline, and process snapshots into prioritized suggestions.
- **Optimization Center** — aggregates local rule findings across all valid sessions by severity and scope, with affected session counts, example sessions, and one-click jumps to the relevant review.
- **Deep analysis with DSH AI**
  - **Analyze this session in a new chat** (top-right of a session review) creates a new DSH conversation, sends a prompt containing the session's key metrics, hardware snapshot, process hotspots, sampled trends, and local rule triage, and opens the new chat. The current conversation is not modified.
  - **Generate an overall plan in a new chat** (top of the Optimization Center) does the same for the archive overview, hardware profile, aggregated findings, and recent sessions.
  - A new chat joins the Workspace of the current main conversation when there is one; otherwise it uses the Workspace of the most recently active ordinary conversation, falling back to the default location. Send or navigation failures are reported in the panel, and a message accepted by the new chat but not navigated to is reported as sent to avoid duplicate sends.
  - This is an explicit user action. Only the redacted performance summary is sent to the new DSH conversation for the AI model configured in DSH. The raw database, hostname, username, IP/MAC addresses, serial numbers, and install paths are not included.
- **Data source & settings** — scans `%LOCALAPPDATA%\GamePPLite\common\Data` by default. The folder field starts empty; use **Choose folder** or type a path, then **Save and scan** to persist it in the current DSH profile. Environment variables such as `%LOCALAPPDATA%` are expanded. Empty, duplicate-backup, incompatible, corrupt, and non-performance databases are reported explicitly.
- **Agent tool** — the `gamepp_lite` tool supports `overview`, `list`, `record`, `advice`, `compare`, `data_sources`, and `set_data_dir`. Ask DSH about a game, a date range, or a specific record ID, and it can query the archive or save a new data folder when you explicitly ask.

### Trend view in dark theme

<p align="center">
  <img src="docs/screenshots/trend-dark.png" alt="Performance Archive trend view in dark theme with the hover tooltip open" width="100%">
</p>

## Requirements

- DeepSeek Harness **`^0.4.0-rc.1`** (Desktop or Web with plugin management).
- Node.js **≥ 24** (DSH bundles a compatible Node.js runtime; no separate Node installation is needed for normal use).
- Windows and GamePP Lite Rebound data for real use. Non-Windows systems use `$XDG_DATA_HOME` / `~/.local/share` fallback paths for development tests.
- No third-party runtime dependencies and no native modules. The plugin uses Node's built-in `node:sqlite`.

## Installation

### From GitHub (V0.1)

In DSH, open **Plugins → Add plugin** and enter:

```text
github:littleGoodLuck/dsh-gamepp-lite
```

Or use the DSH CLI with your profile name (`desktop`, `web`, …):

```sh
dsh plugin --profile desktop add github:littleGoodLuck/dsh-gamepp-lite
```

You can pin a commit for reproducibility:

```sh
dsh plugin --profile desktop add github:littleGoodLuck/dsh-gamepp-lite#<commit-sha>
```

The plugin ships plain JavaScript and has no build step, so a Git installation does not need a `prepare` build allowlist.

### From a local checkout

In **Plugins → Add plugin**, enter the absolute path to this folder, or install it with the DSH CLI. The package name is `dsh-gamepp-lite`; the plugin row id is `gamepp-lite`.

After installing, refresh the DSH page. **Performance archive** appears in the left sidebar.

## Usage

1. Open **Performance archive** from the sidebar. On first open it scans the default GamePP Lite data folder.
2. If GamePP Lite stores data elsewhere (for example `E:\123456`), open **Data source & settings**, choose or type the folder, and click **Save and scan**. Paths may be quoted and may contain environment variables. **Use default path** clears the custom folder. The setting is stored in the DSH profile's plugin config; nothing is written to GamePP's folder.
3. Pick a session in **Performance ledger**, or open **Optimization Center** to start from aggregated findings.
4. On a session's **Trends** tab, switch presets or add up to four metrics, toggle **Actual** / **Relative to peak** when the selected metrics share a unit, and hover, tap, or focus the chart to inspect readings. Use the arrow keys, Home, End, and Esc while the chart is focused.
5. To ask DSH AI for a deeper analysis, click **Analyze this session in a new chat** or **Generate an overall plan in a new chat**. The current conversation is left untouched.
6. The same data is available to the agent through the `gamepp_lite` tool, for example:

```text
List my 10 most recent sessions, then analyze the latest one's frame rate, temperatures, processes, and optimization advice.
```

```text
Compare my latest dota2 session with the previous one, focusing on 1% Low and temperatures.
```

AI-generated analysis is advisory. If the model can call `gamepp_lite`, it can verify additional details by record ID; nothing is applied to your system automatically.

## Configuration

The plugin is configured through the current profile's bundle patch:

```yaml
- id: gamepp-lite
  name: dsh-gamepp-lite
  config:
    dataDir: ''        # empty = default folder; a custom folder can also be saved from the panel
```

The default folder is `%LOCALAPPDATA%\GamePPLite\common\Data` on Windows. When a folder is saved in the UI, DSH persists it through its config editor and the plugin is re-activated with the new configuration; the panel retries the scan after saving.

## Data sources and definitions

GamePP Lite stores each Rebound database as a `.dll` file that is actually a SQLite database:

- `GamePP_BaseInfo` — one base row per session. `starttime` is a Unix timestamp; `hd_list_data` is URL-encoded JSON with `{ min, max, avg }` metric summaries.
- `fps` / `fps1` / `fps01` — average FPS, 1% Low, and 0.1% Low. If missing, the plugin falls back to `fps_game` / `fps1low_game` / `fps01low_game`.
- `<starttime>` — the session's per-sample detail table, containing `recordTime` and sensor columns such as `fps`, `cpuload`, and `gputemperature`.
- `<starttime>_process` — process samples saved by GamePP Lite during play, containing `cpupp` / `gpupp` / `mempp`. This is a sampled snapshot, not continuous monitoring, so the UI labels it as process snapshot highlights.
- `hd_info` — hardware information. The plugin keeps CPU, GPU, motherboard, memory, display, and OS specifications. It does not return usernames, hostnames, IP/MAC addresses, serial numbers, or install paths to the UI, AI prompts, or tool results.

Before reading, the plugin skips debug tools, non-SQLite files, and databases unrelated to performance statistics. Then it:

1. Inspects each database read-only. Corrupt, empty, incompatible, and non-performance databases are reported individually without failing the whole page.
2. Deduplicates by `starttime + process name`. When a session exists in both the main folder and a backup folder, the more complete copy closer to the configured root is kept; records dropped from backup databases are counted as duplicates.
3. Uses the values actually recorded for each session. Missing metrics are shown as `—`, not as 0, and are not filled with averages.

## Privacy and limits

- **Read-only** — databases are opened in SQLite `readOnly` mode with `PRAGMA query_only = ON`; the plugin does not write, delete, repair, or migrate anything.
- **Local analysis, explicit AI handoff** — scanning, statistics, and page data run on the DSH Host. The plugin has no external analytics endpoint, telemetry, CDN, or remote resources. Only when you click an AI analysis button is a curated summary sent to a new DSH conversation for the model provider configured in DSH; the current conversation receives nothing, and no data is sent to AI without a click.
- **Rule-based triage, not a diagnosis** — suggestions come from fixed thresholds and same-game baselines. The plugin never changes BIOS, drivers, overclocking, fan curves, or system settings. Use dedicated diagnostic tools for hardware faults, blue screens, or severe overheating.
- **Data caveats** — 1% Low and 0.1% Low are session summaries saved by GamePP Lite and cannot locate every stutter moment. Maps, graphics settings, scenes, and background load naturally affect FPS. The trend chart uses evenly sampled detail rows; summary cards are computed from those sampled points.
- **File-format scope** — the current implementation targets GamePP Lite Rebound databases with `GamePP_BaseInfo`, `<starttime>`, and `*_process` tables. If GamePP changes fields or encodings, affected databases are marked incompatible or unparseable instead of being guessed at or modified.

## Development and verification

Source layout:

- `lib/engine.js` — read-only scanning, deduplication, metric normalization, advice rules, trend sampling, and process snapshot parsing (no third-party dependencies).
- `lib/index.js` — the `gamepp_lite` Host tool and authenticated HTTP API (`/api/gamepp-lite/snapshot|record|series|config|export`). `export` builds the redacted AI analysis prompts.
- `lib/client.js` — the browser Module Loader panel, including the bilingual UI and the SVG trend chart.
- `locale/en.json`, `locale/zh.json` — plugin metadata used by DSH's Plugins page.
- `docs/screenshots/` — preview images used in this README.

Offline verification scripts live in `scripts/` and run with DSH's bundled Node.js:

```powershell
$env:ELECTRON_RUN_AS_NODE = '1'
& $env:DSH_NODE_EXECUTABLE scripts/check-client.mjs
& $env:DSH_NODE_EXECUTABLE scripts/test-client-ai.mjs
& $env:DSH_NODE_EXECUTABLE scripts/test-client-trends.mjs
& $env:DSH_NODE_EXECUTABLE scripts/test-host.mjs
& $env:DSH_NODE_EXECUTABLE scripts/test-engine.mjs 'C:\path\to\GamePP\Data'
```

`test-client-trends.mjs` covers default metrics, presets, mixed units, the four-curve limit, normalized/actual modes, single and gapped samples, hover/touch tooltips, and keyboard navigation. `scripts/` is not included in the published package file list; it is used for offline verification only. To reload a locally edited plugin in DSH, re-enable its row in **Plugins** or restart DSH.

## Versioning

| Display | Package semver | Git tag | Notes |
|---|---|---|---|
| **V0.1** | `0.1.0` | `v0.1.0` | First public release |

DSH and npm require SemVer-compatible versions, so the package version is `0.1.0` while the README and GitHub Release use **V0.1**.

See [CHANGELOG.md](CHANGELOG.md) for release notes.

## License

[MIT](LICENSE) © 2026 LittleGoodLuck.

This is an independent community plugin, not affiliated with or endorsed by GamePP (游戏加加) or DeepSeek. GamePP and DeepSeek are trademarks of their respective owners.
