# 04 · HU-03 Autenticación JWT

Implementa auth en `api/` respetando EXACTO el contrato de CLAUDE.md:
- `GET /auth/login?username=&password=` → `{ accessToken }`. Requiere header `X-Jwt-Secret`; firma HS256 con ESE valor; sin `expiresIn`. Payload: sub, username, role.
- Errores 401 diferenciados: "El usuario no existe" / "Contraseña incorrecta". Falta header o query → 400/401 con mensaje claro.
- `JwtAuthGuard` global (con decorador `@Public()` para login, load y health): lee el token de `Authorization: Bearer` en GET y de `body.token` en POST/PUT/PATCH; verifica con el `X-Jwt-Secret` del request. Cualquier falla → 401.
- `RolesGuard` + decorador `@Roles('admin')`. Manager en escritura → 403.
- Elimina `token` del body antes de que llegue a los DTOs (interceptor o en el guard).
- Habilita CORS para cualquier origen en `main.ts` (incluyendo el header X-Jwt-Secret).

Dame pruebas con curl/PowerShell: login ok, usuario inexistente, contraseña mala, sin token (401), token inválido (401). Propuesta de commit.
