// Brett für die „Dreiecks-Landnahme“ (Kl. 8, Kap. 2): Drei Gitterpunkte antippen, den Flächeninhalt eintippen, Land nehmen.
// Regeln und App-Gegner: ../landnahme.ts. Bedienung ohne Ziehen, Tippziele groß genug für das iPad.
import { useState } from "react";
import type { Partie } from "@schule/kern/src/ui/spiele/partie";
import { flaecheVon, regelverstoss, wertung, type LandSchritt, type LandStand, type LandZug, type Pt, type Tri } from "../landnahme";
import { tippen } from "@schule/kern/src/ui/spiele/tippen";
import { Knopfleiste, Tipp, leseZahl, zahl } from "./runden";
import "./landnahme.css";

const ABSTAND = 66;
const RAND = 34;
const gross = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Wie sich die Fläche rechnen lässt: Teile (ohne Ergebnis) und die volle Rechnung */
export function flaechenWeg(t: Tri): { teile: string; rechnung: string } {
  const f = flaecheVon(t);
  for (const waag of [true, false]) {
    for (let i = 0; i < 3; i++) {
      const a = t[i], b = t[(i + 1) % 3], c = t[(i + 2) % 3];
      const k = waag ? 1 : 0;
      if (a[k] === b[k]) {
        const g = Math.abs(a[1 - k] - b[1 - k]), h = Math.abs(c[k] - a[k]);
        return { teile: `Grundseite ${g}, Höhe ${h}`, rechnung: `${g} · ${h} : 2 = ${zahl(f)}` };
      }
    }
  }
  const xs = t.map((p) => p[0]), ys = t.map((p) => p[1]);
  const w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys);
  return { teile: `Das Dreieck liegt in einem Rechteck ${w} × ${h} (${w * h} Kästchen). Die Ecken, die außen übrig bleiben, ziehst du ab.`, rechnung: `Es bleiben ${zahl(f)} Kästchen.` };
}

export function LandnahmeBrett({ partie }: { partie: Partie<LandStand, LandZug> }) {
  const { stand, sitz, amZug, sieger, gegner } = partie;
  const n = stand.n;
  const breite = 2 * RAND + n * ABSTAND;
  const px = (x: number) => RAND + x * ABSTAND;
  const py = (y: number) => RAND + (n - y) * ABSTAND;
  const [wahl, setWahl] = useState<Pt[]>([]);
  const [eingabe, setEingabe] = useState("");
  const [meldung, setMeldung] = useState<string | null>(null);
  const [sendet, setSendet] = useState(false);
  const ichDran = amZug === sitz && sieger === null && !sendet;
  const andererSitz = sitz === 0 ? 1 : 0;
  const letzter: LandSchritt | undefined = stand.verlauf[stand.verlauf.length - 1];

  const gewaehlt = (x: number, y: number) => wahl.findIndex((p) => p[0] === x && p[1] === y);
  const tippe = (x: number, y: number) => {
    if (sieger !== null || sendet) return;
    if (amZug !== sitz) return;
    setMeldung(null);
    const i = gewaehlt(x, y);
    if (i >= 0) { setWahl(wahl.filter((_, k) => k !== i)); return; }
    setWahl(wahl.length >= 3 ? [[x, y]] : [...wahl, [x, y]]);
  };

  const preview: Tri | null = wahl.length === 3 ? (wahl as Tri) : null;
  const verstoss = preview ? regelverstoss(stand, preview) : null;

  const nehmen = async () => {
    if (!preview || !ichDran) return;
    if (verstoss) { setMeldung(verstoss); return; }
    const f = leseZahl(eingabe);
    if (f === null) { setMeldung("Tippe den Flächeninhalt als Zahl ein, zum Beispiel 7,5."); return; }
    setSendet(true);
    const fehler = await partie.zug({ punkte: wahl, flaeche: f });
    setSendet(false);
    setMeldung(fehler);
    if (!fehler) { setWahl([]); setEingabe(""); }
  };

  const verfallen = (z: LandSchritt | undefined) => !z || z.richtig ? ""
    : `${z.sitz === sitz ? "Dein Zug" : gegner === "die App" ? "Der Zug der App" : `Der Zug von ${gegner}`} verfällt, ${zahl(z.eingabe)} war ${z.eingabe > z.flaeche ? "zu groß" : "zu klein"}. `;
  // Die letzten beiden Züge: Der eigene verfallene Zug bleibt auch nach dem Zug des Gegners stehen
  const letzterText = stand.verlauf.slice(-2).map(verfallen).join("");
  const status: { art: string; text: string } = sieger !== null
    ? (sieger === sitz ? { art: "gut", text: `Gewonnen! Du hast ${zahl(wertung(stand, sitz))} zu ${zahl(wertung(stand, andererSitz))} Kästchen Land.` } : { art: "info", text: `${gross(gegner)} hat mit ${zahl(wertung(stand, andererSitz))} zu ${zahl(wertung(stand, sitz))} Kästchen gewonnen.` })
    : amZug !== sitz ? { art: "info", text: `${letzter?.sitz === sitz ? verfallen(letzter) : ""}${gross(gegner)} ist dran …` }
      : meldung ? { art: "falsch", text: meldung }
        : verstoss ? { art: "falsch", text: verstoss }
          : preview ? { art: "dran", text: "Tippe die Fläche des Dreiecks in Kästchen ein." }
            : { art: "dran", text: `${letzterText}Du bist dran. Tippe drei Gitterpunkte an.` };

  return (
    <div className="ln">
      <p className={"spiel-status " + status.art} role="status" aria-live="polite">{status.text}</p>
      <div className="ln-punkte">
        <div className="ich"><span>Du{stand.bonus[sitz] > 0 ? ` (${stand.bonus[sitz]} zum Start)` : ""}</span><strong>{zahl(wertung(stand, sitz))}</strong></div>
        <div className="andere"><span>{gross(gegner)}{stand.bonus[andererSitz] > 0 ? ` (${stand.bonus[andererSitz]} zum Start)` : ""}</span><strong>{zahl(wertung(stand, andererSitz))}</strong></div>
        <div><span>Ziel</span><strong>{stand.ziel}</strong></div>
      </div>
      <div className="ln-gitter">
        <svg viewBox={`0 0 ${breite} ${breite}`} role="group" aria-label={`Gitter mit ${n} mal ${n} Kästchen`}>
          {Array.from({ length: n + 1 }, (_, i) => (
            <g key={i}>
              <line x1={px(0)} x2={px(n)} y1={py(i)} y2={py(i)} className="linie" />
              <line x1={px(i)} x2={px(i)} y1={py(0)} y2={py(n)} className="linie" />
              <text x={px(i)} y={breite - 10} className="achse">{i}</text>
              <text x={12} y={py(i) + 5} className="achse">{i}</text>
            </g>
          ))}
          {stand.dreiecke.map((d, i) => {
            const mx = (d.tri[0][0] + d.tri[1][0] + d.tri[2][0]) / 3, my = (d.tri[0][1] + d.tri[1][1] + d.tri[2][1]) / 3;
            return (
              <g key={i}>
                <polygon points={d.tri.map((p) => `${px(p[0])},${py(p[1])}`).join(" ")} className={"land " + (d.sitz === sitz ? "ich" : "andere")} />
                <text x={px(mx)} y={py(my) + 6} className="flaeche">{zahl(d.flaeche)}</text>
              </g>
            );
          })}
          {preview && <polygon points={preview.map((p) => `${px(p[0])},${py(p[1])}`).join(" ")} className={"vorschau" + (verstoss ? " falsch" : "")} />}
          {Array.from({ length: (n + 1) * (n + 1) }, (_, k) => {
            const x = k % (n + 1), y = Math.floor(k / (n + 1));
            const i = gewaehlt(x, y);
            return (
              <g key={k} className={"stelle" + (ichDran ? " frei" : "")} {...tippen(() => tippe(x, y))} role="button" tabIndex={ichDran ? 0 : -1}
                aria-label={`Punkt (${x}|${y})${i >= 0 ? ", gewählt" : ""}`}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tippe(x, y); } }}>
                <circle cx={px(x)} cy={py(y)} r={ABSTAND * 0.46} className="treffer" />
                <circle cx={px(x)} cy={py(y)} r={i >= 0 ? 10 : 5} className={i >= 0 ? "gewaehlt" : "leer"} />
              </g>
            );
          })}
        </svg>
      </div>
      <form className="ln-eingabe" onSubmit={(e) => { e.preventDefault(); void nehmen(); }}>
        <input inputMode="decimal" value={eingabe} onChange={(e) => setEingabe(e.target.value)} disabled={!ichDran || !preview || !!verstoss} aria-label="Fläche in Kästchen" placeholder="Fläche, z. B. 7,5" />
        <Knopfleiste>
          <button type="button" className="button" onClick={() => { setWahl([]); setEingabe(""); setMeldung(null); }} disabled={!ichDran || wahl.length === 0}>Punkte löschen</button>
          <button type="submit" className="button primary" disabled={!ichDran || !preview || !!verstoss || eingabe.trim() === ""}>Land nehmen</button>
        </Knopfleiste>
      </form>
      {letzter && (
        <Tipp titel="Rechenweg des letzten Zugs">
          <p>{flaechenWeg(letzter.tri).teile}</p>
          {letzter.richtig && <p>{flaechenWeg(letzter.tri).rechnung}</p>}
        </Tipp>
      )}
    </div>
  );
}
