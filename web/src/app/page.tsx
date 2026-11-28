"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "@/components/AuthProvider";

/** Raíz: con sesión → catálogo; sin sesión → login. */
export default function Home() {
  const { ready, user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (ready) router.replace(user ? "/products" : "/login");
  }, [ready, user, router]);

  return <p className="page-loading">Cargando…</p>;
}
