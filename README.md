# opencode-cost-meter (For DeepSeek API only)

DeepSeek 的实时费用、余额和峰谷时段，收在 OpenCode Desktop 2.x 会话标题栏右侧的一枚低调状态 chip 里。也支持桌面端连接远端 OpenCode 服务器的场景（例如 macOS 桌面端连接 WSL 或另一台机器上的 opencode）。

![header chip](preview-chip.png)

图中是 PEAK 时段：chip 位于会话标题栏右侧，紧接在 OpenCode 原有的 `32万 · US$0.31` 之后。

这不是账单面板，也不是一直占位的状态栏。它只在会话里出现，默认是灰色小字：

- `¥4.36`：北京时间今天通过官方 `deepseek` provider 产生的估算费用。
- `¥106.0`：DeepSeek 开放平台余额。
- `○ OFF 4h 16m` / `● PEAK 1h 16m`：当前 DeepSeek 计价时段和距离下一次切换的倒计时。OFF（off-peak，谷时）是空心圆点 + 灰色文字；PEAK（峰时）是实心暗黄圆点 + 暗黄色文字。

悬停 chip 可以看到完整的今日 tokens、调用次数、费用、余额和下一次切换时间；点击 chip 会在系统浏览器打开 [DeepSeek 开放平台](https://platform.deepseek.com/)。每 5 秒刷新一次，窗口重新获得焦点时也会刷新。

## 设计取向

费用不是会话里的主角，所以这版刻意做得安静：

- 放在 `session.header` slot，与会话标题、分支和原有 token/费用信息同一行。
- 默认无底色、无边框、无强调色；悬停才出现浅色背景和边框。
- 不使用蓝色。费用和余额用正文灰白，只有峰时圆点和余额警告使用低饱和的暗黄色。
- 峰谷不只靠颜色区分：`OFF` 是空心圆点 + 灰色文字，`PEAK` 是实心圆点 + 暗黄色文字，色盲用户也能从形状和文字读出来。
- 标题空间不够时，OpenCode 传入 `compact`，chip 自动缩成只显示费用。
- 不覆盖会话、不占用输入框、不在窗口底部拉一条长条。

## 安装

需要 OpenCode Desktop **2.x**（macOS 或 Windows），并已在 OpenCode 中配置 DeepSeek 官方 API Key。

```sh
opencode plugin add github:astronautJack/opencode-cost-meter
```

安装后重启 OpenCode Desktop（GUI 插件由桌面端主进程加载）。

卸载：

```sh
opencode plugin remove opencode-cost-meter
```

## 使用

chip 默认显示。点击 chip 打开 <https://platform.deepseek.com/>；命令面板里有一个手动刷新命令：

- `Refresh DeepSeek cost` / `刷新 DeepSeek 费用`

设置页没有会话标题栏，因此 chip 不会出现。

## 数据与隐私

- 当前会话运行在本机 OpenCode 服务时，用量直接读取本机 OpenCode 的 SQLite 数据库（`~/.local/share/opencode/opencode.db`），不经过任何第三方。
- 当前会话运行在远端 OpenCode 服务器时（例如 macOS 连接 WSL），通过桌面端已认证的服务器端点调用该服务器的 `GET /api/experimental/session/stats` 获取今日用量，并用 `GET /api/credential` 读取该服务器上的 DeepSeek 凭据；不读取桌面端本机的数据库。
- API Key 优先取 `DEEPSEEK_API_KEY`，否则读 OpenCode 凭据（本机为 `opencode.db` 的 `credential` 表，远端为上述服务器 API；`integration_id` 为 `deepseek`），再回退到旧版 `account.json` / `auth.json`。Key 只发送到 `https://api.deepseek.com/user/balance`。
- 费用是估算值：按每条消息的模型、tokens 和请求时间套用 DeepSeek 官方人民币价目表。实际扣费以官方账单为准。
- 不写数据库，不上传数据，无遥测。

## 计价

官方人民币价（每百万 tokens，谷价；峰价为谷价的两倍）：

| 模型 | 缓存命中 | 缓存未命中 | 输出 |
| --- | ---: | ---: | ---: |
| `deepseek-flash` | ¥0.02 | ¥1 | ¥4 |
| `deepseek-v4-pro` | ¥0.15 | ¥4.5 | ¥13.5 |

来源：<https://api-docs.deepseek.com/zh-cn/quick_start/pricing/>

峰时规则：北京时间周一至周五 09:00–12:00、14:00–18:00；中国法定节假日和周末全天谷时。内置 2026–2027 节假日表，可通过环境变量覆盖（逗号分隔的 `YYYY-MM-DD`）：

```sh
DEEPSEEK_HOLIDAYS=2026-12-25,2027-01-01
```

其他环境变量：

| 变量 | 用途 |
| --- | --- |
| `DEEPSEEK_API_KEY` | 优先使用的余额查询 Key |
| `OPENCODE_DB` | 自定义 OpenCode 数据库路径 |
| `DEEPSEEK_HOLIDAYS` | 追加法定节假日日期 |

## 颜色

所有颜色取自 OpenCode 当前主题的 CSS token。在 GitHub 主题下：

- 正文/费用：GitHub Dark `#c9d1d9`，Light `#24292f`
- 次要文字：`#8b949e` / `#57606a`
- 峰时和警告：GitHub 的 attention 黄 `#e3b341` / `#9a6700`
- 不使用链接蓝作为装饰色。

## 开发

仓库只提交构建好的 `dist/`，`package.json` 里不放 `scripts` 和 `devDependencies`。原因是 OpenCode 2.5.1 的 `plugin add` 在安装 Git 依赖时会执行 npm 的 git preparation；桌面版内置的 npm 在这一步会错误地重新进入 OpenCode CLI。保持清单最小、预构建产物完整，`opencode plugin add github:...` 就不再触发这一步。

本地开发时用 `--no-save` 安装工具：

```sh
npm install --no-save @opencode/plugin@2.5.1 @opencode/client@2.5.1 \
  vite vite-plugin-solid solid-js typescript esbuild
./check.sh
./build.sh
```

`dist/gui-experimental.cjs` 是 GUI 插件包（必须提交），`dist/server.js` 是极小的服务端入口。GUI 使用 `@opencode/plugin/gui` 的 `session.header` slot；费用和余额在 Electron 主进程中读取，经 Ipc 传给窗口。

## Windows 说明

OpenCode 在 Windows 上也使用 XDG 风格的数据目录：`%USERPROFILE%\.local\share\opencode`，凭据在 `opencode.db` 的 `credential` 表里。如果仍提示未找到 API Key，可以显式设置环境变量：

```powershell
$env:DEEPSEEK_API_KEY = "sk-..."
```

然后重启 OpenCode Desktop。

## 远程 / WSL 说明

macOS 上安装本插件后，如果 OpenCode Desktop 连接的是 WSL 或另一台机器上的 OpenCode 服务，插件会自动跟随当前会话所在的服务器：

- 本机/内置 sidecar 会话：读取本机数据库，行为与之前一致。
- 远端服务器会话（桌面端 `sameMachine` 为 false，包括 WSL 和本机其他端口上的 OpenCode）：通过该服务器的 HTTP API 查询今日 DeepSeek 用量和凭据，再按同样的峰谷规则估算人民币费用。

不需要在 WSL 里额外安装插件；只要桌面端能正常连接该服务器即可。手动刷新命令会同时绕过余额缓存强制刷新。

## 已知限制

- 只处理 OpenCode 中 provider id 为 `deepseek` 的官方 API 用量；`opencode-go`、SiliconFlow 等中转或第三方 DeepSeek 不计入。
- 这是估算，不是官方账单；峰谷切换按请求创建时间计算。
- macOS + OpenCode Desktop 2.5.1 已验证；Windows 已适配 SQLite `credential` 凭据和 `%USERPROFILE%\.local\share\opencode` 路径，仍需更多实机验证。
- 内置节假日表到 2027 年；新一年安排公布后需要更新，或用 `DEEPSEEK_HOLIDAYS` 覆盖。

## License

MIT
