import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import type { JwtPayload } from './auth.types';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async login(
    username: string,
    password: string,
    secret: string,
  ): Promise<{ accessToken: string }> {
    const user = await this.prisma.user.findUnique({ where: { username } });
    // HU-03 #2: el mensaje distingue usuario inexistente de contraseña incorrecta (lo pide la prueba).
    if (!user) throw new UnauthorizedException('El usuario no existe');
    // Comparación en texto legible: lo exige la prueba (soporte debe poder leer la contraseña).
    if (user.password !== password)
      throw new UnauthorizedException('Contraseña incorrecta');

    const payload: JwtPayload = {
      sub: String(user.id),
      username: user.username,
      role: user.role,
    };
    // HS256 con el secreto del header X-Jwt-Secret y sin expiresIn: el token no expira (HU-03).
    const accessToken = await this.jwt.signAsync(payload, {
      secret,
      algorithm: 'HS256',
    });
    return { accessToken };
  }

  /** Verifica firma (HS256) con el secreto del request. Lanza si el token no es válido. */
  verify(token: string, secret: string): Promise<JwtPayload> {
    return this.jwt.verifyAsync<JwtPayload>(token, {
      secret,
      algorithms: ['HS256'],
    });
  }
}
