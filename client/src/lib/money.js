// FEAT-069: one naira formatter for every screen. The API sends Decimal
// strings; display only, never used for arithmetic.
export function naira(value) {
  if (value == null || value === '') return '₦…';
  return `₦${Number(value).toLocaleString()}`;
}
