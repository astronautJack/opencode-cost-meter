import { Show, createEffect, createSignal, onCleanup, type Accessor, type Component } from "solid-js"
import { Command, Plugin, Slot, Style, type UiTooltipProps } from "@opencode/plugin/gui"

import { CostMeter, type Status } from "./contract.js"
import { snapshot, type SnapshotSource } from "./data.js"

/**
 * A small, quiet line in the session header. It sits beside the title and the
 * app's own token/cost metadata, and shows only the three things worth a
 * glance: today's cost, the balance, and how long the current DeepSeek price
 * period lasts. Tokens and call counts stay in the tooltip.
 */
const CSS = `
.ocm-chip {
  appearance: none;
  -webkit-appearance: none;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 24px;
  margin: 0;
  padding: 0 8px;
  border: 1px solid transparent;
  border-radius: 6px;
  background: transparent;
  color: var(--v2-text-text-muted, #8b949e);
  font-family: inherit;
  font-size: 12px;
  line-height: 1;
  font-variant-numeric: tabular-nums;
  letter-spacing: .005em;
  white-space: nowrap;
  user-select: none;
  cursor: pointer;
  text-align: left;
  -webkit-app-region: no-drag;
  opacity: .82;
  transition: opacity .12s ease, background .12s ease, border-color .12s ease;
}

.ocm-chip:focus-visible {
  outline: 1px solid var(--v2-text-text-muted, #8b949e);
  outline-offset: 1px;
  opacity: 1;
}

.ocm-chip:hover {
  opacity: 1;
  background: var(--v2-background-bg-layer-02, #161b22);
  border-color: var(--v2-border-border-muted, #21262d);
}

.ocm-cost {
  color: var(--v2-text-text-base, #c9d1d9);
  font-weight: 500;
}

.ocm-balance {
  color: var(--v2-text-text-muted, #8b949e);
}

.ocm-sep {
  color: var(--v2-text-text-faint, #6e7681);
  opacity: .55;
}

.ocm-dot {
  box-sizing: border-box;
  width: 5px;
  height: 5px;
  flex: none;
  border: 1px solid var(--v2-text-text-faint, #6e7681);
  border-radius: 999px;
  background: transparent;
  opacity: .9;
}

.ocm-phase {
  color: var(--v2-text-text-faint, #6e7681);
}

.ocm-chip.ocm-peak .ocm-dot {
  border-color: var(--v2-orange-400, #e3b341);
  background: var(--v2-orange-400, #e3b341);
}

.ocm-chip.ocm-peak .ocm-phase {
  color: var(--v2-orange-400, #e3b341);
}

.ocm-count {
  color: var(--v2-text-text-faint, #6e7681);
}

.ocm-chip.ocm-peak .ocm-count {
  color: var(--v2-text-text-muted, #8b949e);
}

.ocm-warn {
  width: 10px;
  height: 10px;
  flex: none;
  color: var(--v2-orange-400, #e3b341);
}

.ocm-skeleton {
  opacity: .35;
}

@media (prefers-reduced-motion: reduce) {
  .ocm-chip { transition: none; }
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

function WarnIcon() {
  return (
    <svg class="ocm-warn" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M8 2.4 14.1 13H1.9L8 2.4Z" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round" />
      <path d="M8 6.2v3.1M8 11.4v.1" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" />
    </svg>
  )
}

interface ChipProps {
  readonly status: Accessor<Status | undefined>
  readonly fallbackError: Accessor<string | null>
  readonly compact: Accessor<boolean>
  readonly zh: Accessor<boolean>
  readonly onOpen: () => void
  readonly Tooltip: Component<UiTooltipProps>
}

function Chip(props: ChipProps) {
  const status = () => props.status()
  const error = () => props.fallbackError() || status()?.error || null
  const loading = () => !status()
  const peak = () => status()?.peak ?? false
  const lowBalance = () => {
    const value = status()?.balance
    return value !== null && value !== undefined && value < 5
  }
  const warning = () =>
    lowBalance() ||
    error() === "balance" ||
    error() === "no_key" ||
    error() === "server" ||
    status()?.balanceStale
  const usageBroken = () => error() === "db" || error() === "server"

  const errorText = () => {
    switch (error()) {
      case "no_key":
        return props.zh() ? "未找到 DeepSeek API Key" : "No DeepSeek API key found"
      case "balance":
        return props.zh() ? "余额刷新失败" : "Balance refresh failed"
      case "db":
        return props.zh() ? "无法读取 OpenCode 数据库" : "Could not read the OpenCode database"
      case "server":
        return props.zh() ? "无法读取远程 OpenCode 用量" : "Could not read the remote OpenCode usage"
      case "offline":
        return props.zh() ? "主进程未就绪" : "Main process unavailable"
      default:
        return ""
    }
  }

  const phase = () => {
    if (loading()) return ""
    return peak() ? "PEAK" : "OFF"
  }

  const title = () => {
    if (loading()) return props.zh() ? "正在读取 DeepSeek 用量" : "Loading DeepSeek usage"
    const parts: string[] = []
    if (error()) parts.push(errorText())
    const s = status()!
    parts.push(
      (props.zh() ? "今日 " : "Today ") +
        s.todayTokens.toLocaleString("en-US") +
        " tokens · " +
        s.todayCalls +
        (props.zh() ? " 次调用" : " calls"),
    )
    parts.push(
      (props.zh() ? "费用 " : "Cost ") +
        formatCost(s.todayCost) +
        (props.zh() ? "（官方人民币价估算）" : " (official CNY estimate)"),
    )
    if (s.balance !== null) {
      parts.push((props.zh() ? "余额 " : "Balance ") + formatBalance(s.balance, s.currency))
    }
    parts.push(
      phase() +
        (props.zh() ? "，下次切换 " : ", next change ") +
        formatClock(s.nextChangeAt) +
        (props.zh() ? "（北京时间）" : " Beijing"),
    )
    parts.push(props.zh() ? "点击打开 DeepSeek 开放平台" : "Click to open the DeepSeek platform")
    return parts.join(" · ")
  }

  const Tooltip = props.Tooltip

  return (
    <Tooltip value={title()} placement="bottom">
      <button
        type="button"
        class="ocm-chip"
        classList={{ "ocm-peak": peak(), "ocm-skeleton": loading() }}
        aria-label={title()}
        onClick={props.onOpen}
      >
      <Show when={!props.compact()} fallback={<span class="ocm-cost">{loading() || usageBroken() ? "—" : formatCost(status()!.todayCost)}</span>}>
        <span class="ocm-cost">{loading() || usageBroken() ? "—" : formatCost(status()!.todayCost)}</span>
        <span class="ocm-sep">·</span>
        <span class="ocm-balance">
          {loading() || status()?.balance === null || status()?.balance === undefined
            ? "—"
            : formatBalance(status()!.balance!, status()!.currency)}
        </span>
        <Show when={warning()}>
          <WarnIcon />
        </Show>
        <span class="ocm-sep">·</span>
        <span class="ocm-dot" />
        <span class="ocm-phase">{loading() ? "" : phase()}</span>
        <span class="ocm-count">
          {loading() ? "" : formatCountdown(status()!.nextChangeAt, status()!.updatedAt)}
        </span>
        </Show>
      </button>
    </Tooltip>
  )
}

export default Plugin.define({
  setup(ctx) {
    const [status, setStatus] = createSignal<Status>()
    const [fallbackError, setFallbackError] = createSignal<string | null>(null)
    const zh = () => ctx.locale.locale().toLowerCase().startsWith("zh")
    const api = ctx.main(CostMeter)

    let refresh: (force: boolean) => void = () => {}
    let lastServer: string | undefined
    let first = true

    // The mounted session can live on the local sidecar or on a remote
    // OpenCode server (for example WSL or another machine). Follow its server
    // so the meter asks the server that actually owns the session's data.
    createEffect(() => {
      const serverId = ctx.sessions.current()?.server.id
      if (first || serverId !== lastServer) {
        first = false
        lastServer = serverId
        setStatus(undefined)
        setFallbackError(null)
      }

      let inflight = false
      const load = async (force = false) => {
        if (inflight || ctx.signal.aborted) return
        inflight = true
        try {
          const input = serverId === undefined ? { refresh: force } : { server: serverId, refresh: force }
          const next = await api.status(input, { signal: ctx.signal })
          if (ctx.signal.aborted || lastServer !== serverId) return
          setStatus(next)
          setFallbackError(null)
        } catch {
          if (!ctx.signal.aborted && lastServer === serverId) setFallbackError("offline")
        } finally {
          inflight = false
        }
      }
      refresh = (force) => void load(force)
      void load()
      const timer = setInterval(() => void load(), 5_000)
      const onFocus = () => void load()
      window.addEventListener("focus", onFocus)
      onCleanup(() => {
        clearInterval(timer)
        window.removeEventListener("focus", onFocus)
      })
    })

    ctx.add(Style, CSS)
    ctx.add(Slot, {
      at: "session.header",
      order: 10,
      render: (input) => (
        <Chip
          status={status}
          fallbackError={fallbackError}
          compact={() => input.compact}
          zh={zh}
          onOpen={() => ctx.system.openExternal("https://platform.deepseek.com/")}
          Tooltip={ctx.ui.Tooltip}
        />
      ),
    })
    ctx.add(Command, {
      id: "refresh",
      title: zh() ? "刷新 DeepSeek 费用" : "Refresh DeepSeek cost",
      description: zh() ? "立即重新读取今日用量与余额" : "Re-read today's usage and balance now",
      section: "general",
      run: () => refresh(true),
    })
  },

  main(ctx) {
    ctx.provide(CostMeter, {
      status: ({ server, refresh }) => {
        let source: SnapshotSource = { kind: "local" }
        if (server && server !== "sidecar") {
          const endpoint = ctx.serverEndpoints.get(server)
          if (!endpoint) {
            source = { kind: "missing" }
          } else if (!endpoint.sameMachine) {
            source = {
              kind: "remote",
              endpoint: { url: endpoint.url, headers: endpoint.headers },
            }
          }
        }
        return snapshot(Boolean(refresh), source)
      },
    })
  },
})
