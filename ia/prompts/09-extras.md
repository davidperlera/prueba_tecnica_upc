# 09 · Extras (solo si HU-01 a HU-04 están completas)

Hazlos en este orden, un commit por cada uno, y espera mi OK entre ellos:

**HU-E3 – Selección dependiente**: en el formulario, al cambiar Categoría se recargan las SubCategorías y se limpia la selección anterior. (Si ya quedó hecho en el paso 07, solo verifícalo.)

**HU-E2 – Health**: `GET /health` público que reporta `{ status, api: 'up', db: 'up'|'down', timestamp }` haciendo `SELECT 1` vía Prisma (503 si la DB falla). Muéstrame el cambio propuesto al `docker-compose.yml` para usarlo como healthcheck (si la API no está en el compose, explícame la opción mínima y espera mi decisión).

**HU-E1 – Pruebas Jest**: unit tests con mocks de Prisma para: campos obligatorios, UPC único (409), subcategoría que no pertenece a la categoría, login (usuario inexistente / contraseña mala / ok) y permisos por rol (RolesGuard 403 para manager). Comando `npm test` documentado en el README.
