// Sesión en localStorage (HU-03 #4): token JWT + datos decodificados del payload.

export type Role = "admin" | "manager";

export interface SessionUser {
  id: string;
  username: string;
  role: Role;
}

export interface Session {
  token: string;
  user: SessionUser;
}

const TOKEN_KEY = "upc.token";
const USER_KEY = "upc.user";
const CHANGE_EVENT = "upc:session-change";

/** Decodifica el payload del JWT (sin verificar: la verificación la hace la API). */
export function decodeToken(token: string): SessionUser | null {
  try {
    const part = token.split(".")[1];
    if (!part) return null;
    const base64 = part.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    const bytes = Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
    const payload = JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>;
    if (
      typeof payload.username !== "string" ||
      (payload.role !== "admin" && payload.role !== "manager")
    ) {
      return null;
    }
    return { id: String(payload.sub ?? ""), username: payload.username, role: payload.role };
  } catch {
    return null;
  }
}

export function loadSession(): Session | null {
  if (typeof window === "undefined") return null;
  const token = localStorage.getItem(TOKEN_KEY);
  const rawUser = localStorage.getItem(USER_KEY);
  if (!token || !rawUser) return null;
  try {
    return { token, user: JSON.parse(rawUser) as SessionUser };
  } catch {
    return null;
  }
}

// --- Store para useSyncExternalStore -------------------------------------------------------
// getSnapshot debe devolver la MISMA referencia mientras la sesión no cambie.
let cachedKey: string | null | undefined;
let cachedSession: Session | null = null;

/** Snapshot en el navegador: la sesión actual (o null si no hay). */
export function getSessionSnapshot(): Session | null {
  const token = localStorage.getItem(TOKEN_KEY);
  const rawUser = localStorage.getItem(USER_KEY);
  const key = token && rawUser ? `${token}\n${rawUser}` : null;
  if (key !== cachedKey) {
    cachedKey = key;
    cachedSession = key ? loadSession() : null;
  }
  return cachedSession;
}

/** Snapshot en el servidor / hidratación: `undefined` = sesión aún desconocida. */
export function getServerSessionSnapshot(): undefined {
  return undefined;
}

export function getToken(): string | null {
  return typeof window === "undefined" ? null : localStorage.getItem(TOKEN_KEY);
}

export function saveSession(session: Session): void {
  localStorage.setItem(TOKEN_KEY, session.token);
  localStorage.setItem(USER_KEY, JSON.stringify(session.user));
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** HU-03 #6: al cerrar sesión el token se descarta. */
export function clearSession(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** Notifica cambios de sesión (en esta pestaña o en otras). Devuelve la función para desuscribirse. */
export function onSessionChange(listener: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === TOKEN_KEY || e.key === USER_KEY || e.key === null) listener();
  };
  window.addEventListener(CHANGE_EVENT, listener);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, listener);
    window.removeEventListener("storage", onStorage);
  };
}
