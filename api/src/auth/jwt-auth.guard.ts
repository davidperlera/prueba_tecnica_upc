import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthService } from './auth.service';
import { AuthenticatedRequest, readJwtSecret } from './auth.types';
import { IS_PUBLIC_KEY } from './decorators';

/**
 * Guard global. Contrato (CLAUDE.md / PDF de la prueba):
 * - Header X-Jwt-Secret obligatorio; con ese secreto se valida el token (HS256).
 * - GET: token en Authorization: Bearer.
 * - POST/PUT/PATCH: token en body.token.
 * - Excepción: GET /products/:id/delete lleva el token "en el body" según la prueba, pero un
 *   navegador no puede enviar body en un GET; por eso en GET se acepta Bearer o body.token.
 * El campo token se elimina del body para que no llegue a los DTOs ni se persista.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly authService: AuthService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const secret = readJwtSecret(req);
    if (!secret)
      throw new UnauthorizedException('Falta el header X-Jwt-Secret');

    const token = this.extractToken(req);
    if (!token) {
      throw new UnauthorizedException(
        req.method === 'GET'
          ? 'Falta el token (header Authorization: Bearer <token>)'
          : 'Falta el token (campo "token" en el body)',
      );
    }

    try {
      req.user = await this.authService.verify(token, secret);
    } catch {
      throw new UnauthorizedException('Token inválido');
    }
    return true;
  }

  private extractToken(req: AuthenticatedRequest): string | undefined {
    const body = req.body as Record<string, unknown> | undefined;
    let bodyToken: string | undefined;
    if (body && typeof body === 'object' && 'token' in body) {
      bodyToken =
        typeof body.token === 'string' && body.token !== ''
          ? body.token
          : undefined;
      delete body.token; // no debe llegar a los DTOs ni persistirse
    }

    if (req.method === 'GET') {
      const [scheme, value] = (req.headers.authorization ?? '').split(' ');
      const bearer =
        scheme?.toLowerCase() === 'bearer' && value ? value : undefined;
      return bearer ?? bodyToken;
    }
    return bodyToken;
  }
}
