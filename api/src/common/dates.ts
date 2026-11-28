/** Formato del contrato: UTC ISO 8601 sin milisegundos, YYYY-MM-DDTHH:mm:ssZ. */
export function toIsoSeconds(date: Date): string {
  return date.toISOString().replace(/\.\d{3}Z$/, 'Z');
}

export function toIsoSecondsOrNull(
  date: Date | null | undefined,
): string | null {
  return date ? toIsoSeconds(date) : null;
}

export const ISO_UTC_SECONDS_RE =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})Z$/;

/** Construye una fecha UTC solo si los componentes forman una fecha real (descarta 30 de febrero). */
export function utcDate(
  y: number,
  mo: number,
  d: number,
  h: number,
  mi: number,
  s: number,
): Date | null {
  const date = new Date(Date.UTC(y, mo - 1, d, h, mi, s));
  const same =
    date.getUTCFullYear() === y &&
    date.getUTCMonth() === mo - 1 &&
    date.getUTCDate() === d &&
    date.getUTCHours() === h &&
    date.getUTCMinutes() === mi &&
    date.getUTCSeconds() === s;
  return same ? date : null;
}

/** Interpreta "YYYY-MM-DDTHH:mm:ssZ"; null si el formato o la fecha no son válidos. */
export function parseIsoUtcSeconds(value: string): Date | null {
  const m = ISO_UTC_SECONDS_RE.exec(value);
  return m ? utcDate(+m[1], +m[2], +m[3], +m[4], +m[5], +m[6]) : null;
}
