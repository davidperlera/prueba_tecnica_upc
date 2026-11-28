# 08 · README y supuestos

Escribe el `README.md` de la raíz con:
1. Requisitos (Node 20/22, Docker Desktop).
2. Pasos para levantar: base de datos (`docker compose up -d`), API (install, migrate, start), carga inicial (comando y endpoint), Front.
3. Variables de entorno: lista basada en `.env.example` (NO leas .env) y nota de que el `.env` va incluido en el repo para el evaluador.
4. Credenciales de prueba y ejemplo de login con curl y PowerShell (incluyendo header X-Jwt-Secret).
5. Tabla de endpoints.
6. Sección **Supuestos y decisiones**: todas las de CLAUDE.md + las del análisis del CSV; para cada requisito inseguro (contraseñas legibles, secreto en el Front, token sin expiración, borrado por GET, token en body, errores con detalle, CORS abierto, UPC numérico) indica: qué se hizo, por qué, riesgo y cómo se haría en producción.
7. Estructura del repo.

Propuesta de commit.
