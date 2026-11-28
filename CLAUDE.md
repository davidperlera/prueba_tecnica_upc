# Prueba técnica — Catálogo de Productos UPC

Aplicación full-stack: carga `data/productos.csv` a PostgreSQL, API para gestionar productos y Front con login.
Entrega: hoy antes de las 10:00 p. m. (hora de El Salvador). Prioridad absoluta: HU-01 a HU-04. Extras solo al final.

## Stack obligatorio (no negociable)
- `api/` → Node.js + **NestJS** (TypeScript), ORM **Prisma**, puerto **3000**.
- `web/` → **Next.js** (App Router, TypeScript), puerto **3001**.
- **PostgreSQL** con el `docker-compose.yml` entregado (no modificarlo salvo para el extra de healthcheck).
- Entorno del desarrollador: Windows + PowerShell, Docker Desktop (WSL 2).

## Reglas de seguridad para Claude (OBLIGATORIAS)
- **NUNCA leas, muestres, edites ni hagas diff de `.env`, `api/.env` ni `web/.env.local`.** Solo puedes leer `.env.example`.
- Para conocer nombres de variables usa `.env.example`. Si necesitas una variable nueva: agrégala a `.env.example` con un valor de ejemplo y **dime** qué agregar a mi `.env`; yo lo hago.
- No ejecutes comandos que impriman variables de entorno (`env`, `printenv`, `cat .env`, `git diff`/`git show` de esos archivos).
- En `git add` usa rutas explícitas; nunca `git add .` ni `git add -A`. El `.env` lo commiteo yo.

## Forma de trabajo
- Trabaja **solo el paso que te pida**; no adelantes pasos siguientes.
- Antes de codificar un paso no trivial, muéstrame un plan breve.
- Al terminar cada paso: lista archivos tocados, cómo probarlo (comandos curl/PowerShell) y **propón un mensaje Conventional Commit**. **No hagas commit hasta que yo diga "ok commit".**
- Commits pequeños e incrementales (se evalúa el historial).
- Si una decisión no está en este archivo, pregúntame en vez de suponer.

## Modelo de datos
Categoría 1—N SubCategoría 1—N Producto.
- Category: `code` (único).
- SubCategory: `code` + `categoryCode`. Unicidad compuesta (`categoryCode`, `code`), por si un código de subcategoría se repite en otra categoría.
- Product: `id` (autoincremental interno), `sourceId` (Id del CSV, nullable), `upcCode` (único), `upcDescription`, FK a SubCategory, `dateAdded`, `updatedDate`, `addedBy`, `modifiedBy`.
- User: `username` (único), `password`, `role` (`admin` | `manager`).

## Contrato de la API (respetar EXACTO)
| Método | Ruta | Token | Rol |
|---|---|---|---|
| GET | `/auth/login?username=&password=` | No | — |
| GET | `/products` | Sí | admin, manager |
| GET | `/products/:id` | Sí | admin, manager |
| POST | `/products` | Sí | admin |
| PUT y PATCH | `/products/:id` | Sí | admin |
| GET | `/products/:id/delete` | Sí | admin |
| GET | `/categories` | Sí | admin, manager |
| GET | `/categories/:categoryCode/subcategories` | Sí | admin, manager |
| POST | `/load` | No | — |

- **Todas** las requests llevan header `X-Jwt-Secret` (incluido el login). La API firma/valida el JWT con ESE secreto (HS256). Falta el header → 401.
- GET: token en `Authorization: Bearer <token>`. POST/PUT/PATCH/delete: token en el **body**, campo `token`, junto a los demás campos. Ese campo se elimina antes de persistir.
- JWT HS256, payload con `sub`, `username` y `role`, **sin expiración**.
- Respuesta de login: `{ "accessToken": "..." }`.
- Códigos: 400 validación, 401 sin token / token inválido / credenciales inválidas, 403 rol sin permiso, 404 no existe, 409 UPC duplicado.
- Login inválido: el mensaje distingue "usuario no existe" vs "contraseña incorrecta" (lo pide la prueba).
- CORS abierto a cualquier origen.
- Campos JSON en camelCase: `upcCode`, `upcDescription`, `categoryCode`, `subCategoryCode`, `dateAdded`, `updatedDate`, `addedBy`, `modifiedBy`.
- Fechas: recibir y devolver UTC ISO 8601 `YYYY-MM-DDTHH:mm:ssZ` (sin milisegundos).
- Errores inesperados: la respuesta incluye el mensaje técnico completo (lo pide HU-02 #10), con un filtro global de excepciones.

## Reglas de negocio
- `upcCode`, `categoryCode`, `subCategoryCode` obligatorios en crear y editar (validar en Front y API).
- `upcCode`: exactamente 12 dígitos, único en el catálogo.
- La SubCategoría debe pertenecer a la Categoría indicada (si no, 400).
- Carga inicial idempotente: todas las filas del CSV quedan registradas en staging; las válidas pasan a `product`. Devuelve resumen de conteos.
- La carga crea usuarios `admin@prueba.local / Admin123!` (admin) y `manager@prueba.local / Manager123!` (manager).
- Permisos por rol se aplican **en la API** (guard), no solo en el Front.

## Decisiones tomadas (registrar en README → "Supuestos y decisiones")
- **UPC**: se guarda numérico (`BigInt`) como pide la prueba, pero la API **siempre lo devuelve como string de 12 dígitos con `padStart(12,'0')`** para no perder ceros a la izquierda. En crear/editar se valida `^\d{12}$` como string **antes** de convertir.
- **Contraseñas** en texto legible: lo exige la prueba ("soporte debe poder leerla"). Se documenta como riesgo y se indica que en producción irían con hash (bcrypt/argon2).
- **Secreto desde el Front, token sin expiración, borrado por GET, token en el body, detalle de errores expuesto, CORS abierto**: se cumplen por contrato; cada uno se documenta como riesgo y con la alternativa para producción.
- **Auditoría**: el Front envía `dateAdded/addedBy/updatedDate/modifiedBy` (HU-02 #7) y la API los guarda validando el formato ISO; si vienen vacíos, la API los completa con la hora actual y el usuario del JWT.
- **UPC duplicado**: el Front valida contra el listado antes de enviar (lo pide la prueba) **y** la API lo valida igual (409).
- **Carga CSV**: staging `csv_import_row` guarda **todas** las filas crudas (120) con `lineNumber`, `rawData`, `status` (`loaded` | `duplicate` | `rejected`) y `reason`; solo las válidas pasan a `product`.
  - Parser: `csv-parse` con `relax_column_count: true`, BOM y trim. Comillas y comillas escapadas son CSV válido (Id 109, 110).
  - Filas con más de 9 columnas: unir las sobrantes en `UpcDescription` con `,` (Id 118 → "Cereal Maíz Azucarado 500g, Pack 2").
  - Códigos de categoría/subcategoría: trim y mayúsculas (Id 108).
  - UPC: trim; debe cumplir `^\d{12}$`, si no → `rejected` (Id 103 de 11 dígitos, 104 en notación científica, 105 con letra O). **Nunca rellenar con ceros** (103 chocaría con 102). Id 107 (espacios) se carga tras trim.
  - Fila idéntica repetida → `duplicate` (Id 2). Mismo UPC con otro producto → `rejected`, gana la primera aparición (Id 101 vs Id 9).
  - El Id del CSV no es único (Id 50, 2): se guarda como `sourceId` (no único), no es PK.
  - Categoría o subcategoría vacía, o subcategoría que no pertenece a la categoría → `rejected` (Id 112, 113, 114). No se infieren valores.
  - Descripción vacía: se carga con warning, porque no es obligatoria (Id 111).
  - Fechas: inválida → `null` + warning (Id 115, 30 de febrero); formato `dd/MM/yyyy HH:mm` → convertir a ISO asumiendo UTC + warning (Id 116); `UpdatedDate` < `DateAdded` → se carga tal cual + warning (Id 117).
  - Idempotencia: el staging se reemplaza en cada ejecución; categorías, subcategorías y productos se hacen upsert (productos por `upcCode`). Ejecutar la carga 2 veces deja los mismos conteos.
  - Resumen esperado: `rowsRead 120, categories 5, subCategories 17, products 112, duplicates 1, rejected 7, users 2`, más la lista de `warnings` y `rejected` con línea y motivo.

## Comandos útiles
- DB: `docker compose up -d`, `docker compose ps`.
- API: `cd api; npm run start:dev`.
- Web: `cd web; npm run dev`  (puerto 3001).
- Migraciones: `cd api; npx prisma migrate dev`.
