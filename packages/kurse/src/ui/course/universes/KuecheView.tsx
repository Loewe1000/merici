import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createState } from "../../../course/engine";
import {
  mittlereWartezeit,
  type KuecheBalken,
  type KuecheSchritt,
  type KuecheSetup,
  type KuecheState,
  type KuecheZeile,
} from "../../../course/universes/kueche";
import { LOOK_COLORS, pageLook } from "../gardenAssets/nutrottoLook";
import type { UniverseViewProps } from "./UniverseView";
import "./kueche.css";

/**
 * Nutrottos Küche: oben die Rezeptkarte (Kärtchen mit Pfeilen für „braucht“), darunter der Zeitplan (eine Zeile je
 * Nutrotto, Platte und Ofen) und, wenn Platz ist, ein kleines Küchenbild. Alles wird in Pixeln auf die vorhandene
 * Fläche gerechnet, damit nichts scrollt und kein Text kleiner als 12 px wird.
 */

/** So lange dauert eine Küchenminute in der Animation (bei Tempo 1). */
const MS_JE_MINUTE = 120;

const zahl = (n: number) => String(Math.round(n * 100) / 100).replace(".", ",");
const klemme = (von: number, wert: number, bis: number) => Math.min(bis, Math.max(von, wert));
let messer: CanvasRenderingContext2D | null | undefined;
/** Textbreite in der App-Schrift (halbfett), für „passt das hinein?“ und mittige Zeilen mit Symbol. */
function breite(text: string, fs: number) {
  if (messer === undefined) {
    messer = document.createElement("canvas").getContext("2d");
    if (messer) messer.font = `600 100px ${getComputedStyle(document.body).fontFamily}`;
  }
  return messer ? (messer.measureText(text).width * fs) / 100 : text.length * fs * 0.57;
}
const wenigerBewegung = () =>
  typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Die angezeigte Uhr läuft der Welt-Uhr weich hinterher; solange meldet die Ansicht „beschäftigt“. */
function useUhr(uhr: number, speed: number, onBusy: (busy: boolean) => void) {
  const [zeit, setZeit] = useState(uhr);
  const gezeigt = useRef(uhr);
  const tempo = useRef(speed);
  tempo.current = speed;
  const busy = useRef(onBusy);
  busy.current = onBusy;
  useLayoutEffect(() => {
    const von = gezeigt.current;
    const setze = (wert: number) => {
      gezeigt.current = wert;
      setZeit(wert);
    };
    // Zurücksetzen und „weniger Bewegung“: sofort.
    if (uhr <= von || wenigerBewegung()) {
      setze(uhr);
      return undefined;
    }
    const dauer = Math.min(1500, (uhr - von) * MS_JE_MINUTE) / Math.max(tempo.current, 0.25);
    const start = performance.now();
    let bild = 0;
    busy.current(true);
    const takt = (jetzt: number) => {
      const t = klemme(0, (jetzt - start) / dauer, 1);
      setze(von + (uhr - von) * t);
      if (t < 1) bild = requestAnimationFrame(takt);
      else busy.current(false);
    };
    bild = requestAnimationFrame(takt);
    return () => {
      cancelAnimationFrame(bild);
      busy.current(false);
    };
  }, [uhr]);
  return Math.min(zeit, uhr);
}

function useMass() {
  const [element, setElement] = useState<HTMLDivElement | null>(null);
  const [mass, setMass] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    if (!element) return undefined;
    const miss = () => setMass({ w: element.clientWidth, h: element.clientHeight });
    const beobachter = new ResizeObserver(miss);
    beobachter.observe(element);
    miss();
    return () => beobachter.disconnect();
  }, [element]);
  return [setElement, mass] as const;
}

export default function KuecheView({ task, state, speed, onAnimationBusyChange, onReady }: UniverseViewProps) {
  const setup = task.universeSetup as KuecheSetup;
  const anfang = useMemo(() => createState(task).universe as KuecheState, [task]);
  const welt = (state.universe ?? anfang) as KuecheState;
  useEffect(() => {
    onReady?.(true);
    return () => onReady?.(false);
  }, [onReady, task]);
  const zeit = useUhr(welt.uhr, speed, onAnimationBusyChange);
  const [ref, mass] = useMass();
  const [gewaehlt, setGewaehlt] = useState<number | null>(null);
  useEffect(() => setGewaehlt(null), [task, welt.balken.length]);
  const figur = pageLook() === "nutrina" ? "Nutrina" : "Nutrotto";

  return (
    <div className="ku-view" role="group" aria-label={`Küche, Minute ${welt.uhr}`}>
      <Zettel setup={setup} welt={welt} zeit={zeit} geschafft={state.status === "success"} />
      <div className="ku-flaeche" ref={ref}>
        {mass.w > 0 && mass.h > 0 && (
          <Plan
            setup={setup}
            welt={welt}
            zeit={zeit}
            w={mass.w}
            h={mass.h}
            figur={figur}
            gewaehlt={gewaehlt}
            waehle={setGewaehlt}
          />
        )}
      </div>
      <ul className="ku-nur-vorlesen">
        {welt.balken.map((b, i) => (
          <li key={i}>{balkenText(b, figur)}</li>
        ))}
      </ul>
    </div>
  );
}

const ortName = (zeile: KuecheZeile, figur: string) =>
  ({ nutrotto: figur, platte1: "Platte 1", platte2: "Platte 2", ofen: "Ofen" })[zeile];

const balkenText = (b: KuecheBalken, figur: string) =>
  `${b.schritt}: ${ortName(b.zeile, figur)}, Minute ${b.von} bis ${b.bis}`;

// ------------------------------------------------------------------ Bestellzettel

/** Ein Teller lohnt nur, wenn ein Gericht anders heißt als sein einziger Schritt. */
const hatTeller = (setup: KuecheSetup) =>
  Object.entries(setup.gerichte).some(([g, s]) => s.length !== 1 || s[0] !== g);

/** Bestellungen mit Häkchen und Servierminute, nur wenn Teller, Plan und „Eingabe“ das nicht schon zeigen. */
function Zettel({
  setup,
  welt,
  zeit,
  geschafft,
}: {
  setup: KuecheSetup;
  welt: KuecheState;
  zeit: number;
  geschafft: boolean;
}) {
  const chips: { gericht: string; minute?: number }[] = [];
  // Teller zählen selbst mit; dann braucht es die Liste nur, wenn die Reihenfolge zählt.
  const zaehlt = !hatTeller(setup) || setup.reihenfolge;
  if (zaehlt && !setup.inputs && !setup.mengeUnbekannt && new Set(setup.bestellung).size > 1) {
    const offen = welt.serviert.filter((s) => s.minute <= zeit);
    for (const gericht of setup.bestellung) {
      const i = offen.findIndex((s) => s.gericht === gericht);
      chips.push({ gericht, minute: i < 0 ? undefined : offen.splice(i, 1)[0].minute });
    }
  }
  let vergleich: ReactNode = null;
  if (setup.ausgaben && geschafft) {
    const dauern = setup.bestellung.map((g) => setup.schritte[g].dauer);
    const werte = [{ name: "Zettelreihenfolge", wert: mittlereWartezeit(dauern) }];
    if (setup.ausgaben === "beide")
      werte.push({ name: "Kurze zuerst", wert: mittlereWartezeit([...dauern].sort((a, b) => a - b)) });
    const groesste = Math.max(...werte.map((x) => x.wert));
    vergleich = (
      <div className="ku-vergleich" aria-label="Durchschnittliche Wartezeit">
        {werte.map((x) => (
          <span key={x.name}>
            <i style={{ width: `${(x.wert / groesste) * 100}%` }} />
            <b>
              {x.name}: {zahl(x.wert)} Min.
            </b>
          </span>
        ))}
      </div>
    );
  }
  if (!chips.length && !vergleich) return null;
  return (
    <div className="ku-kopf">
      {chips.length > 0 && (
        <ul className="ku-zettel" aria-label="Bestellungen">
          <li className="ku-zettel-titel">Bestellt:</li>
          {chips.map((c, i) => (
            <li key={i} className={c.minute === undefined ? "ku-chip" : "ku-chip is-da"}>
              {c.gericht}
              {c.minute !== undefined && <b>✓ {c.minute}</b>}
            </li>
          ))}
        </ul>
      )}
      {vergleich}
    </div>
  );
}

// ------------------------------------------------------------------ Plan (Rezeptkarte, Zeitplan, Küchenbild)

interface Karte {
  name: string;
  schritt?: KuecheSchritt;
  braucht: string[];
  spalte: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Spalte = wie viele Schritte davor liegen; Gerichte stehen als Teller ganz rechts. */
function karten(setup: KuecheSetup) {
  const tiefe = new Map<string, number>();
  const tiefeVon = (name: string): number => {
    let t = tiefe.get(name);
    if (t === undefined) {
      tiefe.set(name, 0);
      t = Math.max(0, ...(setup.schritte[name].braucht ?? []).map((b) => tiefeVon(b) + 1));
      tiefe.set(name, t);
    }
    return t;
  };
  const spalten: Omit<Karte, "x" | "y" | "w" | "h">[][] = [];
  const teller = hatTeller(setup);
  const letzte = Math.max(...Object.keys(setup.schritte).map(tiefeVon));
  // Von hinten gelegt: Was gebraucht wird, steht direkt vor seinem Abnehmer, der Rest direkt vor den Tellern.
  // So läuft kein Pfeil hinter einer anderen Karte durch.
  const spalteVon = (name: string): number => {
    const abnehmer = Object.keys(setup.schritte).filter((n) => setup.schritte[n].braucht?.includes(name));
    if (abnehmer.length) return Math.min(...abnehmer.map(spalteVon)) - 1;
    return teller ? letzte : tiefeVon(name);
  };
  for (const [name, schritt] of Object.entries(setup.schritte)) {
    const spalte = spalteVon(name);
    (spalten[spalte] ??= []).push({ name, schritt, braucht: schritt.braucht ?? [], spalte });
  }
  if (teller) {
    const spalte = spalten.length;
    spalten[spalte] = Object.entries(setup.gerichte).map(([name, braucht]) => ({ name, braucht, spalte }));
  }
  return spalten;
}

function Plan({
  setup,
  welt,
  zeit,
  w,
  h,
  figur,
  gewaehlt,
  waehle,
}: {
  setup: KuecheSetup;
  welt: KuecheState;
  zeit: number;
  w: number;
  h: number;
  figur: string;
  gewaehlt: number | null;
  waehle: (i: number | null) => void;
}) {
  const id = useId().replace(/:/g, "");
  const spalten = karten(setup);
  const zeilen: KuecheZeile[] = [
    "nutrotto",
    ...(["platte1", "platte2"] as const).slice(0, setup.platten),
    ...(setup.ofen ? (["ofen"] as const) : []),
  ];
  const klein = w < 520;
  // Vor der Ansage darf nichts die gesuchte Minute verraten.
  const ziel = setup.ansage && welt.ansage === null ? undefined : setup.ziel;

  // Ohne Pfeile liegen die Karten nebeneinander statt in einer Spalte.
  const flach = spalten.length === 1;
  const proReihe = flach ? Math.min(spalten[0].length, Math.max(2, Math.floor(w / 88))) : spalten.length;
  const kartenReihen = flach
    ? Math.ceil(spalten[0].length / proReihe)
    : Math.max(...spalten.map((s) => s.length));

  // Maßstab: natürliche Höhe bei Faktor 1, dann an die Fläche anpassen.
  const natur = kartenReihen * 42 + (kartenReihen - 1) * 7 + 14 + 24 + zeilen.length * 34 + 26;
  const faktor = Math.min(w / 560, h / natur);
  const s = klemme(1, faktor, 1.9);
  const eng = faktor < 1;
  const fs = Math.round(klemme(12, 13.5 * s, 24));

  // Wenn es eng wird, schrumpfen Karten und Zeilen bis zur Untergrenze (zwei bzw. eine Zeile mit 12 px).
  const k = eng ? Math.max(0, faktor) : 1;
  // Wenige Zeilen dürfen höher werden, wenn die Fläche es hergibt.
  const hoehenFaktor = Math.min(s * (zeilen.length < 3 ? 1.4 : 1.2), h / natur);
  const kh = eng ? Math.max(31, 42 * k) : 42 * hoehenFaktor;
  const ky = eng ? Math.max(5, 7 * k) : 7 * s;
  const zh = eng ? Math.max(19, 34 * k) : 34 * hoehenFaktor;
  const achse = fs + (eng ? 6 : 12);
  const abstand = eng ? 6 : 14 * s;

  const rezeptH = kartenReihen * kh + (kartenReihen - 1) * ky + 6;
  const ablage = eng ? 8 : 12 * s;
  const planH = achse + zeilen.length * zh + ablage + 2;
  const textH = eng ? 0 : fs + 10;
  const rest = h - rezeptH - abstand - planH - textH;
  const bildH = !klein && rest >= 58 ? Math.min(rest - 4, 120 * s) : 0;
  const gesamt = rezeptH + abstand + planH + textH + (bildH ? bildH + 4 : 0);
  // Passt es selbst eng nicht, verkleinert sich die Zeichnung als Ganzes (nur auf sehr niedrigen Flächen).
  const hoch = Math.max(h, gesamt);
  // Freie Höhe verteilt sich nach oben und unten, das Küchenbild schließt direkt an den Plan an.
  const oben = Math.max(0, (h - gesamt) * 0.4);

  // Rezeptkarte legen
  const spaltenZahl = flach ? proReihe : spalten.length;
  const bedarf = flach
    ? []
    : spalten.map((spalte) =>
        Math.max(
          ...spalte.map((k) =>
            k.schritt
              ? Math.max(breite(k.name, fs), fs + 5 + breite(dauerText(k.schritt, setup), fs)) + 10
              : Math.max(breite(k.name, fs), breite("✓ 0 serviert", fs)) + 14,
          ),
        ),
      );
  const summe = bedarf.reduce((a, b) => a + b, 0);
  let gx = klemme(12, w * 0.055, 64);
  if (summe + (spaltenZahl - 1) * gx > w - 4) gx = 10;
  const platz = w - 4 - (spaltenZahl - 1) * gx;
  const gleich = Math.min(190 * s, platz / spaltenZahl);
  // Gleich breite Karten, solange jeder Text hineinpasst; sonst bekommt jede Spalte, was sie braucht.
  const breiten =
    flach || bedarf.every((b) => b <= gleich)
      ? Array<number>(spaltenZahl).fill(gleich)
      : bedarf.map((b) => (summe <= platz ? b + (platz - summe) / spaltenZahl : (b * platz) / summe));
  const gesamtBreite = breiten.reduce((a, b) => a + b, 0) + (spaltenZahl - 1) * gx;
  const spaltenX = breiten.map((_, i) => (w - gesamtBreite) / 2 + breiten.slice(0, i).reduce((a, b) => a + b + gx, 0));
  const alle: Karte[] = spalten.flatMap((spalte, c) =>
    spalte.map((karte, r) => {
      const reihe = flach ? Math.floor(r / proReihe) : r;
      const versatz = flach ? 0 : ((kartenReihen - spalte.length) * (kh + ky)) / 2;
      return {
        ...karte,
        x: spaltenX[flach ? r % proReihe : c],
        y: 5 + versatz + reihe * (kh + ky),
        w: breiten[flach ? r % proReihe : c],
        h: kh,
      };
    }),
  );
  const schrittKarten = new Map(alle.filter((a) => a.schritt).map((a) => [a.name, a]));

  return (
    <svg
      className="ku-svg"
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${hoch}`}
      style={{ fontSize: fs }}
      role="img"
      aria-label={`Rezeptkarte und Zeitplan, Minute ${welt.uhr}${ziel === undefined ? "" : `, Ziel Minute ${ziel}`}`}
      onClick={() => waehle(null)}
    >
      <defs>
        <marker id={`${id}-pfeil`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
          <path d="M0 0 L10 5 L0 10 Z" className="ku-pfeilkopf" />
        </marker>
        <pattern id={`${id}-streifen`} width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="3" height="9" className="ku-streifen" />
        </pattern>
        <pattern id={`${id}-kaputt`} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
          <rect width="2" height="8" className="ku-kaputt-strich" />
        </pattern>
      </defs>

      <g transform={`translate(0 ${oben})`}>
      <g aria-label="Rezeptkarte">
        {alle.flatMap((ziel) =>
          ziel.braucht.map((b) => {
            const q = schrittKarten.get(b);
            if (!q) return null;
            const x1 = q.x + q.w,
              y1 = q.y + q.h / 2,
              x2 = ziel.x - 1,
              y2 = ziel.y + ziel.h / 2;
            const m = Math.max(10, (x2 - x1) / 2);
            return (
              <path
                key={`${b}-${ziel.spalte}-${ziel.name}`}
                className="ku-pfeil"
                d={`M${x1} ${y1} C ${x1 + m} ${y1} ${x2 - m} ${y2} ${x2} ${y2}`}
                markerEnd={`url(#${id}-pfeil)`}
              />
            );
          }),
        )}
        {alle.map((karte) =>
          karte.schritt ? (
            <SchrittKarte key={karte.name} karte={karte} setup={setup} welt={welt} zeit={zeit} fs={fs} id={id} />
          ) : (
            <Teller key={`g-${karte.name}`} karte={karte} setup={setup} welt={welt} zeit={zeit} fs={fs} />
          ),
        )}
      </g>

      <Zeitplan
        setup={setup}
        ziel={ziel}
        ansage={textH === 0 ? welt.ansage : null}
        welt={welt}
        zeit={zeit}
        zeilen={zeilen}
        y={rezeptH + abstand}
        w={w}
        zh={zh}
        ablage={ablage}
        achse={achse}
        fs={fs}
        klein={klein}
        figur={figur}
        id={id}
        gewaehlt={gewaehlt}
        waehle={waehle}
      />

      {textH > 0 && (
        <text x={w / 2} y={rezeptH + abstand + planH + fs + 2} textAnchor="middle" className="ku-satz">
          {satz(welt, zeit, gewaehlt, figur)}
        </text>
      )}

      {bildH > 0 && (
        <Kueche setup={setup} welt={welt} zeit={zeit} y={rezeptH + abstand + planH + textH + 4} w={w} h={bildH} />
      )}
      </g>

      {/* Auf engen Flächen erscheint der Satz zum angetippten Balken als Zettelchen über der Rezeptkarte. */}
      {textH === 0 && gewaehlt !== null && welt.balken[gewaehlt] && (
        <g className="ku-tipp">
          <rect x={2} y={2} width={w - 4} height={fs + 12} rx={8} />
          <text x={w / 2} y={fs + 7} textAnchor="middle">
            {balkenText(welt.balken[gewaehlt], figur)}
          </text>
        </g>
      )}
    </svg>
  );
}

function satz(welt: KuecheState, zeit: number, gewaehlt: number | null, figur: string) {
  const text = geschehen(welt, zeit, gewaehlt, figur);
  return welt.ansage === null ? text : `Angesagt: ${zahl(welt.ansage)}. ${text}`;
}

function geschehen(welt: KuecheState, zeit: number, gewaehlt: number | null, figur: string) {
  if (gewaehlt !== null && welt.balken[gewaehlt]) return balkenText(welt.balken[gewaehlt], figur);
  if (!welt.balken.length) return "Hier entsteht dein Zeitplan.";
  const laufend = welt.balken.filter((b) => b.von <= zeit && b.bis > zeit);
  const minute = `Minute ${Math.floor(zeit)}`;
  if (laufend.length)
    return `${minute}: ${laufend.map((b) => `${b.schritt} (${ortName(b.zeile, figur)})`).join(", ")}`;
  const s = welt.serviert[welt.serviert.length - 1];
  return s && s.minute >= Math.floor(zeit) ? `Minute ${s.minute}: „${s.gericht}“ serviert.` : "Tippe auf einen Balken, um ihn zu lesen.";
}

// ------------------------------------------------------------------ Karten

/** Eckig mit runden Ecken für Handarbeit, Achteck für Geräte. */
function form(k: { x: number; y: number; w: number; h: number }, geraet: boolean) {
  const { x, y, w, h } = k;
  if (geraet) {
    const c = Math.min(12, h * 0.28, w / 3);
    return `M${x + c} ${y}H${x + w - c}L${x + w} ${y + c}V${y + h - c}L${x + w - c} ${y + h}H${x + c}L${x} ${y + h - c}V${y + c}Z`;
  }
  const r = Math.min(10, h * 0.25, w / 2);
  return `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`;
}

const dauerText = (schritt: KuecheSchritt, setup: KuecheSetup) =>
  `${schritt.dauer} Min.${schritt.ergibt === undefined ? "" : ` ×${setup.mengeUnbekannt ? "?" : schritt.ergibt}`}`;

/** Reicht die Karte nicht, wird der Text schmaler statt kleiner. */
const stauche = (text: string, fs: number, platz: number) =>
  breite(text, fs) > platz ? { textLength: platz, lengthAdjust: "spacingAndGlyphs" } : {};

function SchrittKarte({
  karte,
  setup,
  welt,
  zeit,
  fs,
  id,
}: {
  karte: Karte;
  setup: KuecheSetup;
  welt: KuecheState;
  zeit: number;
  fs: number;
  id: string;
}) {
  const { name, x, y, w, h } = karte;
  const schritt = karte.schritt!;
  const balken = welt.balken.filter((b) => b.schritt === name);
  const laeuft = balken.find((b) => b.von <= zeit && b.bis > zeit);
  const fertig = balken.some((b) => b.bis <= zeit);
  const vorrat = welt.vorrat[name]?.filter((t) => t <= zeit) ?? [];
  const kaputt = schritt.frisch !== undefined && vorrat.length > 0 && zeit > vorrat[0] + schritt.frisch;
  const zustand = kaputt ? "is-kaputt" : laeuft ? "is-laeuft" : vorrat.length ? "is-bereit" : "";
  const anteil = laeuft ? (zeit - laeuft.von) / (laeuft.bis - laeuft.von) : 0;

  const lang = dauerText(schritt, setup);
  const symbol = fs + 1;
  const platz = w - symbol - 12;
  const zusatz =
    schritt.frisch === undefined
      ? ""
      : ((schritt.frisch === 0 ? [" · sofort raus"] : [` · hält ${schritt.frisch} Min.`, ` · hält ${schritt.frisch}`]).find(
          (t) => breite(lang + t, fs) <= platz,
        ) ?? "");
  const zeile2 = lang + zusatz;
  const b2 = symbol + 4 + breite(zeile2, fs);
  const geraet = schritt.art !== "hand";
  const art = schritt.art === "hand" ? "von Hand" : schritt.art === "herd" ? "auf dem Herd" : "im Ofen";
  const marke = kaputt ? "✗" : vorrat.length > 1 ? `✓ ${vorrat.length}` : vorrat.length || (fertig && !laeuft) ? "✓" : "";
  const mb = Math.max(fs + 4, breite(marke, fs) + 8);
  // Die Marke steht an der Ecke; auf niedrigen, breiten Karten innen rechts, damit sie die Karte darüber nicht berührt.
  const innen = h < 38 && w >= Math.max(breite(name, fs), b2) + 2 * (mb + 6);
  const mx = innen ? x + w - mb - 5 : x + w - mb + 3;
  const my = innen ? y + (h - fs - 4) / 2 : y - 5;
  // Auf schmalen Karten würde die Marke den Namen verdecken: dann steht sie anstelle des Symbols (die Form zeigt Hand oder Gerät).
  const schmal = !!marke && !innen && breite(name, fs) > w - 2 * mb + 6;

  return (
    <g className={`ku-karte ${zustand}`}>
      <title>{`${name}: ${art}, ${schritt.dauer} Minuten${schritt.frisch === undefined ? "" : `, darf höchstens ${schritt.frisch} Minuten stehen`}`}</title>
      <path d={form(karte, geraet)} className="ku-karte-flaeche" />
      {kaputt && <path d={form(karte, geraet)} fill={`url(#${id}-kaputt)`} />}
      {laeuft && (
        <rect x={x + 12} y={y + h - 4} width={Math.max(2, (w - 24) * anteil)} height={3} rx={1.5} className="ku-fortschritt" />
      )}
      <text x={x + w / 2} y={y + h / 2 - 2} textAnchor="middle" className="ku-name" {...stauche(name, fs, w - 6)}>
        {name}
      </text>
      {schmal ? (
        <text x={x + (w - b2) / 2 + symbol / 2} y={y + h / 2 + fs} textAnchor="middle" className="ku-haken">
          {marke.charAt(0)}
        </text>
      ) : (
        <Symbol art={schritt.art} x={x + (w - b2) / 2} y={y + h / 2 + 1} g={symbol} />
      )}
      <text x={x + (w - b2) / 2 + symbol + 4} y={y + h / 2 + fs} className="ku-dauer">
        {zeile2}
      </text>
      {marke && !schmal && (
        <g className="ku-marke">
          <rect x={mx} y={my} width={mb} height={fs + 4} rx={(fs + 4) / 2} />
          <text x={mx + mb / 2} y={my + fs} textAnchor="middle">
            {marke}
          </text>
        </g>
      )}
    </g>
  );
}

/** Ein Gericht: Teller mit Namen; serviert zählt mit. */
function Teller({
  karte,
  setup,
  welt,
  zeit,
  fs,
}: {
  karte: Karte;
  setup: KuecheSetup;
  welt: KuecheState;
  zeit: number;
  fs: number;
}) {
  const { name, x, y, w, h } = karte;
  const serviert = welt.serviert.filter((s) => s.gericht === name && s.minute <= zeit).length;
  const bestellt = setup.bestellung.filter((g) => g === name).length;
  const stand = setup.mengeUnbekannt
    ? serviert
      ? `✓ ${serviert} serviert`
      : "Gericht"
    : bestellt > 1
      ? `${serviert >= bestellt ? "✓ " : ""}${serviert} von ${bestellt}`
      : serviert
        ? "✓ serviert"
        : "Gericht";
  return (
    <g className={`ku-teller ${serviert && serviert >= bestellt ? "is-da" : ""}`}>
      <rect x={x} y={y} width={w} height={h} rx={h / 2} className="ku-teller-rand" />
      <rect x={x + 3} y={y + 3} width={w - 6} height={h - 6} rx={(h - 6) / 2} className="ku-teller-innen" />
      <text x={x + w / 2} y={y + h / 2 - 2} textAnchor="middle" className="ku-name" {...stauche(name, fs, w - 8)}>
        {name}
      </text>
      <text x={x + w / 2} y={y + h / 2 + fs - 1} textAnchor="middle" className="ku-dauer">
        {stand}
      </text>
    </g>
  );
}

function Symbol({ art, x, y, g }: { art: KuecheSchritt["art"]; x: number; y: number; g: number }) {
  return (
    <g className="ku-symbol" transform={`translate(${x} ${y}) scale(${g / 16})`} aria-hidden="true">
      {art === "hand" ? (
        <path d="M4 15 C2 12 1 10 1.500 9 C2.500 8 4 9.500 4.500 10.500 V3.500 C4.500 2 6.500 2 6.500 3.500 V8 V2 C6.500 .500 8.500 .500 8.500 2 V8 V3 C8.500 1.500 10.500 1.500 10.500 3 V8.500 V5 C10.500 3.500 12.500 3.500 12.500 5 V11 C12.500 13 11.500 14 11 15 Z" />
      ) : art === "herd" ? (
        <path d="M8 1 C9 4.500 13 6 13 10 C13 13 10.800 15 8 15 C5.200 15 3 13 3 10 C3 8 4 6.500 5 5.500 C5 7 5.800 8 6.800 8 C6 5 7 3 8 1 Z" />
      ) : (
        <path fillRule="evenodd" d="M1 2 H15 V15 H1 Z M3 7 V13 H13 V7 Z M3 3.500 V5 H5 V3.500 Z M7 3.500 V5 H9 V3.500 Z" />
      )}
    </g>
  );
}

// ------------------------------------------------------------------ Zeitplan

/** Name und Dauer; auf kurzen Balken der Name in 12 px (leicht gestaucht oder gekürzt), zuletzt nur die Dauer. */
function balkenBeschriftung(b: KuecheBalken, ganz: number, fs: number) {
  const dauer = String(b.bis - b.von);
  const voll = [`${b.schritt} ${dauer}`, b.schritt].find((t) => breite(t, fs) + 6 <= ganz);
  if (voll) return { text: voll };
  const passt = (t: string) => breite(t, 12) * 0.75 + 6 <= ganz;
  const gekuerzt = Array.from({ length: Math.max(0, b.schritt.length - 3) }, (_, i) => `${b.schritt.slice(0, -1 - i)}…`);
  const name = [b.schritt, ...gekuerzt].find(passt);
  if (name)
    return { text: name, stil: { style: { fontSize: 12 }, ...stauche(name, 12, ganz - 6) } };
  return { text: breite(dauer, fs) + 6 <= ganz ? dauer : "" };
}

function Zeitplan({
  setup,
  ziel,
  ansage,
  welt,
  zeit,
  zeilen,
  y,
  w,
  zh,
  ablage,
  achse,
  fs,
  klein,
  figur,
  id,
  gewaehlt,
  waehle,
}: {
  setup: KuecheSetup;
  /** Zielminute, solange sie gezeigt werden darf */
  ziel?: number;
  /** Ansage, falls sie nicht in der Satzzeile steht */
  ansage: number | null;
  welt: KuecheState;
  zeit: number;
  zeilen: KuecheZeile[];
  y: number;
  w: number;
  zh: number;
  /** Streifen unter der Nutrotto-Zeile für die Servier-Häkchen */
  ablage: number;
  achse: number;
  fs: number;
  klein: boolean;
  figur: string;
  id: string;
  gewaehlt: number | null;
  waehle: (i: number) => void;
}) {
  const namen = klein ? fs * 2.6 : breite("Nutrotto", fs) + fs * 1.4;
  // Bei einer Ansage hängt die Achse nicht vom Ziel ab.
  const achsenEnde = setup.ansage
    ? Math.ceil(Object.values(setup.schritte).reduce((a, s) => a + s.dauer, 0) / 10) * 10 + 2
    : (setup.ziel ?? 8) + 2;
  const ende = Math.max(achsenEnde, welt.uhr, ...welt.balken.map((b) => b.bis));
  const je = (w - namen - Math.max(10, fs)) / ende;
  const x = (minute: number) => namen + minute * je;
  const schritt = [1, 2, 5, 10, 20, 50].find((n) => n * je >= fs * 2) ?? 100;
  const oben = y + achse;
  const unten = oben + zeilen.length * zh + ablage;
  const reihe = (i: number) => oben + i * zh + (i ? ablage : 0);
  const zielText = `Ziel ${ziel}${ansage === null ? "" : `, angesagt ${zahl(ansage)}`}`;
  const zb = breite(zielText, fs) + 8;
  const zielMitte = ziel === undefined ? null : klemme(namen + zb / 2, x(ziel), w - zb / 2 - 1);
  const zeileY = (z: KuecheZeile) => reihe(Math.max(0, zeilen.indexOf(z)));
  const bh = zh - Math.max(3, zh * 0.18);
  const servierMinuten = [...new Set(welt.serviert.filter((s) => s.minute <= zeit).map((s) => s.minute))];
  const mitte = fs * 0.35;

  return (
    <g aria-label="Zeitplan">
      {zeilen.map((z, i) => (
        <g key={z}>
          <rect x={0} y={reihe(i)} width={w} height={zh - 1 + (i ? 0 : ablage)} rx={5} className="ku-zeile" />
          {klein ? (
            <g>
              <title>{ortName(z, figur)}</title>
              <Symbol art={z === "nutrotto" ? "hand" : z === "ofen" ? "ofen" : "herd"} x={3} y={reihe(i) + (zh - fs) / 2} g={fs} />
              {(z === "platte1" || z === "platte2") && (
                <text x={fs + 7} y={reihe(i) + zh / 2 + mitte} className="ku-zeilenname">
                  {z === "platte1" ? 1 : 2}
                </text>
              )}
            </g>
          ) : (
            <text x={6} y={reihe(i) + zh / 2 + mitte} className="ku-zeilenname">
              {ortName(z, figur)}
            </text>
          )}
        </g>
      ))}

      {Array.from({ length: Math.floor(ende / schritt) + 1 }, (_, i) => i * schritt).map((minute) => {
        const verdeckt = zielMitte !== null && Math.abs(x(minute) - zielMitte) < zb / 2 + breite(String(minute), fs) / 2 + 3;
        return (
          <g key={minute}>
            <line x1={x(minute)} y1={oben} x2={x(minute)} y2={unten} className="ku-gitter" />
            {!verdeckt && (
              <text x={x(minute)} y={oben - 4} textAnchor="middle" className="ku-tick">
                {minute}
              </text>
            )}
          </g>
        );
      })}

      {/* Nutrotto wartet: Punktlinie, soweit kein Balken darüber liegt */}
      {zeit > 0 && <line x1={x(0) + 3} y1={oben + zh / 2} x2={x(zeit)} y2={oben + zh / 2} className="ku-warten" />}

      {welt.balken.map((b, i) => {
        if (b.von > zeit) return null;
        const geraet = b.zeile !== "nutrotto";
        const top = zeileY(b.zeile) + (zh - 1 - bh) / 2;
        const bis = Math.min(b.bis, Math.max(zeit, b.von));
        const bw = Math.max(0, (bis - b.von) * je - 1);
        const ganz = Math.max(2, (b.bis - b.von) * je - 1);
        const links = x(b.von) + 0.5;
        const spaet = ziel !== undefined && b.bis > ziel;
        const beschriftung = balkenBeschriftung(b, ganz, fs);
        const frisch = setup.schritte[b.schritt]?.frisch;
        const warm = frisch !== undefined && zeit > b.bis ? Math.min(frisch, zeit - b.bis) * je : 0;
        return (
          <g
            key={i}
            className={`ku-balken ${geraet ? "is-geraet" : "is-hand"} ${spaet ? "is-spaet" : ""} ${gewaehlt === i ? "is-gewaehlt" : ""}`}
            onClick={(e) => {
              e.stopPropagation();
              waehle(i);
            }}
          >
            <title>{balkenText(b, figur)}</title>
            {warm > 0 && (
              <g>
                <rect x={x(b.bis)} y={top + 2} width={warm} height={bh - 4} rx={4} className="ku-warm" />
                {warm > breite("warm", fs) + 6 && (
                  <text x={x(b.bis) + warm / 2} y={top + bh / 2 + mitte} textAnchor="middle" className="ku-warm-text">
                    warm
                  </text>
                )}
              </g>
            )}
            {bis < b.bis && <path d={form({ x: links, y: top, w: ganz, h: bh }, geraet)} className="ku-geplant" />}
            {bw > 0 && <path d={form({ x: links, y: top, w: bw, h: bh }, geraet)} className="ku-balken-flaeche" />}
            {bw > 0 && geraet && <path d={form({ x: links, y: top, w: bw, h: bh }, true)} fill={`url(#${id}-streifen)`} />}
            {beschriftung.text && (
              <text
                {...beschriftung.stil}
                x={links + ganz / 2}
                y={top + bh / 2 + mitte}
                textAnchor="middle"
                className={`ku-balkentext ${!geraet && bis >= b.bis ? "is-auf-voll" : ""}`}
              >
                {beschriftung.text}
              </text>
            )}
            {spaet && (
              <text x={links + ganz + 3} y={top + bh / 2 + mitte} className="ku-ausruf">
                !
              </text>
            )}
          </g>
        );
      })}

      {servierMinuten.map((minute) => {
        const r = klemme(6, ablage * 0.62, 13);
        const cy = oben + zh + ablage - r - 1;
        return (
          <g key={minute} className="ku-serviert">
            <title>{`Minute ${minute} serviert`}</title>
            <circle cx={x(minute)} cy={cy} r={r} />
            <path d={`M${x(minute) - r * 0.5} ${cy} l${r * 0.35} ${r * 0.38} l${r * 0.65} ${-r * 0.75}`} />
          </g>
        );
      })}

      <line x1={x(zeit)} y1={oben - 2} x2={x(zeit)} y2={unten} className="ku-jetzt" />
      {ziel !== undefined && zielMitte !== null && (
        <g className="ku-ziel">
          <line x1={x(ziel)} y1={oben - 2} x2={x(ziel)} y2={unten} />
          <rect x={zielMitte - zb / 2} y={oben - fs - 5} width={zb} height={fs + 4} rx={4} />
          <text x={zielMitte} y={oben - 4} textAnchor="middle">
            {zielText}
          </text>
        </g>
      )}
    </g>
  );
}

// ------------------------------------------------------------------ Küchenbild (Schmuck)

function Kueche({
  setup,
  welt,
  zeit,
  y,
  w,
  h,
}: {
  setup: KuecheSetup;
  welt: KuecheState;
  zeit: number;
  y: number;
  w: number;
  h: number;
}) {
  const laufend = welt.balken.filter((b) => b.von <= zeit && b.bis > zeit);
  // Zeichnung in eigenen Maßen: 460 x 92, mittig eingepasst.
  const s = Math.min(h / 92, w / 460);
  const hand = laufend.find((b) => b.zeile === "nutrotto");
  const geraet = laufend.find((b) => b.zeile !== "nutrotto");
  const letzte = welt.serviert[welt.serviert.length - 1];
  const amTisch = !!letzte && letzte.minute >= Math.floor(zeit);
  const ort = hand ? 70 : amTisch ? 410 : geraet ? (geraet.zeile === "ofen" ? 330 : 130) : 70;
  const look = pageLook();
  const c = LOOK_COLORS[look];
  const platten = (["platte1", "platte2"] as const).slice(0, setup.platten);
  const ofenAn = laufend.some((b) => b.zeile === "ofen");
  return (
    <g className="ku-bild" transform={`translate(${(w - 460 * s) / 2} ${y + (h - 92 * s)}) scale(${s})`} aria-hidden="true">
      <line x1="0" y1="91" x2="460" y2="91" className="ku-boden" />
      {/* Figur hinter den Möbeln */}
      <g className="ku-figur" style={{ transform: `translateX(${ort}px)` }}>
        <path d="M-17 72 C-32 74 -36 58 -30 46" fill="none" stroke={c.furDark} strokeWidth="4" strokeLinecap="round" />
        <ellipse cx="0" cy="56" rx="18" ry="22" fill={c.fur} />
        <ellipse cx="0" cy="62" rx="11" ry="14" fill={c.muzzle} />
        <circle cx="-13" cy="18" r="5" fill={c.furDark} />
        <circle cx="13" cy="18" r="5" fill={c.furDark} />
        <ellipse cx="0" cy="28" rx="17" ry="15" fill={c.fur} />
        <ellipse cx="0" cy="34" rx="10" ry="7" fill={c.muzzle} />
        <circle cx="-6" cy="26" r="2.200" fill="#222" />
        <circle cx="6" cy="26" r="2.200" fill="#222" />
        <ellipse cx="0" cy="31" rx="3.200" ry="2.200" fill="#222" />
        <rect x="-2.500" y="37" width="5" height="4" fill="#fff" stroke="#c9b48c" strokeWidth=".600" />
        <path d="M-12 42 Q0 49 12 42 L0 55 Z" fill={c.scarf} />
        <path d="M-9 15 C-18 12 -12 0 -4 5 C-3 -2 9 -1 8 5 C16 2 18 13 9 15 Z" className="ku-muetze" />
        {look === "nutrina" && <circle cx="-14" cy="14" r="4" fill="#d4524a" />}
      </g>
      {/* Arbeitsplatte mit Brett */}
      <rect x="20" y="66" width="100" height="25" rx="3" className="ku-moebel" />
      <path d="M70 68 V89 M58 74 H64 M76 74 H82" className="ku-topfrand" />
      <rect x="36" y="60" width="50" height="6" rx="2" className="ku-brett" />
      {/* Herd mit Töpfen */}
      {setup.platten > 0 && (
        <g>
          <rect x="145" y="66" width="120" height="25" rx="3" className="ku-moebel" />
          {[161, 173, 237, 249].map((px) => (
            <circle key={px} cx={px} cy="76" r="3" className="ku-platte" />
          ))}
          {platten.map((p, i) => {
            const px = setup.platten === 1 ? 205 : 176 + i * 58;
            const an = laufend.some((b) => b.zeile === p);
            return (
              <g key={p}>
                <rect x={px - 18} y="64" width="36" height="4" rx="2" className={an ? "ku-platte is-an" : "ku-platte"} />
                {an && (
                  <g>
                    <path d={`M${px - 15} 48 H${px + 15} V60 Q${px + 15} 64 ${px + 11} 64 H${px - 11} Q${px - 15} 64 ${px - 15} 60 Z`} className="ku-topf" />
                    <line x1={px - 19} y1="50" x2={px + 19} y2="50" className="ku-topfrand" />
                    {[-7, 3].map((dx, j) => (
                      <path key={dx} d={`M${px + dx} 44 q-4 -5 0 -10 q4 -5 0 -10`} className="ku-dampf" style={{ animationDelay: `${j * 0.4}s` }} />
                    ))}
                  </g>
                )}
              </g>
            );
          })}
        </g>
      )}
      {setup.ofen && (
        <g>
          <rect x="295" y="40" width="70" height="51" rx="4" className="ku-moebel" />
          <rect x="304" y="55" width="52" height="28" rx="3" className={ofenAn ? "ku-ofenfenster is-an" : "ku-ofenfenster"} />
          <line x1="310" y1="49" x2="350" y2="49" className="ku-topfrand" />
        </g>
      )}
      {/* Tisch mit Teller */}
      <rect x="385" y="70" width="60" height="5" rx="2" className="ku-brett" />
      <line x1="392" y1="75" x2="392" y2="91" className="ku-boden" />
      <line x1="438" y1="75" x2="438" y2="91" className="ku-boden" />
      <ellipse cx="428" cy="68" rx="14" ry="3.500" className="ku-geschirr" />
    </g>
  );
}
