import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

// Prisma 7: la URL ya no va en schema.prisma. Se toma de DATABASE_URL (api/.env).
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: env('DATABASE_URL'),
  },
});
