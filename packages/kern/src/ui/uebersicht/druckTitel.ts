// Dokumenttitel beim Drucken (daraus wird der Name der PDF-Datei): während des Druckens `titel`, danach wie vorher, auch bei Strg+P. Für die Blätter zum
// Elternsprechtag und Elternabend, deren Seitentitel sonst im Dateinamen stünde.
import { useEffect, useRef } from "react";

/** Liefert eine Funktion, die den Titel schon vor window.print() setzt; `danach` läuft nach jedem Drucken */
export function useDruckTitel(titel: string, danach?: () => void): () => void {
  const alterTitel = useRef<string | null>(null);
  const setze = () => { alterTitel.current ??= document.title; document.title = titel; };
  const setzeRef = useRef(setze);
  setzeRef.current = setze;
  const danachRef = useRef(danach);
  danachRef.current = danach;
  useEffect(() => {
    const vorher = () => setzeRef.current();
    const zurueck = () => { if (alterTitel.current !== null) document.title = alterTitel.current; alterTitel.current = null; };
    const nachher = () => { zurueck(); danachRef.current?.(); };
    window.addEventListener("beforeprint", vorher);
    window.addEventListener("afterprint", nachher);
    return () => { window.removeEventListener("beforeprint", vorher); window.removeEventListener("afterprint", nachher); zurueck(); };
  }, []);
  return setze;
}
