"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "./AuthProvider";
import { Icon } from "./Icon";
import styles from "./AppHeader.module.css";

export function AppHeader() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  // HU-03 #6: al cerrar sesión el token se descarta y se vuelve al login.
  function handleLogout() {
    logout();
    router.replace("/login");
  }

  const initials = (user?.username ?? "?").slice(0, 2).toUpperCase();

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <div className={styles.left}>
          <Link href="/products" className={styles.brand}>
            <span className={styles.logo}>
              <Icon name="box" size={18} />
            </span>
            <span>
              Catálogo <strong>UPC</strong>
            </span>
          </Link>
          <nav className={styles.nav}>
            <Link
              href="/products"
              className={
                pathname.startsWith("/products") ? styles.active : undefined
              }
            >
              Productos
            </Link>
          </nav>
        </div>

        {user && (
          <div className={styles.session}>
            <div className={styles.user}>
              <span className={styles.avatar} aria-hidden="true">
                {initials}
              </span>
              <span className={styles.userText}>
                <span className={styles.username}>{user.username}</span>
                <span className={styles.role} data-role={user.role}>
                  {user.role === "admin"
                    ? "Administrador"
                    : "Manager · solo consulta"}
                </span>
              </span>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={handleLogout}
            >
              <Icon name="logout" />
              <span className={styles.logoutText}>Cerrar sesión</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
