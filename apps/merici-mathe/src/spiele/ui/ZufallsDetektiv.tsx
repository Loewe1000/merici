// Spiel „Zufalls-Detektiv“ (Klasse 7, Kapitel 6): Wem gehört das Säckchen am Tatort? Kugeln ziehen (jede kostet eine
// Münze aus der gemeinsamen Kasse für alle 5 Fälle), verdächtige Figur antippen, im Beweisblatt die Anteile selbst
// ausrechnen, die Balken vergleichen, anklagen. Punkte gibt es vor allem für eine sichere Beweislage. Logik: ../zufallsdetektiv.ts.
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { funken, wenigBewegung } from "@schule/kern/src/ui/spiele/gefuehl/funken";
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, leseZahl, useRunden, type Runden } from "./runden";
import { Gesicht } from "./zufalls-figuren";
import { leseBest, merkeBest, useHochzaehlen } from "./zufalls-bestwert";
import {
  BEWEIS_MUENZEN, BEWEIS_NAME, DETEKTIV_FAELLE, DETEKTIV_FEHLER, DETEKTIV_KASSE, DETEKTIV_MINDEST, DETEKTIV_STRAFE, KOMPLIZE_AB, PUNKTE_RECHNEN,
  anklageHinweis, anteile, anteilText, besteWahl, beweisFarbe, beweislage, detektivFaelle, fallPunkte, haeufigkeiten, nachStrafe,
  prozentStimmt, prozentText, rang, reichtFuerFall, restPunkte, sicherheit, summe, zieheKugeln,
  type Beweislage, type DetektivFall, type DetektivStufe, type Farbe, type Verdaechtig,
} from "../zufallsdetektiv";
import "./zufallsdetektiv.css";

const SCHRITTE = [1, 5, 10, 20];
const FARB_NAME: Record<Farbe, string> = { rot: "Rot", blau: "Blau", gelb: "Gelb" };

export function ZufallsDetektiv({ stufe, onFertig }: SoloProps) {
  const r = useRunden({ runden: DETEKTIV_FAELLE, fehler: DETEKTIV_FEHLER, onFertig, pause: 150 });
  const [kasse, setKasse] = useState(DETEKTIV_KASSE[stufe]);
  const [punkte, setPunkte] = useState(0);
  const [sterne, setSterne] = useState(0);
  const [abschluss, setAbschluss] = useState(false);
  const bestKey = `zufalls-detektiv-punkte-${stufe}`;
  const [rekord] = useState(() => leseBest(bestKey));
  const faelle = useMemo(() => detektivFaelle(stufe, Math.random), [stufe]);
  const fall = faelle[Math.min(r.runde, faelle.length - 1)];
  return (
    <div className="zdk">
      <RundenKopf r={r} extra={<span className="zdk-kasse" role="img" aria-label={`${punkte} Punkte`} title="Punkte"><strong key={punkte}>{punkte}</strong> P.</span>} />
      {abschluss ? (
        <Kassensturz kasse={kasse} punkte={punkte} sterne={sterne} fehler={r.fehler} rekord={rekord} bestKey={bestKey} fertig={r.vorbei} onFertig={() => r.richtig("Weiter geht es.")} />
      ) : (
        <Fall
          key={r.runde} nr={r.runde} stufe={stufe as DetektivStufe} fall={fall} r={r} kasse={kasse} rekord={rekord}
          onMuenzen={(k) => setKasse((x) => x + k)}
          onStrafe={() => setKasse((x) => nachStrafe(stufe as DetektivStufe, x))}
          onPunkte={(p, stern) => { setPunkte((x) => x + p); if (stern) setSterne((n) => n + 1); }}
          onAbschluss={() => setAbschluss(true)}
        />
      )}
    </div>
  );
}

/** Ende der Ermittlung: die Punkte zählen hoch, dazu Meisterbeweise, Rang und eigener Bestwert */
function Kassensturz({ kasse, punkte, sterne, fehler, rekord, bestKey, fertig, onFertig }: { kasse: number; punkte: number; sterne: number; fehler: number; rekord: number | null; bestKey: string; fertig: boolean; onFertig: () => void }) {
  const gesamt = punkte + restPunkte(kasse);
  const stand = useHochzaehlen(gesamt);
  const neu = rekord === null || gesamt > rekord;
  const da = useRef<HTMLDivElement>(null);
  useEffect(() => { merkeBest(bestKey, gesamt); }, [bestKey, gesamt]);
  useEffect(() => {
    if (stand !== gesamt || !da.current) return;
    klang("fanfare");
    funken(da.current, { anzahl: 30, weite: 140 });
  }, [stand, gesamt]);
  return (
    <div className="zdk-sturz">
      <p className="zdk-sturz-titel">Alle {DETEKTIV_FAELLE} Fälle gelöst. Dein Rang: {rang(gesamt)}</p>
      <div className="zdk-sturz-zahl" ref={da} aria-label={`${gesamt} Punkte`}><strong>{stand}</strong></div>
      <p>Punkte: {punkte} aus den Fällen und {restPunkte(kasse)} für {kasse} übrige Münzen</p>
      <div className="zdk-sturz-sterne" role="img" aria-label={`${sterne} von ${DETEKTIV_FAELLE} wasserdichte Beweise`}>
        {Array.from({ length: DETEKTIV_FAELLE }, (_, i) => <span key={i} className={i < sterne ? "voll" : ""} style={{ animationDelay: `${0.3 + i * 0.18}s` }}>★</span>)}
      </div>
      <p>{sterne} von {DETEKTIV_FAELLE} Fällen wasserdicht bewiesen, {fehler === 0 ? "keine falsche Anklage" : fehler === 1 ? "1 falsche Anklage" : `${fehler} falsche Anklagen`}</p>
      <p className={"zdk-sturz-rekord" + (neu ? " neu" : "")}>{neu ? (rekord === null ? "Dein erster Bestwert!" : `Neuer Bestwert! Vorher waren es ${rekord}.`) : `Dein Bestwert: ${rekord} Punkte. Schaffst du mehr?`}</p>
      {!fertig && <button type="button" className="button primary" onClick={onFertig}>Fall abschließen</button>}
    </div>
  );
}

function Muenze() {
  return (
    <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" className="zdk-muenze">
      <circle cx="10" cy="10" r="9" /><circle cx="10" cy="10" r="5.5" />
    </svg>
  );
}

interface FallProps {
  nr: number;
  stufe: DetektivStufe;
  fall: DetektivFall;
  r: Runden;
  kasse: number;
  rekord: number | null;
  onMuenzen: (k: number) => void;
  onStrafe: () => void;
  onPunkte: (punkte: number, stern: boolean) => void;
  onAbschluss: () => void;
}

/** eine Rechnung im Beweisblatt: k von n Kugeln in Prozent */
interface Rechnung {
  /** „g:15“ = Spuren bei 15 Kugeln, „s:2“ = Säckchen der Figur 2 */
  id: string;
  k: number;
  n: number;
}

function Fall({ nr, stufe, fall, r, kasse, rekord, onMuenzen, onStrafe, onPunkte, onAbschluss }: FallProps) {
  const [folge, setFolge] = useState<number[]>([]);
  /** Größe des letzten Zugs (für die Flugbahn der neuen Kugeln) */
  const [neu, setNeu] = useState(0);
  const [wahl, setWahl] = useState<number | null>(null);
  const [alibi, setAlibi] = useState<number[]>([]);
  const [geloest, setGeloest] = useState<Beweislage | null>(null);
  const [spannung, setSpannung] = useState(false);
  /** Beweisblatt aufgeschlagen */
  const [blatt, setBlatt] = useState(false);
  const [fertigGerechnet, setFertigGerechnet] = useState<string[]>([]);
  /** Rechenpunkte gibt es je Art nur einmal pro Fall */
  const belohnt = useRef(new Set<string>());
  const uhr = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (uhr.current) clearTimeout(uhr.current); }, []);
  const karten = useRef<(HTMLButtonElement | null)[]>([]);

  const haeuf = haeufigkeiten(fall.farben.length, folge);
  const gezogen = folge.length;
  const ende = geloest !== null || r.vorbei;
  const gesperrt = ende || r.wartet || spannung;
  const pleite = !ende && gezogen === 0 && !reichtFuerFall(stufe, kasse);
  const strafe = DETEKTIV_STRAFE[stufe];
  const offen = DETEKTIV_FAELLE - nr;
  const gewaehlt = wahl === null ? null : fall.verdaechtige[wahl];

  const farbe = beweisFarbe(fall, haeuf);
  const rechnungen: Rechnung[] = wahl === null || gezogen === 0 ? [] : [
    { id: `g:${gezogen}`, k: haeuf[farbe], n: gezogen },
    ...(fall.zeige === "anzahl" ? [{ id: `s:${wahl}:${farbe}`, k: fall.verdaechtige[wahl].kugeln[farbe], n: summe(fall.verdaechtige[wahl].kugeln) }] : []),
  ];
  const offeneRechnung = rechnungen.find((x) => !fertigGerechnet.includes(x.id));

  const ziehe = (k: number) => {
    if (gesperrt || k > kasse) return;
    onMuenzen(-k);
    setFolge((f) => [...f, ...zieheKugeln(fall, k, Math.random)]);
    setNeu(k);
    klang("plopp");
  };

  const aufschlagen = () => {
    if (gesperrt) return;
    // wer keine Münzen mehr hat, darf mit den vorhandenen Spuren anklagen
    if (gezogen < fall.minKugeln && kasse > 0) { r.info(`Ohne Spuren keine Anklage. Ziehe erst mindestens ${fall.minKugeln} Kugeln.`); return; }
    if (wahl === null) { r.info("Tippe zuerst die Figur an, die du verdächtigst."); return; }
    setBlatt(true);
    r.info("Beweisblatt: Rechne aus, dann vergleiche.");
  };

  const gerechnet = (id: string, versuch: number, richtig: boolean) => {
    const art = id[0];
    if (richtig) {
      setFertigGerechnet((x) => [...x, id]);
      if (belohnt.current.has(art)) { r.gut("Richtig gerechnet."); return; }
      belohnt.current.add(art);
      const p = PUNKTE_RECHNEN[Math.min(versuch, PUNKTE_RECHNEN.length - 1)];
      onPunkte(p, false);
      onMuenzen(BEWEIS_MUENZEN);
      r.gut(`Richtig gerechnet: +${p} Punkte und ${BEWEIS_MUENZEN} Münzen zurück.`);
    } else if (versuch === 0) {
      r.daneben("Noch nicht. Teile die Kugeln dieser Farbe durch alle Kugeln und nimm das Ergebnis mal 100.");
    } else {
      setFertigGerechnet((x) => [...x, id]);
      belohnt.current.add(art);
      const x = rechnungen.find((y) => y.id === id)!;
      r.daneben(`So geht es:\n${x.k} : ${x.n} · 100 % ${anteilText(x.k, x.n)}`);
    }
  };

  const klageAn = () => {
    if (gesperrt || wahl === null) return;
    const angeklagt = wahl;
    const urteil = () => {
      setSpannung(false);
      setBlatt(false);
      const name = fall.verdaechtige[angeklagt].name;
      if (angeklagt === fall.taeter) {
        const lage = beweislage(sicherheit(fall, haeuf, angeklagt, alibi));
        const p = fallPunkte(lage, alibi.length > 0, fall.gross);
        setGeloest(lage);
        onPunkte(p, lage === "wasserdicht" && alibi.length === 0);
        r.gut(`Erwischt! ${name} war es. Beweislage: ${BEWEIS_NAME[lage]}. +${p} Punkte${alibi.length ? " (weniger nach falscher Anklage)" : ""}.`);
        const el = karten.current[angeklagt];
        if (el) funken(el, { anzahl: lage === "wasserdicht" ? 36 : 14, weite: 110 });
        klang("fanfare");
      } else {
        setAlibi((a) => [...a, angeklagt]);
        setWahl(null);
        onStrafe();
        r.falsch(`${anklageHinweis(fall, angeklagt, haeuf)} Die falsche Anklage kostet ${strafe} Münzen.`);
      }
    };
    if (wenigBewegung()) { urteil(); return; }
    setSpannung(true);
    r.info(`${fall.verdaechtige[angeklagt].name}, wir prüfen dein Säckchen …`);
    uhr.current = setTimeout(urteil, 1100);
  };

  return (
    <>
      <Auftrag
        angaben={ende
          ? (geloest ? "Die Akte zeigt, wie sicher deine Spuren waren." : "Die Akte zeigt, wie sich der gezogene Anteil beim Ziehen verändert hat.")
          : <>
            Kugel: 1 Münze. Falsche Anklage: {strafe}. Sichere Beweise geben mehr Punkte. Noch <strong>{offen}</strong> {offen === 1 ? "Fall" : "Fälle"}.{nr === 0 && rekord !== null && ` Dein Bestwert: ${rekord} Punkte.`}
            {fall.komplize && <span className={"zdk-komplize" + (nr === KOMPLIZE_AB ? " neu" : "")}>{nr === KOMPLIZE_AB ? "Neu: " : ""}Komplize! Zwei Säckchen sind sich sehr ähnlich.</span>}
          </>}
        kennzahl={<span className="zdk-lohn">Kasse <strong key={kasse}>{kasse}</strong> <Muenze /></span>}
      >
        Fall {nr + 1}: {fall.titel}{fall.gross && <span className="zdk-doppelt">doppelte Punkte</span>}
      </Auftrag>
      <Rueckmeldung r={r} />
      <div className="zdk-raum">
        {ende
          ? <Akte fall={fall} folge={folge} lage={geloest} />
          : blatt && gewaehlt
            ? <Beweisblatt fall={fall} haeuf={haeuf} farbe={farbe} v={gewaehlt} offen={offeneRechnung} gesperrt={spannung} onGerechnet={gerechnet} />
            : <Tatort farben={fall.farben} folge={folge} neu={neu} spannung={spannung} />}
        <div className="zdk-verdaechtige" role="group" aria-label="Verdächtige und ihre Mischungen">
          {fall.verdaechtige.map((v, i) => (
            <Karte
              key={v.figur}
              ref={(el) => { karten.current[i] = el; }}
              v={v}
              farben={fall.farben}
              zeige={fall.zeige}
              gewaehlt={wahl === i && !ende}
              alibi={alibi.includes(i)}
              taeter={ende && i === fall.taeter}
              wackelt={spannung && wahl === i}
              gesperrt={gesperrt || blatt || alibi.includes(i)}
              onClick={() => { setWahl(i); }}
            />
          ))}
        </div>
      </div>
      <Knopfleiste>
        {ende ? (
          geloest !== null && !r.vorbei && (fall.gross
            ? <button type="button" className="button primary" onClick={onAbschluss}>Zum Abschlussbericht</button>
            : <button type="button" className="button primary" onClick={() => r.richtig("Weiter geht es.")}>Nächster Fall</button>)
        ) : pleite ? (
          <>
            <span className="zdk-pleite">Die Münzen reichen nicht für diesen Fall (mindestens {DETEKTIV_MINDEST[stufe]}). Zieh beim nächsten Mal sparsamer.</span>
            <button type="button" className="button primary" onClick={() => r.beenden(false)}>Ermittlung beenden</button>
          </>
        ) : blatt ? (
          <>
            <button type="button" className="button zdk-zieh" disabled={spannung} onClick={() => { setBlatt(false); r.info("Du kannst weiter ziehen oder eine andere Figur antippen."); }}>Zurück zum Tatort</button>
            {!offeneRechnung && <button type="button" className="button primary" disabled={gesperrt} onClick={klageAn}>Anklage erheben</button>}
          </>
        ) : (
          <>
            {SCHRITTE.map((k) => (
              <button key={k} type="button" className="button zdk-zieh" disabled={gesperrt || k > kasse} onClick={() => ziehe(k)}>
                {k} {k === 1 ? "Kugel" : "Kugeln"}
              </button>
            ))}
            <button type="button" className="button primary" disabled={gesperrt} onClick={aufschlagen}>
              {gewaehlt ? `${gewaehlt.name} prüfen` : "Verdacht prüfen"}
            </button>
          </>
        )}
      </Knopfleiste>
    </>
  );
}

/** ein Balken aus 100 %, in die Farben der Mischung geteilt */
function Balken({ titel, werte, farben, farbe, k, n }: { titel: string; werte: number[]; farben: Farbe[]; farbe: number; k: number; n: number }) {
  const p = anteile(werte);
  // die Beweisfarbe steht bei beiden Balken links, damit man die Längen direkt vergleichen kann
  const folge = [farbe, ...farben.map((_, i) => i).filter((i) => i !== farbe)];
  return (
    <div className="zdk-balken">
      <p>{titel}: <strong>{farben[farbe]} {anteilText(k, n)}</strong></p>
      <div role="img" aria-label={`${titel}: ${farben.map((f, i) => `${prozentText(p[i])} ${f}`).join(", ")}`}>
        {folge.map((i) => <span key={farben[i]} className={`zdk-f-${farben[i]}`} style={{ width: `${p[i] * 100}%` }} />)}
      </div>
    </div>
  );
}

interface BlattProps {
  fall: DetektivFall;
  haeuf: number[];
  farbe: number;
  v: Verdaechtig;
  /** die nächste Rechnung; keine = Vergleich */
  offen: Rechnung | undefined;
  gesperrt: boolean;
  onGerechnet: (id: string, versuch: number, richtig: boolean) => void;
}

/** Beweisblatt: erst die Anteile selbst ausrechnen, dann die beiden Balken vergleichen */
function Beweisblatt({ fall, haeuf, farbe, v, offen, gesperrt, onGerechnet }: BlattProps) {
  const n = summe(haeuf);
  const f = fall.farben[farbe];
  if (!offen) {
    return (
      <div className="zdk-blatt">
        <p className="zdk-blatt-kopf">Passt das zusammen?</p>
        <Balken titel="Deine Spuren" werte={haeuf} farben={fall.farben} farbe={farbe} k={haeuf[farbe]} n={n} />
        <Balken titel={v.name} werte={v.kugeln} farben={fall.farben} farbe={farbe} k={v.kugeln[farbe]} n={summe(v.kugeln)} />
        <p className="zdk-blatt-rat">Liegen die Anteile nah beieinander? Passt vielleicht ein anderes Säckchen besser?</p>
      </div>
    );
  }
  return <Rechenfeld key={offen.id} rechnung={offen} farbe={f} wo={offen.id.startsWith("g") ? "spuren" : v.name} gesperrt={gesperrt} onGerechnet={onGerechnet} />;
}

function Rechenfeld({ rechnung, farbe, wo, gesperrt, onGerechnet }: { rechnung: Rechnung; farbe: Farbe; wo: string; gesperrt: boolean; onGerechnet: BlattProps["onGerechnet"] }) {
  const [text, setText] = useState("");
  const versuche = useRef(0);
  const { id, k, n } = rechnung;
  const tippe = (t: string) => {
    if (gesperrt) return;
    if (t === "⌫") setText((x) => x.slice(0, -1));
    else setText((x) => (x.length >= 5 || (t === "," && (x === "" || x.includes(","))) ? x : x + t));
  };
  const pruefe = () => {
    const wert = leseZahl(text);
    if (wert === null || gesperrt) return;
    const richtig = prozentStimmt(k, n, wert);
    onGerechnet(id, versuche.current++, richtig);
    setText("");
  };
  const tasten = useRef({ tippe, pruefe });
  tasten.current = { tippe, pruefe };
  useEffect(() => {
    const taste = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) tasten.current.tippe(e.key);
      else if (e.key === "," || e.key === ".") tasten.current.tippe(",");
      else if (e.key === "Backspace") tasten.current.tippe("⌫");
      else if (e.key === "Enter" && !(e.target instanceof HTMLButtonElement)) tasten.current.pruefe();
    };
    window.addEventListener("keydown", taste);
    return () => window.removeEventListener("keydown", taste);
  }, []);
  return (
    <div className="zdk-blatt">
      <p className="zdk-blatt-kopf">{wo === "spuren" ? `Wie groß ist der Anteil ${FARB_NAME[farbe]} in deinen Spuren?` : `Wie groß ist der Anteil ${FARB_NAME[farbe]} bei ${wo}?`}</p>
      <p className="zdk-blatt-angabe"><i className={`zdk-punkt zdk-f-${farbe}`} /><strong>{k}</strong> von <strong>{n}</strong> Kugeln {wo === "spuren" ? "waren" : "sind"} {farbe}. Runde auf ganze Prozent.</p>
      <div className="zdk-eingabe">
        <output aria-label="Deine Eingabe">{text || "\u00a0"}</output><span>%</span>
        <button type="button" className="button primary" disabled={gesperrt || leseZahl(text) === null} onClick={pruefe}>Prüfen</button>
      </div>
      <div className="zdk-tasten" role="group" aria-label="Zahlenfeld">
        {["1", "2", "3", "4", "5", "⌫", "6", "7", "8", "9", "0", ","].map((t) => (
          <button key={t} type="button" className="button" aria-label={t === "⌫" ? "löschen" : t === "," ? "Komma" : t} disabled={gesperrt} onClick={() => tippe(t)}>{t}</button>
        ))}
      </div>
    </div>
  );
}

/** Kugeln in Zeilen zu höchstens `je` (Farbe für Farbe), als kleines SVG */
function Mischung({ kugeln, farben }: { kugeln: number[]; farben: Farbe[] }) {
  const alle = kugeln.flatMap((n, i) => Array.from({ length: n }, () => farben[i]));
  const je = alle.length > 20 ? 13 : 10;
  const zeilen = Math.ceil(alle.length / je);
  return (
    <svg viewBox={`0 0 ${je * 12} ${zeilen * 12}`} className="zdk-mischung" aria-hidden="true" style={{ aspectRatio: `${je} / ${zeilen}`, width: `${je * 0.82}em` }}>
      {alle.map((f, i) => <circle key={i} cx={(i % je) * 12 + 6} cy={Math.floor(i / je) * 12 + 6} r="5" className={`zdk-f-${f}`} />)}
    </svg>
  );
}

interface KartenProps {
  v: Verdaechtig;
  farben: Farbe[];
  zeige: "prozent" | "anzahl";
  gewaehlt: boolean;
  alibi: boolean;
  taeter: boolean;
  wackelt: boolean;
  gesperrt: boolean;
  onClick: () => void;
  ref: (el: HTMLButtonElement | null) => void;
}

function Karte({ v, farben, zeige, gewaehlt, alibi, taeter, wackelt, gesperrt, onClick, ref }: KartenProps) {
  const n = summe(v.kugeln);
  const text = farben.map((f, i) => (zeige === "prozent" ? `${prozentText(anteile(v.kugeln)[i])} ${f}` : `${v.kugeln[i]} ${f}`));
  return (
    <button
      type="button"
      ref={ref}
      className={"zdk-karte" + (gewaehlt ? " gewaehlt" : "") + (alibi ? " alibi" : "") + (taeter ? " taeter" : "") + (wackelt ? " wackelt" : "")}
      aria-pressed={gewaehlt}
      aria-label={`${v.name}: ${text.join(", ")}${zeige === "anzahl" ? `, zusammen ${n} Kugeln` : ""}${alibi ? ", hat ein Alibi" : ""}`}
      disabled={gesperrt && !taeter}
      onClick={onClick}
    >
      <Gesicht figur={v.figur} />
      <span className="zdk-karte-text">
        <span className="zdk-name">{v.name}</span>
        <Mischung kugeln={v.kugeln} farben={farben} />
        <span className="zdk-rezept">
          {farben.map((f, i) => <span key={f}><i className={`zdk-punkt zdk-f-${f}`} />{text[i]}</span>)}
        </span>
      </span>
      {alibi && <span className="zdk-stempel alibi">Alibi</span>}
      {taeter && <span className="zdk-stempel erwischt">War’s!</span>}
    </button>
  );
}

const ROHR_H = 232;
const ROHR_B = 84;

/** größter Durchmesser, mit dem `m` Kugeln in ein Rohr passen */
function durchmesser(m: number): number {
  for (let d = 20; d > 6; d -= 0.5) if (Math.ceil(m / Math.floor((ROHR_B - 6) / d)) * d <= ROHR_H - 8) return d;
  return 6;
}

/** Schreibtisch im Lampenlicht: das Säckchen und je Farbe ein Glasrohr, in dem sich die gezogenen Kugeln sammeln */
function Tatort({ farben, folge, neu, spannung }: { farben: Farbe[]; folge: number[]; neu: number; spannung: boolean }) {
  const haeuf = haeufigkeiten(farben.length, folge);
  const d = durchmesser(Math.max(24, ...haeuf));
  const jeZeile = Math.floor((ROHR_B - 6) / d);
  const rohrX = (i: number) => (farben.length === 2 ? 232 + i * 118 : 194 + i * 98);
  const boden = 278;
  const flug = folge.slice(folge.length - Math.min(neu, 8));
  return (
    <div className="zdk-tatort">
      <svg viewBox="0 0 490 340" role="img" aria-label={`${folge.length} Kugeln gezogen: ${farben.map((f, i) => `${haeuf[i]} ${f}`).join(", ")}`}>
        <rect x="0" y="0" width="490" height="340" rx="18" className="zdk-wand" />
        <path d="M70 0 L170 0 L300 316 L-10 316 Z" className="zdk-licht" />
        <path d="M96 0 h48 l8 16 h-64 Z" className="zdk-lampe" />
        <rect x="0" y="290" width="490" height="50" className="zdk-tisch" />
        <rect x="0" y="290" width="490" height="7" className="zdk-tischkante" />
        {/* Säckchen */}
        <g className={spannung ? "zdk-sack wackelt" : "zdk-sack"} key={"sack" + folge.length}>
          <path d="M60 176 C30 204 6 262 40 290 L150 290 C186 262 162 204 130 176 Z" className="zdk-sack-bauch" />
          <path d="M62 176 L48 150 Q72 162 96 152 Q120 162 142 150 L128 176 Z" className="zdk-sack-bauch" />
          <rect x="60" y="171" width="70" height="10" rx="5" className="zdk-sack-band" />
          <text x="95" y="250" textAnchor="middle" className="zdk-frage">?</text>
        </g>
        <g className="zdk-schild">
          <rect x="30" y="300" width="130" height="28" rx="6" />
          <text x="95" y="319" textAnchor="middle">Tatort-Säckchen</text>
        </g>
        {farben.map((f, i) => {
          const x = rohrX(i);
          return (
            <g key={f}>
              {Array.from({ length: haeuf[i] }, (_, k) => {
                const neuHier = k >= haeuf[i] - flug.filter((c) => c === i).length;
                return (
                  <circle
                    key={k}
                    cx={x + 3 + (k % jeZeile) * d + d / 2 + (ROHR_B - 6 - jeZeile * d) / 2}
                    cy={boden - 3 - Math.floor(k / jeZeile) * d - d / 2}
                    r={d / 2 - 0.6}
                    className={`zdk-f-${f}${neuHier ? " zdk-landet" : ""}`}
                  />
                );
              })}
              <path d={`M${x} ${boden - ROHR_H} v${ROHR_H - 12} q0 12 12 12 h${ROHR_B - 24} q12 0 12 -12 v${-(ROHR_H - 12)}`} className="zdk-rohr" />
              <path d={`M${x + 9} ${boden - ROHR_H + 8} v${ROHR_H - 30}`} className="zdk-glanz" />
              <rect x={x + 2} y="297" width={ROHR_B - 4} height="34" rx="8" className="zdk-zahlschild" />
              <text x={x + ROHR_B / 2} y="321" textAnchor="middle" className="zdk-zahl"><tspan className="zdk-zahl-gross">{haeuf[i]}</tspan> {f}</text>
            </g>
          );
        })}
        {!wenigBewegung() && flug.map((c, k) => (
          <circle
            key={`${folge.length}-${k}`}
            cx="95" cy="160" r="9"
            className={`zdk-f-${farben[c]} zdk-flug`}
            style={{ "--dx": `${rohrX(c) + ROHR_B / 2 - 95}px`, animationDelay: `${k * 45}ms` } as CSSProperties}
          />
        ))}
        <text x="340" y="28" textAnchor="middle" className="zdk-gesamt">gezogen: {folge.length}</text>
      </svg>
    </div>
  );
}

/** Auflösung: Mischung im Säckchen neben den Spuren, dazu der Verlauf der relativen Häufigkeiten */
function Akte({ fall, folge, lage }: { fall: DetektivFall; folge: number[]; lage: Beweislage | null }) {
  const taeter = fall.verdaechtige[fall.taeter];
  const wahr = anteile(taeter.kugeln);
  const n = folge.length;
  const haeuf = haeufigkeiten(fall.farben.length, folge);
  const X = (k: number) => 52 + ((k - 1) / Math.max(1, n - 1)) * 420;
  const Y = (a: number) => 12 + (1 - a) * 100;
  // die zweitbeste Erklärung: zu wem hätten die Spuren noch gepasst?
  const anders = besteWahl(fall, haeuf, [fall.taeter]);
  const linien = fall.farben.map((_, i) => {
    let c = 0;
    return folge.map((x, k) => { if (x === i) c++; return `${X(k + 1).toFixed(1)},${Y(c / (k + 1)).toFixed(1)}`; }).join(" ");
  });
  return (
    <div className="zdk-akte">
      <p className="zdk-akte-kopf">Akte: Das Säckchen gehört {taeter.name}.</p>
      {lage && (
        <p className={"zdk-lage " + lage}>
          <strong>Beweislage {BEWEIS_NAME[lage]}.</strong>{" "}
          {lage === "wasserdicht"
            ? `Deine ${n} Kugeln passen klar besser zu ${taeter.name} als zu allen anderen.`
            : `Deine ${n} Kugeln hätten auch zu ${fall.verdaechtige[anders].name} passen können. Mehr Kugeln machen den Beweis sicherer.`}
        </p>
      )}
      {n > 0 && (
        <svg viewBox="0 0 490 136" role="img" aria-label="Verlauf der relativen Häufigkeiten, gestrichelt die wahren Anteile">
          {[0, 0.5, 1].map((a) => (
            <g key={a}>
              <line x1="52" x2="472" y1={Y(a)} y2={Y(a)} className="zdk-gitter" />
              <text x="46" y={Y(a) + 5} textAnchor="end" className="zdk-achse">{a * 100} %</text>
            </g>
          ))}
          {fall.farben.map((f, i) => (
            <g key={f}>
              <line x1="52" x2="472" y1={Y(wahr[i])} y2={Y(wahr[i])} className={`zdk-wahr zdk-s-${f}`} />
              <polyline points={linien[i]} pathLength={1} className={`zdk-kurve zdk-s-${f}`} />
            </g>
          ))}
          <text x="52" y="132" className="zdk-achse">1. Kugel</text>
          <text x="472" y="132" textAnchor="end" className="zdk-achse">{n}. Kugel</text>
        </svg>
      )}
      <table className="zdk-tabelle">
        <thead><tr><th scope="col">Farbe</th><th scope="col">gezogen</th><th scope="col">im Säckchen</th></tr></thead>
        <tbody>
          {fall.farben.map((f, i) => (
            <tr key={f}>
              <th scope="row"><i className={`zdk-punkt zdk-f-${f}`} />{f}</th>
              <td>{n > 0 ? `${haeuf[i]} von ${n} ${anteilText(haeuf[i], n)}` : "nichts"}</td>
              <td>{taeter.kugeln[i]} von {summe(taeter.kugeln)} {anteilText(taeter.kugeln[i], summe(taeter.kugeln))}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="zdk-merke">Je mehr Kugeln, desto näher liegt der gezogene Anteil meistens am Anteil im Säckchen.</p>
    </div>
  );
}

export function DetektivVorschau() {
  return (
    <svg className="spiel-vorschau zdk-vorschau" viewBox="0 0 330 120" role="img" aria-label="Vorschau: ein Säckchen, gezogene Kugeln und zwei Verdächtige">
      <path d="M40 46 C20 66 8 96 30 110 L100 110 C122 96 110 66 90 46 Z" className="zdk-sack-bauch" />
      <rect x="42" y="40" width="46" height="8" rx="4" className="zdk-sack-band" />
      <text x="65" y="92" textAnchor="middle" className="zdk-frage">?</text>
      {["rot", "rot", "blau", "rot", "gelb"].map((f, i) => <circle key={i} cx={128 + i * 20} cy={104 - (i % 2) * 4} r="9" className={`zdk-f-${f}`} />)}
      <g transform="translate(140 14)"><Gesicht figur="fuchs" groesse={62} /></g>
      <g transform="translate(232 14)"><Gesicht figur="eule" groesse={62} /></g>
    </svg>
  );
}
