// Cliente único de la API (contrato de CLAUDE.md / PDF de la prueba):
// - Header X-Jwt-Secret en TODAS las peticiones, incluido el login.
// - GET: token en Authorization: Bearer.
// - POST / PUT / PATCH: token en el body (campo `token`) junto con los demás campos.
// - 401: se limpia la sesión y se redirige a /login.
import { API_URL, JWT_SECRET } from "./config";
import { clearSession, getToken } from "./session";

/** Error de la API con el formato del filtro global { statusCode, message, error, detail }. */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly messages: string[],
    public readonly body: unknown = null,
  ) {
    super(messages.join(". ") || `Error ${status}`);
    this.name = "ApiError";
  }
}

type Method = "GET" | "POST" | "PUT" | "PATCH";

interface RequestOptions {
  body?: Record<string, unknown>;
  /** false: no envía token (login). */
  auth?: boolean;
  /** false: un 401 no cierra la sesión (login con credenciales inválidas). */
  redirectOn401?: boolean;
}

function toMessages(body: unknown, status: number): string[] {
  if (body && typeof body === "object" && "message" in body) {
    const m = (body as { message: unknown }).message;
    if (Array.isArray(m)) return m.map(String);
    if (typeof m === "string") return [m];
  }
  return [`La API respondió con el código ${status}`];
}

async function request<T>(method: Method, path: string, options: RequestOptions = {}): Promise<T> {
  const { auth = true, redirectOn401 = true } = options;
  const headers: Record<string, string> = { "X-Jwt-Secret": JWT_SECRET };
  let body: Record<string, unknown> | undefined = options.body;

  if (auth) {
    const token = getToken() ?? "";
    if (method === "GET") headers.Authorization = `Bearer ${token}`;
    else body = { ...body, token };
  }
  if (body !== undefined) headers["Content-Type"] = "application/json";

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: "no-store",
    });
  } catch {
    throw new ApiError(0, [`No se pudo conectar con la API en ${API_URL}. ¿Está levantada?`]);
  }

  const text = await res.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!res.ok) {
    if (res.status === 401 && redirectOn401) {
      clearSession();
      if (window.location.pathname !== "/login") window.location.replace("/login");
    }
    throw new ApiError(res.status, toMessages(data, res.status), data);
  }
  return data as T;
}

export const api = {
  get: <T>(path: string) => request<T>("GET", path),
  post: <T>(path: string, body: Record<string, unknown>) => request<T>("POST", path, { body }),
  put: <T>(path: string, body: Record<string, unknown>) => request<T>("PUT", path, { body }),
  patch: <T>(path: string, body: Record<string, unknown>) => request<T>("PATCH", path, { body }),
  /**
   * Borrado: el contrato es GET /products/:id/delete con el token "en el body", pero el
   * navegador no permite body en un GET (fetch lanza TypeError). Se envía por Bearer, que la
   * API acepta en GET. Decisión documentada en el README.
   */
  delete: <T>(path: string) => request<T>("GET", `${path}/delete`),
};

/** GET /auth/login?username=&password= con X-Jwt-Secret. Un 401 aquí no redirige. */
export function loginRequest(username: string, password: string) {
  const qs = new URLSearchParams({ username, password });
  return request<{ accessToken: string }>("GET", `/auth/login?${qs.toString()}`, {
    auth: false,
    redirectOn401: false,
  });
}
