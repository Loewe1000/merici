// Zu zweit an zwei Geräten: einem offenen Spiel beitreten (Liste der Klasse oder Code) und auf das Gegenüber warten.
import { useEffect, useState } from "react";
import { SPIELE } from "../../spiele";
import { spieleApi, type OffenerRaum, type RaumSicht } from "./spiele-api";
import "./spiele.css";

/** Offene Spiele der Klasse und Eingabe des Codes */
export function Beitreten({ spiel, onRaum }: { spiel: string; onRaum: (r: RaumSicht) => void }) {
  const [offen, setOffen] = useState<OffenerRaum[]>([]);
  const [code, setCode] = useState("");
  const [fehler, setFehler] = useState<string | null>(null);
  useEffect(() => {
    let aus = false;
    const laden = () => spieleApi.offen(spiel).then((r) => { if (!aus) setOffen(r.raeume); }).catch(() => undefined);
    void laden();
    const t = setInterval(laden, 4000);
    return () => { aus = true; clearInterval(t); };
  }, [spiel]);
  const beitreten = async (ziel: { code?: string; id?: string }) => {
    setFehler(null);
    try { onRaum(await spieleApi.beitreten(ziel)); } catch (error) { setFehler((error as Error).message); }
  };
  const def = SPIELE[spiel];
  return (
    <>
      {offen.length > 0 && (
        <ul className="spiel-offen">
          {offen.map((r) => (
            <li key={r.id}>
              <span><strong>{r.gastgeber}</strong> · {def.varianten.find((v) => v.id === r.variante)?.titel}</span>
              <button type="button" className="button" onClick={() => void beitreten({ id: r.id })}>Mitspielen</button>
            </li>
          ))}
        </ul>
      )}
      <form className="spiel-code" onSubmit={(e) => { e.preventDefault(); void beitreten({ code }); }}>
        <label>Code <input inputMode="numeric" pattern="[0-9]*" maxLength={4} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} /></label>
        <button type="submit" className="button" disabled={code.length !== 4}>Beitreten</button>
      </form>
      {fehler && <p className="spiel-meldung" role="alert">{fehler}</p>}
    </>
  );
}

export function Warten({ raum, onLos, onAbbrechen }: { raum: RaumSicht; onLos: (r: RaumSicht) => void; onAbbrechen: () => void }) {
  useEffect(() => {
    let aus = false;
    const schleife = async () => {
      let v = raum.fassung;
      while (!aus) {
        try {
          const neu = await spieleApi.raum(raum.id, v);
          if (aus) return;
          v = neu.fassung;
          if (neu.gegner) { onLos(neu); return; }
        } catch { await new Promise((r) => setTimeout(r, 3000)); }
      }
    };
    void schleife();
    return () => { aus = true; };
  }, [raum.id]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <section className="spiel-bereich spiel-warten">
      <p><strong>Dein Spiel ist offen.</strong> Sag deinem Gegenüber diesen Code:</p>
      <p className="spiel-code-gross" aria-label={`Code ${raum.code.split("").join(" ")}`}>{raum.code}</p>
      <p className="spiel-ziel">Deine Klasse sieht das Spiel auch in ihrer Liste. Wir warten auf Mitspieler …</p>
      <button type="button" className="button" onClick={onAbbrechen}>Abbrechen</button>
    </section>
  );
}
