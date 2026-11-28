"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "./AuthProvider";
import styles from "./AppHeader.module.css";

export function AppHeader() {
  const { user, logout } = useAuth();
  const router = useRouter();

  function handleLogout() {
    logout();
    router.replace("/login");
  }

  return (
    <header className={styles.header}>
      <Link href="/products" className={styles.brand}>
        Catálogo UPC
      </Link>
      {user && (
        <div className={styles.session}>
          <span className={styles.user}>
            {user.username}
            <span className={styles.role} data-role={user.role}>
              {user.role}
            </span>
          </span>
          <button type="button" className="btn btn-secondary" onClick={handleLogout}>
            Cerrar sesión
          </button>
        </div>
      )}
    </header>
  );
}
