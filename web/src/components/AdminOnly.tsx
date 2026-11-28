"use client";

import Link from "next/link";
import { useAuth } from "./AuthProvider";
import { Icon } from "./Icon";

/**
 * Pantallas de escritura solo para admin (HU-04 #3). Es una ayuda de UX: el permiso real lo
 * aplica la API (403), aunque alguien entre a la URL directamente.
 */
export function AdminOnly({ children }: { children: React.ReactNode }) {
  const { isAdmin } = useAuth();
  if (!isAdmin) {
    return (
      <section
        className="card card-section"
        style={{ textAlign: "center", padding: "3rem 1.5rem" }}
      >
        <h1>Sin permiso</h1>
        <p className="muted">
          Tu rol (manager) solo permite consultar productos.
        </p>
        <Link href="/products" className="btn btn-secondary">
          <Icon name="back" />
          Volver al listado
        </Link>
      </section>
    );
  }
  return <>{children}</>;
}
