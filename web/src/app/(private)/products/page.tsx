"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ErrorAlert } from "@/components/ErrorAlert";
import { formatUtc } from "@/lib/format";
import { productsApi } from "@/lib/products";
import type { Product } from "@/lib/types";
import styles from "./products.module.css";

/** HU-02 #1 / HU-04 #1: listado de todos los productos del catálogo. */
export default function ProductsPage() {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [query, setQuery] = useState("");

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
      </div>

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
