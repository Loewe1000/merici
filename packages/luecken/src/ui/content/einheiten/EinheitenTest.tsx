// TEST (nur Entwicklungsmodus, wird nachgeladen): zeigt die gewählte Variante und eine kleine Umschaltleiste am rechten Rand.
import { useEffect, useId, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { VARIANTEN } from "./varianten";
import type { EinheitenArt, EinheitVarianteProps } from "./typen";
import { ARTEN, setzeEinheitenWahl } from "./wahl";
import "./schalter.css";

// mehrere Felder auf einer Seite: nur das erste zeigt die Leiste
const felder: string[] = [];
const horcher = new Set<() => void>();
const abo = (f: () => void) => { horcher.add(f); return () => { horcher.delete(f); }; };

function Schalter({ art }: { art: EinheitenArt }) {
  const id = useId();
  const erstes = useSyncExternalStore(abo, () => felder[0]);
  // auf schmalen Schirmen zuerst eingeklappt, sonst verdeckt die Leiste die Aufgabe
  const [zu, setZu] = useState(() => window.innerWidth < 1100);
  useEffect(() => {
    felder.push(id);
    horcher.forEach((f) => f());
    return () => { felder.splice(felder.indexOf(id), 1); horcher.forEach((f) => f()); };
  }, [id]);
  // die Vergleichsseite hat eigene Reiter
  if (erstes !== id || location.hash.startsWith("#/dev/einheiten")) return null;
  return createPortal(
    <div className="eh-schalter" role="group" aria-label="Test: Einheiten-Eingabe">
      <button type="button" className="eh-schalter-titel" aria-expanded={!zu} onClick={() => setZu(!zu)}>Test{zu ? `: ${art}` : ""}</button>
      {!zu && ARTEN.map((a) => <button key={a} type="button" className={a === art ? "an" : ""} aria-pressed={a === art} title={a === "heute" ? "Stand heute" : VARIANTEN[a].name} onClick={() => setzeEinheitenWahl(a)}>{a}</button>)}
    </div>,
    document.body,
  );
}

export default function EinheitenTest({ art, ...props }: EinheitVarianteProps & { art: EinheitenArt }) {
  const variante = art === "heute" ? null : VARIANTEN[art];
  return (
    <>
      <Schalter art={art} />
      {variante && <variante.View {...props} />}
    </>
  );
}
