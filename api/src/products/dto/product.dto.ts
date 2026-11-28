import { Transform } from 'class-transformer';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { IsIsoUtcSeconds } from './is-iso-utc-seconds';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;
const trimUpper = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toUpperCase() : value;
/** Campos opcionales: string vacío o null se tratan como "no enviado". */
const emptyToUndefined = ({ value }: { value: unknown }) => {
  if (value === null) return undefined;
  if (typeof value === 'string') {
    return value.trim() === '' ? undefined : value.trim();
  }
  return value;
};
/** Descripción: "" o null = borrarla (null); ausente = no enviada (PATCH la conserva). */
const emptyToNull = ({ value }: { value: unknown }) => {
  if (typeof value === 'string') {
    return value.trim() === '' ? null : value.trim();
  }
  return value;
};

/**
 * Cuerpo de crear / editar producto. El campo `token` lo retira el guard antes de validar.
 * Obligatorios en crear y editar: upcCode, categoryCode, subCategoryCode (CLAUDE.md).
 * Auditoría opcional: si viene vacía, la API usa la hora actual y el usuario del JWT.
 */
// Nota: class-validator evalúa los decoradores de abajo hacia arriba; con stopAtFirstError
// se valida primero que el campo exista (IsNotEmpty, el más cercano a la propiedad).
export class ProductBodyDto {
  // Se valida como string ANTES de convertir a BigInt para no perder ceros a la izquierda.
  @Transform(trim)
  @Matches(/^\d{12}$/, {
    message: 'upcCode debe tener exactamente 12 dígitos',
  })
  @IsString({ message: 'upcCode debe enviarse como texto (string)' })
  @IsNotEmpty({ message: 'upcCode es obligatorio' })
  upcCode!: string;

  @Transform(trimUpper)
  @MaxLength(20, { message: 'categoryCode admite máximo 20 caracteres' })
  @IsString({ message: 'categoryCode debe ser texto' })
  @IsNotEmpty({ message: 'categoryCode es obligatorio' })
  categoryCode!: string;

  @Transform(trimUpper)
  @MaxLength(30, { message: 'subCategoryCode admite máximo 30 caracteres' })
  @IsString({ message: 'subCategoryCode debe ser texto' })
  @IsNotEmpty({ message: 'subCategoryCode es obligatorio' })
  subCategoryCode!: string;

  @Transform(emptyToNull)
  @IsOptional()
  @IsString({ message: 'upcDescription debe ser texto' })
  @MaxLength(500, { message: 'upcDescription admite máximo 500 caracteres' })
  upcDescription?: string | null;

  @Transform(emptyToUndefined)
  @IsOptional()
  @IsIsoUtcSeconds()
  dateAdded?: string;

  @Transform(emptyToUndefined)
  @IsOptional()
  @IsIsoUtcSeconds()
  updatedDate?: string;

  @Transform(emptyToUndefined)
  @IsOptional()
  @IsString({ message: 'addedBy debe ser texto' })
  @MaxLength(100, { message: 'addedBy admite máximo 100 caracteres' })
  addedBy?: string;

  @Transform(emptyToUndefined)
  @IsOptional()
  @IsString({ message: 'modifiedBy debe ser texto' })
  @MaxLength(100, { message: 'modifiedBy admite máximo 100 caracteres' })
  modifiedBy?: string;
}
