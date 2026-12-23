// FEAT-068: one place that turns a Category enum (TABLE_GAME) into its
// translated label, so cards, tickets and filters never show the raw enum.
export function categoryLabel(t, value) {
  const key = String(value || 'OTHER').toLowerCase().replace(/_([a-z])/g, (_, c) => c.toUpperCase());
  return t(`better:competitions.categories.${key}`, { defaultValue: value });
}
