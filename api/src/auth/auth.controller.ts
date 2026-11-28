import {
  BadRequestException,
  Controller,
  Get,
  Query,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { AuthService } from './auth.service';
import { readJwtSecret } from './auth.types';
import { Public } from './decorators';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  // Contrato: GET /auth/login?username=&password= con header X-Jwt-Secret → { accessToken }
  @Public()
  @Get('login')
  login(
    @Req() req: Request,
    @Query('username') username?: string,
    @Query('password') password?: string,
  ): Promise<{ accessToken: string }> {
    const secret = readJwtSecret(req);
    if (!secret)
      throw new UnauthorizedException('Falta el header X-Jwt-Secret');

    const missing = [!username && 'username', !password && 'password'].filter(
      Boolean,
    );
    if (missing.length) {
      throw new BadRequestException(
        `Faltan parámetros en la URL: ${missing.join(', ')}`,
      );
    }
    return this.authService.login(username!, password!, secret);
  }
}
