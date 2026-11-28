"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { AdminOnly } from "@/components/AdminOnly";
import { ErrorAlert } from "@/components/ErrorAlert";
import { Icon } from "@/components/Icon";
import { NotFoundCard } from "@/components/NotFoundCard";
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
      {error instanceof ApiError && error.status === 404 ? (
        <NotFoundCard id={id} />
      ) : (
        <section>
          <Link href={`/products/${id}`} className="back-link">
            <Icon name="back" />
            Volver al detalle
          </Link>
          <div className="page-header">
            <div>
              <h1>Editar producto</h1>
              <p>
                {product ? (
                  <>
                    UPC <span className="mono">{product.upcCode}</span> · Id{" "}
                    {product.id}
                  </>
                ) : (
                  "Cargando producto…"
                )}
              </p>
            </div>
          </div>
          <ErrorAlert error={error} />
          {/* key: re-monta el formulario con los datos cargados. */}
          {product && (
            <ProductForm key={product.id} mode="edit" product={product} />
          )}
        </section>
      )}
    </AdminOnly>
  );
}
