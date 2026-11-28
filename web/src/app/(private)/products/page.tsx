"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { ErrorAlert } from "@/components/ErrorAlert";
import { Icon } from "@/components/Icon";
import { clearFlash, peekFlash } from "@/lib/flash";
import { formatUtc } from "@/lib/format";
import { productsApi } from "@/lib/products";
import type { Product } from "@/lib/types";
import styles from "./products.module.css";

/**
 * HU-02 #1 / HU-04 #1: listado de todos los productos del catálogo.
 * HU-04 #3: el manager no ve las opciones de crear, editar ni eliminar.
 */
export default function ProductsPage() {
  const { isAdmin } = useAuth();
  const [products, setProducts] = useState<Product[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [notice, setNotice] = useState<string | null>(peekFlash);
  const [toDelete, setToDelete] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Confirmación de la pantalla anterior (crear / editar / eliminar): se muestra una sola vez.
  useEffect(() => clearFlash(), []);

  useEffect(() => {
    let active = true;
    productsApi
      .list()
      .then((data) => active && setProducts(data))
      .catch((err: unknown) => active && setError(err));
    return () => {
      active = false;
    };
  }, []);

  // HU-02 #8: se pide confirmación y, al confirmar, desaparece del listado.
  async function confirmDelete() {
    if (!toDelete) return;
    const p = toDelete;
    setError(null);
    setNotice(null);
    setDeleting(true);
    try {
      await productsApi.remove(p.id);
      setProducts((list) => list?.filter((x) => x.id !== p.id) ?? null);
      setNotice(`Producto "${p.upcDescription ?? p.upcCode}" eliminado.`);
    } catch (err) {
      setError(err);
    } finally {
      setDeleting(false);
      setToDelete(null);
    }
  }

  const categories = useMemo(
    () => [...new Set((products ?? []).map((p) => p.categoryCode))].sort(),
    [products],
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (products ?? []).filter(
      (p) =>
        (!category || p.categoryCode === category) &&
        (!q ||
          [p.upcCode, p.upcDescription ?? "", p.categoryCode, p.subCategoryCode]
            .join(" ")
            .toLowerCase()
            .includes(q)),
    );
  }, [products, query, category]);

  return (
    <section>
      <div className="page-header">
        <div>
          <h1>Productos</h1>
          <p>
            {products
              ? `${products.length} productos en el catálogo`
              : "Catálogo de productos identificados por código UPC"}
          </p>
        </div>
        {isAdmin && (
          <Link href="/products/new" className="btn btn-primary">
            <Icon name="plus" />
            Nuevo producto
          </Link>
        )}
      </div>

      {notice && (
        <div className="alert alert-success" role="status">
          <span>{notice}</span>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setNotice(null)}
            aria-label="Cerrar mensaje"
          >
            <Icon name="close" />
          </button>
        </div>
      )}
      <ErrorAlert error={error} />

      <div className={`card ${styles.tableCard}`}>
        <div className={styles.toolbar}>
          <div className={styles.searchBox}>
            <Icon name="search" />
            <input
              type="search"
              placeholder="Buscar por UPC, descripción o subcategoría…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Buscar productos"
            />
          </div>
          <select
            className={`input ${styles.categoryFilter}`}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Filtrar por categoría"
          >
            <option value="">Todas las categorías</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          {products && (
            <span className={styles.count}>
              {visible.length === products.length
                ? `${products.length} resultados`
                : `${visible.length} de ${products.length}`}
            </span>
          )}
        </div>

        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>UpcDescription</th>
                <th>UpcCode</th>
                <th>Categoría</th>
                <th>SubCategoría</th>
                <th>Fecha de alta</th>
                <th>Fecha de modificación</th>
                <th className={styles.actionsHead}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {products === null &&
                !error &&
                Array.from({ length: 6 }, (_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 7 }, (_, j) => (
                      <td key={j}>
                        <span className="skeleton" />
                      </td>
                    ))}
                  </tr>
                ))}

              {visible.map((p) => (
                <tr key={p.id}>
                  <td className={styles.description}>
                    <Link href={`/products/${p.id}`}>
                      {p.upcDescription ?? (
                        <em className="muted">(sin descripción)</em>
                      )}
                    </Link>
                  </td>
                  <td className="mono">{p.upcCode}</td>
                  <td>
                    <span className="badge badge-primary">
                      {p.categoryCode}
                    </span>
                  </td>
                  <td>
                    <span className="badge badge-accent">
                      {p.subCategoryCode}
                    </span>
                  </td>
                  <td className={styles.date}>{formatUtc(p.dateAdded)}</td>
                  <td className={styles.date}>{formatUtc(p.updatedDate)}</td>
                  <td className={styles.actions}>
                    <Link
                      href={`/products/${p.id}`}
                      className="btn btn-ghost btn-sm"
                      title="Ver detalle"
                    >
                      <Icon name="eye" />
                      Ver
                    </Link>
                    {isAdmin && (
                      <>
                        <Link
                          href={`/products/${p.id}/edit`}
                          className="btn btn-ghost btn-sm"
                          title="Editar"
                        >
                          <Icon name="edit" />
                          Editar
                        </Link>
                        <button
                          type="button"
                          className="btn btn-danger-ghost btn-sm"
                          onClick={() => setToDelete(p)}
                          title="Eliminar"
                        >
                          <Icon name="trash" />
                          Eliminar
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}

              {products && visible.length === 0 && (
                <tr>
                  <td colSpan={7} className={styles.empty}>
                    {products.length === 0
                      ? "El catálogo está vacío. Ejecuta la carga inicial (POST /load)."
                      : "Ningún producto coincide con la búsqueda."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        open={toDelete !== null}
        title="¿Eliminar producto?"
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      >
        Se eliminará{" "}
        <strong>{toDelete?.upcDescription ?? "(sin descripción)"}</strong> (UPC{" "}
        <span className="mono">{toDelete?.upcCode}</span>). Esta acción no se
        puede deshacer.
      </ConfirmDialog>
    </section>
  );
}
