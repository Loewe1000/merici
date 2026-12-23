import { useEffect, useRef } from "react";
import { salat, type NetzSetup, type NetzState } from "../../../course/universes/netz";

const Schloss = () => (
  <svg className="netz-schloss" viewBox="0 0 16 18" width="14" height="16" aria-label="verschlüsselt" role="img">
    <rect x="2" y="8" width="12" height="9" rx="2" />
    <path d="M4.5 8 V5.5 a3.5 3.5 0 0 1 7 0 V8" fill="none" />
  </svg>
);

/** Das Protokollbuch: alle Einträge auf Papier, der aktuelle ist markiert und bleibt im Blick. */
export default function NetzProtokoll({ setup, state }: { setup: NetzSetup; state: NetzState }) {
  const zeilen = setup.pakete ?? [];
  const dienst = new Map((setup.ziele ?? []).map((z) => [z.ip, z.name]));
  const tage = zeilen.some((p) => p.tag);
  const blatt = useRef<HTMLDivElement>(null);
  const dran = useRef<HTMLTableRowElement>(null);
  useEffect(() => {
    const [b, z] = [blatt.current, dran.current];
    if (!b) return undefined;
    // Nur das Blatt rollt, nie die ganze Seite, und immer um ganze Zeilen: Die oberste Zeile steht vollständig unter der Kopfzeile.
    const rolle = () => {
      const reihen = [...b.querySelectorAll<HTMLElement>("tbody tr")];
      const kopf = b.querySelector("thead")?.offsetHeight ?? 0;
      const hoch = Math.max(1, ...reihen.map((r) => r.offsetHeight));
      const platz = b.clientHeight - kopf;
      const ganze = Math.max(1, Math.floor((platz + 2) / hoch));
      b.style.setProperty("--netz-rest", `${Math.max(0, platz - ganze * hoch)}px`);
      const i = state.pos >= reihen.length ? reihen.length - ganze : z ? Math.min(state.pos - (ganze > 2 ? 1 : 0), reihen.length - ganze) : 0;
      const oben = reihen[Math.max(0, i)];
      b.scrollTop = oben && reihen.length > ganze ? oben.offsetTop - kopf : 0;
      blende();
    };
    const blende = () => { b.dataset.mehr = String(b.scrollHeight - b.scrollTop - b.clientHeight > (parseFloat(b.style.getPropertyValue("--netz-rest")) || 0) + 4); };
    const beobachter = new ResizeObserver(rolle);
    beobachter.observe(b);
    b.addEventListener("scroll", blende, { passive: true });
    rolle();
    return () => { beobachter.disconnect(); b.removeEventListener("scroll", blende); };
  }, [state.pos]);
  return (
    <section className={`netz-karte netz-buch w-karte ist-breit${setup.inhaltSpalte ? " ist-mitschnitt" : ""}`}>
      <h3>{setup.inhaltSpalte ? "Mitschnitt im WLAN" : "Verbindungsprotokoll"}{setup.inhaltSpalte ? null : <small>Der Inhalt der Pakete wird nicht gespeichert.</small>}</h3>
      <div className="netz-blatt" ref={blatt} tabIndex={0} role="group" aria-label={setup.inhaltSpalte ? "Einträge des Mitschnitts" : "Einträge des Protokolls"}>
        <table className="netz-tabelle">
          <thead>
            <tr>
              <th>Nr.</th>
              {tage ? <th>Tag</th> : null}
              <th>Uhrzeit</th>
              <th>Absender</th>
              <th>Ziel</th>
              {setup.inhaltSpalte ? <th>Inhalt</th> : null}
            </tr>
          </thead>
          <tbody>
            {zeilen.map((p, i) => (
              <tr key={i} ref={i === state.pos ? dran : undefined} className={i < state.pos ? "ist-vorbei" : i === state.pos ? "ist-dran" : ""} aria-current={i === state.pos ? "step" : undefined}>
                <td>{i + 1}</td>
                {tage ? <td>{p.tag}</td> : null}
                <td className="ist-fest">{p.zeit}</td>
                <td className="ist-fest">{p.absender}</td>
                <td>
                  <span className="ist-fest">{p.ziel}</span>
                  {dienst.has(p.ziel) ? <span className="netz-dienst">{dienst.get(p.ziel)}</span> : null}
                </td>
                {setup.inhaltSpalte ? (
                  <td className={`netz-inhalt ${p.verschluesselt ? "ist-zu" : "ist-offen"}`}>
                    {p.verschluesselt ? <><Schloss /> <code>{salat(p.inhalt ?? "")}</code></> : <code>{p.inhalt}</code>}
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
