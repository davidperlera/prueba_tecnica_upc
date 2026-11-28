"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { ErrorAlert } from "@/components/ErrorAlert";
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
  const [notice, setNotice] = useState<string | null>(peekFlash);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  // Confirmación de la pantalla anterior (crear / editar / eliminar desde el detalle):
  // se muestra una sola vez.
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

  // HU-02 #8: confirmación y, al confirmar, desaparece del listado.
  async function handleDelete(p: Product) {
    const label = p.upcDescription ?? "(sin descripción)";
    if (!window.confirm(`¿Eliminar el producto "${label}" (UPC ${p.upcCode})?`)) return;
    setError(null);
    setNotice(null);
    setDeletingId(p.id);
    try {
      await productsApi.remove(p.id);
      setProducts((list) => list?.filter((x) => x.id !== p.id) ?? null);
      setNotice(`Producto "${label}" eliminado.`);
    } catch (err) {
      setError(err);
    } finally {
      setDeletingId(null);
    }
  }

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!products || !q) return products ?? [];
    return products.filter((p) =>
      [p.upcCode, p.upcDescription ?? "", p.categoryCode, p.subCategoryCode]
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  }, [products, query]);

  return (
    <section>
      <div className={styles.toolbar}>
        <h1>Productos</h1>
        {isAdmin && (
          <Link href="/products/new" className="btn btn-primary">
            + Nuevo producto
          </Link>
        )}
      </div>

      {notice && (
        <p className="alert alert-success" role="status">
          {notice}
        </p>
      )}
      <ErrorAlert error={error} />

      {products === null && !error && <p className="muted">Cargando productos…</p>}

      {products && (
        <>
          <div className={styles.filters}>
            <input
              type="search"
              className={styles.search}
              placeholder="Buscar por UPC, descripción, categoría o subcategoría"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <span className="muted">
              {visible.length} de {products.length} productos
            </span>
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
                  <th aria-label="Acciones" />
                </tr>
              </thead>
              <tbody>
                {visible.map((p) => (
                  <tr key={p.id}>
                    <td>{p.upcDescription ?? <span className="muted">(sin descripción)</span>}</td>
                    <td className={styles.mono}>{p.upcCode}</td>
                    <td>{p.categoryCode}</td>
                    <td>{p.subCategoryCode}</td>
                    <td className={styles.nowrap}>{formatUtc(p.dateAdded)}</td>
                    <td className={styles.nowrap}>{formatUtc(p.updatedDate)}</td>
                    <td className={styles.actions}>
                      <Link href={`/products/${p.id}`}>Ver</Link>
                      {isAdmin && (
                        <>
                          <Link href={`/products/${p.id}/edit`}>Editar</Link>
                          <button
                            type="button"
                            className={styles.linkButton}
                            onClick={() => handleDelete(p)}
                            disabled={deletingId === p.id}
                          >
                            {deletingId === p.id ? "Eliminando…" : "Eliminar"}
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
                {visible.length === 0 && (
                  <tr>
                    <td colSpan={7} className={styles.empty}>
                      No hay productos que coincidan con la búsqueda.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
