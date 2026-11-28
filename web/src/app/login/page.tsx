"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "@/components/AuthProvider";
import { ApiError } from "@/lib/api";
import styles from "./login.module.css";

export default function LoginPage() {
  const { user, login } = useAuth();
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Con sesión activa no tiene sentido mostrar el login.
  useEffect(() => {
    if (user) router.replace("/products");
  }, [user, router]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    if (!username.trim() || !password) {
      setError("Ingresa usuario y contraseña");
      return;
    }
    setSubmitting(true);
    try {
      await login(username.trim(), password);
      router.replace("/products");
    } catch (err) {
      // HU-03 #2: se muestra el mensaje de la API ("El usuario no existe" / "Contraseña incorrecta").
      setError(err instanceof ApiError ? err.message : "No se pudo iniciar sesión");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className={styles.wrapper}>
      <form className={styles.card} onSubmit={handleSubmit} noValidate>
        <h1 className={styles.title}>Catálogo de Productos UPC</h1>
        <p className={styles.subtitle}>Inicia sesión para continuar</p>

        <label className="field">
          <span>Usuario</span>
          <input
            type="email"
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="admin@prueba.local"
            autoFocus
          />
        </label>

        <label className="field">
          <span>Contraseña</span>
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>

        {error && (
          <p className="alert alert-error" role="alert">
            {error}
          </p>
        )}

        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? "Ingresando…" : "Iniciar sesión"}
        </button>
      </form>
    </main>
  );
}
