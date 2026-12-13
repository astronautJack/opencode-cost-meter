# opencode-cost-meter

DeepSeek 实时费用、余额与峰谷时段，显示在 OpenCode Desktop 2.x 底部状态栏。

这是 [dsh-cost-meter](https://github.com/Han-1413141/dsh-cost-meter) 的精简版：只保留 DeepSeek 官方 API 的实时显示，不做账本、模型价格编辑、订阅额度或历史统计。

![status bar](preview-bar.png)

- **Today**：北京时间当天通过官方 `deepseek` provider 消耗的 tokens 与估算人民币费用。
- **Balance**：`GET https://api.deepseek.com/user/balance` 的账户余额；点击打开 DeepSeek 开放平台。
- **Off-peak / Peak**：北京时间工作日 09:00–12:00、14:00–18:00 为峰时，其余时间（含周末和法定节假日）为谷时；显示下一次切换的倒计时、时间和进度。
- 每 5 秒刷新一次用量，余额每 60 秒刷新一次；窗口重新获得焦点时也会刷新。
- 配色全部取自 OpenCode 当前主题的 CSS token；在 GitHub 主题下就是 GitHub Dark/Light 的蓝色、黄色和绿色。

## 为什么是状态栏

OpenCode Desktop 的会话界面已经把标题、上下文和操作放在会话头部，左下角又属于会话列表。再放一张浮动卡片会遮挡内容，也会重复 DSH 的宿主布局。

所以这里使用 OpenCode 的 `window.bottom` slot：一条 30px 高、与窗口同宽的状态栏，放在输入框和内容下方。它不覆盖会话，不需要打开侧栏，也不会和已有的 token/费用显示抢位置；窄窗口会自动收起标签和进度条。

## 安装

需要 macOS 上的 OpenCode Desktop **2.x**，并已在 OpenCode 中配置 DeepSeek 官方 API Key。

```sh
opencode plugin add github:astronautJack/opencode-cost-meter
```

安装后重启 OpenCode Desktop（GUI 插件由桌面端主进程加载）。

卸载：

```sh
opencode plugin remove opencode-cost-meter
```

## 使用

状态栏默认显示。命令面板里有两个命令：

- `Show/hide the DeepSeek status bar` / 显示/隐藏 DeepSeek 状态栏
- `Refresh the DeepSeek status bar` / 立即刷新

设置页会自动隐藏状态栏。悬停状态栏可以看到精确 tokens、调用次数和余额。

## 数据与隐私

- 用量直接读取本机 OpenCode 的 SQLite 数据库（`~/.local/share/opencode/opencode.db`），不经过任何第三方。
- API Key 从 `DEEPSEEK_API_KEY`、`~/.local/share/opencode/account.json` 或 `~/.local/share/opencode/auth.json` 读取，只发送到 `https://api.deepseek.com/user/balance`。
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

## 开发

仓库只提交构建好的 `dist/`，`package.json` 里不放 `scripts` 和 `devDependencies`。原因是 OpenCode 2.5.1 的 `plugin add` 在安装 Git 依赖时会执行 npm 的 git preparation；桌面版内置的 npm 在这一步会错误地重新进入 OpenCode CLI。保持清单最小、预构建产物完整，`opencode plugin add github:...` 就不再触发这一步。

本地开发时用 `--no-save` 安装工具：

```sh
npm install --no-save @opencode/plugin@2.5.1 @opencode/client@2.5.1 \
  vite vite-plugin-solid solid-js typescript esbuild
./check.sh
./build.sh
```

`dist/gui-experimental.cjs` 是 GUI 插件包（必须提交），`dist/server.js` 是极小的服务端入口。GUI 使用 `@opencode/plugin/gui` 的 `window.bottom` slot；费用和余额在 Electron 主进程中读取，经 Ipc 传给窗口。

## 已知限制

- 只处理 OpenCode 中 provider id 为 `deepseek` 的官方 API 用量；`opencode-go`、SiliconFlow 等中转或第三方 DeepSeek 不计入。
- 这是估算，不是官方账单；峰谷切换按请求创建时间计算。
- 目前只在 macOS + OpenCode Desktop 2.5.1 上验证；Windows/Linux 未测试。
- 内置节假日表到 2027 年；新一年安排公布后需要更新，或用 `DEEPSEEK_HOLIDAYS` 覆盖。

## License

MIT
