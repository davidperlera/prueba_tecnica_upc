"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { AdminOnly } from "@/components/AdminOnly";
import { ErrorAlert } from "@/components/ErrorAlert";
import { ProductForm } from "@/components/ProductForm";
import { ApiError } from "@/lib/api";
import { productsApi } from "@/lib/products";
import type { Product } from "@/lib/types";

export default function EditProductPage() {
  const { id } = useParams<{ id: string }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    let active = true;
    productsApi
      .get(id)
      .then((data) => active && setProduct(data))
      .catch((err: unknown) => active && setError(err));
    return () => {
      active = false;
    };
  }, [id]);

  return (
    <AdminOnly>
      <section>
        <p>
          <Link href={`/products/${id}`}>← Volver al detalle</Link>
        </p>
        {error instanceof ApiError && error.status === 404 ? (
          <>
            <h1>El producto no existe</h1>
            <p className="muted">No se encontró ningún producto con id {id}.</p>
          </>
        ) : (
          <>
            <h1>Editar producto</h1>
            <ErrorAlert error={error} />
            {!product && !error && <p className="muted">Cargando producto…</p>}
            {/* key: re-monta el formulario con los datos cargados. */}
            {product && <ProductForm key={product.id} mode="edit" product={product} />}
          </>
        )}
      </section>
    </AdminOnly>
  );
}
