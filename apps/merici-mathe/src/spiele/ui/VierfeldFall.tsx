// Spiel „Kommissar Vierfeld“ (Klasse 10, Kapitel 1): Hinweiskarten lesen, die Vierfeldertafel füllen, den Täter finden.
// Logik: ../vierfeldfall.ts.
import { useMemo, useState } from "react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, leseZahl, useRunden, type Runden } from "./runden";
import { RichText } from "../../ui/content/richText";
import {
  FAELLE, FEHLER_FALL, rundenFall, gruppenText, neuerFall, pruefeTafel, pruefeTaeter, type Fall, type GruppenNr,
} from "../vierfeldfall";
import "./spiele-mathe.css";
import "./vierfeld-fall.css";

export function VierfeldFall({ stufe, onFertig }: SoloProps) {
  const r = useRunden({ runden: rundenFall(stufe), fehler: FEHLER_FALL, onFertig, pause: 2600 });
  // jede Partie beginnt mit einem anderen Fall
  const [anfang] = useState(() => Math.floor(Math.random() * FAELLE.length));
  const fall = useMemo(() => neuerFall(stufe, Math.random, anfang + r.runde), [stufe, anfang, r.runde]);
  return (
    <div className="vf">
      <RundenKopf r={r} />
      <Akte key={r.runde} fall={fall} r={r} />
    </div>
  );
}

type Feld = "a" | "b" | "c" | "d";

function Akte({ fall, r }: { fall: Fall; r: Runden }) {
  const [werte, setWerte] = useState<Record<Feld, string>>({ a: "", b: "", c: "", d: "" });
  const [tafelOk, setTafelOk] = useState(false);
  const gesperrt = r.wartet || r.vorbei;
  const th = fall.thema;

  const lies = (f: Feld) => (werte[f].trim() === "" ? null : leseZahl(werte[f]));
  const nummer = (f: Feld) => { const v = lies(f); return v == null ? 0 : v; };
  const alleGefuellt = (["a", "b", "c", "d"] as Feld[]).every((f) => lies(f) != null);
  const sum = (x: number) => (alleGefuellt ? String(x) : "");

  const pruefen = () => {
    if (gesperrt) return;
    const u = pruefeTafel(fall, { a: lies("a"), b: lies("b"), c: lies("c"), d: lies("d") });
    if (u.ok) { setTafelOk(true); r.gut("Die Tafel stimmt. Lies die Aussage des Zeugen."); }
    else if (u.soft) r.info(u.hinweis);
    else r.falsch(u.hinweis);
  };

  const anklage = (g: GruppenNr) => {
    if (gesperrt) return;
    const u = pruefeTaeter(fall, g);
    if (u.ok) r.richtig(`Täter gefasst! ${fall.dieb} ist wieder da. Die Gruppe „${gruppenText(th, g)}“ hat ${[fall.loesung.a, fall.loesung.b, fall.loesung.c, fall.loesung.d][g]} Personen.`);
    else r.falsch(u.hinweis);
  };

  const eingabe = (f: Feld, name: string) => (
    <input
      className={"vf-feld" + (tafelOk ? " ok" : "")} inputMode="numeric" autoComplete="off" value={werte[f]} disabled={gesperrt || tafelOk}
      aria-label={`Anzahl ${name}`} onChange={(e) => setWerte((w) => ({ ...w, [f]: e.target.value }))}
    />
  );

  return (
    <>
      <Auftrag angaben={<><strong>{fall.titel}.</strong> {fall.dieb} ist weg. {fall.ort} waren {fall.n} Personen.</>}>
        {tafelOk ? "Wer ist der Täter?" : "Fülle die Vierfeldertafel mit den Hinweisen."}
      </Auftrag>
      <Rueckmeldung r={r} />
      <ol className="vf-karten">
        {fall.hinweise.map((h, i) => (
          <li key={i} className="vf-karte"><span className="vf-nr">Hinweis {i + 1}</span><RichText text={h.text} /></li>
        ))}
      </ol>
      <div className="vf-tafelrahmen">
        <table className="vf-tafel">
          <caption className="sr-only">Vierfeldertafel mit {fall.n} Personen</caption>
          <thead>
            <tr><th scope="col" /><th scope="col">mit {th.a0m}</th><th scope="col">ohne {th.a0}</th><th scope="col" className="summe">Summe</th></tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">mit {th.b0m}</th>
              <td>{eingabe("a", `mit ${th.a0m} und mit ${th.b0m}`)}</td>
              <td>{eingabe("c", `ohne ${th.a0}, mit ${th.b0m}`)}</td>
              <td className="summe">{sum(nummer("a") + nummer("c"))}</td>
            </tr>
            <tr>
              <th scope="row">ohne {th.b0}</th>
              <td>{eingabe("b", `mit ${th.a0m}, ohne ${th.b0}`)}</td>
              <td>{eingabe("d", `ohne ${th.a0} und ohne ${th.b0}`)}</td>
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
      {!tafelOk && (
        <Knopfleiste>
          <button type="button" className="button primary" disabled={gesperrt || !alleGefuellt} onClick={pruefen}>Tafel prüfen</button>
        </Knopfleiste>
      )}
      {tafelOk && (
        <div className="vf-taeter">
          <p className="vf-zeuge"><RichText text={fall.zeuge} /></p>
          <Knopfleiste>
            {([0, 1, 2, 3] as GruppenNr[]).map((g) => (
              <button key={g} type="button" className="button vf-gruppe" disabled={gesperrt} onClick={() => anklage(g)}>
                {gruppenText(th, g)}
              </button>
            ))}
          </Knopfleiste>
        </div>
      )}
    </>
  );
}
