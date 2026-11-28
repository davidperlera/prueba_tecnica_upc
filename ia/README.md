# Uso de IA en la prueba

## Herramientas

| Herramienta | Para qué |
|---|---|
| **Claude (chat)** | Analizar el PDF de la prueba, detectar contradicciones y riesgos, y redactar `CLAUDE.md` y los prompts por paso de [`prompts/`](prompts/) |
| **Claude Code** (CLI, modelo Claude Opus) | Implementación: análisis del CSV, esquema Prisma, API NestJS, Front Next.js, documentación y commits |

## Cómo trabajé

1. **`CLAUDE.md` como contexto fijo.** Antes de escribir código dejé en [`../CLAUDE.md`](../CLAUDE.md) el stack obligatorio, el contrato exacto de la API, el modelo de datos, las reglas de negocio y las decisiones tomadas. Claude Code lo lee en cada sesión, así que no tuve que repetir el contexto.
2. **Restricción de seguridad.** En `CLAUDE.md` le prohibí leer, mostrar o hacer diff de `.env`, `api/.env` y `web/.env`, y ejecutar comandos que impriman variables de entorno. Solo podía usar `.env.example`. Cuando necesitaba una variable nueva, la añadía a `.env.example` y me decía qué poner en mi `.env`. Los `.env` los commiteé yo. Antes de empezar verifiqué esos permisos con el prompt [`00-verificar-permisos.md`](prompts/00-verificar-permisos.md).
3. **Un prompt por paso.** El trabajo se dividió en 12 prompts (00 a 11). Claude Code solo ejecutaba el paso pedido, sin adelantar los siguientes.
4. **Plan antes del código.** En cada paso no trivial la IA mostraba primero un plan breve. Cuando una decisión no estaba en `CLAUDE.md` me preguntaba con opciones: Prisma 7 frente a 8, el `/load` completo, cómo partir los commits…
5. **Revisión humana antes de cada commit.** Al terminar cada paso la IA listaba los archivos tocados, cómo probarlo (curl o PowerShell) y un mensaje Conventional Commit. **No hacía commit hasta que yo dijera "ok commit".** Probé manualmente en el navegador lo que la IA no podía ver.
6. **Commits pequeños.** La API se partió en un commit por endpoint y el Front en tres (listado/detalle, formulario/borrado, diseño). El historial se puede seguir con `git log`.

## Índice

### [`prompts/`](prompts/)

| Prompt | Paso |
|---|---|
| [00-verificar-permisos](prompts/00-verificar-permisos.md) | Comprobar que la IA respeta la restricción sobre `.env` |
| [01-analisis-csv-y-plan](prompts/01-analisis-csv-y-plan.md) | Analizar `productos.csv`, listar anomalías y proponer el plan |
| [02-esquema-prisma](prompts/02-esquema-prisma.md) | Modelo de datos y migración |
| [03-carga-inicial](prompts/03-carga-inicial.md) | Carga idempotente del CSV (HU-01) |
| [04-autenticacion](prompts/04-autenticacion.md) | Login JWT HS256 con `X-Jwt-Secret`, guards de token y rol (HU-03) |
| [05-productos-categorias-api](prompts/05-productos-categorias-api.md) | CRUD de productos y consulta de categorías (HU-02 y HU-04, API) |
| [06-front-base-login](prompts/06-front-base-login.md) | Cliente de la API, sesión, login y rutas protegidas |
| [07-front-productos](prompts/07-front-productos.md) | Listado, detalle, formulario y borrado (HU-02 y HU-04, Front) |
| [08-readme-y-documentacion](prompts/08-readme-y-documentacion.md) | README con supuestos y decisiones |
| [09-extras](prompts/09-extras.md) | HU-E1, HU-E2 y HU-E3 |
| [10-revision-final](prompts/10-revision-final.md) | Revisión contra el PDF |
| [11-ia-readme](prompts/11-ia-readme.md) | Este documento |

### [`planes/`](planes/)

- [`01-plan-general.md`](planes/01-plan-general.md): hallazgos del CSV (16 anomalías con su Id y las opciones de tratamiento), decisiones confirmadas y plan de los pasos 02–11.
- [`analisis-csv.js`](planes/analisis-csv.js): el script que generó la IA para analizar el CSV. Es la evidencia de los hallazgos.

## Aceptado / Modificado / Descartado

| Propuesta de la IA | Decisión | Por qué |
|---|---|---|
| Staging `csv_import_row` con las 120 filas crudas y su estado (`loaded`, `duplicate`, `rejected`) | **Aceptado** | Cumple "la carga debe incluir todas sus filas" sin meter datos inválidos en `product` |
| No rellenar con ceros los UPC de 11 dígitos | **Aceptado** | El análisis mostró que el Id 103 rellenado chocaría con el Id 102 |
| FK compuesta (`category_code`, `sub_category_code`) | **Aceptado** | La base de datos garantiza que la subcategoría pertenece a la categoría |
| UPC como `BigInt`, devuelto como string con `padStart(12,'0')` | **Aceptado** | Cumple "guárdalo como campo numérico" sin perder ceros a la izquierda en la API |
| Usar el CLI de Prisma 8 (release candidate) instalado por el scaffold | **Modificado** | No tenía `migrate dev`. Elegí fijar **Prisma 7.10.1** y quité los skills de Prisma Platform que añadía el scaffold |
| Detener el PostgreSQL nativo de Windows (puerto 5432, error P1000) desde la IA | **Modificado** | El modo automático le bloqueó `Stop-Service`. Lo detuve yo desde una PowerShell de administrador |
| Paso 05 en un solo commit | **Modificado** | Lo pedí partido: un commit por endpoint |
| Token en el body también para `GET /products/:id/delete` desde el Front | **Modificado** | `fetch` no permite body en un GET. El Front envía `Bearer` y la API acepta ambos. Queda documentado en el README |
| `use(browser())` + `Suspense` para leer la sesión en el cliente | **Modificado** | Next 16 mostraba un error de validación de "instant UI" en consola. Se cambió por `useSyncExternalStore` |
| `window.confirm()` para eliminar | **Modificado** | Al pedir diseño se cambió por un diálogo `<dialog>` propio |
| Quitar el `.env` de la raíz | **Descartado** | La IA lo sugirió y era un error: la prueba exige incluir el `.env` en el repositorio. Lo detecté y se corrigió |
| Filtro adicional de subcategoría en el listado | **Descartado** | No lo pide la prueba y, con el tiempo justo, añadía código sin aportar puntos |
| Formatear con Prettier todo `src/` | **Descartado** | Cambiaba archivos no tocados (saltos de línea y formato). Se formatean solo los archivos del paso |
| `JWT_SECRET` y `JWT_EXPIRES_IN` de `.env.example` | **Modificado** | Se conservan con un comentario: la API firma con el secreto del header y el token no expira (contradicción documentada) |

## Riesgos de seguridad del enunciado

El análisis con IA detectó que la prueba pide de forma explícita varios comportamientos inseguros. Se implementaron **tal cual pide el contrato** y cada uno quedó documentado con su riesgo y la alternativa para producción en el [README, sección 6.5](../README.md#65-requisitos-inseguros-que-se-cumplen-por-contrato):

- contraseñas legibles en la base de datos;
- secreto JWT enviado desde el Front;
- token sin expiración guardado en `localStorage`;
- borrado por GET;
- token en el body;
- errores con el detalle técnico;
- CORS abierto;
- credenciales en la URL del login;
- `.env` en el repositorio.

Además, la propia forma de trabajar evitó exponer secretos a la IA: los `.env` nunca se leyeron, y la IA no ejecutó comandos que imprimieran variables de entorno ni hizo `git add .`.
