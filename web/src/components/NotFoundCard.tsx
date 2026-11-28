import Link from "next/link";
import { Icon } from "./Icon";

/** HU-02 #3: mensaje claro cuando el producto no existe (404 de la API). */
export function NotFoundCard({ id }: { id: string }) {
  return (
    <section
      className="card card-section"
      style={{ textAlign: "center", padding: "3rem 1.5rem" }}
    >
      <h1>El producto no existe</h1>
      <p className="muted">
        No se encontró ningún producto con id {id}. Puede que haya sido
        eliminado.
      </p>
      <Link href="/products" className="btn btn-secondary">
        <Icon name="back" />
        Volver al listado
      </Link>
    </section>
  );
}
