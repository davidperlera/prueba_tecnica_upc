import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';

// Pruebas e2e mínimas del contrato de autenticación (requieren la DB levantada).
describe('Autenticación (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /products sin token → 401', () => {
    return request(app.getHttpServer())
      .get('/products')
      .set('X-Jwt-Secret', 'e2e-secret')
      .expect(401);
  });

  it('GET /auth/login sin header X-Jwt-Secret → 401', () => {
    return request(app.getHttpServer())
      .get('/auth/login?username=admin@prueba.local&password=Admin123!')
      .expect(401);
  });

  it('GET /auth/login con credenciales válidas → { accessToken }', async () => {
    const res = await request(app.getHttpServer())
      .get('/auth/login?username=admin@prueba.local&password=Admin123!')
      .set('X-Jwt-Secret', 'e2e-secret')
      .expect(200);
    expect(typeof (res.body as { accessToken: unknown }).accessToken).toBe(
      'string',
    );
  });
});
