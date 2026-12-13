import { Show, createSignal, onCleanup, type Accessor } from "solid-js"
import { Command, Plugin, Slot, Style } from "@opencode/plugin/gui"

import { CostMeter, type Status } from "./contract.js"
import { snapshot } from "./data.js"

/**
 * A full-width status bar, not a floating card. It uses the same slot the app
 * keeps under its content and reads like desktop chrome: brand, live peak
 * period, today's usage, balance. The detail is all visible at once, so there
 * is no panel to open and nothing covers the conversation.
 */
const CSS = `
.ocm-sb {
  position: relative;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 11px;
  width: 100%;
  height: 30px;
  padding: 0 14px;
  border-top: 1px solid var(--v2-border-border-muted, #21262d);
  background: var(--v2-background-bg-deep, #0d1117);
  color: var(--v2-text-text-muted, #8b949e);
  font-family: inherit;
  font-size: 11px;
  line-height: 1;
  white-space: nowrap;
  user-select: none;
  -webkit-font-smoothing: antialiased;
  --ocm-peak: var(--v2-orange-400, #e3b341);
  --ocm-live: var(--v2-green-400, #3fb950);
}

.ocm-brand {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--v2-text-text-base, #c9d1d9);
  font-weight: 500;
  letter-spacing: .01em;
  flex: none;
}

.ocm-mark {
  width: 13px;
  height: 13px;
  border-radius: 4px;
  display: grid;
  place-items: center;
  background: var(--v2-text-text-accent, #58a6ff);
  color: #fff;
  flex: none;
}

.ocm-mark svg {
  width: 9px;
  height: 9px;
}

.ocm-seg {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  flex: none;
}

.ocm-sep {
  width: 1px;
  height: 11px;
  flex: none;
  background: var(--v2-border-border-muted, rgba(255,255,255,.08));
}

.ocm-k {
  color: var(--v2-text-text-faint, #6e7681);
  flex: none;
}

.ocm-v {
  color: var(--v2-text-text-base, #c9d1d9);
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}

.ocm-u {
  color: var(--v2-text-text-faint, #6e7681);
}

.ocm-cost {
  color: var(--v2-text-text-accent, #58a6ff);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  letter-spacing: .01em;
}

.ocm-dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  flex: none;
  background: var(--v2-text-text-accent, #58a6ff);
  box-shadow: 0 0 0 2.5px color-mix(in srgb, var(--v2-text-text-accent, #58a6ff) 15%, transparent);
}

.ocm-phase-name {
  color: var(--v2-text-text-accent, #58a6ff);
  font-weight: 500;
}

.ocm-countdown {
  color: var(--v2-text-text-muted, #8b949e);
  font-variant-numeric: tabular-nums;
}

.ocm-track {
  position: relative;
  width: 46px;
  height: 3px;
  flex: none;
  margin: 0 1px;
  border-radius: 999px;
  background: var(--v2-border-border-muted, rgba(255,255,255,.09));
  overflow: hidden;
}

.ocm-fill {
  position: absolute;
  inset: 0 auto 0 0;
  min-width: 2px;
  border-radius: 999px;
  background: var(--v2-text-text-accent, #58a6ff);
  transition: width .4s ease;
}

.ocm-next {
  color: var(--v2-text-text-faint, #6e7681);
  font-variant-numeric: tabular-nums;
}

.ocm-sb.ocm-peak .ocm-dot,
.ocm-sb.ocm-peak .ocm-fill {
  background: var(--ocm-peak);
}

.ocm-sb.ocm-peak .ocm-dot {
  box-shadow: 0 0 0 2.5px color-mix(in srgb, var(--ocm-peak) 16%, transparent);
}

.ocm-sb.ocm-peak .ocm-phase-name { color: var(--ocm-peak); }

.ocm-link {
  appearance: none;
  border: 0;
  padding: 0;
  background: transparent;
  font: inherit;
  line-height: 1;
  color: var(--v2-text-text-faint, #6e7681);
  cursor: pointer;
  border-radius: 3px;
}

.ocm-link:hover { color: var(--v2-text-text-base, #c9d1d9); }

.ocm-link svg {
  width: 10px;
  height: 10px;
  opacity: .7;
  vertical-align: -1px;
}

.ocm-balance {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.ocm-warn {
  width: 12px;
  height: 12px;
  flex: none;
  color: var(--ocm-peak);
}

.ocm-spacer { flex: 1; }

.ocm-live {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--v2-text-text-faint, #6e7681);
  flex: none;
}

.ocm-pulse {
  width: 4px;
  height: 4px;
  border-radius: 999px;
  background: var(--ocm-live);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--ocm-live) 14%, transparent);
}

.ocm-skeleton { opacity: .45; }

@media (max-width: 860px) {
  .ocm-brand-text, .ocm-u, .ocm-next { display: none; }
  .ocm-track { width: 32px; }
}

@media (max-width: 680px) {
  .ocm-k, .ocm-live { display: none; }
  .ocm-sep { display: none; }
  .ocm-sb { gap: 9px; }
}

@media (max-width: 500px) {
  .ocm-countdown { display: none; }
  .ocm-brand-text { display: none; }
}

@media (prefers-reduced-motion: reduce) {
  .ocm-fill { transition: none; }
}
`

function symbolFor(currency: string): string {
  if (currency === "CNY") return "¥"
  if (currency === "USD") return "$"
  return currency + " "
}

function trim(value: string): string {
  return value.endsWith(".0") ? value.slice(0, -2) : value
}

function formatTokens(tokens: number): string {
  if (tokens >= 1_000_000_000) return trim((tokens / 1_000_000_000).toFixed(1)) + "B"
  if (tokens >= 1_000_000) return trim((tokens / 1_000_000).toFixed(1)) + "M"
  if (tokens >= 1_000) return trim((tokens / 1_000).toFixed(1)) + "K"
  return String(Math.round(tokens))
}

function formatCost(cost: number): string {
  if (cost <= 0) return "¥0.0000"
  if (cost < 1) return "¥" + cost.toFixed(4)
  if (cost < 100) return "¥" + cost.toFixed(2)
  return "¥" + cost.toFixed(1)
}

function formatBalance(amount: number, currency: string): string {
  const digits = amount >= 100 ? 1 : 2
  return symbolFor(currency) + amount.toFixed(digits)
}

function formatClock(ms: number): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Shanghai",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(ms))
}

function formatCountdown(ms: number, now: number): string {
  const minutes = Math.max(0, Math.ceil((ms - now) / 60_000))
  const days = Math.floor(minutes / 1440)
  const hours = Math.floor((minutes % 1440) / 60)
  const rest = minutes % 60
  if (days > 0) return `${days}d ${hours}h`
  if (hours > 0) return `${hours}h ${rest}m`
  return `${rest}m`
}

function ExternalIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M6.2 3.5H3.8a.8.8 0 0 0-.8.8v7.9c0 .44.36.8.8.8h7.9a.8.8 0 0 0 .8-.8v-2.4M9.5 2.5h4v4M13.1 2.9 7.6 8.4" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
  )
}

function WarnIcon() {
  return (
    <svg class="ocm-warn" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M8 2.4 14.1 13H1.9L8 2.4Z" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round" />
      <path d="M8 6.2v3.1M8 11.4v.1" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" />
    </svg>
  )
}

interface StatusBarProps {
  readonly status: Accessor<Status | undefined>
  readonly fallbackError: Accessor<string | null>
  readonly zh: Accessor<boolean>
  readonly onOpenBalance: () => void
}

function StatusBar(props: StatusBarProps) {
  const status = () => props.status()
  const error = () => props.fallbackError() || status()?.error || null
  const loading = () => !status()
  const peak = () => status()?.peak ?? false
  const phase = () => (peak() ? (props.zh() ? "峰时" : "Peak") : props.zh() ? "谷时" : "Off-peak")
  const lowBalance = () => {
    const value = status()?.balance
    return value !== null && value !== undefined && value < 5
  }
  const warning = () => lowBalance() || error() === "balance" || error() === "no_key" || status()?.balanceStale
  const dbBroken = () => error() === "db"

  const errorText = () => {
    switch (error()) {
      case "no_key":
        return props.zh() ? "未找到 DeepSeek API Key" : "No DeepSeek API key found"
      case "balance":
        return props.zh() ? "余额刷新失败" : "Balance refresh failed"
      case "db":
        return props.zh() ? "无法读取 OpenCode 数据库" : "Could not read the OpenCode database"
      case "offline":
        return props.zh() ? "主进程未就绪" : "Main process unavailable"
      default:
        return ""
    }
  }

  const title = () => {
    if (loading()) return props.zh() ? "正在读取 DeepSeek 用量" : "Loading DeepSeek usage"
    const parts: string[] = []
    if (error()) parts.push(errorText())
    parts.push(
      (props.zh() ? "今日 " : "Today ") +
        (status()!.todayTokens).toLocaleString("en-US") +
        (props.zh() ? " tokens，" : " tokens, ") +
        (status()!.todayCalls) +
        (props.zh() ? " 次调用" : " calls"),
    )
    if (status()!.balance !== null) {
      parts.push(
        (props.zh() ? "余额 " : "Balance ") +
          formatBalance(status()!.balance!, status()!.currency),
      )
    }
    parts.push(props.zh() ? "费用按 DeepSeek 官方人民币价估算" : "Cost estimated with DeepSeek's official CNY prices")
    return parts.join(" · ")
  }

  return (
    <div class="ocm-sb" classList={{ "ocm-peak": peak(), "ocm-skeleton": loading() }} title={title()}>
      <div class="ocm-brand">
        <span class="ocm-mark">
          {/* GitHub Octicon "pulse" (MIT), a fitting glyph for a live meter. */}
          <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
            <path d="M6 2c.31 0 .58.19.7.47L10 10.73l1.3-3.26A.75.75 0 0 1 12 7h3.25a.75.75 0 0 1 0 1.5h-2.74l-1.82 4.53a.75.75 0 0 1-1.39 0L6 4.77 4.7 8.03A.75.75 0 0 1 4 8.5H.75a.75.75 0 0 1 0-1.5h2.74l1.82-4.53A.75.75 0 0 1 6 2Z" />
          </svg>
        </span>
        <span class="ocm-brand-text">DeepSeek</span>
      </div>

      <span class="ocm-sep" />

      <div class="ocm-seg">
        <span class="ocm-dot" />
        <span class="ocm-phase-name">{phase()}</span>
        <span class="ocm-countdown">
          {loading() ? "" : formatCountdown(status()!.nextChangeAt, status()!.updatedAt)}
        </span>
        <span class="ocm-track">
          <span class="ocm-fill" style={{ width: `${Math.max(2, Math.min(100, (status()?.progress ?? 0) * 100))}%` }} />
        </span>
        <span class="ocm-next">{loading() ? "" : formatClock(status()!.nextChangeAt)}</span>
      </div>

      <span class="ocm-sep" />

      <div class="ocm-seg">
        <span class="ocm-k">{props.zh() ? "今日" : "Today"}</span>
        <span class="ocm-v">{loading() || dbBroken() ? "—" : formatTokens(status()!.todayTokens)}</span>
        <span class="ocm-u">tokens</span>
        <span class="ocm-cost">{loading() || dbBroken() ? "—" : formatCost(status()!.todayCost)}</span>
      </div>

      <span class="ocm-sep" />

      <div class="ocm-seg">
        <button class="ocm-link" type="button" onClick={props.onOpenBalance} title={props.zh() ? "打开 DeepSeek 开放平台" : "Open the DeepSeek platform"}>
          {props.zh() ? "余额" : "Balance"}
          <ExternalIcon />
        </button>
        <span class="ocm-balance">
          <span class="ocm-v">
            {loading() || status()?.balance === null || status()?.balance === undefined
              ? "—"
              : formatBalance(status()!.balance!, status()!.currency)}
          </span>
          <Show when={warning()}>
            <span title={errorText() || (props.zh() ? "余额偏低" : "Low balance")}>
              <WarnIcon />
            </span>
          </Show>
        </span>
      </div>

      <span class="ocm-spacer" />

      <span class="ocm-live">
        <span class="ocm-pulse" />
        {props.zh() ? "5 秒刷新" : "5s refresh"}
      </span>
    </div>
  )
}

export default Plugin.define({
  setup(ctx) {
    const [status, setStatus] = createSignal<Status>()
    const [fallbackError, setFallbackError] = createSignal<string | null>(null)
    const [hidden, setHidden] = createSignal(false)
    const zh = () => ctx.locale.locale().toLowerCase().startsWith("zh")
    const api = ctx.main(CostMeter)

    let inflight = false
    const load = async () => {
      if (inflight || ctx.signal.aborted) return
      inflight = true
      try {
        const next = await api.status({ signal: ctx.signal })
        if (ctx.signal.aborted) return
        setStatus(next)
        setFallbackError(null)
      } catch {
        if (!ctx.signal.aborted) setFallbackError("offline")
      } finally {
        inflight = false
      }
    }

    void load()
    const timer = setInterval(load, 5_000)
    const onFocus = () => void load()
    window.addEventListener("focus", onFocus)
    onCleanup(() => {
      clearInterval(timer)
      window.removeEventListener("focus", onFocus)
    })

    ctx.add(Style, CSS)
    ctx.add(Slot, {
      at: "window.bottom",
      render: () => (
        <Show when={!hidden() && !ctx.router.path().startsWith("/settings")}>
          <StatusBar
            status={status}
            fallbackError={fallbackError}
            zh={zh}
            onOpenBalance={() => ctx.system.openExternal("https://platform.deepseek.com/top_up")}
          />
        </Show>
      ),
    })
    ctx.add(Command, {
      id: "toggle",
      title: zh() ? "显示/隐藏 DeepSeek 状态栏" : "Show/hide the DeepSeek status bar",
      description: zh() ? "今日 tokens、费用、余额与峰谷时段" : "Today's tokens, cost, balance and peak period",
      section: "general",
      run: () => {
        setHidden((value) => !value)
      },
    })
    ctx.add(Command, {
      id: "refresh",
      title: zh() ? "刷新 DeepSeek 状态栏" : "Refresh the DeepSeek status bar",
      description: zh() ? "立即重新读取今日用量与余额" : "Re-read today's usage and balance now",
      section: "general",
      run: () => void load(),
    })
  },

  main(ctx) {
    ctx.provide(CostMeter, {
      status: () => snapshot(false),
    })
  },
})
