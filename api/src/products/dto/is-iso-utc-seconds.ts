import { registerDecorator, ValidationOptions } from 'class-validator';
import { parseIsoUtcSeconds } from '../../common/dates';

/** Fecha UTC ISO 8601 del contrato (YYYY-MM-DDTHH:mm:ssZ) y que exista en el calendario. */
export function IsIsoUtcSeconds(
  options?: ValidationOptions,
): PropertyDecorator {
  return (target, propertyName) =>
    registerDecorator({
      name: 'isIsoUtcSeconds',
      target: target.constructor,
      propertyName: propertyName as string,
      options: {
        message: `${String(propertyName)} debe ser una fecha UTC válida con formato YYYY-MM-DDTHH:mm:ssZ`,
        ...options,
      },
      validator: {
        validate: (value: unknown) =>
          typeof value === 'string' && parseIsoUtcSeconds(value) !== null,
      },
    });
}
