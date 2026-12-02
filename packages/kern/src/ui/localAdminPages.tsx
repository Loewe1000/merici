// Eigene Adressen (Pfad statt #/…) für Einrichtung und lokalen Admin-Zugang. main.tsx jeder App fragt vor dem Start
// der App: localAdminPage(location.pathname) liefert die Seite oder null (dann läuft die App wie immer).
import type { ReactNode } from "react";
import { SetupPage } from "./Setup";
import { AdminLoginPage } from "./AdminLogin";

export const SETUP_PATH = "/einrichtung";
export const ADMIN_LOGIN_PATH = "/verwaltung/anmelden";

export function localAdminPage(pathname: string): ReactNode | null {
  const path = pathname.replace(/\/+$/, "");
  if (path === SETUP_PATH) return <SetupPage />;
  if (path === ADMIN_LOGIN_PATH) return <AdminLoginPage />;
  return null;
}
