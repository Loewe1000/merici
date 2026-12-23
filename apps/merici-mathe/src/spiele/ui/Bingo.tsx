// Spielbaustein Bingo (Oberfläche). Regeln und Karten: ../bingo.ts. Bingo-Abend gegen Robo Rudi:
// Eine Trommel wirft Kugeln mit Aufgaben aus. Das Kind stempelt ein Feld mit dem richtigen Ergebnis. Passen mehrere
// freie Felder, wählt es selbst (so plant man Reihen). Rudi hat dieselben Werte anders verteilt und stempelt mit.
// Wer zuerst die Reihe(n) voll hat, gewinnt die Karte. Drei richtige Stempel am Stück geben einen Joker.
// Nur eigene Fehler kosten ein Herz (ein Bingo von Rudi ist ein Punkt für ihn) und bekommen ein Bild zum Nachprüfen, nie die Lösung.
import { useEffect, useMemo, useRef, useState } from "react";
import { RotateCw, Sparkles } from "lucide-react";
import { funken, wenigBewegung } from "@schule/kern/src/ui/spiele/gefuehl/funken";
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import { RichText } from "../../ui/content/richText";
import {
  aufgabenFolge, fehltBis, freiePassende, gegnerKarte, gegnerZug, neueKugeln, richtigeIds, volleReihen,
  type BingoAufgabe, type BingoKarte, type Gegner,
} from "../bingo";
import { Knopfleiste, Rueckmeldung, RundenKopf, useRunden, zufall, type Runden } from "./runden";
import "./bingo.css";

export interface BingoSpielProps {
  /** Karte für die Runde (nur der Zufall wird übergeben, die Stufe kennt der Aufrufer) */
  erzeuge: (rnd: () => number) => BingoKarte;
  /** Zahl der Karten bis „geschafft“ */
  karten: number;
  /** erlaubte Fehler */
  fehler?: number;
  /** Kurze Angabe auf der Kugel, nur wenn sie für jede Aufgabe gilt, z. B. „Kürze das Ergebnis.“ */
  angabe?: string;
  /** Aufschrift über der Karte */
  titel: string;
  /** wie stark Rudi spielt */
  gegner: Gegner;
  onFertig: (geschafft: boolean) => void;
}

export function BingoSpiel({ erzeuge, karten, fehler = 3, angabe, titel, gegner, onFertig }: BingoSpielProps) {
  const r = useRunden({ runden: karten, fehler, onFertig, pause: 2600 });
  const rnd = useRef(zufall());
  // nach einem Bingo von Rudi: neue Karte in derselben Runde
  const [versuch, setVersuch] = useState(0);
  const [rudiKarten, setRudiKarten] = useState(0);
  return (
    <div className="bingo">
      <RundenKopf r={r} />
      <BingoKarteAnsicht key={`${r.runde}.${versuch}`} erzeuge={erzeuge} rnd={rnd.current} r={r} angabe={angabe} titel={titel} gegner={gegner}
        rudiKarten={rudiKarten} rudiPunkt={() => setRudiKarten((k) => k + 1)}
        nochmal={() => { setVersuch((v) => v + 1); r.info("Neue Karte, neues Glück."); }} />
    </div>
  );
}

type Stand = "laeuft" | "gewonnen" | "verloren";

function BingoKarteAnsicht({ erzeuge, rnd, r, angabe, titel, gegner, rudiKarten, rudiPunkt, nochmal }: {
  erzeuge: BingoSpielProps["erzeuge"]; rnd: () => number; r: Runden; angabe?: string; titel: string; gegner: Gegner; rudiKarten: number; rudiPunkt: () => void; nochmal: () => void;
}) {
  const karte = useMemo(() => erzeuge(rnd), [erzeuge, rnd]);
  const rudiFelder = useMemo(() => gegnerKarte(karte, rnd), [karte, rnd]);
  const [kugeln, setKugeln] = useState<BingoAufgabe[]>(() => aufgabenFolge(karte, rnd));
  const [nr, setNr] = useState(0);
  const [markiert, setMarkiert] = useState<ReadonlySet<number>>(new Set());
  const [rudi, setRudi] = useState<ReadonlySet<number>>(new Set());
  const [rudiSagt, setRudiSagt] = useState("Ich spiele mit!");
  const [versucht, setVersucht] = useState<ReadonlySet<number>>(new Set());
  const [erklaere, setErklaere] = useState<number | null>(null);
  const [abgelehnt, setAbgelehnt] = useState(false);
  const [stand, setStand] = useState<Stand>("laeuft");
  const [amStueck, setAmStueck] = useState(0);
  const [joker, setJoker] = useState<"keiner" | "bereit" | "an" | "weg">("keiner");
  const brett = useRef<HTMLDivElement>(null);
  const rRef = useRef(r);
  rRef.current = r;
  const uhr = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (uhr.current) clearTimeout(uhr.current); }, []);

  const n = karte.groesse;
  const aufgabe = kugeln[Math.min(nr, kugeln.length - 1)];
  const gesperrt = stand !== "laeuft" || r.wartet || r.vorbei;
  const reihen = volleReihen(markiert, n);
  const rudiReihen = volleReihen(rudi, n);
  const fehlt = fehltBis(markiert, n, karte.reihen);
  const rudiFehlt = fehltBis(rudi, n, karte.reihen);
  const passend = freiePassende(karte.felder, aufgabe, markiert);

  const gewonnen = (neu: ReadonlySet<number>, lob: string) => {
    setStand("gewonnen");
    setRudiSagt("Oh nein, du warst schneller!");
    klang("fanfare");
    uhr.current = setTimeout(() => {
      const zellen = brett.current?.querySelectorAll(".bingo-feld.reihe") ?? [];
      zellen.forEach((z) => funken(z, { anzahl: 12, weite: 90 }));
      rRef.current.richtig((karte.reihen > 1 ? "Zwei Reihen sind voll." : "Die Reihe ist voll.") + lob);
    }, wenigBewegung() ? 100 : 900);
    setMarkiert(neu);
  };

  /** Der Ruf ist erledigt: Rudi zieht, dann rollt die nächste Kugel */
  const weiter = (neu: ReadonlySet<number>) => {
    const zug = gegnerZug(rudiFelder, karte, aufgabe, rudi, gegner, rnd);
    const rudiNeu = zug === null ? rudi : new Set(rudi).add(zug);
    setRudi(rudiNeu);
    setVersucht(new Set());
    setErklaere(null);
    setAbgelehnt(false);
    if (volleReihen(rudiNeu, n).length >= karte.reihen) {
      setStand("verloren");
      setRudiSagt("BINGO! Diese Karte geht an mich.");
      klang("schade");
      rudiPunkt();
      rRef.current.info("Punkt für Rudi. Deine Herzen bleiben. Hol dir die nächste Karte!");
      return;
    }
    const habe = zug !== null ? `${rudiFelder[zug].anzeige} habe ich!` : freiePassende(rudiFelder, aufgabe, rudi).length ? "Hm, wo war das nur?" : "Das habe ich nicht.";
    setRudiSagt(fehltBis(rudiNeu, n, karte.reihen) === 1 ? `${habe} Mir fehlt nur noch eins!` : habe);
    if (nr + 1 >= kugeln.length) setKugeln([...kugeln, ...neueKugeln(karte, neu, rnd)]);
    setNr(nr + 1);
  };

  const nichtDabei = () => {
    if (gesperrt) return;
    if (!passend.length) {
      const schon = karte.felder.some((f) => richtigeIds(aufgabe).includes(f.id));
      setAmStueck((s) => s + 1);
      jokerPruefen(amStueck + 1);
      r.gut(schon ? "Eben richtig: Alle passenden Felder waren schon gestempelt." : "Eben richtig: Dafür hattest du kein Feld.");
      weiter(markiert);
    } else if (abgelehnt) {
      r.info("Das hast du schon probiert. Ein Feld passt.");
    } else {
      setAbgelehnt(true);
      setAmStueck(0);
      r.falsch("Doch, ein freies Feld passt. Schau noch einmal genau hin.");
    }
  };

  const jokerPruefen = (folge: number) => { if (folge >= 3 && joker === "keiner") setJoker("bereit"); };

  const tippe = (i: number) => {
    if (gesperrt) return;
    if (markiert.has(i)) { r.info("Dieses Feld ist schon gestempelt."); return; }
    const feld = karte.felder[i];
    const neu = new Set(markiert).add(i);
    if (joker === "an") {
      setJoker("weg");
      klang("treffer");
      if (volleReihen(neu, n).length >= karte.reihen) { gewonnen(neu, ""); return; }
      setMarkiert(neu);
      r.info("Joker gesetzt. Die Kugel gilt noch.");
      return;
    }
    if (versucht.has(i)) { setErklaere(i); r.info("Dieses Feld hast du schon probiert."); return; }
    if (richtigeIds(aufgabe).includes(feld.id)) {
      const lob = aufgabe.lobJe?.[feld.id] ?? aufgabe.lob;
      setMarkiert(neu);
      setAmStueck((s) => s + 1);
      if (volleReihen(neu, n).length >= karte.reihen) { gewonnen(neu, lob ? " " + lob : ""); return; }
      jokerPruefen(amStueck + 1);
      const eine = karte.reihen > 1 && reihen.length === 0 && volleReihen(neu, n).length === 1;
      // die Rückmeldung gehört zur alten Kugel, deshalb „Eben“
      r.gut((eine ? "Eine Reihe voll! Eben: " : "Eben: ") + (lob ?? "gestempelt."));
      weiter(neu);
    } else {
      setVersucht(new Set(versucht).add(i));
      setErklaere(i);
      setAmStueck(0);
      r.falsch(aufgabe.hinweise[feld.id] ?? aufgabe.allgemein);
    }
  };

  const liste = erklaere !== null ? aufgabe.pruefung?.[karte.felder[erklaere].id] : undefined;

  return (
    <div className="bg-buehne">
      <div className="bg-ausrufer">
        <Trommel nr={nr} />
        <div className="bg-kugel" key={nr} aria-live="polite">
          <span className="bg-kugel-nr">Kugel {nr + 1}</span>
          {stand === "laeuft" ? (
            aufgabe.chips ? (
              <>
                <p className="bg-gesucht" aria-hidden="true">Gesucht ist eine Zahl:</p>
                <p className="bg-nurlesen">{aufgabe.text}</p>
                <ul className="bg-chips" aria-hidden="true">{aufgabe.chips.map((c) => <li key={c.text} className={c.art}>{c.text}</li>)}</ul>
              </>
            ) : <p className="bg-ruf"><RichText text={aufgabe.text} fractions /></p>
          ) : <p className="bg-ruf">{stand === "gewonnen" ? "Bingo!" : "Rudi ruft Bingo!"}</p>}
          {stand === "laeuft" && angabe && <p className="bg-angabe">{angabe}</p>}
        </div>
      </div>

      <div className="bg-brettspalte">
        <div className="bg-kartenrahmen">
          <div className="bg-kopf" aria-hidden="true">{titel}</div>
          <div className="bg-feldflaeche">
          <div ref={brett} className={"bingo-karte g" + n + (joker === "an" ? " joker" : "")} role="group" aria-label="Deine Bingo-Karte">
            {karte.felder.map((f, i) => {
              const imBingo = stand === "gewonnen" && reihen.some((z) => z.includes(i));
              const cls = "bingo-feld" + (markiert.has(i) ? " markiert" : "") + (imBingo ? " reihe" : "") + (versucht.has(i) ? " falsch" : "");
              return (
                <button key={f.id} type="button" className={cls} onClick={() => tippe(i)}
                  aria-label={`${f.anzeige}${markiert.has(i) ? ", gestempelt" : versucht.has(i) ? ", falsch" : ""}`}
                  aria-disabled={gesperrt || markiert.has(i)}>
                  {markiert.has(i) && <Stempel />}
                  <span className="bingo-wert"><RichText text={f.anzeige} fractions /></span>
                  {versucht.has(i) && <span className="bg-nein" aria-hidden="true">✗</span>}
                </button>
              );
            })}
          </div>
          {stand === "gewonnen" && <Linien n={n} reihen={reihen} />}
          </div>
          {stand === "gewonnen" && <Konfetti />}
          {stand !== "laeuft" && <div className={"bg-banner " + stand}>{stand === "gewonnen" ? "BINGO!" : "Rudi: BINGO!"}</div>}
        </div>
        <div className="bg-meldung"><Rueckmeldung r={r} /></div>
        <Knopfleiste>
          {stand === "verloren" && !r.vorbei ? (
            <button type="button" className="button primary bg-neu" onClick={nochmal}><RotateCw size={20} aria-hidden="true" /> Neue Karte</button>
          ) : (
            <>
              {(joker === "bereit" || joker === "an") && (
                <button type="button" className={"button bg-joker" + (joker === "an" ? " an" : "")} aria-pressed={joker === "an"} disabled={gesperrt}
                  onClick={() => setJoker(joker === "an" ? "bereit" : "an")}>
                  <Sparkles size={20} aria-hidden="true" /> {joker === "an" ? "Tippe ein Feld" : "Joker"}
                </button>
              )}
              <button type="button" className="bingo-niete" onClick={nichtDabei} disabled={gesperrt}>Kein freies Feld passt</button>
            </>
          )}
        </Knopfleiste>
        <p className="bg-stand">
          Dir fehlen <strong>{fehlt}</strong> · Rudi fehlen <strong>{rudiFehlt}</strong>
          <span> · Karten: du <strong>{r.punkte?.length ?? 0}</strong>, Rudi <strong>{rudiKarten}</strong></span>
          {joker === "keiner" && stand === "laeuft" && amStueck > 0 && <span className="bg-serie"> · Joker in {Math.max(1, 3 - amStueck)}</span>}
        </p>
      </div>

      <div className="bg-unten">
        {liste && (
          <ul className="bg-pruefliste" aria-label={`Prüfliste für ${karte.felder[erklaere!].anzeige}`}>
            <li className="bg-pruefkopf">Prüfe {karte.felder[erklaere!].anzeige}:</li>
            {liste.map((z) => <li key={z.was} className={z.ok ? "ok" : "nein"}><b aria-label={z.ok ? "stimmt" : "stimmt nicht"}>{z.ok ? "✓" : "✗"}</b> {z.was}</li>)}
          </ul>
        )}
        {erklaere !== null && aufgabe.streifen && <Streifen s={aufgabe.streifen} />}
        <Rudi felder={rudiFelder.length} n={n} markiert={rudi} reihen={rudiReihen} sagt={rudiSagt} stimmung={stand === "gewonnen" ? "traurig" : stand === "verloren" ? "jubel" : "normal"} />
      </div>
    </div>
  );
}

/** Die Lostrommel: dreht sich bei jeder neuen Kugel */
export function Trommel({ nr = 0 }: { nr?: number }) {
  const farben = ["#e2574c", "#f2a93b", "#3a9d6e", "#3d7fd1", "#8a5cc4", "#e2574c", "#f2a93b", "#3d7fd1"];
  const orte = [[38, 62], [54, 68], [70, 61], [46, 51], [62, 52], [31, 49], [77, 47], [54, 40]];
  return (
    <svg className="bg-trommel" viewBox="0 0 110 118" aria-hidden="true">
      <path className="bg-gestell" d="M20 112 L40 70 M90 112 L70 70 M12 112 H98" />
      <g key={nr} className="bg-dreht">
        {orte.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={9} fill={farben[i]} />)}
        <circle cx={54} cy={50} r={38} className="bg-kaefig" />
        <path className="bg-gitter" d="M16 50 H92 M54 12 V88 M27 23 L81 77 M81 23 L27 77" />
        <ellipse cx={54} cy={50} rx={18} ry={38} className="bg-gitter" />
      </g>
      <circle cx={54} cy={50} r={6} className="bg-nabe" />
      <path className="bg-kurbel" d="M54 50 L100 42" /><circle cx={100} cy={42} r={5} className="bg-nabe" />
    </svg>
  );
}

function Stempel() {
  return (
    <svg className="bg-stempel" viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="42" />
      <circle cx="50" cy="50" r="34" className="innen" />
      <path d="M50 8l4 9h-8zM50 92l-4-9h8zM8 50l9-4v8zM92 50l-9 4v-8z" />
    </svg>
  );
}

/** Die Gewinnlinie zieht sich durch die volle Reihe */
function Linien({ n, reihen }: { n: number; reihen: number[][] }) {
  const mitte = (i: number) => [((i % n) + 0.5) * 100, (Math.floor(i / n) + 0.5) * 100];
  return (
    <svg className="bg-linien" viewBox={`0 0 ${n * 100} ${n * 100}`} preserveAspectRatio="none" aria-hidden="true">
      {reihen.map((z) => {
        const s = [...z].sort((a, b) => a - b);
        const [x1, y1] = mitte(s[0]), [x2, y2] = mitte(s[s.length - 1]);
        return <line key={z.join()} x1={x1} y1={y1} x2={x2} y2={y2} pathLength={1} />;
      })}
    </svg>
  );
}

function Konfetti() {
  return (
    <div className="bg-konfetti" aria-hidden="true">
      {Array.from({ length: 36 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 9) * 0.08}s`, background: ["#e2574c", "#f2a93b", "#3a9d6e", "#3d7fd1", "#8a5cc4"][i % 5] }} />)}
    </div>
  );
}

/** Die beiden Brüche als Streifen: die dünnen Striche zeigen den gemeinsamen Nenner */
function Streifen({ s }: { s: NonNullable<BingoAufgabe["streifen"]> }) {
  const balken = ([z, nenner]: [number, number], farbe: string) => (
    <div className="bg-streifen-zeile">
      <span><RichText text={`${z}/${nenner}`} fractions /></span>
      <svg viewBox="0 0 240 26" preserveAspectRatio="none" role="img" aria-label={`${z} von ${nenner} Teilen gefärbt`}>
        <rect x="0" y="0" width={(240 * z) / nenner} height="26" className={farbe} />
        {Array.from({ length: s.kd - 1 }, (_, i) => <line key={"f" + i} x1={(240 * (i + 1)) / s.kd} x2={(240 * (i + 1)) / s.kd} y1="0" y2="26" className="fein" />)}
        {Array.from({ length: nenner - 1 }, (_, i) => <line key={i} x1={(240 * (i + 1)) / nenner} x2={(240 * (i + 1)) / nenner} y1="0" y2="26" className="dick" />)}
        <rect x="0.5" y="0.5" width="239" height="25" className="rand" />
      </svg>
    </div>
  );
  return (
    <div className="bg-streifen">
      {balken(s.a, "eins")}
      <p className="bg-zeichen">{s.plus ? "+" : "−"}</p>
      {balken(s.b, "zwei")}
      <p className="bg-streifen-tipp">{s.a[1] === s.b[1] ? `Beide Ganzen sind in ${s.kd} gleich große Teile geteilt.` : "Die dünnen Striche teilen beide Streifen in gleich große Stücke."}</p>
    </div>
  );
}

/** Robo Rudi mit seiner kleinen Karte */
function Rudi({ n, markiert, reihen, sagt, stimmung }: { felder: number; n: number; markiert: ReadonlySet<number>; reihen: number[][]; sagt: string; stimmung: "normal" | "jubel" | "traurig" }) {
  return (
    <div className={"bg-rudi " + stimmung + (stimmung === "normal" && sagt.endsWith("nur noch eins!") ? " knapp" : "")}>
      <RudiKopf stimmung={stimmung} />
      <p className="bg-blase" key={sagt + markiert.size}><RichText text={sagt} fractions /></p>
      <div className="bg-mini" style={{ gridTemplateColumns: `repeat(${n}, 1fr)` }} role="img" aria-label={`Rudis Karte: ${markiert.size} von ${n * n} Feldern gestempelt`}>
        {Array.from({ length: n * n }, (_, i) => <i key={i} className={(markiert.has(i) ? "an" : "") + (reihen.some((z) => z.includes(i)) ? " reihe" : "")} />)}
      </div>
    </div>
  );
}

export function RudiKopf({ stimmung = "normal" }: { stimmung?: "normal" | "jubel" | "traurig" }) {
  const mund = stimmung === "jubel" ? "M20 44 Q32 56 44 44 Z" : stimmung === "traurig" ? "M22 50 Q32 42 42 50" : "M22 46 Q32 52 42 46";
  return (
    <svg className="bg-kopfbild" viewBox="0 0 64 68" aria-hidden="true">
      <path d="M32 12V4" className="antenne" /><circle cx="32" cy="4" r="3.5" className="lampe" />
      <rect x="8" y="12" width="48" height="50" rx="14" className="kopf" />
      <rect x="2" y="28" width="6" height="16" rx="3" className="ohr" /><rect x="56" y="28" width="6" height="16" rx="3" className="ohr" />
      <circle cx="23" cy="30" r="6" className="auge" /><circle cx="41" cy="30" r="6" className="auge" />
      <circle cx="24" cy="30" r="2.5" className="pupille" /><circle cx="42" cy="30" r="2.5" className="pupille" />
      <path d={mund} className="mund" />
    </svg>
  );
}

/** Startbild: Trommel, kleine Karte mit Stempeln, Rudi */
export function BingoVorschau({ werte, stempel }: { werte: string[]; stempel: number[] }) {
  return (
    <div className="spiel-vorschau bg-vorschau" role="img" aria-label="Vorschau: Lostrommel, Bingo-Karte und Robo Rudi">
      <Trommel />
      <div className="bg-vorkarte">
        {werte.map((w, i) => <span key={i} className={stempel.includes(i) ? "an" : ""}>{w}</span>)}
      </div>
      <RudiKopf stimmung="jubel" />
    </div>
  );
}
