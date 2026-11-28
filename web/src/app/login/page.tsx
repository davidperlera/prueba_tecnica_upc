"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Icon } from "@/components/Icon";
import { ApiError } from "@/lib/api";
import styles from "./login.module.css";

// Usuarios de prueba publicados en el enunciado (HU-03, notas para el equipo técnico).
const DEMO_USERS = [
  {
    label: "Admin",
    detail: "CRUD completo",
    username: "admin@prueba.local",
    password: "Admin123!",
  },
  {
    label: "Manager",
    detail: "Solo consulta",
    username: "manager@prueba.local",
    password: "Manager123!",
  },
];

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
      setError(
        err instanceof ApiError ? err.message : "No se pudo iniciar sesión",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className={styles.wrapper}>
      <div className={styles.panel}>
        <div className={styles.brand}>
          <span className={styles.logo}>
            <Icon name="box" size={22} />
          </span>
          <div>
            <h1 className={styles.title}>Catálogo de Productos UPC</h1>
            <p className={styles.subtitle}>Inicia sesión para continuar</p>
          </div>
        </div>

        <form
          className={`card ${styles.card}`}
          onSubmit={handleSubmit}
          noValidate
        >
          <label className="field">
            <span>Usuario</span>
            <input
              type="email"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="usuario@prueba.local"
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
              placeholder="••••••••"
            />
          </label>

          {error && (
            <p className={`alert alert-error ${styles.error}`} role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            className={`btn btn-primary ${styles.submit}`}
            disabled={submitting}
          >
            {submitting ? "Ingresando…" : "Iniciar sesión"}
          </button>
        </form>

        <div className={styles.demo}>
          <span className={styles.demoTitle}>Usuarios de prueba</span>
          <div className={styles.demoList}>
            {DEMO_USERS.map((u) => (
              <button
                key={u.username}
                type="button"
                className={styles.demoUser}
                onClick={() => {
                  setUsername(u.username);
                  setPassword(u.password);
                  setError(null);
                }}
              >
                <strong>{u.label}</strong>
                <span>{u.username}</span>
                <span className={styles.demoDetail}>{u.detail}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
