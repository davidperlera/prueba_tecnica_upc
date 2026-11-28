"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { ErrorAlert } from "@/components/ErrorAlert";
import { setFlash } from "@/lib/flash";
import { ApiError } from "@/lib/api";
import { formatUtc } from "@/lib/format";
import { productsApi } from "@/lib/products";
import type { Product } from "@/lib/types";
import styles from "./detail.module.css";

/** HU-02 #2 / HU-04 #2: detalle completo de un producto. */
export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [deleting, setDeleting] = useState(false);
  const { isAdmin } = useAuth();
  const router = useRouter();

  async function handleDelete(p: Product) {
    const label = p.upcDescription ?? "(sin descripción)";
    if (!window.confirm(`¿Eliminar el producto "${label}" (UPC ${p.upcCode})?`)) return;
    setError(null);
    setDeleting(true);
    try {
      await productsApi.remove(p.id);
      setFlash(`Producto "${label}" eliminado.`);
      router.push("/products");
    } catch (err) {
      setError(err);
      setDeleting(false);
    }
  }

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

  // HU-02 #3: un id inexistente muestra un mensaje claro.
  if (error instanceof ApiError && error.status === 404) {
    return (
      <section>
        <h1>El producto no existe</h1>
        <p className="muted">No se encontró ningún producto con id {id}.</p>
        <Link href="/products" className="btn btn-secondary">
          Volver al listado
        </Link>
      </section>
    );
  }

  return (
    <section>
      <p>
        <Link href="/products">← Volver al listado</Link>
      </p>

      <ErrorAlert error={error} />
      {!product && !error && <p className="muted">Cargando producto…</p>}

      {product && (
        <>
          <div className={styles.header}>
            <h1>{product.upcDescription ?? "(sin descripción)"}</h1>
            {isAdmin && (
              <div className={styles.actions}>
                <Link href={`/products/${product.id}/edit`} className="btn btn-secondary">
                  Editar
                </Link>
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => handleDelete(product)}
                  disabled={deleting}
                >
                  {deleting ? "Eliminando…" : "Eliminar"}
                </button>
              </div>
            )}
          </div>

          <dl className={styles.grid}>
            <dt>Id</dt>
            <dd>{product.id}</dd>
            <dt>UpcCode</dt>
            <dd className={styles.mono}>{product.upcCode}</dd>
            <dt>UpcDescription</dt>
            <dd>{product.upcDescription ?? "—"}</dd>
            <dt>Categoría</dt>
            <dd>{product.categoryCode}</dd>
            <dt>SubCategoría</dt>
            <dd>{product.subCategoryCode}</dd>
            <dt>Fecha de alta</dt>
            <dd>{formatUtc(product.dateAdded)}</dd>
            <dt>Agregado por</dt>
            <dd>{product.addedBy ?? "—"}</dd>
            <dt>Fecha de modificación</dt>
            <dd>{formatUtc(product.updatedDate)}</dd>
            <dt>Modificado por</dt>
            <dd>{product.modifiedBy ?? "—"}</dd>
          </dl>
        </>
      )}
    </section>
  );
}
