// Variables públicas del Front (web/.env). Next.js las incrusta en el bundle al compilar,
// por eso se referencian de forma literal (process.env.NEXT_PUBLIC_...).

export const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000"
).replace(/\/+$/, "");

// Requisito de la prueba: el Front envía el JWT_SECRET en cada request (header X-Jwt-Secret).
// Riesgo documentado en el README: en producción el secreto viviría solo en el servidor.
export const JWT_SECRET = process.env.NEXT_PUBLIC_JWT_SECRET ?? "";
