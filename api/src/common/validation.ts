import {
  BadRequestException,
  ValidationError,
  ValidationPipe,
} from '@nestjs/common';

function flatten(errors: ValidationError[]): string[] {
  return errors.flatMap((e) => [
    ...Object.values(e.constraints ?? {}),
    ...flatten(e.children ?? []),
  ]);
}

/**
 * ValidationPipe global: whitelist (descarta campos no declarados en el DTO) y transform.
 * Respuesta 400 que indica qué campo falla, con la lista por campo en `detail`.
 */
export function createValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    whitelist: true,
    transform: true,
    // Un mensaje por campo: el primero que falla (p. ej. "upcCode es obligatorio").
    stopAtFirstError: true,
    exceptionFactory: (errors) => {
      const messages = flatten(errors);
      const fields = errors.map((e) => ({
        field: e.property,
        errors: Object.values(e.constraints ?? {}),
      }));
      return new BadRequestException({
        message: messages,
        error: 'Bad Request',
        detail: { fields },
      });
    },
  });
}
