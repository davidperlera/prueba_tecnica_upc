"use client";

import Link from "next/link";
import { useAuth } from "./AuthProvider";

/**
 * Pantallas de escritura solo para admin (HU-04 #3). Es una ayuda de UX: el permiso real lo
 * aplica la API (403), aunque alguien entre a la URL directamente.
 */
export function AdminOnly({ children }: { children: React.ReactNode }) {
  const { isAdmin } = useAuth();
  if (!isAdmin) {
    return (
      <section>
        <h1>Sin permiso</h1>
        <p className="muted">Tu rol solo permite consultar productos.</p>
        <Link href="/products" className="btn btn-secondary">
          Volver al listado
        </Link>
      </section>
    );
  }
  return <>{children}</>;
}
