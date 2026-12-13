# opencode-cost-meter

DeepSeek 实时费用、余额与峰谷时段，显示在 OpenCode Desktop 2.x 左下角。

这是 [dsh-cost-meter](https://github.com/Han-1413141/dsh-cost-meter) 的精简版：只保留 DeepSeek 官方 API 的三行实时显示，不做账本、模型价格编辑、订阅额度或历史统计。

![preview](preview-card.png)

> 示意图；实际主题颜色跟随 OpenCode Desktop。

```
Today   43.3M tokens                    ¥3.30
Balance ↗                               ¥107.1 ⚠
● Off-peak  In 4h 29m            09:00 · Peak
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

- **Today**：北京时间当天通过官方 `deepseek` provider 消耗的 tokens 与估算人民币费用。
- **Balance**：`GET https://api.deepseek.com/user/balance` 的账户余额；点击打开 DeepSeek 开放平台。
- **Off-peak / Peak**：北京时间工作日 09:00–12:00、14:00–18:00 为峰时，其余时间（含周末和法定节假日）为谷时；显示下一次切换的倒计时和进度。
- 每 5 秒刷新一次用量，余额每 60 秒刷新一次；窗口重新获得焦点时也会刷新。

## 安装

需要 macOS 上的 OpenCode Desktop **2.x**，并已在 OpenCode 中配置 DeepSeek 官方 API Key。

```sh
opencode plugin add github:astronautJack/opencode-cost-meter
```

安装后重启 OpenCode Desktop（GUI 插件由桌面端主进程加载）。

不安装 CLI 也可以手动在 `~/.config/opencode/opencode.json` 的 `plugins` 中加入：

```json
{
  "plugins": ["github:astronautJack/opencode-cost-meter"]
}
```

卸载：

```sh
opencode plugin remove opencode-cost-meter
```

## 显示位置

左下角浮动卡片，默认展开。悬停卡片右上角可收起成一行胶囊；命令面板里有：

- `Toggle DeepSeek cost meter` / 显示/隐藏 DeepSeek 费用
- `Refresh DeepSeek cost meter` / 刷新 DeepSeek 费用

设置页会自动隐藏卡片。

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

```sh
npm install
npm run typecheck
npm run build
```

`dist/gui-experimental.cjs` 是 GUI 插件包（必须提交），`dist/server.js` 是极小的服务端入口。GUI 使用 `@opencode/plugin/gui` 的 `window.bottom` slot，并通过 Solid Portal 固定到左下角；费用和余额在 Electron 主进程中读取，经 Ipc 传给窗口。

## License

MIT
