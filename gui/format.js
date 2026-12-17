function symbolFor(currency) {
  if (currency === "CNY") return "¥"
  if (currency === "USD") return "$"
  return currency + " "
}

function trim(value) {
  return value.endsWith(".0") ? value.slice(0, -2) : value
}

function formatTokens(tokens) {
  if (tokens >= 1_000_000_000) return trim((tokens / 1_000_000_000).toFixed(1)) + "B"
  if (tokens >= 1_000_000) return trim((tokens / 1_000_000).toFixed(1)) + "M"
  if (tokens >= 1_000) return trim((tokens / 1_000).toFixed(1)) + "K"
  return String(Math.round(tokens))
}

function formatCost(cost) {
  if (cost <= 0) return "¥0.0000"
  if (cost < 1) return "¥" + cost.toFixed(4)
  if (cost < 100) return "¥" + cost.toFixed(2)
  return "¥" + cost.toFixed(1)
}

function formatBalance(amount, currency) {
  const digits = amount >= 100 ? 1 : 2
  return symbolFor(currency) + amount.toFixed(digits)
}

function formatClock(ms) {
  const shifted = new Date(ms + 8 * 60 * 60 * 1000)
  const hours = String(shifted.getUTCHours()).padStart(2, "0")
  const minutes = String(shifted.getUTCMinutes()).padStart(2, "0")
  return hours + ":" + minutes
}

function formatCountdown(ms, now) {
  const minutes = Math.max(0, Math.ceil((ms - now) / 60_000))
  const days = Math.floor(minutes / 1440)
  const hours = Math.floor((minutes % 1440) / 60)
  const rest = minutes % 60
  if (days > 0) return `${days}d ${hours}h`
  if (hours > 0) return `${hours}h ${rest}m`
  return `${rest}m`
}

module.exports = {
  formatTokens,
  formatCost,
  formatBalance,
  formatClock,
  formatCountdown,
}
