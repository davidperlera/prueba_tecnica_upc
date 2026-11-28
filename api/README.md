# API — Catálogo de Productos UPC

API REST en **NestJS 11 + Prisma 7** (puerto 3000).

```bash
npm install                # también ejecuta "prisma generate"
npx prisma migrate deploy  # crea las tablas
npm run load               # carga inicial desde ../data/productos.csv
npm run start:dev          # http://localhost:3000
```

Instalación completa, variables de entorno, endpoints, ejemplos de login y supuestos/decisiones:
ver el [README principal](../README.md).
