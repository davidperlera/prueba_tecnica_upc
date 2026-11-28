# 06 · Front: base, cliente API y login

En `web/` (Next.js App Router, TypeScript), puerto 3001:
- Cliente API único (`src/lib/api.ts`) que: usa `NEXT_PUBLIC_API_URL`; agrega siempre `X-Jwt-Secret` con `NEXT_PUBLIC_JWT_SECRET`; en GET agrega `Authorization: Bearer`; en POST/PUT/PATCH y delete mete `token` en el body. Si la API responde 401, limpia la sesión y redirige a /login.
- Sesión: token y datos decodificados (username, role) en **localStorage**. Hook/contexto `useAuth` (login, logout, role).
- Página `/login`: formulario usuario/contraseña, muestra el mensaje de error de la API (usuario no existe / contraseña incorrecta).
- Protección de rutas del lado cliente: sin token → /login. Botón logout en el header que borra el token y vuelve a /login.
- Estilos simples y limpios (CSS modules o Tailwind si ya está). Nada de librerías pesadas.

Si necesitas variables nuevas, agrégalas a `.env.example` y dime cuáles poner en `web/.env.local`. Propuesta de commit.
