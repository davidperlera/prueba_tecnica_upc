// Fechas: la API recibe y devuelve UTC ISO 8601 sin milisegundos (YYYY-MM-DDTHH:mm:ssZ).

/** Fecha y hora actual en el formato del contrato. */
export function nowIsoUtc(): string {
  return new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
}

/** Formato legible manteniendo el valor UTC: "2026-01-15 14:30:00 UTC". */
export function formatUtc(iso: string | null | undefined): string {
  if (!iso) return "—";
  const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2}:\d{2})Z$/.exec(iso);
  return m ? `${m[1]} ${m[2]} UTC` : iso;
}
