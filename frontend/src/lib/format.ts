/**
 * Formats a number as Colombian Peso (COP).
 * Example: 1200 -> "$1.200"
 */
export function formatCOP(value: number | string | null | undefined): string {
  const num = typeof value === "string" ? parseFloat(value) : (value ?? 0);
  if (isNaN(num)) return "$0";
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(num);
}

/**
 * Formats an ISO date string to a readable local date.
 */
export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("es-CO", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

/**
 * Formats an ISO date string as relative time (hace X días / en X días).
 */
export function formatRelativeDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const diff = Date.now() - new Date(iso).getTime();
  const days = Math.floor(Math.abs(diff) / 86400000);
  if (days === 0) return "hoy";
  if (days === 1) return diff > 0 ? "ayer" : "mañana";
  return diff > 0 ? `hace ${days} días` : `en ${days} días`;
}
