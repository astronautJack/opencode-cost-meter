import { Show, createSignal, onCleanup, type Accessor } from "solid-js"
import { Portal } from "solid-js/web"
import { Command, Plugin, Slot, Style } from "@opencode/plugin/gui"

import { CostMeter, type Status } from "./contract.js"
import { snapshot } from "./data.js"

const CSS = `
.ocm-root {
  position: fixed;
  left: 12px;
  bottom: 64px;
  z-index: 40;
  width: 300px;
  max-width: calc(100vw - 24px);
  font-family: inherit;
  font-size: 12px;
  line-height: 1.4;
  color: var(--v2-text-text-base, #e6e6e6);
  pointer-events: none;
  -webkit-font-smoothing: antialiased;
}

.ocm-card {
  pointer-events: auto;
  box-sizing: border-box;
  padding: 12px 14px 11px;
  border: 1px solid var(--v2-border-border-muted, rgba(255,255,255,.08));
  border-radius: 10px;
  background: var(--v2-background-bg-layer-02, #242424);
  box-shadow: var(--v2-elevation-floating, 0 10px 30px rgba(0,0,0,.35));
  animation: ocm-in .16s ease-out;
}

@keyframes ocm-in {
  from { opacity: 0; transform: translateY(4px); }
  to   { opacity: 1; transform: translateY(0); }
}

.ocm-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-height: 20px;
}

.ocm-row + .ocm-row { margin-top: 9px; }

.ocm-label {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  color: var(--v2-text-text-muted, #9a9a9a);
  white-space: nowrap;
}

.ocm-strong {
  color: var(--v2-text-text-base, #e6e6e6);
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}

.ocm-cost {
  color: var(--v2-text-text-accent, #74a7ff);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  letter-spacing: .01em;
}

.ocm-balance {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--v2-text-text-base, #e6e6e6);
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.ocm-link {
  appearance: none;
  border: 0;
  padding: 0;
  background: transparent;
  font: inherit;
  color: var(--v2-text-text-muted, #9a9a9a);
  cursor: pointer;
  border-radius: 4px;
}

.ocm-link:hover { color: var(--v2-text-text-base, #e6e6e6); }

.ocm-link svg {
  width: 11px;
  height: 11px;
  opacity: .65;
}

.ocm-warn {
  width: 13px;
  height: 13px;
  color: var(--v2-text-text-muted, #9a9a9a);
  flex: none;
}

.ocm-phase { margin-top: 11px; }

.ocm-phase-line {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.ocm-phase-left {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  white-space: nowrap;
}

.ocm-dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: var(--v2-text-text-accent, #74a7ff);
  flex: none;
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--v2-text-text-accent, #74a7ff) 14%, transparent);
}

.ocm-peak .ocm-dot,
.ocm-dot.ocm-peak {
  background: #e8a33d;
  box-shadow: 0 0 0 3px rgba(232,163,61,.14);
}

.ocm-phase-name {
  color: var(--v2-text-text-accent, #74a7ff);
  font-weight: 500;
}

.ocm-peak .ocm-phase-name { color: #e8a33d; }

.ocm-countdown {
  color: var(--v2-text-text-muted, #9a9a9a);
  margin-left: 2px;
}

.ocm-next {
  color: var(--v2-text-text-faint, #777);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.ocm-bar {
  position: relative;
  height: 4px;
  margin-top: 8px;
  border-radius: 999px;
  background: var(--v2-border-border-muted, rgba(255,255,255,.1));
}

.ocm-fill {
  position: absolute;
  inset: 0 auto 0 0;
  min-width: 4px;
  border-radius: 999px;
  background: var(--v2-text-text-accent, #74a7ff);
  transition: width .45s ease;
}

.ocm-fill::after {
  content: "";
  position: absolute;
  right: -2px;
  top: 50%;
  width: 5px;
  height: 5px;
  margin-top: -2.5px;
  border-radius: 999px;
  background: var(--v2-text-text-contrast, #fff);
  box-shadow: 0 0 0 1px var(--v2-text-text-accent, #74a7ff);
}

.ocm-peak .ocm-fill { background: #e8a33d; }
.ocm-peak .ocm-fill::after { box-shadow: 0 0 0 1px #e8a33d; }

.ocm-toggle {
  position: absolute;
  top: 4px;
  right: 6px;
  width: 18px;
  height: 18px;
  display: grid;
  place-items: center;
  border: 0;
  border-radius: 5px;
  padding: 0;
  background: transparent;
  color: var(--v2-text-text-faint, #777);
  opacity: 0;
  cursor: pointer;
  transition: opacity .12s ease, color .12s ease;
}

.ocm-card:hover .ocm-toggle,
.ocm-toggle:focus-visible { opacity: 1; }
.ocm-toggle:hover { color: var(--v2-text-text-base, #e6e6e6); }
.ocm-toggle svg { width: 12px; height: 12px; }

.ocm-pill {
  pointer-events: auto;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  max-width: 100%;
  padding: 6px 10px;
  border: 1px solid var(--v2-border-border-muted, rgba(255,255,255,.08));
  border-radius: 999px;
  background: var(--v2-background-bg-layer-02, #242424);
  box-shadow: var(--v2-elevation-floating, 0 10px 30px rgba(0,0,0,.35));
  color: var(--v2-text-text-muted, #9a9a9a);
  font: inherit;
  font-variant-numeric: tabular-nums;
  cursor: pointer;
  white-space: nowrap;
}

.ocm-pill .ocm-strong { color: var(--v2-text-text-base, #e6e6e6); }
.ocm-pill:hover { border-color: var(--v2-border-border-strong, rgba(255,255,255,.18)); }

.ocm-skeleton { opacity: .45; }

@media (prefers-reduced-motion: reduce) {
  .ocm-card, .ocm-fill, .ocm-toggle { animation: none; transition: none; }
}
`

function symbolFor(currency: string): string {
  if (currency === "CNY") return "¥"
  if (currency === "USD") return "$"
  return currency + " "
}

function formatTokens(tokens: number): string {
  if (tokens >= 1_000_000_000) return trim((tokens / 1_000_000_000).toFixed(1)) + "B"
  if (tokens >= 1_000_000) return trim((tokens / 1_000_000).toFixed(1)) + "M"
  if (tokens >= 1_000) return trim((tokens / 1_000).toFixed(1)) + "K"
  return String(Math.round(tokens))
}

function trim(value: string): string {
  return value.endsWith(".0") ? value.slice(0, -2) : value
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

function Chevron(props: { up?: boolean }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" style={{ transform: props.up ? "rotate(180deg)" : undefined }}>
      <path d="m4 6 4 4 4-4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
  )
}

interface MeterProps {
  readonly status: Accessor<Status | undefined>
  readonly fallbackError: Accessor<string | null>
  readonly collapsed: Accessor<boolean>
  readonly onToggle: () => void
  readonly zh: Accessor<boolean>
  readonly onOpenBalance: () => void
}

function Meter(props: MeterProps) {
  const status = () => props.status()
  const error = () => props.fallbackError() || status()?.error || null
  const loading = () => !status()
  const peak = () => status()?.peak ?? false
  const phase = () => (peak() ? (props.zh() ? "峰时" : "Peak") : props.zh() ? "谷时" : "Off-peak")
  const nextPhase = () => (peak() ? (props.zh() ? "谷时" : "Off-peak") : props.zh() ? "峰时" : "Peak")
  const lowBalance = () => {
    const value = status()?.balance
    return value !== null && value !== undefined && value < 5
  }
  const balanceWarning = () => lowBalance() || error() === "balance" || error() === "no_key" || status()?.balanceStale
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
  const costTitle = () => {
    if (loading()) return ""
    const calls = status()?.todayCalls ?? 0
    return props.zh() ? `今日 ${calls} 次调用，按 DeepSeek 官方人民币价估算` : `${calls} calls today, estimated with DeepSeek's official CNY prices`
  }

  return (
    <div class="ocm-root">
      <Show
        when={!props.collapsed()}
        fallback={
          <button class="ocm-pill" type="button" onClick={props.onToggle} title={props.zh() ? "展开费用面板" : "Expand cost meter"}>
            <span class="ocm-dot" classList={{ "ocm-peak": peak() }} />
            <span class="ocm-strong">{loading() ? "—" : formatCost(status()!.todayCost)}</span>
            <span>{loading() ? "" : formatTokens(status()!.todayTokens)}</span>
            <Show when={status()?.balance !== null && status()?.balance !== undefined}>
              <span>·</span>
              <span>{formatBalance(status()!.balance!, status()!.currency)}</span>
            </Show>
          </button>
        }
      >
        <div class="ocm-card" classList={{ "ocm-skeleton": loading() }} aria-label={props.zh() ? "DeepSeek 费用" : "DeepSeek cost"}>
          <button
            class="ocm-toggle"
            type="button"
            onClick={props.onToggle}
            title={props.zh() ? "收起" : "Collapse"}
            aria-label={props.zh() ? "收起费用面板" : "Collapse cost meter"}
          >
            <Chevron />
          </button>

          <div class="ocm-row">
            <span class="ocm-label">
              {props.zh() ? "今日" : "Today"}
              <span class="ocm-strong">{loading() ? "—" : formatTokens(status()!.todayTokens)}</span>
              {props.zh() ? "tokens" : "tokens"}
            </span>
            <span class="ocm-cost" title={costTitle()}>
              {loading() ? "—" : formatCost(status()!.todayCost)}
            </span>
          </div>

          <div class="ocm-row">
            <button class="ocm-link" type="button" onClick={props.onOpenBalance} title={props.zh() ? "打开 DeepSeek 开放平台" : "Open the DeepSeek platform"}>
              {props.zh() ? "余额" : "Balance"}
              <ExternalIcon />
            </button>
            <span class="ocm-balance">
              {loading() || status()?.balance === null || status()?.balance === undefined
                ? "—"
                : formatBalance(status()!.balance!, status()!.currency)}
              <Show when={balanceWarning()}>
                <span title={errorText() || (props.zh() ? "余额偏低" : "Low balance")}>
                  <WarnIcon />
                </span>
              </Show>
            </span>
          </div>

          <div class="ocm-phase" classList={{ "ocm-peak": peak() }}>
            <div class="ocm-phase-line">
              <span class="ocm-phase-left">
                <span class="ocm-dot" />
                <span class="ocm-phase-name">{phase()}</span>
                <span class="ocm-countdown">
                  {loading() ? "" : (props.zh() ? "还有 " : "In ") + formatCountdown(status()!.nextChangeAt, status()!.updatedAt)}
                </span>
              </span>
              <span class="ocm-next">
                {loading() ? "" : formatClock(status()!.nextChangeAt) + " · " + nextPhase()}
              </span>
            </div>
            <div class="ocm-bar">
              <div class="ocm-fill" style={{ width: `${Math.max(2, Math.min(100, (status()?.progress ?? 0) * 100))}%` }} />
            </div>
          </div>
        </div>
      </Show>
    </div>
  )
}

export default Plugin.define({
  setup(ctx) {
    const [status, setStatus] = createSignal<Status>()
    const [fallbackError, setFallbackError] = createSignal<string | null>(null)
    const [collapsed, setCollapsed] = createSignal(false)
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
        <Show when={!ctx.router.path().startsWith("/settings")}>
          <Portal mount={document.body}>
            <Meter
              status={status}
              fallbackError={fallbackError}
              collapsed={collapsed}
              onToggle={() => setCollapsed((value) => !value)}
              zh={zh}
              onOpenBalance={() => ctx.system.openExternal("https://platform.deepseek.com/top_up")}
            />
          </Portal>
        </Show>
      ),
    })
    ctx.add(Command, {
      id: "toggle",
      title: zh() ? "显示/隐藏 DeepSeek 费用" : "Toggle DeepSeek cost meter",
      description: zh() ? "今日 tokens、费用、余额与峰谷时段" : "Today's tokens, cost, balance and peak period",
      section: "general",
      run: () => {
        setCollapsed((value) => !value)
      },
    })
    ctx.add(Command, {
      id: "refresh",
      title: zh() ? "刷新 DeepSeek 费用" : "Refresh DeepSeek cost meter",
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
