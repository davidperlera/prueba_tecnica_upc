import { toIsoSecondsOrNull } from '../common/dates';
import type { Product } from '../generated/prisma/client';

/** Respuesta de producto (contrato): camelCase, UPC como string de 12 dígitos, fechas sin ms. */
export interface ProductResponse {
  id: number;
  upcCode: string;
  upcDescription: string | null;
  categoryCode: string;
  subCategoryCode: string;
  dateAdded: string | null;
  updatedDate: string | null;
  addedBy: string | null;
  modifiedBy: string | null;
}

/** El UPC se guarda como BigInt; se devuelve con padStart(12, '0') para no perder ceros. */
export function formatUpc(upc: bigint): string {
  return upc.toString().padStart(12, '0');
}

export function toProductResponse(p: Product): ProductResponse {
  return {
    id: p.id,
    upcCode: formatUpc(p.upcCode),
    upcDescription: p.upcDescription,
    categoryCode: p.categoryCode,
    subCategoryCode: p.subCategoryCode,
    dateAdded: toIsoSecondsOrNull(p.dateAdded),
    updatedDate: toIsoSecondsOrNull(p.updatedDate),
    addedBy: p.addedBy,
    modifiedBy: p.modifiedBy,
  };
}
