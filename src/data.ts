/**
 * Main-process data collection: today's DeepSeek messages from OpenCode's
 * local SQLite database, plus the official account balance.
 *
 * This file is only evaluated for real in the Electron main process. The
 * window gets inert placeholders for Node built-ins and main gets inert
 * placeholders for Solid, so importing it from the shared GUI bundle is safe.
 */
import { existsSync, readFileSync } from "node:fs"
import { homedir } from "node:os"
import { join } from "node:path"
import { DatabaseSync } from "node:sqlite"

import type { Status } from "./contract.js"
import {
  HOLIDAYS_2026_2027,
  beijingDayStart,
  costCny,
  isPeak,
  peakWindowsToday,
  phaseInfo,
  totalTokens,
  type TokenUsage,
} from "./pricing.js"

interface Balance {
  readonly amount: number
  readonly currency: string
}

interface BalanceResult {
  readonly value: Balance | null
  readonly stale: boolean
  readonly error: "no_key" | "balance" | null
}

const BALANCE_TTL_MS = 60_000
const BALANCE_URL = "https://api.deepseek.com/user/balance"

/** The part of a remote server endpoint main needs to call its REST API. */
export interface RemoteEndpoint {
  readonly url: string
  readonly headers: Readonly<Record<string, string>>
}

/** Where this snapshot's usage and credentials come from. */
export type SnapshotSource =
  | { readonly kind: "local" }
  | { readonly kind: "remote"; readonly endpoint: RemoteEndpoint }
  /** The server was listed by a window but main does not know its endpoint. */
  | { readonly kind: "missing" }

let balanceCache: { key: string; at: number; value: Balance | null } = {
  key: "",
  at: 0,
  value: null,
}

function dataHome(): string {
  return process.env.XDG_DATA_HOME || join(homedir(), ".local", "share")
}

function opencodeDir(): string {
  return join(dataHome(), "opencode")
}

function databasePath(): string {
  return process.env.OPENCODE_DB || join(opencodeDir(), "opencode.db")
}

function holidays(): Set<string> {
  const extra = (process.env.DEEPSEEK_HOLIDAYS ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter((item) => /^\d{4}-\d{2}-\d{2}$/.test(item))
  return new Set([...HOLIDAYS_2026_2027, ...extra])
}

function readJSON(path: string): unknown {
  try {
    if (!existsSync(path)) return undefined
    return JSON.parse(readFileSync(path, "utf8"))
  } catch {
    return undefined
  }
}

/**
 * OpenCode 2.x stores credentials in the local SQLite `credential` table.
 * account.json/auth.json are legacy homes kept for older installs.
 */
function keyFromDatabase(): string | undefined {
  const path = databasePath()
  if (!existsSync(path)) return undefined
  let db: DatabaseSync | undefined
  try {
    db = new DatabaseSync(path, { readOnly: true, timeout: 3_000 })
    const rows = db
      .prepare(
        "SELECT value FROM credential WHERE integration_id IN ('deepseek', 'deepseek-official') ORDER BY COALESCE(active, 0) DESC, time_created DESC LIMIT 10",
      )
      .all() as Array<{ value?: unknown }>
    for (const row of rows) {
      if (row.value === undefined || row.value === null) continue
      const raw =
        typeof row.value === "string" ? row.value : new TextDecoder().decode(row.value as Uint8Array)
      try {
        const value = JSON.parse(raw) as { type?: string; key?: string }
        if ((value.type === "key" || value.type === "api") && typeof value.key === "string") {
          const key = value.key.trim()
          if (key) return key
        }
      } catch {
        // A malformed row is not a usable key; try the next one.
      }
    }
  } catch {
    // No credential table on older installs.
  } finally {
    db?.close()
  }
  return undefined
}

function deepseekKey(): string | undefined {
  const fromEnv = process.env.DEEPSEEK_API_KEY?.trim()
  if (fromEnv) return fromEnv

  const fromDatabase = keyFromDatabase()
  if (fromDatabase) return fromDatabase

  const account = readJSON(join(opencodeDir(), "account.json")) as
    | { accounts?: Record<string, unknown> }
    | undefined
  if (account?.accounts) {
    for (const entry of Object.values(account.accounts)) {
      if (!entry || typeof entry !== "object") continue
      const item = entry as {
        serviceID?: string
        credential?: { type?: string; key?: string }
      }
      if (item.serviceID !== "deepseek" && item.serviceID !== "deepseek-official") continue
      if (item.credential?.type !== "api") continue
      const key = item.credential.key?.trim()
      if (key) return key
    }
  }

  const auth = readJSON(join(opencodeDir(), "auth.json")) as
    | Record<string, { type?: string; key?: string } | undefined>
    | undefined
  const legacy = auth?.deepseek ?? auth?.["deepseek-official"]
  if (legacy?.type === "api" && legacy.key?.trim()) return legacy.key.trim()
  return undefined
}

function credentialKey(value: unknown): string | undefined {
  let parsed: unknown = value
  if (typeof value === "string") {
    try {
      parsed = JSON.parse(value)
    } catch {
      return undefined
    }
  }
  if (!parsed || typeof parsed !== "object") return undefined
  const item = parsed as { type?: unknown; key?: unknown }
  if ((item.type === "key" || item.type === "api") && typeof item.key === "string") {
    const key = item.key.trim()
    if (key) return key
  }
  return undefined
}

function keyFromRemoteCredentials(body: unknown): string | undefined {
  const list = Array.isArray(body)
    ? body
    : (body as { data?: unknown } | undefined)?.data
  if (!Array.isArray(list)) return undefined
  const entries = list
    .filter(
      (item): item is { active?: unknown; value?: unknown; integrationID?: unknown } =>
        !!item &&
        typeof item === "object" &&
        ((item as { integrationID?: unknown }).integrationID === "deepseek" ||
          (item as { integrationID?: unknown }).integrationID === "deepseek-official"),
    )
    .sort((a, b) => Number(Boolean(b.active)) - Number(Boolean(a.active)))
  for (const entry of entries) {
    const key = credentialKey(entry.value)
    if (key) return key
  }
  return undefined
}

async function refreshBalance(force: boolean, key: string | undefined): Promise<BalanceResult> {
  if (!key) {
    const previous = balanceCache.value
    return { value: previous, stale: previous !== null, error: "no_key" }
  }
  const cached = balanceCache.key === key ? balanceCache : { key, at: 0, value: null }
  const fresh = Date.now() - cached.at < BALANCE_TTL_MS
  if (!force && fresh && cached.at > 0) {
    return { value: cached.value, stale: false, error: null }
  }

  try {
    const response = await fetch(BALANCE_URL, {
      headers: {
        Authorization: `Bearer ${key}`,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(10_000),
    })
    if (!response.ok) throw new Error(`balance HTTP ${response.status}`)
    const body = (await response.json()) as {
      is_available?: boolean
      balance_infos?: Array<{
        currency?: string
        total_balance?: string
      }>
    }
    if (body.is_available === false) throw new Error("balance unavailable")
    const infos = Array.isArray(body.balance_infos) ? body.balance_infos : []
    const info = infos.find((item) => item.currency === "CNY") ?? infos[0]
    const amount = Number(info?.total_balance)
    if (!Number.isFinite(amount)) throw new Error("balance missing")
    const value = { amount, currency: info?.currency || "CNY" }
    balanceCache = { key, at: Date.now(), value }
    return { value, stale: false, error: null }
  } catch {
    return {
      value: cached.value,
      stale: cached.value !== null,
      error: "balance",
    }
  }
}

function endpointURL(
  endpoint: RemoteEndpoint,
  path: string,
  query?: Record<string, string | number | undefined>,
): URL {
  const base = new URL(endpoint.url)
  if (!base.pathname.endsWith("/")) base.pathname += "/"
  const url = new URL(path.replace(/^\//, ""), base)
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined) url.searchParams.set(key, String(value))
    }
  }
  return url
}

async function serverJSON(
  endpoint: RemoteEndpoint,
  path: string,
  query?: Record<string, string | number | undefined>,
): Promise<unknown> {
  const response = await fetch(endpointURL(endpoint, path, query), {
    headers: { ...endpoint.headers, Accept: "application/json" },
    signal: AbortSignal.timeout(10_000),
  })
  if (!response.ok) throw new Error(`server HTTP ${response.status}`)
  return response.json()
}

async function remoteDeepseekKey(endpoint: RemoteEndpoint): Promise<string | undefined> {
  const fromEnv = process.env.DEEPSEEK_API_KEY?.trim()
  if (fromEnv) return fromEnv
  const body = await serverJSON(endpoint, "api/credential")
  return keyFromRemoteCredentials(body)
}

interface MessageRow {
  readonly id: string
  readonly time: number
  readonly data: string
}

function rows(path: string, start: number, end: number): MessageRow[] {
  if (!existsSync(path)) throw new Error("database missing")
  const db = new DatabaseSync(path, { readOnly: true, timeout: 3_000 })
  try {
    const result: MessageRow[] = []
    const select = (sql: string) => {
      try {
        const statement = db.prepare(sql)
        for (const row of statement.all(start, end) as Array<Record<string, unknown>>) {
          const id = String(row.id ?? "")
          const time = Number(row.t ?? 0)
          const data = row.d
          if (!id || !Number.isFinite(time) || data === undefined || data === null) continue
          result.push({
            id,
            time,
            data: typeof data === "string" ? data : new TextDecoder().decode(data as Uint8Array),
          })
        }
      } catch {
        // A table can be absent in older or newer databases. The other store
        // still has the messages that matter.
      }
    }
    select("SELECT id, time_created AS t, data AS d FROM session_message WHERE type = 'assistant' AND time_created >= ? AND time_created < ?")
    select("SELECT id, time_created AS t, data AS d FROM message WHERE time_created >= ? AND time_created < ?")
    return result
  } finally {
    db.close()
  }
}

function number(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0
}

function usageOf(tokens: unknown): TokenUsage {
  if (!tokens || typeof tokens !== "object") {
    return { input: 0, output: 0, reasoning: 0, cacheRead: 0, cacheWrite: 0 }
  }
  const item = tokens as {
    input?: unknown
    output?: unknown
    reasoning?: unknown
    cache?: { read?: unknown; write?: unknown }
  }
  return {
    input: number(item.input),
    output: number(item.output),
    reasoning: number(item.reasoning),
    cacheRead: number(item.cache?.read),
    cacheWrite: number(item.cache?.write),
  }
}

function addUsage(a: TokenUsage, b: TokenUsage): TokenUsage {
  return {
    input: a.input + b.input,
    output: a.output + b.output,
    reasoning: a.reasoning + b.reasoning,
    cacheRead: a.cacheRead + b.cacheRead,
    cacheWrite: a.cacheWrite + b.cacheWrite,
  }
}

function subtractUsage(a: TokenUsage, b: TokenUsage): TokenUsage {
  return {
    input: Math.max(0, a.input - b.input),
    output: Math.max(0, a.output - b.output),
    reasoning: Math.max(0, a.reasoning - b.reasoning),
    cacheRead: Math.max(0, a.cacheRead - b.cacheRead),
    cacheWrite: Math.max(0, a.cacheWrite - b.cacheWrite),
  }
}

function collectRemoteUsage(body: unknown): {
  byModel: Map<string, TokenUsage>
  calls: number
} {
  const data = (
    body && typeof body === "object" && "data" in body
      ? (body as { data?: unknown }).data
      : body
  ) as { models?: unknown } | undefined
  const byModel = new Map<string, TokenUsage>()
  let calls = 0
  const models = Array.isArray(data?.models) ? data.models : []
  for (const raw of models) {
    if (!raw || typeof raw !== "object") continue
    const entry = raw as {
      model?: { id?: unknown; providerID?: unknown }
      tokens?: unknown
      steps?: unknown
    }
    if (entry.model?.providerID !== "deepseek") continue
    const modelID =
      typeof entry.model.id === "string" && entry.model.id ? entry.model.id : "deepseek-flash"
    const usage = usageOf(entry.tokens)
    calls += number(entry.steps)
    const previous = byModel.get(modelID)
    byModel.set(modelID, previous ? addUsage(previous, usage) : usage)
  }
  return { byModel, calls }
}

/**
 * Ask a remote OpenCode server for today's DeepSeek usage through its stats
 * API: one call for the whole day and one per peak window, then price the
 * difference at off-peak rates and the peak slices at peak rates. Splitting by
 * time window keeps the estimate exact without downloading every message.
 */
async function remoteToday(
  endpoint: RemoteEndpoint,
  now: number,
  holidaysSet: ReadonlySet<string>,
): Promise<{ tokens: number; cost: number; calls: number }> {
  const start = beijingDayStart(now)
  const end = now + 1
  const windows = peakWindowsToday(now, holidaysSet)
  const query = (from: number, to: number) => ({
    from,
    to,
    timezone: "Asia/Shanghai",
    tools: "none" as const,
  })
  const [totalBody, ...peakBodies] = await Promise.all([
    serverJSON(endpoint, "api/experimental/session/stats", query(start, end)),
    ...windows.map(([from, to]) =>
      serverJSON(endpoint, "api/experimental/session/stats", query(from, to)),
    ),
  ])

  const total = collectRemoteUsage(totalBody)
  const peakByModel = new Map<string, TokenUsage>()
  for (const body of peakBodies) {
    for (const [modelID, usage] of collectRemoteUsage(body).byModel) {
      const previous = peakByModel.get(modelID)
      peakByModel.set(modelID, previous ? addUsage(previous, usage) : usage)
    }
  }

  const zero = usageOf(undefined)
  let tokens = 0
  let cost = 0
  for (const [modelID, usage] of total.byModel) {
    const peakUsage = peakByModel.get(modelID) ?? zero
    tokens += totalTokens(usage)
    cost += costCny(subtractUsage(usage, peakUsage), modelID, false)
    cost += costCny(peakUsage, modelID, true)
  }
  return { tokens, cost, calls: total.calls }
}

function today(): { tokens: number; cost: number; calls: number } {
  const now = Date.now()
  const start = beijingDayStart(now)
  const holidaysSet = holidays()
  const seen = new Set<string>()
  let tokens = 0
  let cost = 0
  let calls = 0

  for (const row of rows(databasePath(), start, now + 1)) {
    if (seen.has(row.id)) continue
    seen.add(row.id)

    let message: {
      role?: string
      providerID?: string
      modelID?: string
      model?: { providerID?: string; id?: string }
      tokens?: unknown
      time?: { created?: number }
    }
    try {
      message = JSON.parse(row.data)
    } catch {
      continue
    }

    if (message.role && message.role !== "assistant") continue
    const provider = message.providerID ?? message.model?.providerID
    if (provider !== "deepseek") continue

    const usage = usageOf(message.tokens)
    const total = totalTokens(usage)
    if (total <= 0) continue

    const at = Number(message.time?.created ?? row.time)
    const model = message.modelID ?? message.model?.id ?? "deepseek-flash"
    tokens += total
    cost += costCny(usage, model, isPeak(at, holidaysSet))
    calls += 1
  }

  return { tokens, cost, calls }
}

export async function snapshot(
  forceBalance = false,
  source: SnapshotSource = { kind: "local" },
): Promise<Status> {
  const now = Date.now()
  const holidaysSet = holidays()
  let usage = { tokens: 0, cost: 0, calls: 0 }
  let error: string | null = null
  let key: string | undefined
  let keyFailed = false

  if (source.kind === "remote") {
    try {
      usage = await remoteToday(source.endpoint, now, holidaysSet)
    } catch {
      error = "server"
    }
    try {
      key = await remoteDeepseekKey(source.endpoint)
    } catch {
      keyFailed = true
    }
  } else if (source.kind === "missing") {
    error = "server"
  } else {
    try {
      usage = today()
    } catch {
      error = "db"
    }
    key = deepseekKey()
  }

  const balance: BalanceResult = keyFailed
    ? { value: null, stale: false, error: "balance" }
    : await refreshBalance(forceBalance, key)
  if (!error && balance.error) error = balance.error

  const phase = phaseInfo(now, holidaysSet)
  return {
    updatedAt: now,
    todayTokens: usage.tokens,
    todayCost: usage.cost,
    todayCalls: usage.calls,
    balance: balance.value?.amount ?? null,
    currency: balance.value?.currency ?? "CNY",
    balanceStale: balance.stale,
    peak: phase.peak,
    nextChangeAt: phase.nextChangeAt,
    progress: phase.progress,
    error,
  }
}
