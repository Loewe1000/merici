// QR-Codes als SVG ohne externe Dienste (qrcode-generator), z. B. für die Anmeldekarten (LoginCodes.tsx).
// Ohne DOM: läuft auch in den Node-Tests (server/tests/login-qr.test.ts).
import qrcode from "qrcode-generator";

/** Ruhezone um den Code in Modulen (die Norm verlangt 4) */
export const QR_QUIET = 4;

export interface QrShape {
  /** Kantenlänge in Modulen samt Ruhezone */
  size: number;
  /** Pfad der dunklen Module (Koordinaten in Modulen, Ruhezone schon eingerechnet) */
  path: string;
  /** dunkle Module ohne Ruhezone: modules[zeile][spalte] */
  modules: boolean[][];
}

/** Module des QR-Codes für text (Fehlerkorrektur M, kleinste passende Version) */
export function qrShape(text: string, quiet = QR_QUIET): QrShape {
  const qr = qrcode(0, "M");
  qr.addData(text, "Byte");
  qr.make();
  const n = qr.getModuleCount();
  const modules: boolean[][] = [];
  let path = "";
  for (let row = 0; row < n; row++) {
    const line: boolean[] = [];
    for (let col = 0; col < n; col++) {
      const dark = qr.isDark(row, col);
      line.push(dark);
      if (dark) path += `M${col + quiet} ${row + quiet}h1v1h-1z`;
    }
    modules.push(line);
  }
  return { size: n + 2 * quiet, path, modules };
}

/** Vollständiges SVG (weißer Grund mit Ruhezone, schwarze Module) als Text */
export function qrSvg(text: string, quiet = QR_QUIET): string {
  const { size, path } = qrShape(text, quiet);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges">`
    + `<rect width="${size}" height="${size}" fill="#fff"/><path d="${path}" fill="#000"/></svg>`;
}

/** Adresse der App ohne Fragment und Query, z. B. „https://mathe.example.de/“: PUBLIC_URL des Servers (GET /api/config →
 *  publicUrl), sonst die Adresse im Browser (z. B. wenn die Lehrkraft über eine andere Adresse arbeitet als die Kinder,
 *  zählt die eingestellte) */
export function appBaseUrl(loc: { origin: string; pathname: string }, publicUrl?: string | null): string {
  const configured = publicUrl?.trim().replace(/[?#].*$/, "").replace(/\/+$/, "");
  if (configured && /^https?:\/\//i.test(configured)) return configured + "/";
  return loc.origin + loc.pathname;
}

/** Link für eine Anmeldekarte: Code im Fragment (#code=…), nie in der Query, damit er nicht in Server-Logs landet */
export function loginCodeUrl(base: string, code: string): string {
  const clean = base.replace(/[?#].*$/, "");
  return `${clean}#code=${encodeURIComponent(code)}`;
}

/** Link für eine Einladungskarte (kern/src/ui/AdminInvitations.tsx): wie loginCodeUrl, aber #einladung=… */
export function invitationUrl(base: string, code: string): string {
  return loginCodeUrl(base, code).replace(/#code=/, "#einladung=");
}
