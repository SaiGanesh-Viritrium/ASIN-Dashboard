/**
 * Returns an ISO week key (e.g. "2024-W03") for a given date string.
 * @param {string} dateStr
 * @returns {string}
 */
export function getWeekKey(dateStr) {
  const d = new Date(dateStr);
  const jan1 = new Date(d.getFullYear(), 0, 1);
  const days = Math.floor((d - jan1) / 86400000);
  const week = Math.ceil((days + jan1.getDay() + 1) / 7);
  return `${d.getFullYear()}-W${String(week).padStart(2, '0')}`;
}

/**
 * Returns a month key (e.g. "2024-03") for a given date string.
 * @param {string|Date} dateStr
 * @returns {string}
 */
export function getMonthKey(dateStr) {
  const s = typeof dateStr === 'string' ? dateStr : new Date(dateStr).toISOString();
  return s.substring(0, 7);
}

/**
 * Returns a date key (e.g. "2024-03-15") for a given date string.
 * @param {string|Date} dateStr
 * @returns {string}
 */
export function getDateKey(dateStr) {
  const s = typeof dateStr === 'string' ? dateStr : new Date(dateStr).toISOString();
  return s.substring(0, 10);
}
