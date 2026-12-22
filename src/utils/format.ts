const usdFormatter = new Intl.NumberFormat("es-BO", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const dateTimeFormatter = new Intl.DateTimeFormat("es-BO", {
  dateStyle: "medium",
  timeStyle: "short",
});

const shortDateFormatter = new Intl.DateTimeFormat("es-BO", {
  dateStyle: "medium",
});

export function formatMoney(
  amount: number | null | undefined,
  currency = "USD",
): string {
  if (amount == null || Number.isNaN(amount)) return "Consultar";
  if (currency.toUpperCase() === "USD") return usdFormatter.format(amount);

  return new Intl.NumberFormat("es-BO", {
    style: "currency",
    currency: currency.toUpperCase(),
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatPriceRange(
  desde: number | null | undefined,
  hasta: number | null | undefined,
  currency = "USD",
): string {
  if (desde == null && hasta == null) return "Sin precio";
  const min = desde ?? hasta ?? 0;
  const max = hasta ?? desde ?? 0;
  if (Math.abs(max - min) < 0.005) return formatMoney(min, currency);
  return `${formatMoney(min, currency)} – ${formatMoney(max, currency)}`;
}

export function calcularPorcentajeDescuento(
  precio: number,
  precioComparacion: number | null | undefined,
): number | null {
  if (
    !precioComparacion ||
    precioComparacion <= precio ||
    precioComparacion <= 0
  )
    return null;
  return Math.round(((precioComparacion - precio) / precioComparacion) * 100);
}

export function formatAtributoValor(
  valor: string,
  unidadMedida?: string | null,
): string {
  return unidadMedida ? `${valor} ${unidadMedida}` : valor;
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return dateTimeFormatter.format(d);
}

export function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return shortDateFormatter.format(d);
}
