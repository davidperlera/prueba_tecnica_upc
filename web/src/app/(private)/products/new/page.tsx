"use client";

import Link from "next/link";
import { AdminOnly } from "@/components/AdminOnly";
import { Icon } from "@/components/Icon";
import { ProductForm } from "@/components/ProductForm";

export default function NewProductPage() {
  return (
    <AdminOnly>
      <section>
        <Link href="/products" className="back-link">
          <Icon name="back" />
          Volver al listado
        </Link>
        <div className="page-header">
          <div>
            <h1>Nuevo producto</h1>
            <p>Los campos marcados con * son obligatorios.</p>
          </div>
        </div>
        <ProductForm mode="create" />
      </section>
    </AdminOnly>
  );
}
