import type { Request } from 'express';
import type { Role } from '../generated/prisma/client';

export interface JwtPayload {
  sub: string;
  username: string;
  role: Role;
}

export interface AuthenticatedRequest extends Request {
  user?: JwtPayload;
}

export const JWT_SECRET_HEADER = 'x-jwt-secret';

/** Lee el header X-Jwt-Secret (contrato: la API firma y valida con el secreto que envía el Front). */
export function readJwtSecret(req: Request): string | undefined {
  const value = req.headers[JWT_SECRET_HEADER];
  const secret = Array.isArray(value) ? value[0] : value;
  return secret && secret.trim() !== '' ? secret : undefined;
}
