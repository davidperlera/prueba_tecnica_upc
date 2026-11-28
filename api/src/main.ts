import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  // CORS abierto a cualquier origen (contrato), incluido el header X-Jwt-Secret.
  app.enableCors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Jwt-Secret'],
  });
  await app.listen(process.env.PORT ?? 3000);
}
void bootstrap();
