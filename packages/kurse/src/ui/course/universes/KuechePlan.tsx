import { useId } from "react";
import { mittlereWartezeit, type KuecheBalken, type KuecheSchritt, type KuecheSetup, type KuecheState, type KuecheZeile } from "../../../course/universes/kueche";

/**
 * Rezept und Zeitplan auf zwei Papierstreifen: oben Kärtchen mit Pfeilen für „braucht“, unten eine Zeile je Nutrotto, Platte und Ofen.
 * Brauchen Eingaben und Variablen die Höhe, liegen beide nebeneinander.
 * `planMass` rechnet alles in Pixeln auf die Breite und den Anteil der freien Höhe, damit Küche und Plan zugleich ganz zu sehen sind
 * und kein Text kleiner als 12 px wird. Farben: Handarbeit petrol, Herd orange, Ofen rot (wie Ring und Gerät in der Küche).
 */

const zahl = (n: number) => String(Math.round(n * 100) / 100).replace(".", ",");
const klemme = (von: number, wert: number, bis: number) => Math.min(bis, Math.max(von, wert));
let messer: CanvasRenderingContext2D | null | undefined;
/** Textbreite in der App-Schrift (fett), für „passt das hinein?“ und mittige Zeilen mit Symbol. Gemessen bei 14 px: Große Schrift läuft schmaler. */
function breite(text: string, fs: number) {
  if (messer === undefined) {
    messer = document.createElement("canvas").getContext("2d");
    if (messer) messer.font = `700 14px ${getComputedStyle(document.body).fontFamily}`;
  }
  return messer ? (messer.measureText(text).width * fs) / 14 : text.length * fs * 0.57;
}
export const ortName = (zeile: KuecheZeile, figur: string) =>
  zeile === "nutrotto" ? figur : zeile === "ofen" ? "Ofen" : `Platte ${zeile.slice(6)}`;

export const balkenText = (b: KuecheBalken, figur: string) =>
  `${b.schritt}: ${ortName(b.zeile, figur)}, Minute ${b.von} bis ${b.bis}`;

/** Ein Teller lohnt nur, wenn ein Gericht anders heißt als sein einziger Schritt. */
export const hatTeller = (setup: KuecheSetup) =>
  Object.entries(setup.gerichte).some(([g, s]) => s.length !== 1 || s[0] !== g);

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

export interface PlanMass {
  /** Höhe beider Streifen samt Abstand */
  hoehe: number;
  rezeptH: number;
  planH: number;
  fs: number;
  s: number;
  kh: number;
  ky: number;
  zh: number;
  ablage: number;
  achse: number;
  satz: boolean;
  /** Innenrand der Streifen */
  rand: number;
  /** Karten mit einer Zeile statt zwei (sehr niedrige Flächen) */
  flachkarte: boolean;
  /** Rezept links, Zeitplan rechts daneben */
  neben: boolean;
  rezeptW: number;
  planX: number;
  planY: number;
  planW: number;
  /** Karten je Reihe, wenn keine Pfeile nötig sind */
  proReihe: number;
}
/** Breite, die jede Spalte braucht; `knapp`: auch die kurze Fassung „Name Dauer“ zählt */
const bedarfVon = (spalten: ReturnType<typeof karten>, setup: KuecheSetup, fs: number, flachkarte: boolean, knapp: boolean) =>
  spalten.map((spalte) =>
    Math.max(
      ...spalte.map((k) => {
        if (!k.schritt) return Math.max(breite(k.name, fs), breite("✓ 0 serviert", fs)) + 14;
        if (!flachkarte) return Math.max(breite(k.name, fs), fs + 5 + breite(dauerText(k.schritt, setup), fs)) + 14;
        if (knapp) return breite(`${k.name} ${kurzText(k.schritt, setup)}`, fs) + 2 * fs + 23;
        return breite(`${k.name} ${k.schritt.dauer} · hält 3`, fs) + fs + 22;
      }),
    ),
  );
const reihenZahl = (spalten: ReturnType<typeof karten>, w: number) =>
  spalten.length === 1 ? Math.ceil(spalten[0].length / proReiheBei(spalten[0].length, w)) : Math.max(...spalten.map((s) => s.length));
/** Ohne Pfeile liegen die Karten nebeneinander statt in einer Spalte. */
const proReiheBei = (n: number, w: number) => Math.min(n, Math.max(2, Math.floor(w / 100)));

const zeilenVon = (setup: KuecheSetup): KuecheZeile[] => [
  "nutrotto",
  ...Array.from({ length: setup.platten }, (_, i) => `platte${i + 1}` as KuecheZeile),
  ...(setup.ofen ? (["ofen"] as const) : []),
];

/**
 * Maße für `w` px Breite und `frei` px Höhe, die sich Küche und Papier teilen. Aufgaben mit Eingaben beginnen gleich mit beiden Streifen
 * nebeneinander: Eingabe- und Variablenfeld nehmen der Bühne im Lauf Höhe, die Anordnung soll dabei nicht umspringen.
 */
export function planMass(setup: KuecheSetup, w: number, frei: number): PlanMass {
  return (w >= 500 && (setup.inputs || frei < 330) && nebenMass(setup, w, frei)) || stapelMass(setup, w, frei);
}

function nebenMass(setup: KuecheSetup, w: number, frei: number): PlanMass | null {
  const spalten = karten(setup);
  const [rand, luecke] = [9, 8];
  const flach = spalten.length === 1;
  const proReihe = flach ? Math.min(2, spalten[0].length) : spalten.length;
  const reihen = flach ? Math.ceil(spalten[0].length / proReihe) : Math.max(...spalten.map((s) => s.length));
  const zeilen = zeilenVon(setup).length;
  const natur = Math.max(reihen * 40 + (reihen - 1) * 7, zeilen * 27 + 15 + 40) + 2 * rand;
  const faktor = Math.min(w / 620, (frei * 0.42) / natur);
  const eng = faktor < 1;
  const s = klemme(1, faktor, 1.7);
  const fs = Math.round(klemme(12, 13 * s, 21));
  const kh = eng ? (faktor > 0.65 ? 25 : 21) : Math.max(2 * fs + 12, 40 * s);
  const ky = eng ? (faktor > 0.65 ? 5 : 4) : 7 * s;
  const ablage = 15 * s;
  const achse = fs + (eng ? 5 : 8);
  const satz = !eng;
  const bedarf = bedarfVon(spalten, setup, fs, eng, true);
  const noetig = flach ? proReihe * bedarf[0] + (proReihe - 1) * 11 : bedarf.reduce((a, b) => a + b, 0) + (spalten.length - 1) * 18;
  if (noetig + 2 * rand > w * 0.52) return null;
  const rezeptW = Math.round(Math.max(noetig + 2 * rand, w * 0.4));
  const kopf = achse + ablage + (satz ? fs + 6 : 0) + 2 * rand - 3;
  const hoehe = Math.max(reihen * kh + (reihen - 1) * ky + 2 * rand, kopf + zeilen * (eng ? 20 : 27 * s));
  const zh = Math.min((hoehe - kopf) / zeilen, eng ? 32 : 40 * s);
  const planX = rezeptW + luecke;
  return { hoehe, rezeptH: hoehe, planH: hoehe, fs, s, kh, ky, zh, ablage, achse, satz, rand, flachkarte: eng, neben: true, rezeptW, planX, planY: 0, planW: w - planX, proReihe };
}

function stapelMass(setup: KuecheSetup, w: number, frei: number): PlanMass {
  const spalten = karten(setup);
  // Auf dem Handy rückt das Papier zusammen, der Platz gehört der Küche.
  const [rand, luecke] = w < 480 ? [6, 5] : [9, 7];
  const reihen = reihenZahl(spalten, w - 2 * rand);
  const zeilen = zeilenVon(setup).length;
  const natur = reihen * 40 + (reihen - 1) * 7 + 22 + zeilen * 27 + 15 + 18 + 4 * rand + luecke;
  const faktor = Math.min(w / 560, (frei * 0.48) / natur);
  const eng = faktor < 1;
  const s = klemme(1, faktor, 1.7);
  const fs = Math.round(klemme(12, 13 * s, 21));
  const knapp = eng ? Math.max(0, faktor) : 1;
  const mass = (flachkarte: boolean): PlanMass => {
    const kh = flachkarte ? (knapp > 0.55 ? 25 : 21) : eng ? Math.max(2 * fs + 12, 40 * knapp) : 40 * s;
    const ky = eng ? Math.max(5, 7 * knapp) : 7 * s;
    const zh = eng ? Math.max(20, 27 * knapp) : 27 * s;
    const ablage = 15 * s;
    const achse = fs + (eng ? 5 : 8);
    const satz = !eng;
    const rezeptH = reihen * kh + (reihen - 1) * ky + 2 * rand;
    const planH = achse + zeilen * zh + ablage + (satz ? fs + 6 : 0) + 2 * rand - 3;
    return { hoehe: rezeptH + luecke + planH, rezeptH, planH, fs, s, kh, ky, zh, ablage, achse, satz, rand, flachkarte, neben: false, rezeptW: w, planX: 0, planY: rezeptH + luecke, planW: w, proReihe: spalten.length === 1 ? proReiheBei(spalten[0].length, w - 2 * rand) : spalten.length };
  };
  const m = mass(false);
  // Eine Zeile je Karte, sobald zwei Zeilen gedrängt stünden; sehr lange Namen brauchen dann genug Breite.
  return eng && reihen > 1 && w > 250 ? mass(true) : m;
}

/** Beide Streifen, `w` px breit; Papier und Klebestreifen sind HTML, die Zeichnung liegt als SVG darüber. */
export default function KuechePlan({
  setup,
  welt,
  zeit,
  w,
  m,
  figur,
  geschafft,
  gewaehlt,
  waehle,
}: {
  setup: KuecheSetup;
  welt: KuecheState;
  zeit: number;
  w: number;
  m: PlanMass;
  geschafft: boolean;
  figur: string;
  gewaehlt: number | null;
  waehle: (i: number | null) => void;
}) {
  const id = useId().replace(/:/g, "");
  const spalten = karten(setup);
  const zeilen = zeilenVon(setup);
  const { s, fs, kh, ky, rezeptH, planH, rand, proReihe } = m;
  const innen = m.rezeptW - 2 * rand;
  // Vor der Ansage darf nichts die gesuchte Minute verraten.
  const ziel = setup.ansage && welt.ansage === null ? undefined : setup.ziel;

  const text = satz(welt, zeit, gewaehlt, figur);
  const flach = spalten.length === 1;
  const kartenReihen = flach ? Math.ceil(spalten[0].length / proReihe) : Math.max(...spalten.map((x) => x.length));
  // Liegt der höhere Zeitplan daneben, stehen die Karten in der Mitte ihres Streifens.
  const kartenY = (rezeptH - kartenReihen * kh - (kartenReihen - 1) * ky) / 2;
  const spaltenZahl = flach ? proReihe : spalten.length;
  const bedarf = flach ? [] : bedarfVon(spalten, setup, fs, m.flachkarte, m.neben);
  const summe = bedarf.reduce((a, b) => a + b, 0);
  let gx = klemme(12, innen * 0.055, 64);
  if (summe + (spaltenZahl - 1) * gx > innen) gx = m.neben && !flach ? 18 : 11;
  const platz = innen - (spaltenZahl - 1) * gx;
  const gleich = Math.min((m.flachkarte ? 220 : 170) * s, platz / spaltenZahl);
  // Gleich breite Karten, solange jeder Text hineinpasst; sonst bekommt jede Spalte, was sie braucht.
  const breiten =
    flach || bedarf.every((b) => b <= gleich)
      ? Array<number>(spaltenZahl).fill(gleich)
      : bedarf.map((b) => (summe <= platz ? b + (platz - summe) / spaltenZahl : (b * platz) / summe));
  const gesamtBreite = breiten.reduce((a, b) => a + b, 0) + (spaltenZahl - 1) * gx;
  const spaltenX = breiten.map((_, i) => (m.rezeptW - gesamtBreite) / 2 + breiten.slice(0, i).reduce((a, b) => a + b + gx, 0));
  const alle: Karte[] = spalten.flatMap((spalte, c) =>
    spalte.map((karte, r) => {
      const reihe = flach ? Math.floor(r / proReihe) : r;
      const versatz = flach ? 0 : ((kartenReihen - spalte.length) * (kh + ky)) / 2;
      const i = flach ? r % proReihe : c;
      return { ...karte, x: spaltenX[i], y: kartenY + versatz + reihe * (kh + ky), w: breiten[i], h: kh };
    }),
  );
  // Einzeilige Karten sprechen alle gleich: überall „3 Min.“ oder überall nur „3“.
  const ohneMin = m.flachkarte && alle.some((k) => k.schritt && breite(`${k.name} ${langText(k.schritt, setup)}`, fs) > k.w - 2 * fs - 22);
  const schrittKarten = new Map(alle.filter((a) => a.schritt).map((a) => [a.name, a]));

  // Nach dem Erfolg zeigt der Rezeptstreifen, was die Reihenfolge gebracht hat.
  const warten = geschafft && setup.ausgaben ? wartezeiten(setup) : null;

  return (
    <div className="ku-papier" style={{ width: w, height: m.hoehe }}>
      <div className="ku-streif is-rezept" style={{ height: rezeptH, width: m.rezeptW }} />
      <div className="ku-streif is-plan" style={{ height: planH, top: m.planY, left: m.planX, width: m.planW }} />
      <svg
        className="ku-svg"
        width={w}
        height={m.hoehe}
        viewBox={`0 0 ${w} ${m.hoehe}`}
        style={{ fontSize: fs }}
        role="img"
        aria-label={`Rezeptkarte und Zeitplan, Minute ${welt.uhr}${ziel === undefined ? "" : `, Ziel Minute ${ziel}`}${welt.ansage === null ? "" : `, angesagt Minute ${zahl(welt.ansage)}`}${warten ? `. Durchschnittliche Wartezeit: ${warten.map((x) => `${x.name} ${zahl(x.wert)} Minuten`).join(", ")}` : ""}`}
        onClick={() => waehle(null)}
      >
        <defs>
          <marker id={`${id}-pfeil`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto" markerUnits="userSpaceOnUse">
            <path d="M0 0 L10 5 L0 10 Z" className="ku-pfeilkopf" />
          </marker>
          <pattern id={`${id}-streifen`} width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="3" height="9" className="ku-streifen" />
          </pattern>
          <pattern id={`${id}-kaputt`} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
            <rect width="2" height="8" className="ku-kaputt-strich" />
          </pattern>
        </defs>
        {warten ? <Vergleich werte={warten} x={rand + 3} y={rand} w={innen - 6} h={rezeptH - 2 * rand} fs={fs} /> : (
        <g aria-label="Rezeptkarte">
          {alle.flatMap((zielkarte) =>
            zielkarte.braucht.map((b) => {
              const q = schrittKarten.get(b);
              if (!q) return null;
              const x1 = q.x + q.w,
                y1 = q.y + q.h / 2,
                x2 = zielkarte.x - 1,
                y2 = zielkarte.y + zielkarte.h / 2;
              const bogen = Math.max(8, (x2 - x1) / 2);
              return (
                <path
                  key={`${b}-${zielkarte.spalte}-${zielkarte.name}`}
                  className="ku-pfeil"
                  d={`M${x1} ${y1} C ${x1 + bogen} ${y1} ${x2 - bogen} ${y2} ${x2} ${y2}`}
                  markerEnd={`url(#${id}-pfeil)`}
                />
              );
            }),
          )}
          {alle.map((karte) =>
            karte.schritt ? (
              <SchrittKarte key={karte.name} karte={karte} setup={setup} welt={welt} zeit={zeit} fs={fs} id={id} flach={m.flachkarte} ohneMin={ohneMin} />
            ) : (
              <Teller key={`g-${karte.name}`} karte={karte} setup={setup} welt={welt} zeit={zeit} fs={fs} flach={m.flachkarte} />
            ),
          )}
        </g>
        )}
        <Zeitplan
          setup={setup}
          ziel={ziel}
          ansage={m.satz ? null : welt.ansage}
          welt={welt}
          zeit={zeit}
          zeilen={zeilen}
          links={m.planX + rand - 3}
          y={m.planY + rand - 3}
          w={m.planW - 2 * (rand - 3)}
          zh={m.zh}
          ablage={m.ablage}
          achse={m.achse}
          fs={fs}
          klein={m.planW < 520}
          figur={figur}
          id={id}
          gewaehlt={gewaehlt}
          waehle={waehle}
        />
        {m.satz && (
          <text x={m.planX + m.planW / 2} y={m.hoehe - rand} textAnchor="middle" className="ku-satz" {...stauche(text, fs, m.planW - 2 * rand)}>
            {text}
          </text>
        )}
        {/* Auf engen Flächen erscheint der Satz zum angetippten Balken als Zettelchen über der Rezeptkarte. */}
        {!m.satz && gewaehlt !== null && welt.balken[gewaehlt] && (
          <g className="ku-tipp">
            <rect x={4} y={3} width={w - 8} height={fs + 12} rx={7} />
            <text x={w / 2} y={fs + 8} textAnchor="middle">
              {balkenText(welt.balken[gewaehlt], figur)}
            </text>
          </g>
        )}
      </svg>
    </div>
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

/** Mittlere Wartezeit in Zettelreihenfolge und, wo gefragt, mit den kurzen Gerichten zuerst */
function wartezeiten(setup: KuecheSetup) {
  const dauern = setup.bestellung.map((g) => setup.schritte[g].dauer);
  const werte = [{ name: "Zettelreihenfolge", wert: mittlereWartezeit(dauern) }];
  if (setup.ausgaben === "beide") werte.push({ name: "Kurze zuerst", wert: mittlereWartezeit([...dauern].sort((a, b) => a - b)) });
  return werte;
}

/** Wartezeiten als Balken von einer gemeinsamen Nulllinie aus */
function Vergleich({ werte, x, y, w, h, fs }: { werte: { name: string; wert: number }[]; x: number; y: number; w: number; h: number; fs: number }) {
  const zeile = Math.min(h / (werte.length + 1), fs * 2);
  const oben = y + (h - zeile * (werte.length + 1)) / 2;
  const null0 = x + Math.max(...werte.map((v) => breite(v.name, fs))) + 9;
  const platz = Math.min(x + w - null0 - breite("00,00", fs) - 8, fs * 26);
  const groesste = Math.max(...werte.map((v) => v.wert));
  const titel = "Durchschnittliche Wartezeit in Minuten";
  const dick = Math.min(zeile - 4, fs * 1.25);
  return (
    <g className="ku-vergleich">
      <text x={x} y={oben + zeile / 2 + fs * 0.35} className="ku-dauer" {...stauche(titel, fs, w)}>
        {titel}
      </text>
      {werte.map((v, i) => {
        const mitte = oben + zeile * (i + 1.5);
        const lang = (v.wert / groesste) * platz;
        return (
          <g key={v.name}>
            <text x={null0 - 8} y={mitte + fs * 0.35} textAnchor="end" className="ku-name">
              {v.name}
            </text>
            <rect x={null0} y={mitte - dick / 2} width={lang} height={dick} className={i ? "is-kurz" : ""} />
            <text x={null0 + lang + 6} y={mitte + fs * 0.35} className="ku-name">
              {zahl(v.wert)}
            </text>
          </g>
        );
      })}
      <line x1={null0} y1={oben + zeile} x2={null0} y2={oben + zeile * (werte.length + 1)} />
    </g>
  );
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

/** Dauer samt Haltbarkeit, ausgeschrieben */
const langText = (schritt: KuecheSchritt, setup: KuecheSetup) =>
  `${dauerText(schritt, setup)}${schritt.frisch === undefined ? "" : schritt.frisch === 0 ? " · sofort raus" : ` · hält ${schritt.frisch} Min.`}`;
/** Ohne „Min.“, für schmale Karten */
const kurzText = (schritt: KuecheSchritt, setup: KuecheSetup) =>
  `${dauerText(schritt, setup).replace(" Min.", "")}${schritt.frisch === undefined ? "" : schritt.frisch === 0 ? " · sofort raus" : ` · hält ${schritt.frisch}`}`;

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
  flach,
  ohneMin,
}: {
  karte: Karte;
  setup: KuecheSetup;
  welt: KuecheState;
  zeit: number;
  fs: number;
  id: string;
  /** Eine Zeile „Symbol Name Dauer“ statt zwei */
  flach: boolean;
  /** Nur die Zahl statt „3 Min.“ */
  ohneMin: boolean;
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
  const b2 = Math.min(symbol + 4 + breite(zeile2, fs), w - 16);
  const geraet = schritt.art !== "hand";
  const art = schritt.art === "hand" ? "von Hand" : schritt.art === "herd" ? "auf dem Herd" : "im Ofen";
  const marke = kaputt ? "✗" : vorrat.length > 1 ? `✓ ${vorrat.length}` : vorrat.length || (fertig && !laeuft) ? "✓" : "";
  const mb = Math.max(fs + 4, breite(marke, fs) + 8);
  if (flach) {
    const text = `${name} ${ohneMin ? kurzText(schritt, setup) : langText(schritt, setup)}`;
    return (
      <g className={`ku-karte art-${schritt.art} ${zustand}`}>
        <title>{`${name}: ${art}, ${langText(schritt, setup)}`}</title>
        <path d={form(karte, geraet)} className="ku-karte-flaeche" />
        {kaputt && <path d={form(karte, geraet)} fill={`url(#${id}-kaputt)`} />}
        {laeuft && <path d={form({ x, y, w: w * anteil, h }, geraet)} className="ku-fortschritt" />}
        <Symbol art={schritt.art} x={x + 6} y={y + (h - fs) / 2} g={fs} />
        <text x={x + fs + 10} y={y + h / 2 + fs * 0.35} className="ku-name" {...stauche(text, fs, w - fs - 16 - (marke ? mb + 2 : 0))}>
          {text}
        </text>
        {marke && (
          <g className="ku-marke">
            <rect x={x + w - mb - 2} y={y + (h - fs - 4) / 2} width={mb} height={fs + 4} rx={(fs + 4) / 2} />
            <text x={x + w - mb / 2 - 2} y={y + h / 2 + fs * 0.35} textAnchor="middle">
              {marke}
            </text>
          </g>
        )}
      </g>
    );
  }
  // Die Marke steht an der Ecke; auf niedrigen, breiten Karten innen rechts, damit sie die Karte darüber nicht berührt.
  const innen = h < 38 && w >= Math.max(breite(name, fs), b2) + 2 * (mb + 6);
  const mx = innen ? x + w - mb - 5 : x + w - mb + 3;
  const my = innen ? y + (h - fs - 4) / 2 : y - 7;
  // Auf schmalen Karten würde die Marke den Namen verdecken: dann steht sie anstelle des Symbols (die Form zeigt Hand oder Gerät).
  const schmal = !!marke && !innen && breite(name, fs) > w - 2 * mb + 6;

  return (
    <g className={`ku-karte art-${schritt.art} ${zustand}`}>
      <title>{`${name}: ${art}, ${schritt.dauer} Minuten${schritt.frisch === undefined ? "" : `, darf höchstens ${schritt.frisch} Minuten stehen`}`}</title>
      <path d={form(karte, geraet)} className="ku-karte-flaeche" />
      {kaputt && <path d={form(karte, geraet)} fill={`url(#${id}-kaputt)`} />}
      {laeuft && <path d={form({ x, y, w: w * anteil, h }, geraet)} className="ku-fortschritt" />}
      <text x={x + w / 2} y={y + h / 2 - 2} textAnchor="middle" className="ku-name" {...stauche(name, fs, w - 10)}>
        {name}
      </text>
      {schmal ? (
        <text x={x + (w - b2) / 2 + symbol / 2} y={y + h / 2 + fs} textAnchor="middle" className="ku-haken">
          {marke.charAt(0)}
        </text>
      ) : (
        <Symbol art={schritt.art} x={x + (w - b2) / 2} y={y + h / 2 + 1} g={symbol} />
      )}
      <text x={x + (w - b2) / 2 + symbol + 4} y={y + h / 2 + fs} className="ku-dauer" {...stauche(zeile2, fs, b2 - symbol - 4)}>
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
  flach,
}: {
  karte: Karte;
  setup: KuecheSetup;
  welt: KuecheState;
  zeit: number;
  fs: number;
  flach: boolean;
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
  const kurz = stand === "Gericht" ? name : stand === "✓ serviert" ? `✓ ${name}` : `${name}: ${stand}`;
  if (flach)
    return (
      <g className={`ku-teller ${serviert && serviert >= bestellt ? "is-da" : ""}`}>
        <rect x={x} y={y} width={w} height={h} rx={h / 2} className="ku-teller-rand" />
        <text x={x + w / 2} y={y + h / 2 + fs * 0.35} textAnchor="middle" className="ku-name" {...stauche(kurz, fs, w - 14)}>
          {kurz}
        </text>
      </g>
    );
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

/** Name und Dauer; auf kurzen Balken etwas kleiner (mindestens 12 px, leicht gestaucht), zuletzt nur die Dauer: Sie braucht man zum Rechnen, der Name steht im Rezept. */
function balkenBeschriftung(b: KuecheBalken, ganz: number, fs: number) {
  const dauer = String(b.bis - b.von);
  const voll = `${b.schritt} ${dauer}`;
  if (breite(voll, fs) + 6 <= ganz) return { text: voll };
  const klein = Math.max(12, Math.round(fs * 0.85));
  if (breite(voll, klein) * 0.85 + 6 <= ganz) return { text: voll, stil: { style: { fontSize: klein }, ...stauche(voll, klein, ganz - 6) } };
  if (breite(dauer, fs) + 2 <= ganz) return { text: dauer };
  return { text: breite(dauer, 12) <= ganz ? dauer : "", stil: { style: { fontSize: 12 } } };
}

const artVon = (zeile: KuecheZeile): KuecheSchritt["art"] => (zeile === "nutrotto" ? "hand" : zeile === "ofen" ? "ofen" : "herd");

function Zeitplan({
  setup,
  ziel,
  ansage,
  welt,
  zeit,
  zeilen,
  links: rand,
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
  links: number;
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
  const namen = klein ? fs * (setup.platten ? 3.15 : 2.7) : breite("Nutrotto", fs) + fs * 2.9;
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
  // Stimmt die Ansage, genügt ein Haken. Sonst steht sie am freien rechten Ende einer Zeile, damit die Zahlen der Achse lesbar bleiben.
  const ansageText = ziel === undefined || ansage === null || ansage === ziel ? null : `angesagt ${zahl(ansage)}`;
  const ansageB = ansageText ? breite(ansageText, fs) + 10 : 0;
  const ansageZeile = ansageText
    ? zeilen.find((z) => x(Math.max(ziel!, zeit, ...welt.balken.filter((b) => b.zeile === z).map((b) => b.bis))) + 12 < w - ansageB)
    : undefined;
  const zielText = `Ziel ${ziel}${ansage === ziel ? " ✓" : ansageText && !ansageZeile ? `, ${ansageText}` : ""}`;
  const zb = breite(zielText, fs) + 12;
  const zielMitte = ziel === undefined ? null : klemme(namen + zb / 2, x(ziel), w - zb / 2 - 1);
  const zeileY = (z: KuecheZeile) => reihe(Math.max(0, zeilen.indexOf(z)));
  const bh = zh - Math.max(3, zh * 0.18);
  const servierMinuten = [...new Set(welt.serviert.filter((s) => s.minute <= zeit).map((s) => s.minute))];
  const mitte = fs * 0.35;

  return (
    <g aria-label="Zeitplan" transform={`translate(${rand} 0)`}>
      {zeilen.map((z, i) => (
        <g key={z}>
          <rect x={0} y={reihe(i)} width={w} height={zh - 1.5 + (i ? 0 : ablage)} rx={6} className="ku-zeile" />
          <g className={`ku-ort art-${artVon(z)}`}>
            <title>{ortName(z, figur)}</title>
            <rect x={3} y={reihe(i) + (zh - fs) / 2 - 3} width={fs + 6} height={fs + 6} rx={5} />
            <Symbol art={artVon(z)} x={6} y={reihe(i) + (zh - fs) / 2} g={fs} />
            {(!klein || artVon(z) === "herd") && (
              <text x={fs + 13} y={reihe(i) + zh / 2 + mitte} className="ku-zeilenname">
                {klein ? z.slice(6) : ortName(z, figur)}
              </text>
            )}
          </g>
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
        const frisch = setup.schritte[b.schritt]?.frisch;
        const warm = frisch !== undefined && zeit > b.bis ? Math.min(frisch, zeit - b.bis) * je : 0;
        return (
          <g
            key={i}
            className={`ku-balken art-${artVon(b.zeile)} ${spaet ? "is-spaet" : ""} ${gewaehlt === i ? "is-gewaehlt" : ""}`}
            onClick={(e) => {
              e.stopPropagation();
              waehle(i);
            }}
          >
            <title>{balkenText(b, figur)}</title>
            {warm > 0 && (
              <g>
                <rect x={x(b.bis)} y={top + 2} width={warm} height={bh - 4} rx={4} className="ku-warm" />
              </g>
            )}
            {bis < b.bis && <path d={form({ x: links, y: top, w: ganz, h: bh }, geraet)} className="ku-geplant" />}
            {bw > 0 && <path d={form({ x: links, y: top, w: bw, h: bh }, geraet)} className="ku-balken-flaeche" />}
            {bw > 0 && geraet && <path d={form({ x: links, y: top, w: bw, h: bh }, true)} fill={`url(#${id}-streifen)`} />}
          </g>
        );
      })}

      <line x1={x(zeit)} y1={oben - 2} x2={x(zeit)} y2={unten} className="ku-jetzt" />

      {/* Schrift über der Jetzt-Linie, damit auch angehaltene Läufe lesbar sind */}
      {welt.balken.map((b, i) => {
        if (b.von > zeit) return null;
        const y0 = zeileY(b.zeile) + (zh - 1) / 2 + mitte;
        const ganz = Math.max(2, (b.bis - b.von) * je - 1);
        const links = x(b.von) + 0.5;
        const beschriftung = balkenBeschriftung(b, ganz, fs);
        const frisch = setup.schritte[b.schritt]?.frisch;
        const warm = frisch !== undefined && zeit > b.bis ? Math.min(frisch, zeit - b.bis) * je : 0;
        return (
          <g key={i} className={`ku-schrift art-${artVon(b.zeile)}`}>
            {warm > breite("warm", fs) + 6 && (
              <text x={x(b.bis) + warm / 2} y={y0} textAnchor="middle" className="ku-warm-text">
                warm
              </text>
            )}
            {beschriftung.text && (
              <text {...beschriftung.stil} x={links + ganz / 2} y={y0} textAnchor="middle" className={`ku-balkentext ${b.zeile !== "nutrotto" || zeit < b.bis ? "is-hell" : "is-auf-voll"}`}>
                {beschriftung.text}
              </text>
            )}
            {ziel !== undefined && b.bis > ziel && (
              <text x={links + ganz + 3} y={y0} className="ku-ausruf">
                !
              </text>
            )}
          </g>
        );
      })}
      {ziel !== undefined && zielMitte !== null && (
        <g className="ku-ziel">
          <line x1={x(ziel)} y1={oben - 2} x2={x(ziel)} y2={unten} />
          <rect x={zielMitte - zb / 2} y={oben - fs - 5} width={zb} height={fs + 4} rx={4} />
          <text x={zielMitte} y={oben - 4} textAnchor="middle">
            {zielText}
          </text>
          {ansageZeile && (
            <g className="ku-ansage">
              <rect x={w - ansageB - 2} y={zeileY(ansageZeile) + (zh - fs) / 2 - 3} width={ansageB} height={fs + 5} rx={4} />
              <text x={w - ansageB / 2 - 2} y={zeileY(ansageZeile) + zh / 2 + mitte - 0.5} textAnchor="middle">
                {ansageText}
              </text>
            </g>
          )}
        </g>
      )}

      {/* Zuletzt, damit weder Jetzt- noch Ziel-Linie durch das Häkchen laufen */}
      {servierMinuten.map((minute) => {
        const r = Math.min(ablage / 2 - 0.5, 13);
        const cy = oben + zh + ablage - r - 1.5;
        return (
          <g key={minute} className="ku-serviert">
            <title>{`Minute ${minute} serviert`}</title>
            <circle cx={x(minute)} cy={cy} r={r} />
            <path d={`M${x(minute) - r * 0.5} ${cy} l${r * 0.35} ${r * 0.38} l${r * 0.65} ${-r * 0.75}`} />
          </g>
        );
      })}
    </g>
  );
}
