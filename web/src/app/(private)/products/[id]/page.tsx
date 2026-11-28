"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { ErrorAlert } from "@/components/ErrorAlert";
import { Icon } from "@/components/Icon";
import { NotFoundCard } from "@/components/NotFoundCard";
import { ApiError } from "@/lib/api";
import { setFlash } from "@/lib/flash";
import { formatUtc } from "@/lib/format";
import { productsApi } from "@/lib/products";
import type { Product } from "@/lib/types";
import styles from "./detail.module.css";

/** HU-02 #2 / HU-04 #2: detalle completo de un producto. */
export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { isAdmin } = useAuth();
  const router = useRouter();
  const [product, setProduct] = useState<Product | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);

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

  async function confirmDelete() {
    if (!product) return;
    setError(null);
    setDeleting(true);
    try {
      await productsApi.remove(product.id);
      setFlash(
        `Producto "${product.upcDescription ?? product.upcCode}" eliminado.`,
      );
      router.push("/products");
    } catch (err) {
      setError(err);
      setDeleting(false);
      setConfirming(false);
    }
  }

  // HU-02 #3: un id inexistente muestra un mensaje claro.
  if (error instanceof ApiError && error.status === 404) {
    return <NotFoundCard id={id} />;
  }

  return (
    <section>
      <Link href="/products" className="back-link">
        <Icon name="back" />
        Volver al listado
      </Link>

      <ErrorAlert error={error} />

      {!product && !error && (
        <div className="card card-section">
          <span
            className="skeleton"
            style={{ width: "40%", height: "1.4rem" }}
          />
          <br />
          <span className="skeleton" style={{ width: "70%" }} />
        </div>
      )}

      {product && (
        <>
          <div className="page-header">
            <div>
              <h1>
                {product.upcDescription ?? (
                  <em className="muted">(sin descripción)</em>
                )}
              </h1>
              <p>
                UPC <span className="mono">{product.upcCode}</span> · Id{" "}
                {product.id}
              </p>
            </div>
            {isAdmin && (
              <div className={styles.actions}>
                <Link
                  href={`/products/${product.id}/edit`}
                  className="btn btn-secondary"
                >
                  <Icon name="edit" />
                  Editar
                </Link>
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => setConfirming(true)}
                >
                  <Icon name="trash" />
                  Eliminar
                </button>
              </div>
            )}
          </div>

          <div className="card">
            <div className="card-section">
              <h2 className="card-title">Producto</h2>
              <dl className={styles.grid}>
                <div>
                  <dt>UpcCode</dt>
                  <dd className="mono">{product.upcCode}</dd>
                </div>
                <div>
                  <dt>UpcDescription</dt>
                  <dd>{product.upcDescription ?? "—"}</dd>
                </div>
              </dl>
            </div>
            <div className="card-section">
              <h2 className="card-title">Clasificación</h2>
              <dl className={styles.grid}>
                <div>
                  <dt>Categoría</dt>
                  <dd>
                    <span className="badge badge-primary">
                      {product.categoryCode}
                    </span>
                  </dd>
                </div>
                <div>
                  <dt>SubCategoría</dt>
                  <dd>
                    <span className="badge badge-accent">
                      {product.subCategoryCode}
                    </span>
                  </dd>
                </div>
              </dl>
            </div>
            <div className="card-section">
              <h2 className="card-title">Auditoría</h2>
              <dl className={styles.grid}>
                <div>
                  <dt>Fecha de alta</dt>
                  <dd>{formatUtc(product.dateAdded)}</dd>
                </div>
                <div>
                  <dt>Agregado por</dt>
                  <dd>{product.addedBy ?? "—"}</dd>
                </div>
                <div>
                  <dt>Fecha de modificación</dt>
                  <dd>{formatUtc(product.updatedDate)}</dd>
                </div>
                <div>
                  <dt>Modificado por</dt>
                  <dd>{product.modifiedBy ?? "—"}</dd>
                </div>
              </dl>
            </div>
          </div>

          <ConfirmDialog
            open={confirming}
            title="¿Eliminar producto?"
            busy={deleting}
            onConfirm={confirmDelete}
            onCancel={() => setConfirming(false)}
          >
            Se eliminará{" "}
            <strong>{product.upcDescription ?? "(sin descripción)"}</strong>{" "}
            (UPC <span className="mono">{product.upcCode}</span>). Esta acción
            no se puede deshacer.
          </ConfirmDialog>
        </>
      )}
    </section>
  );
}
