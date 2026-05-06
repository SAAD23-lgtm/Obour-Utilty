/** Formats numbers for KPI cards and charts while keeping decimals readable. */
export function formatNumber(value: number | undefined | null, fraction = 0) {
  const safe = Number(value || 0);
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: fraction, minimumFractionDigits: fraction }).format(safe);
}

/** Automatically chooses a practical decimal precision for operational values. */
export function formatSmart(value: number | undefined | null) {
  const safe = Number(value || 0);
  const fraction = Math.abs(safe) >= 100 ? 0 : 2;
  return formatNumber(safe, fraction);
}

/** Converts unknown property values into safe numeric values. */
export function toNumber(value: unknown) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

/** Escapes HTML content before injecting it into Leaflet popups. */
export function escapeHtml(value: unknown) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
