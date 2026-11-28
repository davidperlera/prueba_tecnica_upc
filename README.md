# Catálogo de Productos UPC

Aplicación full-stack que carga `data/productos.csv` a PostgreSQL, expone una API REST para gestionar productos y ofrece un Front con login y permisos por rol.

| Capa | Tecnología | Puerto |
|---|---|---|
| Base de datos | PostgreSQL 16 (`docker-compose.yml` entregado) | 5432 |
| API | NestJS 11 + Prisma 7 (TypeScript) | 3000 |
| Front | Next.js 16 (App Router, TypeScript) | 3001 |

Las instrucciones de la prueba están en `PruebaTecnica_Productos_UPC.pdf`. El uso de IA está documentado en [`ia/`](ia/).

---

## 1. Requisitos

- **Node.js 20 LTS o 22 LTS** con npm.
- **Docker Desktop** (o Docker Engine + Compose v2).
- Puertos libres: **5432**, **3000** y **3001** (8080 si usas Adminer).

> **Windows:** si tienes un PostgreSQL instalado de forma nativa escuchando en 5432, la API se conectará a él y fallará con `P1000: Authentication failed`. Detén ese servicio (`Stop-Service postgresql-x64-17` en una PowerShell de administrador) o cambia `POSTGRES_PORT`.

## 2. Levantar el proyecto

Los archivos `.env` están incluidos en el repositorio, así que no hace falta configurar nada.

### 2.1 Base de datos

```bash
docker compose up -d
docker compose ps          # el servicio "db" debe aparecer como (healthy)
```

### 2.2 API (`api/`)

```bash
cd api
npm install                # también ejecuta "prisma generate"
npx prisma migrate deploy  # crea las tablas (en desarrollo: npx prisma migrate dev)
npm run start:dev          # http://localhost:3000
```

### 2.3 Carga inicial

Hay dos formas equivalentes. Las dos son **idempotentes**: ejecutarlas varias veces deja los mismos datos.

**Comando** (no necesita la API levantada):

```bash
cd api
npm run load
```

**Endpoint** (sin token, como pide HU-01):

```bash
curl -X POST http://localhost:3000/load
```

```powershell
Invoke-RestMethod -Method Post http://localhost:3000/load
```

Resumen esperado:

```json
{
  "csvPath": "...data/productos.csv",
  "rowsRead": 120,
  "categories": 5,
  "subCategories": 17,
  "products": 112,
  "users": 2,
  "duplicates": 1,
  "rejected": [ { "lineNumber": 32, "sourceId": "103", "reason": "..." } ],
  "warnings": [ { "lineNumber": 76, "sourceId": "111", "reason": "..." } ]
}
```

`rejected` y `warnings` traen la línea del CSV y el motivo. La carga también crea los usuarios de prueba.

### 2.4 Front (`web/`)

```bash
cd web
npm install
npm run dev                # http://localhost:3001
```

Abre http://localhost:3001 e inicia sesión. La pantalla de login trae botones para rellenar los usuarios de prueba.

### 2.5 Utilidades

```bash
docker compose --profile tools up -d   # Adminer en http://localhost:8080 (servidor "db")
docker compose down -v                 # borra el contenedor y los datos (empezar de cero)
```

## 3. Variables de entorno

Los nombres de referencia están en [`.env.example`](.env.example). Los archivos reales se incluyen en el repositorio por requisito de la prueba, para que el evaluador levante el proyecto sin configurar nada.

| Archivo | Variable | Uso |
|---|---|---|
| `.env` (raíz) | `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_PORT` | Los lee `docker-compose.yml`. Sin ellas, el compose usa `productos_upc` / `prueba` / `prueba123` / `5432` |
| `api/.env` | `DATABASE_URL` | Conexión de Prisma y de la API, p. ej. `postgresql://prueba:prueba123@localhost:5432/productos_upc` |
| `api/.env` | `CSV_PATH` (opcional) | Ruta del CSV relativa a `api/`. Por defecto `../data/productos.csv` |
| `web/.env` | `NEXT_PUBLIC_API_URL` | URL de la API. Por defecto `http://localhost:3000` |
| `web/.env` | `NEXT_PUBLIC_JWT_SECRET` | Secreto que el Front envía en el header `X-Jwt-Secret` en cada request |
| `.env.example` | `JWT_SECRET`, `JWT_EXPIRES_IN` | De referencia. La API **no** firma con un secreto propio: usa el que llega en `X-Jwt-Secret`. El token no expira (HU-03) |

## 4. Credenciales de prueba y ejemplo de login

| Usuario | Contraseña | Rol | Permisos |
|---|---|---|---|
| `admin@prueba.local` | `Admin123!` | admin | Consultar, crear, editar y eliminar |
| `manager@prueba.local` | `Manager123!` | manager | Solo consultar (GET) |

**Todas** las peticiones llevan el header `X-Jwt-Secret`, incluido el login. La API firma y valida el token con ese valor, así que se puede usar cualquier secreto siempre que sea el mismo en el login y en las peticiones siguientes. El Front usa `NEXT_PUBLIC_JWT_SECRET`.

**curl (bash):**

```bash
SECRET="mi-secreto"
TOKEN=$(curl -s -H "X-Jwt-Secret: $SECRET" \
  "http://localhost:3000/auth/login?username=admin@prueba.local&password=Admin123!" \
  | sed -E 's/.*"accessToken":"([^"]+)".*/\1/')

# GET: token en Authorization: Bearer
curl -H "X-Jwt-Secret: $SECRET" -H "Authorization: Bearer $TOKEN" http://localhost:3000/products

# POST / PUT / PATCH: token en el body (campo "token")
curl -X POST http://localhost:3000/products \
  -H "X-Jwt-Secret: $SECRET" -H "Content-Type: application/json" \
  -d "{\"token\":\"$TOKEN\",\"upcCode\":\"123456789012\",\"upcDescription\":\"Producto demo\",\"categoryCode\":\"BEB\",\"subCategoryCode\":\"BEB-AGU\"}"
```

**PowerShell:**

```powershell
$secret = "mi-secreto"
$login  = Invoke-RestMethod "http://localhost:3000/auth/login?username=admin@prueba.local&password=Admin123!" `
            -Headers @{ "X-Jwt-Secret" = $secret }
$token  = $login.accessToken

Invoke-RestMethod http://localhost:3000/products `
  -Headers @{ "X-Jwt-Secret" = $secret; Authorization = "Bearer $token" }

$body = @{ token = $token; upcCode = "123456789012"; upcDescription = "Producto demo";
           categoryCode = "BEB"; subCategoryCode = "BEB-AGU" } | ConvertTo-Json
Invoke-RestMethod -Method Post http://localhost:3000/products -ContentType "application/json" `
  -Headers @{ "X-Jwt-Secret" = $secret } -Body $body
```

Respuesta del login: `{ "accessToken": "eyJhbGciOiJIUzI1NiIs..." }`. Con credenciales incorrectas la API responde **401** con `"El usuario no existe"` o `"Contraseña incorrecta"`.

## 5. Endpoints

| Método | Ruta | Token | Rol | Descripción |
|---|---|---|---|---|
| GET | `/auth/login?username=&password=` | No | — | Devuelve `{ accessToken }` |
| GET | `/products` | Bearer | admin, manager | Lista todos los productos |
| GET | `/products/:id` | Bearer | admin, manager | Detalle de un producto |
| POST | `/products` | body `token` | admin | Crea un producto |
| PUT | `/products/:id` | body `token` | admin | Reemplaza un producto (`upcDescription` ausente → `null`) |
| PATCH | `/products/:id` | body `token` | admin | Actualiza un producto (`upcDescription` ausente → se conserva) |
| GET | `/products/:id/delete` | Bearer o body `token` | admin | Elimina un producto |
| GET | `/categories` | Bearer | admin, manager | Lista las categorías |
| GET | `/categories/:categoryCode/subcategories` | Bearer | admin, manager | Subcategorías de una categoría |
| POST | `/load` | No | — | Carga inicial desde el CSV |

**Producto (JSON, camelCase):**

```json
{
  "id": 1,
  "upcCode": "795106933306",
  "upcDescription": "Bebida Energizante Sin Azúcar 473ml Pack 6",
  "categoryCode": "BEB",
  "subCategoryCode": "BEB-ENE",
  "dateAdded": "2025-11-26T17:03:38Z",
  "updatedDate": "2025-11-30T17:03:38Z",
  "addedBy": "dhernandez",
  "modifiedBy": "kmartinez"
}
```

**Códigos de respuesta:**
- **400**: validación, con el detalle por campo en `detail.fields`.
- **401**: sin `X-Jwt-Secret`, sin token, token inválido o credenciales incorrectas.
- **403**: el rol no tiene permiso.
- **404**: el producto o la categoría no existe.
- **409**: el UPC ya existe.
- **500**: error inesperado, con el mensaje técnico y el stack en `detail`.

Formato de error: `{ "statusCode", "message", "error", "detail" }`.

## 6. Supuestos y decisiones

### 6.1 Modelo de datos

- **Categoría 1—N SubCategoría 1—N Producto.**
  - `category.code` es único.
  - `sub_category` es único por (`category_code`, `code`), por si un código se repite en otra categoría.
  - `product` tiene una FK **compuesta** (`category_code`, `sub_category_code`) hacia `sub_category`. Así **la base de datos garantiza** que la subcategoría pertenece a la categoría indicada.
- **`product.id` autoincremental interno.** El Id del CSV se guarda como `sourceId`, que no es único, porque los Id 2 y 50 se repiten.
- **Fechas en `timestamptz(0)`**, en UTC y sin milisegundos. Se reciben y se devuelven estrictamente como `YYYY-MM-DDTHH:mm:ssZ`.
- **Staging `csv_import_row`.** Guarda **las 120 filas crudas** del CSV con `lineNumber`, `rawData`, `status` (`loaded` | `duplicate` | `rejected`) y `reason`. Así se cumple "la carga debe incluir todas sus filas" (HU-01 #3) sin meter datos inválidos en `product`.

### 6.2 Carga del CSV

- **Parser:** `csv-parse` con soporte de BOM y número de columnas flexible. Las comillas y las comillas escapadas son CSV válido (Id 109 y 110).
- **Fila con 10 columnas** (Id 118, coma sin comillas): las columnas sobrantes se unen en `UpcDescription` → `"Cereal Maíz Azucarado 500g, Pack 2"`.
- **Códigos:** se aplican `trim` y mayúsculas (Id 108 `lac` → `LAC`).
- **UPC:** se aplica `trim` (Id 107 se carga). Debe cumplir `^\d{12}$`; si no, la fila queda `rejected`:
  - Id 103: 11 dígitos;
  - Id 104: notación científica;
  - Id 105: letra O.

  **Nunca se rellena con ceros:** el Id 103 relleno chocaría con el Id 102.
- **Duplicados:**
  - una fila idéntica repetida queda como `duplicate` (Id 2);
  - el mismo UPC con otro producto queda `rejected`, y gana la primera aparición (Id 101 frente al Id 9).
- **Clasificación inválida → `rejected`, sin inferir valores:**
  - categoría vacía (Id 113);
  - subcategoría vacía (Id 114);
  - subcategoría que no pertenece a la categoría (Id 112). La pertenencia se decide por el prefijo del código, `LAC-LEC` ∈ `LAC`.

  Las subcategorías se crean solo a partir de filas válidas.
- **Descripción vacía:** se carga con warning (Id 111), porque no es obligatoria.
- **Fechas:**
  - fecha inexistente → `null` + warning (Id 115, 30 de febrero);
  - `dd/MM/yyyy HH:mm` → ISO asumiendo UTC + warning (Id 116);
  - `UpdatedDate < DateAdded` → se carga tal cual + warning (Id 117).
- **Idempotencia:**
  - el staging se reemplaza en cada ejecución;
  - categorías, subcategorías y productos se actualizan o insertan (productos por `upcCode`);
  - los usuarios se actualizan o insertan por `username`.
  - Consecuencia: **volver a cargar sobrescribe con los datos del CSV** los productos editados desde la API que tengan el mismo UPC.
- **Resultado:** 120 filas leídas → 112 productos, 1 duplicado, 7 rechazados, 5 categorías y 17 subcategorías.

### 6.3 API

- **UPC numérico.** Se guarda como `BigInt`, como pide HU-01, pero la API lo **devuelve siempre como string de 12 dígitos** con `padStart(12, '0')` para no perder ceros a la izquierda. En crear y editar se valida `^\d{12}$` **como string antes de convertirlo**.
- **Obligatorios:** `upcCode`, `categoryCode` y `subCategoryCode` en crear y editar, tanto en PUT como en PATCH.
- **Subcategoría que no es de la categoría:** 400.
- **UPC repetido:** 409. Lo valida la API aunque el Front ya lo haya revisado.
- **Auditoría (HU-02 #7).** El Front envía siempre `dateAdded`, `addedBy`, `updatedDate` y `modifiedBy` (al crear se muestran en pantalla tal como se envían; al editar se envían sin mostrarse: se conserva el alta y la modificación toma la hora actual y el usuario de la sesión), y la API los guarda validando el formato ISO. Si vienen vacíos:
  - al crear se completan con la hora actual y el usuario del JWT;
  - al editar se conservan los datos de alta y la modificación toma la hora actual y el usuario del JWT.
- **Permisos.** Se aplican **en la API** con guards globales: primero JWT y después roles. El Front solo oculta las opciones.
- **Validación.** `ValidationPipe` global con `whitelist`: los campos desconocidos se ignoran y se devuelve un mensaje por campo.

### 6.4 Front

- **Sesión.** El token y el usuario se guardan en `localStorage` (HU-03 #4) y se leen con `useSyncExternalStore`. Cerrar sesión los borra y vuelve al login. Si la API responde 401, la sesión se limpia y se redirige al login.
- **Validación del formulario.** Se hace antes de enviar: 12 dígitos y campos obligatorios, con un mensaje por campo. Para el UPC duplicado se consulta el listado completo (HU-02 #5). Los errores 400 y 409 de la API se muestran en el campo correspondiente.
- **Subcategoría dependiente (HU-E3).** Al cambiar la categoría se recargan las subcategorías y se limpia la selección.
- **Eliminar.** Se pide confirmación en un diálogo, la fila desaparece del listado y se muestra un mensaje.

### 6.5 Requisitos inseguros que se cumplen por contrato

La prueba pide de forma explícita varios comportamientos que **no** serían aceptables en producción. Se implementaron tal cual y se documentan aquí:

| Requisito | Qué se hizo | Por qué | Riesgo | En producción |
|---|---|---|---|---|
| **Contraseñas legibles** | Se guardan en texto plano en `app_user.password` | "Soporte necesita poder consultar la contraseña" (HU-03) | Una filtración de la BD expone todas las credenciales, que suelen reutilizarse | Hash con **bcrypt/argon2** y flujo de restablecimiento de contraseña. Soporte nunca lee contraseñas |
| **Secreto JWT en el Front** | El Front envía `NEXT_PUBLIC_JWT_SECRET` en `X-Jwt-Secret` y la API firma y valida con ese valor | Contrato de la prueba (sección 7) | El secreto queda en el bundle público. Cualquiera puede **fabricar tokens con rol admin** | Secreto solo en el servidor (variable de entorno o vault), idealmente con claves asimétricas (RS256/ES256) y rotación |
| **Token sin expiración** | El JWT no tiene `exp` | "Para que el usuario no tenga que volver a iniciar sesión" | Un token robado sirve para siempre y no se puede revocar | Access token corto (≈15 min) + refresh token rotativo en cookie `HttpOnly` y lista de revocación |
| **Token en `localStorage`** | Así se mantiene la sesión entre recargas | HU-03 #4 | Cualquier XSS puede leer el token | Cookie `HttpOnly; Secure; SameSite` |
| **Borrado por GET** | `GET /products/:id/delete` | Tabla de endpoints de la prueba ("se usa desde un enlace") | Un GET con efectos se puede disparar con un enlace o una imagen (CSRF), y lo pueden repetir cachés, prefetch o crawlers | `DELETE /products/:id` |
| **Token en el body** | POST, PUT y PATCH leen `body.token`; el guard lo elimina antes de llegar al DTO | Contrato de la prueba (HU-02 #9) | Es fácil que el token quede registrado en logs del body o en herramientas de depuración | Siempre en `Authorization: Bearer` o en una cookie |
| **Token del borrado** | Por contrato iría en el body, pero el navegador **no permite body en un GET**, así que el Front lo envía como `Bearer`. La API acepta ambos en ese endpoint | Limitación de `fetch` / HTTP | — | Se resuelve con `DELETE` + `Bearer` |
| **Detalle de errores expuesto** | Un filtro global devuelve el mensaje técnico y el stack en `detail` (los 500 los muestra el Front en "Detalle técnico") | HU-02 #10 | Revela la estructura interna, consultas, rutas y versiones a un atacante | Mensaje genérico con un `correlationId` y el detalle solo en logs centralizados |
| **CORS abierto** | `origin: '*'` | HU-03, notas técnicas | Cualquier sitio puede llamar a la API desde el navegador del usuario | Lista blanca con el dominio del Front |
| **Usuario y contraseña en la URL del login** | `GET /auth/login?username=&password=` | Contrato de la prueba | Las credenciales quedan en el historial, en los logs del servidor y del proxy y en el `Referer` | `POST /auth/login` con las credenciales en el body y HTTPS |
| **`.env` en el repositorio** | Se incluyen `.env`, `api/.env` y `web/.env` | Sección 10 de la prueba ("levantar sin configurar nada") | Los secretos quedan en el historial de git | `.env` en `.gitignore` y secretos en el gestor de la plataforma |

### 6.6 Otras decisiones

- **`JWT_SECRET` / `JWT_EXPIRES_IN`** de `.env.example` se conservan como referencia, pero la API no los usa, por la contradicción con el contrato del header y con el token sin expiración.
- **Prisma 7.10.1 fijado:** el CLI 8 (release candidate) no tenía `migrate dev`. Detalle en [`ia/`](ia/).
- **Filtros del listado.** El buscador por texto y el filtro por categoría no los pide la prueba; son una mejora de usabilidad que solo actúa en el cliente.

## 7. Estructura del repositorio

```
.
├── api/                      # NestJS + Prisma
│   ├── prisma/
│   │   ├── schema.prisma     # modelo de datos
│   │   └── migrations/       # migraciones (reproducible)
│   ├── prisma.config.ts      # DATABASE_URL para el CLI de Prisma 7
│   └── src/
│       ├── auth/             # login, JWT (X-Jwt-Secret), guards de token y de rol, decoradores
│       ├── products/         # CRUD de productos, DTOs y mapper (UPC → string de 12 dígitos)
│       ├── categories/       # consulta de categorías y subcategorías
│       ├── load/             # carga del CSV: reglas puras (csv-row.ts), servicio, endpoint y CLI
│       ├── common/           # filtro global de excepciones, ValidationPipe y utilidades de fechas
│       └── prisma/           # PrismaService (adapter pg)
├── web/                      # Next.js (App Router)
│   └── src/
│       ├── app/
│       │   ├── login/        # pantalla de login
│       │   └── (private)/products/   # listado, [id] detalle, [id]/edit y new
│       ├── components/       # AuthProvider, RequireAuth, AppHeader, ProductForm, ConfirmDialog…
│       └── lib/              # cliente de la API, sesión (localStorage), tipos y formato
├── data/productos.csv        # fuente oficial de la carga
├── ia/                       # uso de IA: README, prompts/ y planes/
├── docker-compose.yml        # PostgreSQL 16 (+ Adminer opcional)
└── .env.example              # variables de referencia
```
