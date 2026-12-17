/**
 * Data collection for the Psychoscript GUI half.
 *
 * Usage and credentials come from the OpenCode server that owns the routed
 * session, through its authenticated HTTP API. This works the same way for a
 * local sidecar server and a remote server (for example WSL). The account
 * balance is fetched directly from DeepSeek's balance endpoint.
 */

const {
  HOLIDAYS_2026_2027,
  beijingDayStart,
  costCny,
  isPeak,
  peakWindowsToday,
  phaseInfo,
  totalTokens,
} = require("./pricing")

const BALANCE_TTL_MS = 60_000
const BALANCE_URL = "https://api.deepseek.com/user/balance"

function number(value) {
  return typeof value === "number" && Number.isFinite(value) ? value : 0
}

function usageOf(tokens) {
  if (!tokens || typeof tokens !== "object") {
    return { input: 0, output: 0, reasoning: 0, cacheRead: 0, cacheWrite: 0 }
  }
  return {
    input: number(tokens.input),
    output: number(tokens.output),
    reasoning: number(tokens.reasoning),
    cacheRead: number(tokens.cache && tokens.cache.read),
    cacheWrite: number(tokens.cache && tokens.cache.write),
  }
}

function addUsage(a, b) {
  return {
    input: a.input + b.input,
    output: a.output + b.output,
    reasoning: a.reasoning + b.reasoning,
    cacheRead: a.cacheRead + b.cacheRead,
    cacheWrite: a.cacheWrite + b.cacheWrite,
  }
}

function subtractUsage(a, b) {
  return {
    input: Math.max(0, a.input - b.input),
    output: Math.max(0, a.output - b.output),
    reasoning: Math.max(0, a.reasoning - b.reasoning),
    cacheRead: Math.max(0, a.cacheRead - b.cacheRead),
    cacheWrite: Math.max(0, a.cacheWrite - b.cacheWrite),
  }
}

function credentialKey(value) {
  let parsed = value
  if (typeof value === "string") {
    try {
      parsed = JSON.parse(value)
    } catch {
      return undefined
    }
  }
  if (!parsed || typeof parsed !== "object") return undefined
  if ((parsed.type === "key" || parsed.type === "api") && typeof parsed.key === "string") {
    const key = parsed.key.trim()
    if (key) return key
  }
  return undefined
}

function keyFromCredentials(body) {
  const list = Array.isArray(body)
    ? body
    : body && typeof body === "object"
      ? body.data
      : undefined
  if (!Array.isArray(list)) return undefined
  const entries = list
    .filter(
      (item) =>
        item &&
        typeof item === "object" &&
        (item.integrationID === "deepseek" || item.integrationID === "deepseek-official"),
    )
    .sort((a, b) => Number(Boolean(b.active)) - Number(Boolean(a.active)))
  for (const entry of entries) {
    const key = credentialKey(entry.value)
    if (key) return key
  }
  return undefined
}

function collectRemoteUsage(body) {
  const data =
    body && typeof body === "object" && "data" in body ? body.data : body
  const byModel = new Map()
  let calls = 0
  const models = data && Array.isArray(data.models) ? data.models : []
  for (const raw of models) {
    if (!raw || typeof raw !== "object") continue
    const entry = raw
    if (!entry.model || entry.model.providerID !== "deepseek") continue
    const modelID =
      typeof entry.model.id === "string" && entry.model.id ? entry.model.id : "deepseek-flash"
    const usage = usageOf(entry.tokens)
    calls += number(entry.steps)
    const previous = byModel.get(modelID)
    byModel.set(modelID, previous ? addUsage(previous, usage) : usage)
  }
  return { byModel, calls }
}

function queryString(params) {
  return Object.keys(params)
    .filter((key) => params[key] !== undefined)
    .map((key) => encodeURIComponent(key) + "=" + encodeURIComponent(String(params[key])))
    .join("&")
}

async function serverJSON(server, serverId, path, query) {
  const suffix = query ? "?" + queryString(query) : ""
  const options = {}
  if (serverId !== undefined) options.server = serverId
  const response = await server.RequestAsync("GET", path + suffix, undefined, options)
  if (!response || !response.ok) {
    throw new Error("server HTTP " + (response ? response.status : "error"))
  }
  if (response.json !== undefined) return response.json
  if (typeof response.text === "string" && response.text) return JSON.parse(response.text)
  return undefined
}

/**
 * Ask the session's OpenCode server for today's DeepSeek usage. One call
 * covers the whole Beijing day; one call per peak window gives the slice
 * that should be priced at peak rates.
 */
async function usageToday(server, serverId, now, holidays) {
  const start = beijingDayStart(now)
  const end = now + 1
  const windows = peakWindowsToday(now, holidays)
  const query = (from, to) => ({
    from,
    to,
    timezone: "Asia/Shanghai",
    tools: "none",
  })

  const total = collectRemoteUsage(
    await serverJSON(server, serverId, "/api/experimental/session/stats", query(start, end)),
  )
  const peakByModel = new Map()
  for (const [from, to] of windows) {
    const body = await serverJSON(
      server,
      serverId,
      "/api/experimental/session/stats",
      query(from, to),
    )
    for (const [modelID, usage] of collectRemoteUsage(body).byModel) {
      const previous = peakByModel.get(modelID)
      peakByModel.set(modelID, previous ? addUsage(previous, usage) : usage)
    }
  }

  const zero = usageOf(undefined)
  let tokens = 0
  let cost = 0
  for (const [modelID, usage] of total.byModel) {
    const peakUsage = peakByModel.get(modelID) || zero
    tokens += totalTokens(usage)
    cost += costCny(subtractUsage(usage, peakUsage), modelID, false)
    cost += costCny(peakUsage, modelID, true)
  }
  return { tokens, cost, calls: total.calls }
}

async function deepseekKey(server, serverId) {
  const body = await serverJSON(server, serverId, "/api/credential")
  return keyFromCredentials(body)
}

async function refreshBalance(http, cache, force, key) {
  if (!key) {
    const previous = cache.value
    return { value: previous, stale: previous !== null, error: "no_key" }
  }
  const sameKey = cache.key === key
  const cached = sameKey ? cache : { key, at: 0, value: null }
  const fresh = Date.now() - cached.at < BALANCE_TTL_MS
  if (!force && fresh && cached.at > 0) {
    return { value: cached.value, stale: false, error: null }
  }

  try {
    const response = await http.FetchAsync({
      url: BALANCE_URL,
      method: "GET",
      headers: {
        Authorization: "Bearer " + key,
        Accept: "application/json",
      },
      timeout: 10,
    })
    if (!response || !response.ok) {
      throw new Error("balance HTTP " + (response ? response.status : "error"))
    }
    const body =
      response.json !== undefined
        ? response.json
        : JSON.parse(response.text || "{}")
    if (body.is_available === false) throw new Error("balance unavailable")
    const infos = Array.isArray(body.balance_infos) ? body.balance_infos : []
    const info = infos.find((item) => item.currency === "CNY") || infos[0]
    const amount = Number(info && info.total_balance)
    if (!Number.isFinite(amount)) throw new Error("balance missing")
    const value = { amount, currency: (info && info.currency) || "CNY" }
    cache.key = key
    cache.at = Date.now()
    cache.value = value
    return { value, stale: false, error: null }
  } catch {
    return {
      value: cached.value,
      stale: cached.value !== null,
      error: "balance",
    }
  }
}

/**
 * Build one status snapshot.
 *
 * @param {object} deps
 * @param {object} deps.server - window Server service
 * @param {object} deps.http - window Http service
 * @param {() => number} deps.now - wall clock
 * @param {string | undefined} deps.serverId - server key owning the session
 * @param {boolean} deps.force - bypass the balance cache
 * @param {{ key: string, at: number, value: { amount: number, currency: string } | null }} deps.cache
 */
async function snapshot(deps) {
  const { server, http, now: readNow, serverId, force, cache } = deps
  const now = readNow()
  const holidays = HOLIDAYS_2026_2027
  let usage = { tokens: 0, cost: 0, calls: 0 }
  let error = null
  let key
  let keyFailed = false

  try {
    usage = await usageToday(server, serverId, now, holidays)
  } catch {
    error = "server"
  }
  try {
    key = await deepseekKey(server, serverId)
  } catch {
    keyFailed = true
  }

  const balance = keyFailed
    ? { value: null, stale: false, error: "balance" }
    : await refreshBalance(http, cache, Boolean(force), key)
  if (!error && balance.error) error = balance.error

  const phase = phaseInfo(now, holidays)
  return {
    updatedAt: now,
    todayTokens: usage.tokens,
    todayCost: usage.cost,
    todayCalls: usage.calls,
    balance: balance.value ? balance.value.amount : null,
    currency: balance.value ? balance.value.currency : "CNY",
    balanceStale: balance.stale,
    peak: phase.peak,
    nextChangeAt: phase.nextChangeAt,
    progress: phase.progress,
    error,
  }
}

module.exports = {
  snapshot,
  // Exported for local tests.
  collectRemoteUsage,
  keyFromCredentials,
}
