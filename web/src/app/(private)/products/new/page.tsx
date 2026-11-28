"use client";

import Link from "next/link";
import { AdminOnly } from "@/components/AdminOnly";
import { ProductForm } from "@/components/ProductForm";

export default function NewProductPage() {
  return (
    <AdminOnly>
      <section>
        <p>
          <Link href="/products">← Volver al listado</Link>
        </p>
        <h1>Nuevo producto</h1>
        <ProductForm mode="create" />
      </section>
    </AdminOnly>
  );
}
