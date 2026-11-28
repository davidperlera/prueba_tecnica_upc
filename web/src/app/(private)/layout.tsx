import { AppHeader } from "@/components/AppHeader";
import { RequireAuth } from "@/components/RequireAuth";

/** Rutas que requieren sesión: header con logout + protección del lado cliente. */
export default function PrivateLayout({ children }: LayoutProps<"/">) {
  return (
    <RequireAuth>
      <AppHeader />
      <main className="container">{children}</main>
    </RequireAuth>
  );
}
