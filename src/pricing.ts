/**
 * DeepSeek's official CNY price table and Beijing-time peak schedule.
 *
 * Source: https://api-docs.deepseek.com/zh-cn/quick_start/pricing/
 * Off-peak prices; peak prices are exactly twice these. Prices are CNY per
 * one million tokens.
 */

export type ModelKind = "flash" | "pro"

export interface Price {
  /** Cache-hit input. */
  readonly hit: number
  /** Cache-miss input. */
  readonly miss: number
  /** Output, including reasoning tokens. */
  readonly out: number
}

export const OFF_PEAK_CNY: Readonly<Record<ModelKind, Price>> = {
  flash: { hit: 0.02, miss: 1, out: 4 },
  pro: { hit: 0.15, miss: 4.5, out: 13.5 },
}

export interface TokenUsage {
  readonly input: number
  readonly output: number
  readonly reasoning: number
  readonly cacheRead: number
  readonly cacheWrite: number
}

export function modelKind(modelID: string): ModelKind {
  const id = modelID.trim().toLowerCase()
  if (id.includes("pro")) return "pro"
  return "flash"
}

export function priceFor(modelID: string, peak: boolean): Price {
  const price = OFF_PEAK_CNY[modelKind(modelID)]
  return peak
    ? { hit: price.hit * 2, miss: price.miss * 2, out: price.out * 2 }
    : price
}

export function costCny(usage: TokenUsage, modelID: string, peak: boolean): number {
  const price = priceFor(modelID, peak)
  const inputCost = usage.input * price.miss + usage.cacheRead * price.hit + usage.cacheWrite * price.miss
  const outputCost = (usage.output + usage.reasoning) * price.out
  return (inputCost + outputCost) / 1_000_000
}

export function totalTokens(usage: TokenUsage): number {
  return usage.input + usage.output + usage.reasoning + usage.cacheRead + usage.cacheWrite
}

const BEIJING_OFFSET_MS = 8 * 60 * 60 * 1000
const MINUTE_MS = 60 * 1000
const HOUR_MS = 60 * MINUTE_MS
/** A week plus a day: enough to cross a long weekend or holiday. */
const SCAN_MINUTES = 8 * 24 * 60

interface BeijingTime {
  readonly date: string
  readonly day: number
  readonly hour: number
  readonly minute: number
}

export function beijingTime(ms: number): BeijingTime {
  const shifted = new Date(ms + BEIJING_OFFSET_MS)
  return {
    date: shifted.toISOString().slice(0, 10),
    day: shifted.getUTCDay(),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
  }
}

/** Epoch milliseconds of 00:00 Beijing time on the day containing `ms`. */
export function beijingDayStart(ms: number): number {
  const shifted = new Date(ms + BEIJING_OFFSET_MS)
  const midnight = Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate())
  return midnight - BEIJING_OFFSET_MS
}

/**
 * The peak windows of the Beijing day containing `now`, clipped to
 * [day start, now + 1). Empty on weekends and Chinese public holidays.
 */
export function peakWindowsToday(
  now: number,
  holidays: ReadonlySet<string>,
): Array<readonly [number, number]> {
  const start = beijingDayStart(now)
  const end = now + 1
  const windows: Array<readonly [number, number]> = []
  for (const [fromHour, toHour] of [
    [9, 12],
    [14, 18],
  ] as const) {
    const from = start + fromHour * HOUR_MS
    const to = start + toHour * HOUR_MS
    if (!isPeak(from + MINUTE_MS, holidays)) continue
    const a = Math.max(from, start)
    const b = Math.min(to, end)
    if (a < b) windows.push([a, b])
  }
  return windows
}

/**
 * Peak is 09:00-12:00 and 14:00-18:00 Beijing time on weekdays, except
 * Chinese public holidays. Everything else, including weekends, is off-peak.
 */
export function isPeak(ms: number, holidays: ReadonlySet<string>): boolean {
  const time = beijingTime(ms)
  if (time.day === 0 || time.day === 6) return false
  if (holidays.has(time.date)) return false
  const minute = time.hour * 60 + time.minute
  return (minute >= 9 * 60 && minute < 12 * 60) || (minute >= 14 * 60 && minute < 18 * 60)
}

export interface PhaseInfo {
  readonly peak: boolean
  readonly progress: number
  readonly nextChangeAt: number
  readonly nextPeak: boolean
}

export function phaseInfo(ms: number, holidays: ReadonlySet<string>): PhaseInfo {
  const current = isPeak(ms, holidays)
  let next = Math.floor(ms / MINUTE_MS) * MINUTE_MS
  let previous = next

  for (let i = 0; i < SCAN_MINUTES; i++) {
    next += MINUTE_MS
    if (isPeak(next, holidays) !== current) break
  }
  for (let i = 0; i < SCAN_MINUTES; i++) {
    if (isPeak(previous - MINUTE_MS, holidays) !== current) break
    previous -= MINUTE_MS
  }

  const span = Math.max(MINUTE_MS, next - previous)
  return {
    peak: current,
    progress: Math.min(1, Math.max(0, (ms - previous) / span)),
    nextChangeAt: next,
    nextPeak: isPeak(next + MINUTE_MS, holidays),
  }
}

/**
 * Chinese public holidays (Beijing dates). Weekends are off-peak already, so
 * only weekday entries change the calculation. Update this list when the
 * State Council publishes a new schedule, or set DEEPSEEK_HOLIDAYS to a
 * comma-separated list of YYYY-MM-DD dates to override it.
 */
export const HOLIDAYS_2026_2027: ReadonlySet<string> = new Set([
  // 2026
  "2026-01-01",
  "2026-01-02",
  "2026-01-03",
  "2026-02-15",
  "2026-02-16",
  "2026-02-17",
  "2026-02-18",
  "2026-02-19",
  "2026-02-20",
  "2026-02-21",
  "2026-02-22",
  "2026-04-04",
  "2026-04-05",
  "2026-04-06",
  "2026-05-01",
  "2026-05-02",
  "2026-05-03",
  "2026-05-04",
  "2026-05-05",
  "2026-06-19",
  "2026-06-20",
  "2026-06-21",
  "2026-09-25",
  "2026-09-26",
  "2026-09-27",
  "2026-10-01",
  "2026-10-02",
  "2026-10-03",
  "2026-10-04",
  "2026-10-05",
  "2026-10-06",
  "2026-10-07",
  // 2027
  "2027-01-01",
  "2027-01-02",
  "2027-01-03",
  "2027-02-05",
  "2027-02-06",
  "2027-02-07",
  "2027-02-08",
  "2027-02-09",
  "2027-02-10",
  "2027-02-11",
  "2027-02-12",
  "2027-04-03",
  "2027-04-04",
  "2027-04-05",
  "2027-05-01",
  "2027-05-02",
  "2027-05-03",
  "2027-05-04",
  "2027-05-05",
  "2027-06-09",
  "2027-09-15",
  "2027-10-01",
  "2027-10-02",
  "2027-10-03",
  "2027-10-04",
  "2027-10-05",
  "2027-10-06",
  "2027-10-07",
])
