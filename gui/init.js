const plugin = require("@opencode/plugin")
const ui = require("@opencode/ui")

const { snapshot } = require("./data")
const { formatBalance, formatClock, formatCost, formatCountdown, formatTokens } = require("./format")

/**
 * A small, quiet line in the session header. It sits beside the title and the
 * app's own token/cost metadata, and shows only the three things worth a
 * glance: today's cost, the balance, and how long the current DeepSeek price
 * period lasts. Tokens and call counts stay in the tooltip.
 */
module.exports = plugin.defineWindow((ctx) => {
  const Server = ctx.GetService("Server")
  const Http = ctx.GetService("Http")
  const System = ctx.GetService("System")
  const Sessions = ctx.GetService("Sessions")
  const I18n = ctx.GetService("I18n")

  const changed = ctx.CreateSignal()
  const state = {
    serverId: undefined,
    status: undefined,
    fallbackError: null,
  }
  const balanceCache = { key: "", at: 0, value: null }

  let disposed = false
  let inflight = false
  let pendingForce = false

  function zh() {
    return I18n.Locale().tag.toLowerCase().startsWith("zh")
  }

  function syncServer() {
    const routed = Sessions.Routed()
    const serverId = routed ? routed.serverId : undefined
    if (serverId !== state.serverId) {
      state.serverId = serverId
      state.status = undefined
      state.fallbackError = null
      changed.Fire()
    }
    return serverId
  }

  async function load(force = false) {
    if (disposed) return
    const serverId = syncServer()
    if (inflight) {
      if (force || serverId !== state.serverId) pendingForce = pendingForce || force
      return
    }
    inflight = true
    const requestedServer = serverId
    try {
      const next = await snapshot({
        server: Server,
        http: Http,
        now: () => System.Now(),
        serverId,
        force,
        cache: balanceCache,
      })
      if (disposed || state.serverId !== requestedServer) return
      state.status = next
      state.fallbackError = null
      changed.Fire()
    } catch {
      if (!disposed && state.serverId === requestedServer) {
        state.fallbackError = "offline"
        changed.Fire()
      }
    } finally {
      inflight = false
      if (!disposed && (pendingForce || state.serverId !== requestedServer)) {
        const nextForce = pendingForce
        pendingForce = false
        void load(nextForce)
      }
    }
  }

  function errorText(code) {
    const isZh = zh()
    switch (code) {
      case "no_key":
        return isZh ? "未找到 DeepSeek API Key" : "No DeepSeek API key found"
      case "balance":
        return isZh ? "余额刷新失败" : "Balance refresh failed"
      case "db":
        return isZh ? "无法读取 OpenCode 数据库" : "Could not read the OpenCode database"
      case "server":
        return isZh ? "无法读取 OpenCode 用量" : "Could not read the OpenCode usage"
      case "offline":
        return isZh ? "无法连接插件服务" : "Plugin service unavailable"
      default:
        return ""
    }
  }

  function buildTitle(status, error) {
    const isZh = zh()
    if (!status) {
      return isZh ? "正在读取 DeepSeek 用量" : "Loading DeepSeek usage"
    }
    const parts = []
    if (error) parts.push(errorText(error))
    parts.push(
      (isZh ? "今日 " : "Today ") +
        status.todayTokens.toLocaleString("en-US") +
        " tokens · " +
        status.todayCalls +
        (isZh ? " 次调用" : " calls"),
    )
    parts.push(
      (isZh ? "费用 " : "Cost ") +
        formatCost(status.todayCost) +
        (isZh ? "（官方人民币价估算）" : " (official CNY estimate)"),
    )
    if (status.balance !== null) {
      parts.push((isZh ? "余额 " : "Balance ") + formatBalance(status.balance, status.currency))
    }
    parts.push(
      (status.peak ? "PEAK" : "OFF") +
        (isZh ? "，下次切换 " : ", next change ") +
        formatClock(status.nextChangeAt) +
        (isZh ? "（北京时间）" : " Beijing"),
    )
    parts.push(isZh ? "点击打开 DeepSeek 开放平台" : "Click to open the DeepSeek platform")
    return parts.join(" · ")
  }

  const COST_STYLE = Object.freeze({
    size: 12,
    weight: "medium",
    color: "text-base",
    tabular: true,
    noWrap: true,
  })
  const BALANCE_STYLE = Object.freeze({
    size: 12,
    color: "text-muted",
    tabular: true,
    noWrap: true,
  })
  const SEP_STYLE = Object.freeze({
    size: 12,
    color: "text-faint",
    opacity: 0.55,
    noWrap: true,
  })
  const PHASE_STYLE = Object.freeze({
    size: 12,
    color: "text-faint",
    noWrap: true,
  })
  const PEAK_STYLE = Object.freeze({
    size: 12,
    color: "status-warning",
    noWrap: true,
  })
  const COUNT_STYLE = Object.freeze({
    size: 12,
    color: "text-faint",
    tabular: true,
    noWrap: true,
  })
  const COUNT_PEAK_STYLE = Object.freeze({
    size: 12,
    color: "text-muted",
    tabular: true,
    noWrap: true,
  })
  const WARN_STYLE = Object.freeze({
    size: 8,
    color: "status-warning",
    noWrap: true,
  })
  const DOT_OFF_STYLE = Object.freeze({
    size: 9,
    color: "text-faint",
    opacity: 0.9,
    noWrap: true,
  })
  const DOT_PEAK_STYLE = Object.freeze({
    size: 9,
    color: "status-warning",
    noWrap: true,
  })

  const CHIP_STYLE = Object.freeze({
    key: "chip",
    role: "button",
    h: 24,
    px: 8,
    gap: 6,
    align: "center",
    radius: 6,
    hover: "surface-hover",
    press: "surface-press",
    cursor: "pointer",
    hoverTransition: "instant",
  })

  function buildChip(props) {
    const status = state.status
    const error = state.fallbackError || (status && status.error) || null
    const loading = !status
    const peak = Boolean(status && status.peak)
    const lowBalance =
      status && status.balance !== null && status.balance !== undefined && status.balance < 5
    const warning = Boolean(
      lowBalance ||
        error === "balance" ||
        error === "no_key" ||
        error === "server" ||
        (status && status.balanceStale),
    )
    const usageBroken = error === "db" || error === "server"
    const title = buildTitle(status, error)

    const costText = loading || usageBroken ? "—" : formatCost(status.todayCost)
    const balanceText =
      loading || status.balance === null || status.balance === undefined
        ? "—"
        : formatBalance(status.balance, status.currency)
    const phase = loading ? "" : peak ? "PEAK" : "OFF"
    const countdown = loading ? "" : formatCountdown(status.nextChangeAt, status.updatedAt)

    const children = []
    children.push(ui.text(costText, COST_STYLE))
    if (!props.compact) {
      children.push(ui.text("·", SEP_STYLE))
      children.push(ui.text(balanceText, BALANCE_STYLE))
      if (warning) children.push(ui.text("▲", WARN_STYLE))
      children.push(ui.text("·", SEP_STYLE))
      children.push(ui.text(peak ? "●" : "○", peak ? DOT_PEAK_STYLE : DOT_OFF_STYLE))
      children.push(ui.text(phase, peak ? PEAK_STYLE : PHASE_STYLE))
      children.push(ui.text(countdown, peak ? COUNT_PEAK_STYLE : COUNT_STYLE))
    }

    const chip = ui.row(
      CHIP_STYLE,
      {
        opacity: loading ? 0.35 : 0.82,
        label: title,
        onPress: () => System.OpenExternal("https://platform.deepseek.com/"),
      },
      children,
    )

    return ui.tooltip({ key: "tip", side: "bottom", gap: 6 }, [
      chip,
      ui.text(title, { size: 12, color: "text-base", wrap: true, maxW: 360 }),
    ])
  }

  ctx.AddSlot({
    id: "chip",
    at: "session.header",
    order: 10,
    render: (view, props) => {
      const locale = I18n.Locale()
      const version =
        (props.sessionId || "") +
        ":" +
        (props.active ? "1" : "0") +
        ":" +
        (props.compact ? "1" : "0") +
        ":" +
        locale.id +
        ":" +
        changed.Version()
      return view.Memo("chip", version, () => buildChip(props))
    },
  })

  const isZh = zh()
  ctx.AddCommand({
    id: "refresh",
    title: isZh ? "刷新 DeepSeek 费用" : "Refresh DeepSeek cost",
    description: isZh ? "立即重新读取今日用量与余额" : "Re-read today's usage and balance now",
    section: "general",
    run: async () => {
      await load(true)
    },
  })

  Sessions.RoutedChanged.Connect(() => {
    void load()
  })
  ctx.FocusChanged.Connect((focused) => {
    if (focused) void load()
  })

  const loop = task.spawn(async () => {
    while (!disposed) {
      await task.wait(5)
      if (!disposed) await load()
    }
  })
  ctx.Disposing.Connect(() => {
    disposed = true
    task.cancel(loop)
  })

  void load()
})
