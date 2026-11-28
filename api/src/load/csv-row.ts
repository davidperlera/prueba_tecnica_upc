// Reglas de normalización y validación de una fila del CSV (ver CLAUDE.md, "Carga CSV",
// e ia/planes/01-plan-general.md). Funciones puras: sin acceso a BD, fáciles de probar.

export const CSV_COLUMNS = [
  'Id',
  'UpcDescription',
  'UpcCode',
  'CategoryCode',
  'SubCategoryCode',
  'DateAdded',
  'UpdatedDate',
  'AddedBy',
  'ModifiedBy',
] as const;

export interface NormalizedRow {
  sourceId: number | null;
  upcDescription: string | null;
  upcCode: string; // 12 dígitos como string (se convierte a BigInt al persistir)
  categoryCode: string;
  subCategoryCode: string;
  dateAdded: Date | null;
  updatedDate: Date | null;
  addedBy: string | null;
  modifiedBy: string | null;
}

export type RowResult =
  | { ok: true; row: NormalizedRow; warnings: string[] }
  | { ok: false; reason: string; warnings: string[] };

const UPC_RE = /^\d{12}$/;
const ISO_UTC_RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})Z$/;
const DMY_RE = /^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2})$/;

/** Construye una fecha UTC solo si los componentes forman una fecha real (descarta 30 de febrero). */
function utcDate(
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

/** Interpreta una fecha del CSV. Devuelve la fecha (o null) y un warning opcional. */
export function parseCsvDate(
  value: string,
  field: string,
): { date: Date | null; warning?: string } {
  if (value === '')
    return { date: null, warning: `${field} vacío: se guarda null` };

  let m = ISO_UTC_RE.exec(value);
  if (m) {
    const date = utcDate(+m[1], +m[2], +m[3], +m[4], +m[5], +m[6]);
    return date
      ? { date }
      : {
          date: null,
          warning: `${field} "${value}" no es una fecha válida: se guarda null`,
        };
  }

  m = DMY_RE.exec(value);
  if (m) {
    const date = utcDate(+m[3], +m[2], +m[1], +m[4], +m[5], 0);
    return date
      ? {
          date,
          warning: `${field} "${value}" en formato dd/MM/yyyy HH:mm: convertido a ${toIsoSeconds(date)} asumiendo UTC`,
        }
      : {
          date: null,
          warning: `${field} "${value}" no es una fecha válida: se guarda null`,
        };
  }

  return {
    date: null,
    warning: `${field} "${value}" no cumple ISO 8601 UTC: se guarda null`,
  };
}

export function toIsoSeconds(date: Date): string {
  return date.toISOString().replace(/\.\d{3}Z$/, 'Z');
}

/**
 * Ajusta la cantidad de columnas: si hay de más, las sobrantes pertenecen a UpcDescription
 * (coma sin comillas, Id 118) y se unen con "," tal como venían en el texto original.
 */
export function alignColumns(cells: string[]): string[] | null {
  const n = CSV_COLUMNS.length;
  if (cells.length < n) return null;
  if (cells.length === n) return cells;
  const extra = cells.length - n;
  return [
    cells[0],
    cells.slice(1, 2 + extra).join(','),
    ...cells.slice(2 + extra),
  ];
}

/** Normaliza y valida una fila ya alineada a 9 columnas. */
export function normalizeRow(cells: string[]): RowResult {
  const warnings: string[] = [];
  const [id, desc, upc, cat, sub, added, updated, addedBy, modifiedBy] =
    cells.map((c) => c.trim());

  // UPC: trim y exactamente 12 dígitos. Nunca se rellena con ceros.
  if (upc === '') return { ok: false, reason: 'UpcCode vacío', warnings };
  if (!UPC_RE.test(upc)) {
    let detail = 'no tiene exactamente 12 dígitos';
    if (/e\+?\d+/i.test(upc))
      detail = 'está en notación científica (valor original perdido)';
    else if (/\D/.test(upc)) detail = 'contiene caracteres no numéricos';
    else detail = `tiene ${upc.length} dígitos en lugar de 12`;
    return {
      ok: false,
      reason: `UpcCode "${upc}" inválido: ${detail}`,
      warnings,
    };
  }

  // Categoría / subcategoría: trim + mayúsculas; vacías o incoherentes se rechazan, no se infieren.
  const categoryCode = cat.toUpperCase();
  const subCategoryCode = sub.toUpperCase();
  if (categoryCode === '')
    return { ok: false, reason: 'CategoryCode vacío', warnings };
  if (subCategoryCode === '')
    return { ok: false, reason: 'SubCategoryCode vacío', warnings };
  if (!subCategoryCode.startsWith(`${categoryCode}-`)) {
    return {
      ok: false,
      reason: `SubCategoryCode "${subCategoryCode}" no pertenece a la categoría "${categoryCode}"`,
      warnings,
    };
  }

  const sourceId = /^\d+$/.test(id) ? Number(id) : null;
  if (sourceId === null)
    warnings.push(`Id "${id}" no es numérico: sourceId se guarda null`);

  const upcDescription = desc === '' ? null : desc;
  if (upcDescription === null)
    warnings.push('UpcDescription vacío: se carga sin descripción');

  const a = parseCsvDate(added, 'DateAdded');
  const u = parseCsvDate(updated, 'UpdatedDate');
  if (a.warning) warnings.push(a.warning);
  if (u.warning) warnings.push(u.warning);
  if (a.date && u.date && u.date < a.date) {
    warnings.push(
      `UpdatedDate (${toIsoSeconds(u.date)}) es anterior a DateAdded (${toIsoSeconds(a.date)}): se carga tal cual`,
    );
  }

  return {
    ok: true,
    warnings,
    row: {
      sourceId,
      upcDescription,
      upcCode: upc,
      categoryCode,
      subCategoryCode,
      dateAdded: a.date,
      updatedDate: u.date,
      addedBy: addedBy === '' ? null : addedBy,
      modifiedBy: modifiedBy === '' ? null : modifiedBy,
    },
  };
}
