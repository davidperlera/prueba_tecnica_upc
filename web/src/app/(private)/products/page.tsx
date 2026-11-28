"use client";

import { useAuth } from "@/components/AuthProvider";

// Placeholder del paso 06: el listado, detalle y formulario llegan en el paso 07.
export default function ProductsPage() {
  const { user } = useAuth();
  return (
    <section>
      <h1>Productos</h1>
      <p className="muted">
        Sesión iniciada como <strong>{user?.username}</strong> (rol {user?.role}).
      </p>
    </section>
  );
}
