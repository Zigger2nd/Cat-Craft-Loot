const compact = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});

const full = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 1,
});

// Small numbers in full (9,999), big ones short (12.5K, 1.5M, 2.3B)
export function formatNumber(value) {
  return Math.abs(value) < 10_000 ? full.format(value) : compact.format(value);
}
