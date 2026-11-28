# 01 · Análisis del CSV y plan general

Fecha: 2026-11-27. Fuente: `data/productos.csv`. Análisis hecho con un script de solo lectura (parser RFC 4180), sin tocar la base de datos.

## 1. Hallazgos del CSV

### 1.1 Estructura
- Archivo UTF-8 **sin BOM**, saltos de línea **LF** y salto de línea final.
- Encabezado de 9 columnas: `Id, UpcDescription, UpcCode, CategoryCode, SubCategoryCode, DateAdded, UpdatedDate, AddedBy, ModifiedBy`.
- **120 filas de datos** (121 líneas con el encabezado).
- 119 filas con 9 columnas y **1 fila con 10 columnas**: Id 118, `Cereal Maíz Azucarado 500g, Pack 2`. Tiene una coma sin comillas dentro de la descripción.
- Comillas válidas según RFC 4180:
  - Id 109: `"Galletas de Avena, Pasas y Miel 300g"` (coma dentro de comillas).
  - Id 110: `"Agua ""Premium"" Alcalina 600ml"` (comillas escapadas).

### 1.2 UpcCode
| Caso | Id | Valor crudo | Observación |
|---|---|---|---|
| 11 dígitos | 103 | `10433218194` | Rellenado con ceros quedaría `010433218194`, que **choca con el Id 102** |
| Notación científica | 104 | `4.24E+11` | El valor original se perdió (Excel). No se puede recuperar |
| Letra O en lugar de 0 | 105 | `32871O122691` | 12 caracteres, pero no numérico |
| Espacios alrededor | 107 | `" 863794026546 "` | Válido tras `trim` |
| Cero a la izquierda | 102 | `010433218194` | Válido; se pierde si se guarda como número sin `padStart` |

- **No cumplen `^\d{12}$` tras trim: 3** (103, 104, 105).
- **Con cero a la izquierda: 1** (102).
- **UPC repetidos: 2 valores**:
  - `778100434956`: Id 2 en las líneas 3 y 17. Las filas son **idénticas** (duplicado exacto).
  - `731135748917`: Id 9 (`Jugo de Naranja 1L Pack 6`) e Id 101 (`Jugo de Naranja Natural 1L`). Mismo UPC con **otro producto**.

### 1.3 Categorías y subcategorías
- Tras `trim` y mayúsculas hay **5 categorías**: BEB, LAC, LIM, PAN, SNK. En crudo son 6, porque el Id 108 trae `lac`.
- **17 subcategorías** normalizadas: BEB-AGU, BEB-ENE, BEB-GAS, BEB-JUG, LAC-LEC, LAC-QUE, LAC-YOG, LIM-DES, LIM-DET, LIM-PAP, PAN-DUL, PAN-MOL, PAN-TOR, SNK-DUL, SNK-GAL, SNK-NUE, SNK-PAP.
- Minúsculas: Id 108 trae `lac` / `lac-yog`.
- Un SubCategoryCode aparece bajo más de una categoría:
  - `LAC-LEC` aparece bajo LAC y bajo **BEB** (Id 112). Por el prefijo, la combinación BEB/LAC-LEC es incoherente.
  - `LIM-PAP` aparece bajo LIM y con **categoría vacía** (Id 113).
- Fuera de esos dos casos, ningún código de subcategoría se repite en otra categoría. Aun así, la unicidad compuesta `(categoryCode, code)` sigue siendo correcta.

### 1.4 Vacíos, espacios y fechas
| Columna | Vacíos | Espacios extra |
|---|---|---|
| UpcDescription | 1 (Id 111) | 0 |
| UpcCode | 0 | 1 (Id 107) |
| CategoryCode | 1 (Id 113) | 0 |
| SubCategoryCode | 1 (Id 114) | 0 |
| Resto | 0 | 0 |

Fechas que no cumplen ISO 8601 UTC (`YYYY-MM-DDTHH:mm:ssZ`):
- Id 115 `DateAdded = 2026-02-30T10:00:00Z`: el formato es correcto, pero **la fecha no existe**.
- Id 116 `DateAdded = 15/03/2026 10:00`: formato `dd/MM/yyyy HH:mm` sin zona horaria.
- Id 117: las dos fechas son válidas, pero **UpdatedDate (2026-01-05) es anterior a DateAdded (2026-06-20)**.
- `UpdatedDate`: todas válidas.

### 1.5 Id del CSV
- **No es único**: hay 118 Ids distintos en 120 filas, todos numéricos, del 1 al 118 sin huecos.
  - Id 2: fila idéntica repetida (la misma del UPC duplicado).
  - Id 50: dos productos **distintos** (`Bebida Energizante 250ml Pack 6` / `Té Helado Limón 500ml`), con UPC distintos y ambos válidos.

### 1.6 Usuarios de auditoría
`AddedBy` y `ModifiedBy` usan 5 usuarios: dhernandez, mrivera, kmartinez, jlopez, acastro. No coinciden con los usuarios de login (admin y manager); son texto libre.

## 2. Opciones por anomalía

Regla de partida: "cargar todas las filas tal como vienen" frente a "UpcCode único". La opción marcada con ✔ es la que ya está registrada en CLAUDE.md, en "Decisiones tomadas". Las demás quedan como alternativa documentada.

| # | Anomalía | Opción A | Opción B |
|---|---|---|---|
| 1 | Fila con columnas de más (118) | ✔ Unir las columnas sobrantes en `UpcDescription` con `,` | Rechazarla como fila mal formada |
| 2 | UPC de 11 dígitos (103) | ✔ `rejected`, sin rellenar (rellenar choca con 102) | Rellenar con ceros y, si choca, rechazar |
| 3 | UPC en notación científica (104) | ✔ `rejected` (el valor original es irrecuperable) | Convertir a `424000000000` (es un dato inventado; no recomendado) |
| 4 | UPC con letra O (105) | ✔ `rejected` | Corregir O→0 y cargar con warning (es inferir datos) |
| 5 | UPC con espacios (107) | ✔ `trim` y cargar | Rechazar por formato |
| 6 | Fila idéntica repetida (Id 2) | ✔ `duplicate` en staging, se carga una sola vez | Tratarla como `rejected` |
| 7 | Mismo UPC, otro producto (101 vs 9) | ✔ Gana la primera aparición; 101 queda `rejected` | Gana la última (101 sobrescribe 9) |
| 8 | Id del CSV repetido (50, 2) | ✔ Guardarlo como `sourceId` no único; la PK es autoincremental | Usar el Id como PK y rechazar repetidos (se perdería un producto válido del Id 50) |
| 9 | Códigos en minúsculas (108) | ✔ `trim` y mayúsculas | Rechazar |
| 10 | Categoría o subcategoría vacía (113, 114) | ✔ `rejected`, sin inferir | Inferir la categoría por el prefijo (`LIM-PAP` → LIM) |
| 11 | Subcategoría de otra categoría (112) | ✔ `rejected` | Corregir la categoría según el prefijo (BEB → LAC) |
| 12 | Descripción vacía (111) | ✔ Cargar con warning (no es obligatoria) | Rechazar |
| 13 | Fecha imposible (115) | ✔ `null` + warning | Rechazar la fila |
| 14 | Fecha `dd/MM/yyyy HH:mm` (116) | ✔ Convertir a ISO asumiendo UTC + warning | `null` + warning |
| 15 | UpdatedDate < DateAdded (117) | ✔ Cargar tal cual + warning | Intercambiar las fechas o usar `UpdatedDate = DateAdded` |
| 16 | UPC con cero a la izquierda (102) | ✔ `BigInt` en la BD y `padStart(12,'0')` al responder | Guardar como `varchar(12)` (no cumple "UPC numérico") |

**"Todas las filas tal como vienen"** se cumple con la tabla de staging `csv_import_row`. Guarda las 120 filas crudas con `lineNumber`, `rawData`, `status` (`loaded`, `duplicate` o `rejected`) y `reason`. A `product` solo pasan las válidas.

### Resumen esperado de la carga
```
rowsRead 120 · categories 5 · subCategories 17 · products 112 · duplicates 1 · rejected 7 · users 2
rejected: 101 (UPC repetido), 103, 104, 105 (UPC inválido), 112 (subcategoría de otra categoría), 113 (categoría vacía), 114 (subcategoría vacía)
warnings: 111 (descripción vacía), 115 (fecha inválida → null), 116 (fecha convertida), 117 (UpdatedDate < DateAdded)
```
Control: 120 − 1 duplicada − 7 rechazadas = 112 productos.

## 3. Decisiones confirmadas (2026-11-27)
1. **Respuesta de `/load`.** Incluye todos los campos: `categories`, `subCategories`, `products`, `users`, `rowsRead`, `duplicates`, `rejected` (lista con `lineNumber`, `sourceId` y `reason`) y `warnings`. El prompt 03 pedía un subconjunto; CLAUDE.md, el superconjunto.
2. **Contradicción en `.env.example` → llevar a README, "Supuestos y decisiones".** `.env.example` lo entregó la prueba y trae `JWT_SECRET` y `JWT_EXPIRES_IN`. Las dos chocan con el contrato:
   - `JWT_SECRET`: la API **no** firma con él. Firma y valida con el valor del header `X-Jwt-Secret` de cada request. Se mantiene en el archivo y se usa como valor de `NEXT_PUBLIC_JWT_SECRET` en el Front.
   - `JWT_EXPIRES_IN`: no se usa, porque HU-03 exige un token sin expiración.
   - Decisión: **no se borran** (el archivo es parte del enunciado). Cada una lleva un comentario que explica por qué no se usa.
   - Riesgo para el README: el secreto viaja desde el Front y el token no expira. En producción, el secreto viviría solo en el servidor (variable de entorno de la API) y el token tendría `exp` corto más un refresh token.
3. **Subcategorías.** Se crean **solo a partir de las filas válidas** (las que pasan a `product`). El resultado es 17.

Evidencia del análisis: `ia/planes/analisis-csv.js`. Para ejecutarlo: `node ia/planes/analisis-csv.js data/productos.csv`.

## 4. Plan de implementación por pasos

Cada paso termina con la lista de archivos, cómo probarlo y una propuesta de Conventional Commit. No hago commit sin "ok commit".

| Paso | Contenido | Entregable / verificación |
|---|---|---|
| **02 · Esquema Prisma** | Modelos `Category`, `SubCategory` (único `categoryCode+code`), `Product` (`upcCode BigInt @unique`, `sourceId Int?`, FK a SubCategory con `onDelete: Restrict`, índices en FKs), `User`, enum `Role`, staging `CsvImportRow` (`lineNumber`, `rawData Json`, `status`, `reason`). snake_case con `@@map`/`@map`. `PrismaService` global. Prisma 7 usa `prisma.config.ts` para la URL. | Mostrar el schema antes de migrar; `npx prisma migrate dev --name init`; `\dt` en psql |
| **03 · Carga inicial (HU-01)** | `LoadModule` con `POST /load` (público) y script `npm run load` que usa el mismo servicio. `csv-parse` (`relax_column_count`, `bom`, `trim`). Ruta configurable (`CSV_PATH`, por defecto `../data/productos.csv`). Reglas de la sección 2. Staging reemplazado; upsert de categorías → subcategorías → productos (por `upcCode`) → usuarios. Fechas en UTC. | Ejecutar 2 veces y comprobar con `SELECT COUNT(*)` que no cambia; el resumen coincide con la sección 2 |
| **04 · Autenticación (HU-03)** | `GET /auth/login` firmando HS256 con el header `X-Jwt-Secret`, sin expiración, payload `sub/username/role`. 401 diferenciados. `JwtAuthGuard` global con `@Public()`; token en Bearer (GET) o `body.token` (escrituras); se elimina `token` del body. `RolesGuard` + `@Roles`. CORS abierto con `X-Jwt-Secret`. | curl/PowerShell: login ok, usuario inexistente, contraseña mala, sin token, token inválido, sin header |
| **05 · API productos y categorías (HU-02 / HU-04)** | `ProductsModule` (GET lista, GET :id, POST, PUT/PATCH, GET :id/delete), DTOs con class-validator, `ValidationPipe` whitelist. Subcategoría ∈ categoría (400), 409 por UPC, 404. Serializa UPC como string de 12 dígitos y fechas sin milisegundos. `CategoriesModule` de solo lectura. Filtro global de excepciones (`statusCode, message, error, detail`, con stack en 500; P2002→409, P2025→404, P2003→400). | Batería curl: 200/403/400/409/400/editar/borrar/404 |
| **06 · Front base y login** | `src/lib/api.ts` (URL y secreto desde `web/.env`, Bearer en GET y `token` en el body de las escrituras; un 401 limpia la sesión). `useAuth` con localStorage. `/login` con el mensaje de la API. Rutas protegidas del lado cliente y logout. | Login ok y erróneo en el navegador; el 401 redirige |
| **07 · Front productos** | Listado, detalle, formulario crear/editar (obligatorios, `^\d{12}$`, UPC duplicado contra el listado, selects dependientes categoría → subcategoría, auditoría), borrado con confirmación. Acciones de escritura ocultas para manager (la API igual responde 403). Errores visibles. | Recorrido manual como admin y como manager |
| **08 · README** | Requisitos, puesta en marcha, variables (desde `.env.example`), credenciales, curl/PowerShell, endpoints, **Supuestos y decisiones** (sección 2 + riesgos de seguridad con su alternativa para producción), estructura. | Leer el README siguiendo los pasos |
| **09 · Extras** | HU-E3 selects dependientes (verificar), HU-E2 `GET /health` + healthcheck en compose, HU-E1 tests Jest con mocks de Prisma. Un commit por extra. | `npm test`; `curl /health` |
| **10 · Revisión final** | Checklist ✅/❌ contra HU-01..04, contrato, fechas, README, `ia/`, `.env` no ignorado; simular el arranque desde cero. Solo el reporte. | Reporte |
| **11 · `ia/README.md`** | Herramientas, forma de trabajo, índice de prompts y planes, tabla Aceptado/Modificado/Descartado, riesgos. | Documento |
