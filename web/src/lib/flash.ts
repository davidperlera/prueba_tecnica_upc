// Mensaje de confirmación de una sola lectura entre pantallas (p. ej. "Producto creado").
const KEY = "upc.flash";

export function setFlash(message: string): void {
  sessionStorage.setItem(KEY, message);
}

/** Lee el mensaje sin borrarlo (seguro para el inicializador de useState). */
export function peekFlash(): string | null {
  return typeof window === "undefined" ? null : sessionStorage.getItem(KEY);
}

export function clearFlash(): void {
  sessionStorage.removeItem(KEY);
}
