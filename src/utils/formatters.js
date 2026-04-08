/**
 * Formats a numeric value as a USD currency string (no decimals).
 * @param {number} v
 * @returns {string}
 */
export function formatCurrency(v) {
  return '$' + Number(v).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

/**
 * Formats a numeric value as a locale string (no decimals).
 * @param {number} v
 * @returns {string}
 */
export function formatNumber(v) {
  return Number(v).toLocaleString('en-US', { maximumFractionDigits: 0 });
}

/**
 * Formats a percentage value with a leading +/- sign.
 * @param {number} v
 * @returns {string}
 */
export function formatPct(v) {
  return (v >= 0 ? '+' : '') + v.toFixed(1) + '%';
}
