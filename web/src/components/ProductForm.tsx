"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { ApiError } from "@/lib/api";
import { setFlash } from "@/lib/flash";
import { formatUtc, nowIsoUtc } from "@/lib/format";
import { categoriesApi, productsApi } from "@/lib/products";
import type { Category, Product, ProductInput, SubCategory } from "@/lib/types";
import { useAuth } from "./AuthProvider";
import { ErrorAlert } from "./ErrorAlert";
import styles from "./ProductForm.module.css";

type Field = "upcCode" | "upcDescription" | "categoryCode" | "subCategoryCode";
type FieldErrors = Partial<Record<Field, string>>;

interface Values {
  upcCode: string;
  upcDescription: string;
  categoryCode: string;
  subCategoryCode: string;
}

interface Audit {
  dateAdded: string;
  addedBy: string;
  updatedDate: string;
  modifiedBy: string;
}

const UPC_RE = /^\d{12}$/;

/** Validación del Front (HU-02 #4). La API valida lo mismo y responde 400. */
function validate(values: Values): FieldErrors {
  const errors: FieldErrors = {};
  const upc = values.upcCode.trim();
  if (!upc) errors.upcCode = "upcCode es obligatorio";
  else if (!UPC_RE.test(upc))
    errors.upcCode = "upcCode debe tener exactamente 12 dígitos";
  if (!values.categoryCode) errors.categoryCode = "categoryCode es obligatorio";
  if (!values.subCategoryCode)
    errors.subCategoryCode = "subCategoryCode es obligatorio";
  return errors;
}

/** Errores 400 de la API → mensaje por campo (detail.fields del filtro global). */
function fieldErrorsFromApi(err: ApiError): FieldErrors {
  const detail = (
    err.body as { detail?: { fields?: { field: string; errors: string[] }[] } }
  )?.detail;
  const errors: FieldErrors = {};
  for (const f of detail?.fields ?? []) {
    if (
      ["upcCode", "upcDescription", "categoryCode", "subCategoryCode"].includes(
        f.field,
      )
    ) {
      errors[f.field as Field] = f.errors[0];
    }
  }
  return errors;
}

interface Props {
  mode: "create" | "edit";
  product?: Product;
}

/** Formulario compartido de crear / editar producto (HU-02 #4–#7, HU-E3). */
export function ProductForm({ mode, product }: Props) {
  const router = useRouter();
  const { user } = useAuth();
  const username = user?.username ?? "";

  const [values, setValues] = useState<Values>({
    upcCode: product?.upcCode ?? "",
    upcDescription: product?.upcDescription ?? "",
    categoryCode: product?.categoryCode ?? "",
    subCategoryCode: product?.subCategoryCode ?? "",
  });

  // HU-02 #7: la auditoría se muestra en pantalla y se envía tal como se ve.
  const [audit] = useState<Audit>(() => {
    const now = nowIsoUtc();
    return mode === "create"
      ? {
          dateAdded: now,
          addedBy: username,
          updatedDate: now,
          modifiedBy: username,
        }
      : {
          dateAdded: product?.dateAdded ?? "",
          addedBy: product?.addedBy ?? "",
          updatedDate: now,
          modifiedBy: username,
        };
  });

  const [categories, setCategories] = useState<Category[]>([]);
  // Subcategorías cargadas y la categoría a la que pertenecen (la lista visible se deriva).
  const [subs, setSubs] = useState<{
    categoryCode: string;
    items: SubCategory[];
  } | null>(null);
  const subCategories =
    subs && subs.categoryCode === values.categoryCode ? subs.items : [];
  const loadingSubs =
    !!values.categoryCode && subs?.categoryCode !== values.categoryCode;
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<unknown>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    categoriesApi.list().then(setCategories).catch(setError);
  }, []);

  // HU-E3: las subcategorías dependen de la categoría elegida.
  useEffect(() => {
    const categoryCode = values.categoryCode;
    if (!categoryCode) return;
    let active = true;
    categoriesApi
      .subCategories(categoryCode)
      .then((items) => active && setSubs({ categoryCode, items }))
      .catch((err: unknown) => active && setError(err));
    return () => {
      active = false;
    };
  }, [values.categoryCode]);

  function update<K extends keyof Values>(key: K, value: Values[K]) {
    setValues((v) => ({ ...v, [key]: value }));
    setFieldErrors((e) => ({ ...e, [key]: undefined }));
  }

  function changeCategory(categoryCode: string) {
    // Al cambiar la categoría se limpia la subcategoría anterior (HU-E3).
    setValues((v) => ({ ...v, categoryCode, subCategoryCode: "" }));
    setFieldErrors((e) => ({
      ...e,
      categoryCode: undefined,
      subCategoryCode: undefined,
    }));
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const errors = validate(values);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const upcCode = values.upcCode.trim();
    setSubmitting(true);
    try {
      // HU-02 #5: el Front revisa el listado completo antes de enviar. La API valida igual (409).
      const all = await productsApi.list();
      const duplicate = all.find(
        (p) => p.upcCode === upcCode && p.id !== product?.id,
      );
      if (duplicate) {
        setFieldErrors({
          upcCode: `El UPC ya existe en el catálogo (producto ${duplicate.id}: ${duplicate.upcDescription ?? "sin descripción"})`,
        });
        return;
      }

      const input: ProductInput = {
        upcCode,
        upcDescription: values.upcDescription.trim() || null,
        categoryCode: values.categoryCode,
        subCategoryCode: values.subCategoryCode,
        ...audit,
      };
      const saved =
        mode === "create"
          ? await productsApi.create(input)
          : await productsApi.update(product!.id, input);

      setFlash(
        `Producto ${mode === "create" ? "creado" : "actualizado"} correctamente (UPC ${saved.upcCode}).`,
      );
      router.push("/products");
    } catch (err) {
      if (err instanceof ApiError && err.status === 400) {
        const fromApi = fieldErrorsFromApi(err);
        if (Object.keys(fromApi).length > 0) setFieldErrors(fromApi);
        else setError(err);
      } else if (err instanceof ApiError && err.status === 409) {
        setFieldErrors({ upcCode: err.message });
      } else {
        setError(err);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <ErrorAlert error={error} />

      <div className="card">
        <div className="card-section">
          <h2 className="card-title">Datos del producto</h2>
          <div className={styles.grid}>
            <label className="field">
              <span>
                UpcCode<span className="required">*</span>
              </span>
              <input
                className="mono"
                inputMode="numeric"
                maxLength={12}
                value={values.upcCode}
                onChange={(e) => update("upcCode", e.target.value)}
                placeholder="000000000000"
                aria-invalid={!!fieldErrors.upcCode}
              />
              {fieldErrors.upcCode ? (
                <span className="field-error">{fieldErrors.upcCode}</span>
              ) : (
                <span className="hint">
                  Exactamente 12 dígitos, único en el catálogo
                </span>
              )}
            </label>

            <label className="field">
              <span>UpcDescription</span>
              <input
                value={values.upcDescription}
                onChange={(e) => update("upcDescription", e.target.value)}
                maxLength={500}
                placeholder="Nombre del producto"
              />
              {fieldErrors.upcDescription && (
                <span className="field-error">
                  {fieldErrors.upcDescription}
                </span>
              )}
            </label>
          </div>
        </div>

        <div className="card-section">
          <h2 className="card-title">Clasificación</h2>
          <div className={styles.grid}>
            <label className="field">
              <span>
                Categoría<span className="required">*</span>
              </span>
              <select
                value={values.categoryCode}
                onChange={(e) => changeCategory(e.target.value)}
                aria-invalid={!!fieldErrors.categoryCode}
              >
                <option value="">Selecciona una categoría</option>
                {categories.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code}
                  </option>
                ))}
              </select>
              {fieldErrors.categoryCode && (
                <span className="field-error">{fieldErrors.categoryCode}</span>
              )}
            </label>

            <label className="field">
              <span>
                SubCategoría<span className="required">*</span>
              </span>
              <select
                value={values.subCategoryCode}
                onChange={(e) => update("subCategoryCode", e.target.value)}
                disabled={!values.categoryCode || loadingSubs}
                aria-invalid={!!fieldErrors.subCategoryCode}
              >
                <option value="">
                  {!values.categoryCode
                    ? "Primero elige una categoría"
                    : loadingSubs
                      ? "Cargando…"
                      : "Selecciona una subcategoría"}
                </option>
                {subCategories.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.code}
                  </option>
                ))}
              </select>
              {fieldErrors.subCategoryCode ? (
                <span className="field-error">
                  {fieldErrors.subCategoryCode}
                </span>
              ) : (
                <span className="hint">
                  Solo las subcategorías de la categoría elegida
                </span>
              )}
            </label>
          </div>
        </div>

        {/* La auditoría solo se muestra al crear; al editar se envía igual (alta conservada,
            modificación = ahora + usuario de la sesión) pero no se muestra. */}
        {mode === "create" && (
          <div className="card-section">
            <h2 className="card-title">Auditoría</h2>
            <p className={styles.auditNote}>
              Estos valores se envían a la API tal como se muestran (UTC).
            </p>
            <div className={styles.grid}>
              <label className="field">
                <span>DateAdded</span>
                <input
                  value={audit.dateAdded ? formatUtc(audit.dateAdded) : "—"}
                  readOnly
                />
              </label>
              <label className="field">
                <span>AddedBy</span>
                <input value={audit.addedBy || "—"} readOnly />
              </label>
              <label className="field">
                <span>UpdatedDate</span>
                <input value={formatUtc(audit.updatedDate)} readOnly />
              </label>
              <label className="field">
                <span>ModifiedBy</span>
                <input value={audit.modifiedBy} readOnly />
              </label>
            </div>
          </div>
        )}

        <div className={`card-section ${styles.buttons}`}>
          <Link
            href={product ? `/products/${product.id}` : "/products"}
            className="btn btn-secondary"
          >
            Cancelar
          </Link>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting}
          >
            {submitting
              ? "Guardando…"
              : mode === "create"
                ? "Crear producto"
                : "Guardar cambios"}
          </button>
        </div>
      </div>
    </form>
  );
}
