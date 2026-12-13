import { Schema } from "effect"
import { Ipc } from "@opencode/plugin/gui"

/**
 * One snapshot of the meter.
 *
 * Amounts are CNY because the plugin only prices DeepSeek's official CNY
 * table. The balance keeps the currency the endpoint reports, so a USD
 * account still shows a dollar sign.
 */
export const StatusSchema = Schema.Struct({
  /** When this snapshot was computed, epoch milliseconds. */
  updatedAt: Schema.Number,
  /** Tokens used through the official DeepSeek API since 00:00 Beijing time. */
  todayTokens: Schema.Number,
  /** Estimated CNY cost of those tokens, priced at each request's peak/off-peak rate. */
  todayCost: Schema.Number,
  /** Number of assistant steps counted today. */
  todayCalls: Schema.Number,
  /** Account balance, null when no key is configured or the query failed before any success. */
  balance: Schema.NullOr(Schema.Number),
  /** ISO 4217 code reported by the balance endpoint. */
  currency: Schema.String,
  /** The balance is older than the last successful refresh. */
  balanceStale: Schema.Boolean,
  /** Whether the current Beijing time is a peak period. */
  peak: Schema.Boolean,
  /** Epoch milliseconds of the next peak/off-peak change. */
  nextChangeAt: Schema.Number,
  /** How far the current period has progressed, 0..1. */
  progress: Schema.Number,
  /** A short machine-readable error code, null when everything worked. */
  error: Schema.NullOr(Schema.String),
})

export type Status = Schema.Schema.Type<typeof StatusSchema>

export const CostMeter = Ipc.define({
  id: "opencode-cost-meter.status",
  methods: {
    status: { output: StatusSchema },
  },
})
