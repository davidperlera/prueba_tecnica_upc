# 02 · Esquema de base de datos y migración

Implementa el esquema en `api/` con Prisma según la sección "Modelo de datos" y "Decisiones tomadas" de CLAUDE.md, más lo que decidimos en el análisis del CSV:
- Modelos Category, SubCategory, Product, User con relaciones y FKs reales (onDelete Restrict).
- `upcCode` como BigInt único; índices en FKs.
- Enum Role { admin, manager }.
- Nombres de tablas/columnas en snake_case con @@map/@map.
- Crea un `PrismaService` global en NestJS (módulo `prisma`).
- Genera la migración inicial con `npx prisma migrate dev --name init` (Prisma lee DATABASE_URL del .env por sí mismo; tú no lo leas). Si falta alguna variable, dime cuál agregar.

Muéstrame el schema antes de migrar. Al final: cómo verificar las tablas en psql y propuesta de commit.
