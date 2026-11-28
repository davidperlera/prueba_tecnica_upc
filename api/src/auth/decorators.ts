import {
  createParamDecorator,
  ExecutionContext,
  SetMetadata,
} from '@nestjs/common';
import { Role } from '../generated/prisma/client';
import type { AuthenticatedRequest, JwtPayload } from './auth.types';

export const IS_PUBLIC_KEY = 'isPublic';
/** Ruta sin token (login, carga inicial, health). */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

export const ROLES_KEY = 'roles';
/** Roles permitidos para la ruta. Sin decorador: cualquier usuario autenticado. */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);

/** Usuario autenticado (payload del JWT) inyectado en el handler. */
export const CurrentUser = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): JwtPayload | undefined =>
    ctx.switchToHttp().getRequest<AuthenticatedRequest>().user,
);
