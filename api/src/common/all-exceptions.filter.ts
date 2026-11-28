import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';
import { Prisma } from '../generated/prisma/client';

export interface ErrorBody {
  statusCode: number;
  message: string | string[];
  error: string;
  detail: unknown;
}

// Errores conocidos de Prisma → código HTTP del contrato.
const PRISMA_STATUS: Record<string, { status: HttpStatus; message: string }> = {
  P2002: {
    status: HttpStatus.CONFLICT,
    message: 'Ya existe un registro con ese valor único',
  },
  P2025: { status: HttpStatus.NOT_FOUND, message: 'El registro no existe' },
  P2003: {
    status: HttpStatus.BAD_REQUEST,
    message: 'La referencia indicada no existe',
  },
};

/**
 * Filtro global. Formato único { statusCode, message, error, detail }.
 * HU-02 #10: en errores inesperados (500) la respuesta incluye el mensaje técnico completo
 * y el stack para que soporte lo identifique. Riesgo documentado en el README.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const res = host.switchToHttp().getResponse<Response>();
    const body = this.toBody(exception);
    if (body.statusCode >= 500) {
      this.logger.error(
        exception instanceof Error
          ? (exception.stack ?? exception.message)
          : exception,
      );
    }
    res.status(body.statusCode).json(body);
  }

  private toBody(exception: unknown): ErrorBody {
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const response = exception.getResponse();
      const r =
        typeof response === 'string'
          ? { message: response }
          : (response as Record<string, unknown>);
      return {
        statusCode: status,
        message: (r.message as string | string[]) ?? exception.message,
        error: (r.error as string) ?? HttpStatus[status] ?? 'Error',
        detail: r.detail ?? null,
      };
    }

    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      const known = PRISMA_STATUS[exception.code];
      if (known) {
        return {
          statusCode: known.status,
          message: known.message,
          error: HttpStatus[known.status],
          detail: {
            code: exception.code,
            meta: exception.meta ?? null,
            message: exception.message,
          },
        };
      }
    }

    const err =
      exception instanceof Error ? exception : new Error(String(exception));
    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message: err.message,
      error: 'Internal Server Error',
      detail: {
        name: err.name,
        ...(exception instanceof Prisma.PrismaClientKnownRequestError
          ? { code: exception.code, meta: exception.meta ?? null }
          : {}),
        stack: err.stack?.split('\n').map((l) => l.trim()),
      },
    };
  }
}
