"use client";

import { ApiError } from "@/lib/api";

const TITLES: Record<number, string> = {
  0: "Sin conexión",
  400: "Datos inválidos",
  401: "Sesión no válida",
  403: "Sin permiso",
  404: "No existe",
  409: "Conflicto",
  500: "Error del servidor",
};

/** Muestra errores de la API (400/403/404/409/500) de forma clara. */
export function ErrorAlert({ error }: { error: unknown }) {
  if (!error) return null;

  if (error instanceof ApiError) {
    const title = TITLES[error.status] ?? `Error ${error.status}`;
    const detail =
      error.status >= 500 && error.body && typeof error.body === "object"
        ? (error.body as { detail?: unknown }).detail
        : undefined;
    return (
      <div className="alert alert-error" role="alert">
        <strong>{title}</strong>
        {error.messages.length > 1 ? (
          <ul className="alert-list">
            {error.messages.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        ) : (
          <span>: {error.message}</span>
        )}
        {/* HU-02 #10: el detalle técnico del 500 queda visible para soporte. */}
        {detail !== undefined && detail !== null && (
          <details className="alert-detail">
            <summary>Detalle técnico</summary>
            <pre>{JSON.stringify(detail, null, 2)}</pre>
          </details>
        )}
      </div>
    );
  }

  const message = error instanceof Error ? error.message : String(error);
  return (
    <div className="alert alert-error" role="alert">
      <strong>Error</strong>: {message}
    </div>
  );
}
