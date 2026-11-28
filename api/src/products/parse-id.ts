import { BadRequestException } from '@nestjs/common';

/**
 * Id de producto: entero positivo; si no, 400 con mensaje claro.
 * Es una función (no un pipe) porque el ValidationPipe global con transform convierte el
 * parámetro a número antes que los pipes del parámetro y se perdería el valor original.
 */
export function parseId(value: string): number {
  const id = Number(value);
  if (!/^\d+$/.test(value) || id < 1 || id > 2147483647) {
    throw new BadRequestException(
      `El id "${value}" no es válido: debe ser un entero positivo`,
    );
  }
  return id;
}
