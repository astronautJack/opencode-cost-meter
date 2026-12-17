# opencode-cost-meter (For DeepSeek API only)

DeepSeek 的实时费用、余额和峰谷时段，收在 OpenCode Desktop 2.6+ 会话标题栏右侧的一枚低调状态 chip 里。也支持桌面端连接远端 OpenCode 服务器的场景（例如 macOS 桌面端连接 WSL 或另一台机器上的 opencode）。

![header chip](preview-chip.png)

图中是 PEAK 时段：chip 位于会话标题栏右侧，紧接在 OpenCode 原有的 `32万 · US$0.31` 之后。

这不是账单面板，也不是一直占位的状态栏。它只在会话里出现，默认是灰色小字：

- `¥4.36`：北京时间今天通过官方 `deepseek` provider 产生的估算费用。
- `¥106.0`：DeepSeek 开放平台余额。
- `○ OFF 4h 16m` / `● PEAK 1h 16m`：当前 DeepSeek 计价时段和距离下一次切换的倒计时。OFF（off-peak，谷时）是空心圆点 + 灰色文字；PEAK（峰时）是实心圆点 + 警示色文字。

悬停 chip 可以看到完整的今日 tokens、调用次数、费用、余额和下一次切换时间；点击 chip 会在系统浏览器打开 [DeepSeek 开放平台](https://platform.deepseek.com/)。每 5 秒刷新一次，窗口重新获得焦点时也会刷新。

## 设计取向

费用不是会话里的主角，所以这版刻意做得安静：

- 放在 `session.header` slot，与会话标题、分支和原有 token/费用信息同一行。
- 默认无底色、无边框；悬停才出现浅色背景。
- 使用 OpenCode 主题的语义颜色 token，自动跟随浅色/深色主题。
- 峰谷不只靠颜色区分：`OFF` 是空心圆点 + 次要文字，`PEAK` 是实心圆点 + 警示色文字，色盲用户也能从形状和文字读出来。
- 标题空间不够时，OpenCode 传入 `compact`，chip 自动缩成只显示费用。
- 不覆盖会话、不占用输入框、不在窗口底部拉一条长条。

## 安装

需要 OpenCode Desktop **2.6+**（使用新的 Psychoscript GUI 插件格式），并已在 OpenCode 中配置 DeepSeek 官方 API Key。

```sh
opencode plugin add github:astronautJack/opencode-cost-meter
```

安装后重启 OpenCode Desktop 或在 **Settings > Extensions > Plugins** 里重新加载。

卸载：

```sh
opencode plugin remove opencode-cost-meter
```

## 使用

chip 默认显示。点击 chip 打开 <https://platform.deepseek.com/>；命令面板里有一个手动刷新命令：

- `Refresh DeepSeek cost` / `刷新 DeepSeek 费用`

设置页没有会话标题栏，因此 chip 不会出现。

## 数据与隐私

- 今日用量和 DeepSeek 凭据通过当前会话所在 OpenCode 服务器的已认证 HTTP API 读取：`GET /api/experimental/session/stats` 与 `GET /api/credential`。本机和远端服务器（例如 WSL）走同一条路径，不直接读取 SQLite。
- 余额通过 `GET https://api.deepseek.com/user/balance` 查询；Key 只发送到该官方域名。
- 费用是估算值：按每条消息的模型、tokens 和请求时间套用 DeepSeek 官方人民币价目表。实际扣费以官方账单为准。
- 不写数据库，不上传数据，无遥测。

## 计价

官方人民币价（每百万 tokens，谷价；峰价为谷价的两倍）：

| 模型 | 缓存命中 | 缓存未命中 | 输出 |
| --- | ---: | ---: | ---: |
| `deepseek-flash` | ¥0.02 | ¥1 | ¥4 |
| `deepseek-v4-pro` | ¥0.15 | ¥4.5 | ¥13.5 |

来源：<https://api-docs.deepseek.com/zh-cn/quick_start/pricing/>

峰时规则：北京时间周一至周五 09:00–12:00、14:00–18:00；中国法定节假日和周末全天谷时。内置 2026–2027 节假日表。

## 颜色

所有颜色取自 OpenCode 当前主题的语义 token：

- 费用：`text-base`
- 次要文字：`text-muted` / `text-faint`
- 峰时和警告：`status-warning`

## 开发

仓库只提交构建好的 `dist/server.js` 和可直接加载的 `gui/` 目录。`package.json` 里不放 `scripts` 和 `devDependencies`，保持 Git 安装无需额外构建步骤。

- 服务端入口：`src/server.ts` -> `dist/server.js`
- GUI 插件（Psychoscript）：`gui/plugin.toml`、`gui/init.js`、`gui/data.js`、`gui/format.js`、`gui/pricing.js`，CommonJS 源码直接由 OpenCode Desktop 加载，无需编译。

本地检查与服务端构建：

```sh
./check.sh
./build.sh
```

`./build.sh` 需要本地 `node_modules/.bin/esbuild`；GUI 部分只用 Node 做语法检查，不需要打包。

## 远程 / WSL 说明

桌面端连接远端 OpenCode 服务器（例如 WSL 或另一台机器）时，插件通过当前会话所在服务器的 API 获取今日 DeepSeek 用量与凭据，再按同样的峰谷规则估算人民币费用。手动刷新命令会同时绕过余额缓存强制刷新。

## 已知限制

- 只处理 OpenCode 中 provider id 为 `deepseek` 的官方 API 用量；`opencode-go`、SiliconFlow 等中转或第三方 DeepSeek 不计入。
- 这是估算，不是官方账单；峰谷切换按请求创建时间计算。
- 内置节假日表到 2027 年；新一年安排公布后需要更新。
- 旧版 OpenCode Desktop 2.5.x 的 Electron `.cjs` GUI 插件格式已不再受支持，请升级到 2.6+。

## License

MIT
