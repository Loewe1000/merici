import { useEffect, useState } from "react";

/** Sind wir online? (navigator.onLine, folgt online/offline-Ereignissen) */
export function useOnline(): boolean {
  const [online, setOnline] = useState(() => (typeof navigator === "undefined" ? true : navigator.onLine));
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", off); };
  }, []);
  return online;
}

/** Wort für die Speicher-Pille in der Kopfzeile. */
export function statusLabel(status: string, pending: number): string {
  if (status === "Wartet auf Verbindung" && pending > 1) return `Wartet auf Verbindung (${pending})`;
  return status;
}
