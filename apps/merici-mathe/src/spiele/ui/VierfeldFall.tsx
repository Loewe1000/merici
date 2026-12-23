// Spiel „Kommissar Vierfeld“ (Klasse 10, Kapitel 1): Hinweiskarten lesen, die Vierfeldertafel füllen, den Täter finden.
// Logik: ../vierfeldfall.ts.
import { useMemo, useState } from "react";
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, leseZahl, useRunden, type Runden } from "./runden";
import { RichText } from "../../ui/content/richText";
import {
  FAELLE, FEHLER_FALL, THEMEN, rundenFall, gruppenText, neuerFall, pruefeTafel, pruefeBeweis, type Fall, type GruppenNr,
} from "../vierfeldfall";
import "./spiele-mathe.css";
import "./vierfeld-fall.css";

export function VierfeldFall({ stufe, onFertig }: SoloProps) {
  const r = useRunden({ runden: rundenFall(stufe), fehler: FEHLER_FALL, onFertig, pause: 2600 });
  // jede Partie beginnt mit einem anderen Fall
  const [anfang] = useState(() => Math.floor(Math.random() * FAELLE.length));
  const fall = useMemo(() => neuerFall(stufe, Math.random, anfang + r.runde), [stufe, anfang, r.runde]);
  /** die schon gefassten Täter (Fahndungsfotos) */
  const [akten, setAkten] = useState<{ thema: number; g: GruppenNr }[]>([]);
  return (
    <div className="vf">
      <RundenKopf r={r} />
      <Akte key={r.runde} fall={fall} r={r} akten={akten} onGefasst={(t) => setAkten((x) => [...x, t])} />
    </div>
  );
}

/** Fallakte: mit jedem gelösten Fall ein Rang höher */
const RAENGE = ["Anwärter", "Wachtmeister", "Meister", "Kommissar", "Hauptkommissar"];
function rang(faelle: number, stufe: Fall["stufe"]): string {
  return RAENGE[rundenFall(stufe) === 3 && faelle === 3 ? 4 : Math.min(faelle, 4)];
}

type Feld = "a" | "b" | "c" | "d";
const NR: Record<Feld, GruppenNr> = { a: 0, b: 1, c: 2, d: 3 };

const HAUT = ["#f3c9a0", "#d99c6b", "#a86f45"];
const HAAR = ["#3b2a1c", "#c8872b", "#111418", "#8a3b22"];
const PULLI = ["#6f7a8c", "#8a5f7d", "#4f8a78", "#98704c"];

/** Eine Person mit Gesicht, mit (oder ohne) den beiden Merkmalen. Merkmal A ist gelb-orange, Merkmal B blau. */
function Person({ thema, a, b, i = 0 }: { thema: number; a: boolean; b: boolean; i?: number }) {
  const wartet = thema < 0;
  return (
    <svg viewBox="0 0 24 32" className="vf-person" style={{ animationDelay: `${(i % 9) * 0.03}s` }} aria-hidden="true">
      {thema === 2 && a && <rect x={1} y={16} width={8} height={12} rx={3} className="ma" />}
      <path d="M4 32 v-9 q0-8 8-8 t8 8 v9 z" fill={wartet ? "#a9b0bb" : PULLI[i % PULLI.length]} />
      <circle cx={12} cy={9.5} r={6.8} fill={wartet ? "#cfd4dc" : HAUT[(i * 2 + 1) % HAUT.length]} className="kopf" />
      {!wartet && <path d="M5.4 8.6 q0-6.6 6.6-6.4 t6.6 6.4 q-3-3.6-6.6-3.4 t-6.6 3.4 z" fill={HAAR[(i * 3) % HAAR.length]} />}
      {!wartet && <g className="gesicht"><circle cx={9.4} cy={9.4} r={0.95} /><circle cx={14.6} cy={9.4} r={0.95} /><path d={i % 3 === 1 ? "M9.8 13 h4.4" : "M9.6 12.4 q2.4 2.2 4.8 0"} /></g>}
      {thema === 0 && a && <g className="la"><circle cx={9.1} cy={9.4} r={2.8} /><circle cx={14.9} cy={9.4} r={2.8} /><path d="M11.9 9.2h.2" /></g>}
      {thema === 0 && b && <path d="M4.4 7 q.6-8.6 7.6-7 t7.6 7 q3 .2 2.6 1.4 l-10 -.8 z" className="mb" />}
      {thema === 1 && a && <path d="M6.6 15.4 q5.4 3 10.8 0 v3.8 h-2.8 v8 h-4 v-8 q-2.6 0-4-1.4 z" className="ma" />}
      {thema === 1 && b && <g className="mb"><circle cx={3.6} cy={25} r={3.5} /><circle cx={20.4} cy={25} r={3.5} /></g>}
      {thema === 2 && b && <g className="mb"><path d="M4.6 10 q0-9.6 7.4-9.6 t7.4 9.6" className="lb" /><rect x={2.4} y={7} width={4.6} height={7} rx={2} /><rect x={17} y={7} width={4.6} height={7} rx={2} /></g>}
      {thema === 3 && a && <path d="M2 5.6 h20 v-2.2 h-4 v-3.2 h-12 v3.2 h-4 z" className="ma" />}
      {thema === 3 && b && <path d="M6 11.4 q2.6 2.4 6 .4 q3.4 2 6-.4 q.4 8.4 -6 8.6 t-6 -8.6 z" className="mb" />}
    </svg>
  );
}

function Leute({ n, thema, a, b }: { n: number; thema: number; a: boolean; b: boolean }) {
  return (
    <span className={"vf-leute" + (n > 18 ? " eng" : n > 10 ? " mittel" : "")} aria-hidden="true">
      {Array.from({ length: n }, (_, i) => <Person key={i} i={i} thema={thema} a={a} b={b} />)}
    </span>
  );
}

function Akte({ fall, r, akten, onGefasst }: { fall: Fall; r: Runden; akten: { thema: number; g: GruppenNr }[]; onGefasst: (t: { thema: number; g: GruppenNr }) => void }) {
  const [werte, setWerte] = useState<Record<Feld, string>>({ a: "", b: "", c: "", d: "" });
  const [tafelOk, setTafelOk] = useState(false);
  const [gefasst, setGefasst] = useState<GruppenNr | null>(null);
  /** so viele Zeugenaussagen sind schon belegt */
  const [belegt, setBelegt] = useState(0);
  const [beweis, setBeweis] = useState({ x: "", y: "" });
  const frei: GruppenNr[] = fall.aussagen.slice(0, belegt).flatMap((z) => z.entlastet);
  const gesperrt = r.wartet || r.vorbei;
  const th = fall.thema;
  const themaNr = Math.max(0, THEMEN.indexOf(th));

  const lies = (f: Feld) => (werte[f].trim() === "" ? null : leseZahl(werte[f]));
  const nummer = (f: Feld) => { const v = lies(f); return v == null ? 0 : v; };
  const alleGefuellt = (["a", "b", "c", "d"] as Feld[]).every((f) => lies(f) != null);
  const sum = (x: number) => (alleGefuellt ? String(x) : "");
  // Wer in welchem Raum steht: die eingetragene Zahl, zusammen nie mehr als alle Personen; der Rest wartet noch
  let uebrig = fall.n;
  const besetzung = {} as Record<Feld, number>;
  for (const f of ["a", "c", "b", "d"] as Feld[]) {
    besetzung[f] = Math.max(0, Math.min(uebrig, Math.floor(nummer(f))));
    uebrig -= besetzung[f];
  }

  const pruefen = () => {
    if (gesperrt) return;
    const u = pruefeTafel(fall, { a: lies("a"), b: lies("b"), c: lies("c"), d: lies("d") });
    if (u.ok) { setTafelOk(true); r.gut("Die Tafel stimmt. Alle stehen richtig. Jetzt das Zeugenverhör."); }
    else if (u.soft) r.info(u.hinweis);
    else r.falsch(u.hinweis);
  };

  const beweisen = () => {
    if (gesperrt || belegt > 1) return;
    const u = pruefeBeweis(fall, belegt as 0 | 1, beweis.x.trim() === "" ? null : leseZahl(beweis.x), beweis.y.trim() === "" ? null : leseZahl(beweis.y));
    if (u.ok) {
      klang("plopp");
      setBelegt((x) => x + 1);
      setBeweis({ x: "", y: "" });
      r.gut(`Bewiesen! ${fall.aussagen[belegt].ergebnis}${belegt === 0 ? " Zwei Gruppen sind entlastet." : " Nur eine Gruppe bleibt. Zugriff!"}`);
    } else if (u.soft) r.info(u.hinweis);
    else r.falsch(u.hinweis);
  };

  const zugriff = () => {
    if (gesperrt || belegt < 2) return;
    const g = fall.taeter;
    setGefasst(g);
    onGefasst({ thema: themaNr, g });
    klang("treffer");
    r.richtig(`Täter gefasst! ${fall.dieb} ist wieder da. Du bist jetzt ${rang(akten.length + 1, fall.stufe)}.`);
  };

  const raum = (f: Feld, name: string) => {
    const g = NR[f];
    const a = f === "a" || f === "b", b = f === "a" || f === "c";
    return (
      <div className={"vf-raum" + (tafelOk ? " ok" : "") + (gefasst === g ? " gefasst" : gefasst != null || frei.includes(g) ? " aus" : "")}>
        <div className="vf-raumkopf">
          <input
            className={"vf-feld" + (tafelOk ? " ok" : "")} inputMode="numeric" autoComplete="off" value={werte[f]} disabled={gesperrt || tafelOk}
            aria-label={`Anzahl ${name}`} onChange={(e) => setWerte((w) => ({ ...w, [f]: e.target.value }))}
          />
          {belegt === 2 && gefasst == null && g === fall.taeter && (
            <button type="button" className="button primary vf-fassen" disabled={gesperrt} onClick={zugriff} aria-label={`Täter ${gruppenText(th, g)}`}>Zugriff!</button>
          )}
          {frei.includes(g) && <span className="vf-unschuldig">entlastet</span>}
          {gefasst === g && <span className="vf-stempel">GEFASST</span>}
        </div>
        {gefasst === g
          // der Täter tritt einzeln hervor, das Gitter fällt davor
          ? <span className="vf-taeter"><Person thema={themaNr} a={a} b={b} i={g} /></span>
          : <Leute n={besetzung[f]} thema={themaNr} a={a} b={b} />}
        {gefasst === g && <span className="vf-gitter" aria-hidden="true" />}
      </div>
    );
  };

  return (
    <>
      <Auftrag angaben={<><strong>{fall.titel}.</strong> {fall.dieb} ist weg. {fall.ort} waren {fall.n} Personen.</>}
        kennzahl={<span className="vf-akten" role="img" aria-label={`${akten.length} Täter gefasst`}>
          {Array.from({ length: rundenFall(fall.stufe) }, (_, i) => (
            <span key={i} className={"vf-foto" + (akten[i] ? " da" : "")}>{akten[i] ? <Person thema={akten[i].thema} a={akten[i].g < 2} b={akten[i].g % 2 === 0} i={akten[i].g} /> : "?"}</span>
          ))}
          <b className="vf-rang">{rang(akten.length, fall.stufe)}</b>
        </span>}>
        {!tafelOk ? "Stelle alle Verdächtigen in den richtigen Raum: Fülle die Vierfeldertafel." : belegt < 2 ? "Belege die Zeugenaussage mit zwei Zahlen aus deiner Tafel." : "Nur eine Gruppe passt zu beiden Zeugen. Fasse den Täter!"}
      </Auftrag>
      <Rueckmeldung r={r} />
      <div className="vf-buehne">
        <div className="vf-seite">
          {/* nach der richtigen Tafel haben die Hinweise ausgedient */}
          {!tafelOk && <ol className="vf-karten">
            {fall.hinweise.map((h, i) => (
              <li key={i} className="vf-karte" style={{ animationDelay: `${i * 0.18}s` }}><span className="vf-nr">Hinweis {i + 1}</span><RichText text={h.text} /></li>
            ))}
          </ol>}
          {tafelOk && fall.aussagen.slice(0, Math.min(2, belegt + 1)).map((z, i) => (
            <div key={i} className={"vf-zeuge" + (i < belegt ? " belegt" : "")}>
              <span className="vf-nr">Zeuge {i + 1}</span>
              <span>„{z.text}“</span>
              {i < belegt
                ? <b className="vf-bewiesen">✓ {z.wahr.x} von {z.wahr.y}. {z.ergebnis}</b>
                : <span className="vf-beweis">
                    Beweis:
                    <input inputMode="numeric" autoComplete="off" value={beweis.x} disabled={gesperrt} aria-label="Anzahl im Beweis" onChange={(e) => setBeweis((w) => ({ ...w, x: e.target.value }))} onKeyDown={(e) => { if (e.key === "Enter") beweisen(); }} />
                    von
                    <input inputMode="numeric" autoComplete="off" value={beweis.y} disabled={gesperrt} aria-label="Gruppengröße im Beweis" onChange={(e) => setBeweis((w) => ({ ...w, y: e.target.value }))} onKeyDown={(e) => { if (e.key === "Enter") beweisen(); }} />
                    <button type="button" className="button primary" disabled={gesperrt || !beweis.x.trim() || !beweis.y.trim()} onClick={beweisen}>Beweis vorlegen</button>
                  </span>}
            </div>
          ))}
          {uebrig > 0 && !tafelOk && (
            <div className="vf-warten">
              <span>Noch nicht zugeordnet: <strong>{uebrig}</strong></span>
              <span className="vf-leute grau" aria-hidden="true">{Array.from({ length: uebrig }, (_, i) => <Person key={i} i={i} thema={-1} a={false} b={false} />)}</span>
            </div>
          )}
        </div>
        <div className="vf-tafelrahmen">
          <table className="vf-tafel">
            <caption className="sr-only">Vierfeldertafel mit {fall.n} Personen</caption>
            <thead>
              <tr><th scope="col" /><th scope="col"><i className="vf-punkt a" />mit {th.a0m}</th><th scope="col">ohne {th.a0}</th><th scope="col" className="summe">Summe</th></tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row"><i className="vf-punkt b" />mit {th.b0m}</th>
                <td>{raum("a", `mit ${th.a0m} und mit ${th.b0m}`)}</td>
                <td>{raum("c", `ohne ${th.a0}, mit ${th.b0m}`)}</td>
                <td className="summe">{sum(nummer("a") + nummer("c"))}</td>
              </tr>
              <tr>
                <th scope="row">ohne {th.b0}</th>
                <td>{raum("b", `mit ${th.a0m}, ohne ${th.b0}`)}</td>
                <td>{raum("d", `ohne ${th.a0} und ohne ${th.b0}`)}</td>
                <td className="summe">{sum(nummer("b") + nummer("d"))}</td>
              </tr>
              <tr className="summe">
                <th scope="row">Summe</th>
                <td>{sum(nummer("a") + nummer("b"))}</td>
                <td>{sum(nummer("c") + nummer("d"))}</td>
                <td className={alleGefuellt && nummer("a") + nummer("b") + nummer("c") + nummer("d") === fall.n ? "gesamt ok" : "gesamt"}>{fall.n}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      {!tafelOk && (
        <Knopfleiste>
          <button type="button" className="button primary" disabled={gesperrt || !alleGefuellt} onClick={pruefen}>Tafel prüfen</button>
        </Knopfleiste>
      )}

    </>
  );
}
