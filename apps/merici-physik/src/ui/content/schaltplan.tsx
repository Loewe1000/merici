// Schaltplan (t: "schaltplan"): Schaltungen bauen, lesen und mit Werten rechnen.
// Bauen (iPad zuerst): Bauteil aus der Leiste auf das Raster ziehen oder wählen und einen Rasterpunkt antippen; Klemme antippen und dann die zweite Klemme
// antippen verbindet sie (noch einmal dieselben zwei antippen löscht die Leitung); ein Bauteil antippen wählt es, noch einmal antippen dreht es,
// Ziehen verschiebt es. Liegt eine Klemme genau auf einer Klemme eines anderen Teils, sind beide verbunden (Leitung der Länge 0).
// Leitungen des Kindes verlegt eine Wegsuche im Raster (schaltroute.ts) um die Bauteile herum; feste Leitungen behalten ihren Verlauf.
// Lesen: die Lampen antippen, die leuchten. Stellen: Schalter antippen (umlegen) und Lampen antippen (herausdrehen).
// Ohne Lücke (draw) ist der Schaltplan nur eine Anzeige, auch mit Messwerten (marken) für die Variante „Werte“.
// Geprüft wird nie hier, sondern mit „Prüfen“ (content/physik/schaltplan.ts); Lampen leuchten in der Anzeige nur, wo es nichts verrät.
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { RotateCw, Trash2, X } from "lucide-react";
import type { GapInput, SchaltArt, SchaltGap, SchaltplanContent } from "../../content";
import { anfangsZustand, ARTWORT, berechne, darfUmlegen, gesamtnetz, nameMath, schaltLeer, schaltSolution, stelleZustand } from "../../content/physik/schaltplan";
import { abstandStrecke, ankerFuerMitte, belegtePunkte, drahtPfad, drehe, klemmenAusgang, klemmenPunkte, koerperMitte, type Pkt } from "../../content/physik/schaltgeo";
import { abzweige, leitungsWeg, teilRechteck, type Gelegt, type Rechteck, type WegKlemme } from "../../content/physik/schaltroute";
import { ErrorFlag, markClass, okFlag, useGap } from "@schule/luecken/src/ui/content/gaps";
import { FormulaStatic } from "@schule/luecken/src/ui/content/formulaMath";
import { MarkenText, SC, Schaltzeichen, TeilName } from "./schaltzeichen";
import "./schaltung.css";

type SchaltInput = Extract<GapInput, { kind: "schaltplan" }>;
type Dreh = 0 | 90 | 180 | 270;
const NO_GAP: SchaltGap = { gap: "schaltplan", modus: "lesen", aufbau: { breite: 1, hoehe: 1 } };
const RAND = 40;

type Auswahl = { art: "teil"; i: number } | { art: "draht"; k: number } | null;
type Platz = { x: number; y: number; dreh: Dreh };
type Draht = [number, number, number, number];

/** Kurzname für Leiste und Bildschirmleser: „Lampe L1“ */
/** wie weit ein Schaltzeichen über seine Achse hinausragt, in Pixeln, bei Drehung 0: [oben, unten]. Der Schalterhebel klappt nur nach oben auf. */
const AUSMASS: Record<SchaltArt, [number, number]> = {
  quelle: [30, 20], lampe: [20, 20], schalter: [28, 5], wechsler: [SC, SC], widerstand: [11, 11], motor: [21, 21],
  diode: [16, 16], led: [36, 16], strommesser: [22, 22], spannungsmesser: [22, 22], knoten: [7, 7],
};

const istSchalterArt = (art: SchaltArt | undefined) => art === "schalter" || art === "wechsler";
const teilLabel = (art: SchaltArt, name?: string) => (name ? `${ARTWORT[art]} ${name.replace("_", "")}` : ARTWORT[art]);

/** „die Lampen“, „die Motoren“ oder „die Geräte“ für den Hinweis nach dem Bauen */
function geraeteWort(teile: { art: string; gesetzt?: boolean }[]): string {
  const arten = new Set(teile.filter((t) => t.gesetzt !== false && (t.art === "lampe" || t.art === "motor" || t.art === "led")).map((t) => t.art));
  return arten.size === 1 && arten.has("motor") ? "die Motoren" : arten.size === 1 ? "die Lampen" : "die Geräte";
}

function LeistenSymbol({ art }: { art: SchaltArt }) {
  const hoch = art === "wechsler";
  return (
    <svg className="sp-mini" viewBox={hoch ? "-10 -16 124 136" : art === "quelle" ? "-10 -46 124 82" : "-10 -36 124 72"} width={hoch ? 40 : 66} height={hoch ? 44 : art === "quelle" ? 40 : 36} aria-hidden="true">
      <Schaltzeichen art={art} z={{ zu: false }} />
    </svg>
  );
}

export function SchaltplanView({ node }: { node: SchaltplanContent }) {
  const gap = node.draw;
  const aufbau = gap?.aufbau ?? node.aufbau ?? { breite: 6, hoehe: 4 };
  const g = gap ?? NO_GAP;
  const view = useGap(g, schaltLeer(g) as SchaltInput);
  const modus = gap?.modus;
  const leiste = gap?.leiste ?? [];
  const roh = view.input;
  const input: SchaltInput = { kind: "schaltplan", teile: leiste.map((_, j) => roh.teile?.[j] ?? null), drahte: roh.drahte ?? [], wahl: roh.wahl ?? [], umgelegt: roh.umgelegt ?? [] };
  const loesungAn = !!gap && view.mode === "solution" && !view.ownCorrect;
  const eff = loesungAn ? schaltSolution(gap!) : input;
  const m = gesamtnetz(gap ? { aufbau, leiste } : { aufbau }, eff);
  const nFest = m.nFest;
  // Beim Bauen: ist die Schaltung richtig (oder als Lösung gezeigt), leuchtet sie und die Schalter lassen sich umlegen (Lampen herausdrehen bleibt der Prüfung vorbehalten)
  const baufertig = modus === "bauen" && !!gap && (view.mode === "done" || view.mode === "solution");
  const [bedient, setBedient] = useState<number[]>([]);
  const z = modus === "stellen" ? stelleZustand(m, eff.umgelegt) : baufertig ? stelleZustand(m, bedient.filter((i) => istSchalterArt(m.teile[i]?.art))) : anfangsZustand(m);
  const e = berechne(m, z);
  const offen = view.mode === "edit";
  // Lampen leuchten in der Anzeige und beim Stellen; beim Lesen erst nach der Antwort; beim Bauen erst, wenn die Schaltung richtig ist (vorher verriete es das Urteil)
  // animate: false (nur Anzeige): Zeichnung ohne Schein, damit Helligkeit und Zustand nichts verraten (Aufgabenbilder zu Symbolen, Reihe und parallel)
  const ohneSchein = !gap && (node as { animate?: boolean }).animate === false;
  // Aufgabenbilder zum Vergleich mehrerer Aufbauten: Verbindungspunkte nirgends, sonst verrät der Punkt die Parallelschaltung
  const ohnePunkte = !gap && !!node.ohnePunkte;
  const glut = !ohneSchein && (!gap || modus === "stellen" || (modus === "lesen" && !offen) || baufertig);
  const editierbar = !!gap && view.editable && !loesungAn;
  const fehler = !!gap && view.mark === "error" && view.mode === "edit";

  // Beim Bauen mehr Platz als die Musterlösung braucht (zwei Spalten und zwei Reihen dazu, mindestens 9 × 5): sonst zwingt die enge Fläche
  // zu umständlichen Aufbauten. Nur Anzeige, die Aufgabe selbst und ihr Fingerabdruck bleiben gleich.
  const B = modus === "bauen" ? Math.max(aufbau.breite + 2, 9) : aufbau.breite, Hh = modus === "bauen" ? Math.max(aufbau.hoehe + 2, 5) : aufbau.hoehe;
  // Messwert-Marken stehen über waagerechten Teilen (mehrere übereinander) bzw. rechts von senkrechten; oben bleibt dafür Platz
  const markenJeTeil = new Map<number, number>();
  for (const mk of aufbau.marken ?? []) markenJeTeil.set(mk.teil, (markenJeTeil.get(mk.teil) ?? 0) + 1);
  const hochMarken = Math.max(0, ...[...markenJeTeil].filter(([i]) => { const t = m.teile[i]; return t && (t.dreh === 0 || t.dreh === 180); }).map(([, k]) => k));
  // Umgehungsbogen (beide Enden am selben Teil) läuft über dem Teil: oben etwas mehr Rand, sonst liegt er am Rahmen
  const hatBogen = [...(aufbau.drahte ?? []), ...input.drahte].some((d) => d[0] === d[2]);
  const OBEN = RAND + (hochMarken > 0 ? 24 : 0) + Math.max(0, hochMarken - 1) * 26 + (hatBogen ? 16 : 0), MARKE_RAND = 10;
  // Platz für Messwert-Marken und Teilnamen am Rand: Marken stehen mittig, ihre Breite wird geschätzt (Schrift 20, etwa 11 je Zeichen)
  const marken = aufbau.marken ?? [];
  const markenBreite = (mk: { symbol: string; wert: string }) => (mk.symbol.replace("_", "").length + 3 + mk.wert.length) * 11;
  let rechtsBedarf = 0;
  for (const mk of marken) {
    const t = m.teile[mk.teil];
    if (!t) continue;
    const mid = koerperMitte(t.art, t), vertikal = t.dreh === 90 || t.dreh === 270, w = markenBreite(mk);
    const mx = mid[0] * SC + (vertikal ? 1.55 * SC : 0);
    rechtsBedarf = Math.max(rechtsBedarf, mx + w / 2 + 24);
  }
  // Name links von einem senkrechten Teil am linken Rand (Batterie B): Platz, damit er nicht am Bildrand abgeschnitten wird
  let namenLinks = 0;
  if (modus !== "bauen") for (const t of m.teile) {
    if (!t.name || t.art === "knoten" || !(t.dreh === 90 || t.dreh === 270)) continue;
    const mid = koerperMitte(t.art, t), w = t.name.length > 1 ? 40 : 26;
    namenLinks = Math.max(namenLinks, 6 - (RAND + mid[0] * SC - 0.78 * SC - w / 2));
  }
  const LINKS = Math.max(marken.length ? 24 : 0, Math.ceil(namenLinks));
  const W = Math.max((B - 1) * SC + 2 * RAND + LINKS, RAND + LINKS + rechtsBedarf), H = (Hh - 1) * SC + RAND + OBEN + (modus === "bauen" ? 14 : modus ? 14 : 0); // beim Bauen etwas mehr Rand unten: Platz für Namen unter der letzten Reihe
  const px = (x: number) => RAND + LINKS + x * SC, py = (y: number) => OBEN + y * SC;
  // Größte Anzeigebreite: auf dem iPad (820 px) ist ein Schaltplan ohne Bauen fast so breit wie die Karte; Schrift mindestens etwa 16 px
  const maxBreite = Math.min(W * (modus === "bauen" ? 1.15 : 1.35), modus === "bauen" ? 600 : 740, (modus === "bauen" ? 400 : node.klein ? 270 : 400) * W / H);
  const svgRef = useRef<SVGSVGElement>(null);
  // tatsächliche Breite auf dem Bildschirm messen (auch in schmalen Bildkarten): Schrift mindestens 19 px, Zeichen und Leitungen behalten ihre Größe
  const [anzeigePx, setAnzeigePx] = useState(0);
  useEffect(() => {
    const el = svgRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => setAnzeigePx(Math.round(el.getBoundingClientRect().width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const schrift = Math.min(38, Math.max(20, Math.round(19 * W / Math.max(anzeigePx || maxBreite, 1))));
  const [wahlLeiste, setWahlLeiste] = useState<number | null>(null);
  const [dreh, setDreh] = useState<Dreh>(0);
  const [auswahl, setAuswahl] = useState<Auswahl>(null);
  const [wartet, setWartet] = useState<[number, number] | null>(null);
  const [hinweis, setHinweis] = useState("");
  const drag = useRef<{ i: number; von: Pkt; bewegt: boolean; warGewaehlt: boolean } | null>(null);
  const [dragZiel, setDragZiel] = useState<Pkt | null>(null);
  /** Zug aus der Leiste: Bauteil j, Startpunkt, ab 8 px gilt es als Ziehen; leisteZiel = Rasterpunkt unter dem Finger */
  const leisteZug = useRef<{ j: number; x0: number; y0: number; weit: boolean } | null>(null);
  const leisteGezogen = useRef(false);
  const [leisteZiel, setLeisteZiel] = useState<{ j: number; p: Pkt } | null>(null);
  /** zuletzt gedrehtes Teil: nur dieses schwenkt kurz ein */
  const [gedreht, setGedreht] = useState<number | null>(null);

  const set = (next: Partial<Omit<SchaltInput, "kind">>) => { view.activate(); view.set({ ...input, ...next }); };
  const zuGitterXY = (cx: number, cy: number): Pkt | null => {
    const r = svgRef.current?.getBoundingClientRect();
    if (!r || !r.width) return null;
    return [((cx - r.left) / r.width * W - RAND - LINKS) / SC, ((cy - r.top) / r.height * H - OBEN) / SC];
  };
  const zuGitter = (ev: PointerEvent<SVGSVGElement>): Pkt | null => zuGitterXY(ev.clientX, ev.clientY);
  const ueberFlaeche = (cx: number, cy: number) => { const r = svgRef.current?.getBoundingClientRect(); return !!r && cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom; };

  /**
   * Platz prüfen für Teil ich (globaler Index) an platz: alle Klemmen im Raster, kein Körper auf einem Punkt eines anderen Teils.
   * Klemme auf Klemme ist erlaubt und ergibt einen Kontakt (wird zur Leitung der Länge 0).
   */
  const platzPruefen = (art: SchaltArt, platz: Platz, ich: number): { frei: boolean; kontakte: Draht[] } => {
    const kl = klemmenPunkte(art, platz);
    if (kl.some(([x, y]) => x < 0 || y < 0 || x > B - 1 || y > Hh - 1)) return { frei: false, kontakte: [] };
    const klKey = kl.map((q) => `${q[0]},${q[1]}`);
    const koerper = belegtePunkte(art, platz).filter((q) => !klKey.includes(q));
    const kontakte: Draht[] = [];
    for (let i = 0; i < m.teile.length; i++) {
      const t = m.teile[i]!;
      if (!t.gesetzt || i === ich) continue;
      const sKl = klemmenPunkte(t.art, t).map((q) => `${q[0]},${q[1]}`);
      const sAlle = belegtePunkte(t.art, t);
      const sKoerper = sAlle.filter((q) => !sKl.includes(q));
      if (koerper.some((q) => sAlle.includes(q)) || sKoerper.some((q) => klKey.includes(q))) return { frei: false, kontakte: [] };
      klKey.forEach((q, k) => { const k2 = sKl.indexOf(q); if (k2 >= 0) kontakte.push([ich, k, i, k2]); });
    }
    return { frei: true, kontakte };
  };
  const gleicherDraht = (d: Draht, e: Draht) => (d[0] === e[0] && d[1] === e[1] && d[2] === e[2] && d[3] === e[3]) || (d[0] === e[2] && d[1] === e[3] && d[2] === e[0] && d[3] === e[1]);

  const setzeTeil = (j: number, platz: Platz | null, kontakte: Draht[] = []) => {
    const teile = [...input.teile];
    teile[j] = platz;
    // beim Entfernen auch die Leitungen des Teils löschen; berührende Klemmen werden verbunden
    let drahte = platz ? input.drahte : input.drahte.filter((d) => d[0] !== nFest + j && d[2] !== nFest + j);
    for (const c of kontakte) if (!drahte.some((d) => gleicherDraht(d, c))) drahte = [...drahte, c];
    set({ teile, drahte });
    if (kontakte.length) setHinweis(kontakte.length === 1 ? "Die Klemmen berühren sich, sie sind jetzt verbunden." : "Die Klemmen berühren sich, sie sind jetzt verbunden (" + kontakte.length + " Stellen).");
  };
  /** Teil j aus der Leiste mit seiner Mitte auf den Rasterpunkt mitte setzen */
  const setzeAusLeiste = (j: number, mitte: Pkt): boolean => {
    const art = leiste[j]!.art;
    const a = ankerFuerMitte(art, mitte, dreh);
    const platz: Platz = { x: a[0], y: a[1], dreh };
    const pr = platzPruefen(art, platz, nFest + j);
    if (!pr.frei) { setHinweis("Dort ist kein Platz. Tippe auf einen anderen Punkt im Raster."); return false; }
    setHinweis(art === "knoten" ? "" : "Tippe das Bauteil noch einmal an, dann dreht es sich.");
    setzeTeil(j, platz, pr.kontakte);
    setAuswahl({ art: "teil", i: nFest + j });
    setWahlLeiste(null);
    setDreh(0);
    return true;
  };

  const klemmeAn = (p: Pkt): [number, number] | null => {
    let best: [number, number] | null = null, bd = 0.62;
    m.teile.forEach((t, i) => {
      if (!t.gesetzt) return;
      klemmenPunkte(t.art, t).forEach((q, k) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < bd) { bd = d; best = [i, k]; } });
    });
    return best;
  };
  const teilAn = (p: Pkt, radius = 0.85): number => {
    let best = -1, bd = radius;
    m.teile.forEach((t, i) => {
      if (!t.gesetzt) return;
      const c = koerperMitte(t.art, t);
      const d = Math.hypot(c[0] - p[0], c[1] - p[1]);
      if (d < bd) { bd = d; best = i; }
    });
    return best;
  };
  const drahtAn = (p: Pkt): number => {
    let best = -1, bd = 0.28;
    input.drahte.forEach((d, k) => {
      const pfad = wegKind(k, d);
      for (let s = 0; s + 1 < pfad.length; s++) { const a = abstandStrecke(p, pfad[s]!, pfad[s + 1]!); if (a < bd) { bd = a; best = k; } }
    });
    return best;
  };
  const klemmenPos = (i: number, k: number): Pkt => klemmenPunkte(m.teile[i]!.art, m.teile[i]!)[k]!;
  /** Leitungsverlauf in Rasterkoordinaten (feste Form mit einem Zwischenstück) */
  const drahtGitter = (d: [number, number, number, number]): Pkt[] => {
    const a = klemmenPos(d[0], d[1]), b = klemmenPos(d[2], d[3]);
    // Überbrückung: beide Enden am selben Teil; sie läuft als Bogen über dem Teil, sonst verdeckte das Zeichen sie
    if (d[0] === d[2] && a[1] === b[1]) return [a, [a[0], a[1] - 0.58], [b[0], b[1] - 0.58], b];
    const ta = m.teile[d[0]]!, aus = klemmenAusgang(ta.art, d[1], ta.dreh);
    const waagerecht = ta.art === "knoten" ? (m.teile[d[2]]!.art === "knoten" ? true : klemmenAusgang(m.teile[d[2]]!.art, d[3], m.teile[d[2]]!.dreh)[0] !== 0) : aus[0] !== 0;
    return drahtPfad(a, b, waagerecht);
  };

  // Leitungen des Kindes beim Bauen: Wegsuche um alle Bauteile herum, Netze über die Leitungen (Union-Find über die Klemmen)
  const wegeKind = new Map<number, Pkt[]>();
  let abzweigPunkte: Pkt[] = [];
  if (modus === "bauen") {
    const eltern = new Map<string, string>();
    const wurzel = (x: string): string => { while (eltern.has(x) && eltern.get(x) !== x) x = eltern.get(x)!; return x; };
    const sichtbar = (d: Draht) => !!m.teile[d[0]]?.gesetzt && !!m.teile[d[2]]?.gesetzt;
    const festeD = (aufbau.drahte ?? []).filter(sichtbar) as Draht[];
    const kindD = input.drahte.map((d, k) => ({ d: d as Draht, k })).filter(({ d }) => sichtbar(d));
    for (const d of [...festeD, ...kindD.map((x) => x.d)]) { const a = wurzel(`${d[0]}.${d[1]}`), b = wurzel(`${d[2]}.${d[3]}`); if (a !== b) eltern.set(a, b); }
    const netzNr = new Map<string, number>();
    const netz = (i: number, k: number) => { const r = wurzel(`${i}.${k}`); if (!netzNr.has(r)) netzNr.set(r, netzNr.size); return netzNr.get(r)!; };
    const rechtecke: Rechteck[] = [];
    const klemmen: WegKlemme[] = [];
    m.teile.forEach((t, i) => {
      if (!t.gesetzt) return;
      const r = teilRechteck(t.art, t);
      if (r) rechtecke.push(r);
      klemmenPunkte(t.art, t).forEach((p, k) => klemmen.push({ p, netz: netz(i, k) }));
    });
    const gelegt: Gelegt[] = festeD.map((d) => ({ pfad: drahtGitter(d), netz: netz(d[0], d[1]) }));
    for (const { d, k } of kindD) {
      const ta = m.teile[d[0]]!, tb = m.teile[d[2]]!;
      const aus = (t: typeof ta, kl: number): Pkt | null => (t.art === "knoten" ? null : klemmenAusgang(t.art, kl, t.dreh));
      const pfad = leitungsWeg(klemmenPos(d[0], d[1]), aus(ta, d[1]), klemmenPos(d[2], d[3]), aus(tb, d[3]), netz(d[0], d[1]), rechtecke, klemmen, gelegt);
      gelegt.push({ pfad, netz: netz(d[0], d[1]) });
      wegeKind.set(k, pfad);
    }
    abzweigPunkte = abzweige(gelegt, klemmen);
  }
  const wegKind = (k: number, d: [number, number, number, number]): Pkt[] => wegeKind.get(k) ?? drahtGitter(d);

  // Namen beim Bauen: unter mehreren Plätzen den freiesten wählen (nicht auf Bauteilen, Leitungen, anderen Namen, nicht über den Rand).
  // Feste Abbildungen (Lesen, Stellen, Anzeige) behalten die feste Stelle.
  const namenPos = new Map<number, Pkt>();
  if (modus === "bauen") {
    type Box = [number, number, number, number];
    const schneidet = (a: Box, b: Box) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
    const koerper: { i: number; b: Box }[] = [];
    m.teile.forEach((t, i) => {
      if (!t.gesetzt || t.art === "knoten") return;
      const ks = klemmenPunkte(t.art, t), xs = ks.map((q) => px(q[0])), ys = ks.map((q) => py(q[1]));
      if (t.art === "wechsler") { koerper.push({ i, b: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] }); return; }
      // echter Umriss: entlang der Achse ohne die Anschlussdrähte, quer so weit, wie das Zeichen hinausragt (mitgedreht)
      const [oben, unten] = AUSMASS[t.art];
      const ecken = ([[0.25 * SC, -oben], [1.75 * SC, unten]] as Pkt[]).map((q) => drehe(q, t.dreh));
      const x0 = px(t.x), y0 = py(t.y);
      koerper.push({ i, b: [x0 + Math.min(ecken[0]![0], ecken[1]![0]), y0 + Math.min(ecken[0]![1], ecken[1]![1]), x0 + Math.max(ecken[0]![0], ecken[1]![0]), y0 + Math.max(ecken[0]![1], ecken[1]![1])] });
    });
    const stuecke: Box[] = [];
    const sichtbar = (d: Draht) => !!m.teile[d[0]]?.gesetzt && !!m.teile[d[2]]?.gesetzt;
    const pfade = [...((aufbau.drahte ?? []) as Draht[]).filter(sichtbar).map((d) => drahtGitter(d)), ...input.drahte.map((d, k) => ({ d: d as Draht, k })).filter(({ d }) => sichtbar(d)).map(({ d, k }) => wegKind(k, d))];
    for (const pf of pfade) for (let n = 0; n + 1 < pf.length; n++) {
      const a = pf[n]!, b = pf[n + 1]!;
      stuecke.push([Math.min(px(a[0]), px(b[0])) - 2, Math.min(py(a[1]), py(b[1])) - 2, Math.max(px(a[0]), px(b[0])) + 2, Math.max(py(a[1]), py(b[1])) + 2]);
    }
    const gesetzteNamen: Box[] = [];
    m.teile.forEach((t, i) => {
      if (!t.gesetzt || !t.name || t.art === "knoten") return;
      const mid = koerperMitte(t.art, t), vertikal = t.dreh === 90 || t.dreh === 270, w = t.name.length > 1 ? 30 : 18, h = 24;
      // dicht neben das Zeichen: zuerst die schmalere Seite (beim Schalter die Seite ohne Hebel), dann die andere, dann schräg an den Enden
      const [oben, unten] = AUSMASS[t.art];
      const seite = (vorzeichen: number, aus: number): Pkt => {
        const r = drehe([0, vorzeichen], t.dreh);
        const halb = r[0] !== 0 ? w / 2 + 3 : h / 2 + 3;
        return [r[0] * (aus + halb) / SC, r[1] * (aus + halb) / SC];
      };
      const nah = unten <= oben ? [seite(1, unten), seite(-1, oben)] : [seite(-1, oben), seite(1, unten)];
      const kand: Pkt[] = [...nah, ...(vertikal
        ? [[-0.78, 0.8], [0.78, 0.8], [-0.78, -0.8], [0.78, -0.8]] as Pkt[]
        : [[0.95, 0.62], [-0.95, 0.62], [0.95, -0.62], [-0.95, -0.62]] as Pkt[])];
      let best: Pkt = [px(mid[0]) + kand[0]![0] * SC, py(mid[1]) + kand[0]![1] * SC], bestK = Infinity;
      kand.forEach(([dx, dy], n) => {
        const x = px(mid[0]) + dx * SC, y = py(mid[1]) + dy * SC, box: Box = [x - w / 2, y - h / 2, x + w / 2, y + h / 2];
        let k = n * 0.5;
        if (box[0] < 0 || box[1] < 0 || box[2] > W || box[3] > H) k += 100;
        for (const kb of koerper) if (schneidet(box, kb.b)) k += kb.i === i ? 40 : 50;
        for (const st of stuecke) if (schneidet(box, st)) k += 20;
        for (const nb of gesetzteNamen) if (schneidet(box, nb)) k += 60;
        if (k < bestK) { bestK = k; best = [x, y]; }
      });
      namenPos.set(i, best);
      gesetzteNamen.push([best[0] - w / 2, best[1] - h / 2, best[0] + w / 2, best[1] + h / 2]);
    });
  }

  const verbinde = (a: [number, number], b: [number, number]) => {
    const vorhanden = input.drahte.findIndex((d) => (d[0] === a[0] && d[1] === a[1] && d[2] === b[0] && d[3] === b[1]) || (d[0] === b[0] && d[1] === b[1] && d[2] === a[0] && d[3] === a[1]));
    if (vorhanden >= 0) { set({ drahte: input.drahte.filter((_, k) => k !== vorhanden) }); setHinweis("Die Leitung ist gelöscht."); }
    else { set({ drahte: [...input.drahte, [a[0], a[1], b[0], b[1]]] }); setHinweis(""); }
  };

  const onDown = (ev: PointerEvent<SVGSVGElement>) => {
    if (baufertig && !editierbar) {
      const p = zuGitter(ev);
      const i = p ? teilAn(p, 0.95) : -1;
      if (i >= 0 && istSchalterArt(m.teile[i]!.art)) { ev.preventDefault(); setBedient((b) => (b.includes(i) ? b.filter((x) => x !== i) : [...b, i])); }
      return;
    }
    if (!editierbar) return;
    const p = zuGitter(ev);
    if (!p) return;
    ev.preventDefault();
    try { ev.currentTarget.setPointerCapture?.(ev.pointerId); } catch { /* weiter */ }
    view.activate();
    if (modus === "lesen") {
      const i = teilAn(p, 0.95);
      if (i >= 0 && (m.teile[i]!.art === "lampe" || m.teile[i]!.art === "led" || m.teile[i]!.art === "motor")) {
        const w = input.wahl.filter((x) => x >= 0);
        set({ wahl: w.includes(i) ? w.filter((x) => x !== i) : [...w, i] });
      }
      return;
    }
    if (modus === "stellen") {
      const i = teilAn(p, 0.95);
      if (i >= 0 && darfUmlegen(g, m.teile[i]!.art)) {
        set({ umgelegt: input.umgelegt.includes(i) ? input.umgelegt.filter((x) => x !== i) : [...input.umgelegt, i] });
      }
      return;
    }
    // bauen
    if (wahlLeiste !== null) { setzeAusLeiste(wahlLeiste, [Math.round(p[0]), Math.round(p[1])]); return; }
    const kl = klemmeAn(p);
    if (kl) {
      if (wartet && wartet[0] === kl[0] && wartet[1] === kl[1]) { setWartet(null); setHinweis(""); return; }
      if (wartet) { verbinde(wartet, kl); setWartet(null); setAuswahl(null); return; }
      setWartet(kl); setAuswahl(null);
      setHinweis("Tippe jetzt auf die zweite Klemme.");
      return;
    }
    setWartet(null);
    const i = teilAn(p);
    if (i >= 0) {
      const warGewaehlt = auswahl?.art === "teil" && auswahl.i === i;
      setAuswahl({ art: "teil", i });
      if (!warGewaehlt) setHinweis(i >= nFest && m.teile[i]!.art !== "knoten" ? "Tippe noch einmal darauf, dann dreht es sich." : "");
      if (i >= nFest) drag.current = { i, von: p, bewegt: false, warGewaehlt };
      return;
    }
    const k = drahtAn(p);
    if (k >= 0) { setAuswahl({ art: "draht", k }); setHinweis(""); return; }
    setAuswahl(null); setHinweis("");
  };
  const onMove = (ev: PointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    if (!d) return;
    const p = zuGitter(ev);
    if (!p) return;
    if (!d.bewegt && Math.hypot(p[0] - d.von[0], p[1] - d.von[1]) < 0.4) return;
    d.bewegt = true;
    setDragZiel([Math.round(p[0]), Math.round(p[1])]);
  };
  const onUp = () => {
    const d = drag.current;
    drag.current = null;
    const ziel = dragZiel;
    setDragZiel(null);
    if (!d) return;
    // noch einmal antippen (ohne Verschieben) dreht das gewählte Teil
    if (!d.bewegt) { if (d.warGewaehlt) drehTeil(d.i); return; }
    if (!ziel) return;
    const t = m.teile[d.i]!;
    const a = ankerFuerMitte(t.art, ziel, t.dreh);
    const platz: Platz = { x: a[0], y: a[1], dreh: t.dreh as Dreh };
    const pr = platzPruefen(t.art, platz, d.i);
    if (pr.frei) { setHinweis(""); setzeTeil(d.i - nFest, platz, pr.kontakte); }
    else setHinweis("Dort ist kein Platz.");
  };

  const neuDreh = (v: Dreh): Dreh => ((v + 90) % 360) as Dreh;
  /** Teil i um 90 Grad im Uhrzeigersinn um seine Mitte drehen */
  const drehTeil = (i: number) => {
    const t = m.teile[i]!;
    if (i < nFest || t.art === "knoten") return;
    const nd = neuDreh(t.dreh as Dreh), c = koerperMitte(t.art, t), a = ankerFuerMitte(t.art, c, nd);
    const platz: Platz = { x: a[0], y: a[1], dreh: nd };
    const pr = platzPruefen(t.art, platz, i);
    if (!pr.frei) { setHinweis("Gedreht ist dort kein Platz."); return; }
    setHinweis("");
    setGedreht(i);
    setzeTeil(i - nFest, platz, pr.kontakte);
  };
  const drehen = () => {
    if (auswahl?.art === "teil" && auswahl.i >= nFest) drehTeil(auswahl.i);
    else setDreh(neuDreh(dreh));
  };

  // Ziehen aus der Leiste (eigene Pointer-Logik; ein Zug unter 8 px gilt als Antippen und läuft über onClick)
  const leisteRunter = (j: number) => (ev: PointerEvent<HTMLButtonElement>) => {
    if (input.teile[j]) return;
    try { ev.currentTarget.setPointerCapture?.(ev.pointerId); } catch { /* ohne Capture geht es auch */ }
    leisteZug.current = { j, x0: ev.clientX, y0: ev.clientY, weit: false };
    leisteGezogen.current = false;
  };
  const leisteZiehen = (ev: PointerEvent<HTMLButtonElement>) => {
    const z = leisteZug.current;
    if (!z) return;
    if (!z.weit && Math.hypot(ev.clientX - z.x0, ev.clientY - z.y0) > 8) { z.weit = true; view.activate(); setWahlLeiste(null); setAuswahl(null); setWartet(null); }
    if (!z.weit) return;
    const p = ueberFlaeche(ev.clientX, ev.clientY) ? zuGitterXY(ev.clientX, ev.clientY) : null;
    setLeisteZiel(p ? { j: z.j, p: [Math.round(p[0]), Math.round(p[1])] } : null);
  };
  const leisteHoch = () => {
    const z = leisteZug.current;
    leisteZug.current = null;
    const ziel = leisteZiel;
    setLeisteZiel(null);
    if (!z?.weit) return;
    leisteGezogen.current = true;
    if (ziel) setzeAusLeiste(z.j, ziel.p);
  };
  const entfernen = () => {
    if (auswahl?.art === "teil" && auswahl.i >= nFest) { setzeTeil(auswahl.i - nFest, null); setAuswahl(null); }
    else if (auswahl?.art === "draht") { set({ drahte: input.drahte.filter((_, k) => k !== auswahl.k) }); setAuswahl(null); }
  };

  const wahlSet = new Set(input.wahl.filter((x) => x >= 0));
  const keine = input.wahl.includes(-1);

  // ---- Zeichnen
  const zeichneTeil = (i: number) => {
    const t = m.teile[i]!;
    if (!t.gesetzt) return null;
    const mid = koerperMitte(t.art, t);
    const vertikal = t.dreh === 90 || t.dreh === 270;
    const hell = glut && (t.art === "lampe" || t.art === "led" || t.art === "motor") ? e.hell[i]! : 0;
    const bedienbar = baufertig && !editierbar && istSchalterArt(t.art);
    const waehlbar = bedienbar || (editierbar && ((modus === "lesen" && (t.art === "lampe" || t.art === "led" || t.art === "motor")) || (modus === "stellen" && darfUmlegen(g, t.art))));
    const gewaehlt = (modus === "lesen" && wahlSet.has(i)) || (modus === "stellen" && eff.umgelegt.includes(i));
    const sel = auswahl?.art === "teil" && auswahl.i === i;
    const zeigeDrag = dragZiel && drag.current?.i === i;
    const namePos: Pkt = namenPos.get(i) ?? (vertikal ? [px(mid[0]) - 0.78 * SC, py(mid[1])] : [px(mid[0]), py(mid[1]) + (t.art === "wechsler" ? 1.3 : 0.78) * SC]);
    return (
      <g key={"t" + i} className={"sp-teil" + (sel ? " gewaehlt" : "") + (waehlbar ? " tippbar" : "") + (gewaehlt ? " umgelegt" : "") + (zeigeDrag ? " zieht" : "")}
        role={waehlbar ? "button" : undefined} tabIndex={waehlbar ? 0 : undefined} aria-pressed={waehlbar ? (bedienbar ? !!z.zu[i] : gewaehlt) : undefined}
        aria-label={waehlbar ? `${teilLabel(t.art, t.name)}${bedienbar ? (z.zu[i] ? ", geschlossen" : ", offen") : gewaehlt ? (modus === "lesen" ? ", leuchtet (deine Vermutung)" : ", umgelegt") : ""}` : undefined}
        onKeyDown={waehlbar ? (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); if (bedienbar) setBedient((b) => (b.includes(i) ? b.filter((x) => x !== i) : [...b, i])); else toggleTaste(i); } } : undefined}>
        {t.art !== "knoten" && <g transform={`translate(${px(t.x)} ${py(t.y)}) rotate(${t.dreh})`}><g key={t.dreh} className={gedreht === i ? "sp-dreh-anim" : undefined}><Schaltzeichen art={t.art} dreh={t.dreh} z={{ zu: z.zu[i], weg: z.weg[i], hell }} /></g></g>}
        {/* Punkt nur bei echter Verzweigung (ab drei Leitungen); an einer Ecke sähe er sonst wie ein Abzweig aus */}
        {t.art === "knoten" && !ohnePunkte && m.drahte.filter((d) => d[0] === i || d[2] === i).length >= 3 && <circle className="sp-knoten" cx={px(t.x)} cy={py(t.y)} r={6.5} />}
        {(sel || gewaehlt) && t.art !== "knoten" && (() => {
          // Ring eng um das Zeichen (Umriss wie AUSMASS, im Bauteil-Rahmen mitgedreht): so verdeckt er weder Namen noch Vorzeichen
          const [oben, unten] = AUSMASS[t.art];
          const rect = t.art === "wechsler" ? { x: -6, y: -6, w: 2 * SC + 12, h: 2 * SC + 12 } : { x: 0.25 * SC - 3, y: -oben - 3, w: 1.5 * SC + 6, h: oben + unten + 6 };
          return <g transform={`translate(${px(t.x)} ${py(t.y)}) rotate(${t.dreh})`}><rect className={"sp-ring" + (gewaehlt ? " vermutung" : "")} x={rect.x} y={rect.y} width={rect.w} height={rect.h} rx={10} /></g>;
        })()}
        {waehlbar && <circle className="sp-treffer" cx={px(mid[0])} cy={py(mid[1])} r={0.95 * SC} />}
        {t.name && t.art !== "knoten" && modus !== "bauen" ? <TeilName name={t.name} x={namePos[0]} y={namePos[1]} size={schrift} /> : null}
      </g>
    );
  };
  const toggleTaste = (i: number) => {
    if (!editierbar) return;
    if (modus === "lesen") { const w = input.wahl.filter((x) => x >= 0); set({ wahl: w.includes(i) ? w.filter((x) => x !== i) : [...w, i] }); }
    else if (modus === "stellen") set({ umgelegt: input.umgelegt.includes(i) ? input.umgelegt.filter((x) => x !== i) : [...input.umgelegt, i] });
  };

  // Verbindungsstellen, an denen mindestens drei Leitungsenden zusammenlaufen, bekommen einen Punkt
  const enden = new Map<string, number>();
  m.drahte.forEach((d) => { for (const [i, k] of [[d[0], d[1]], [d[2], d[3]]] as const) enden.set(`${i}.${k}`, (enden.get(`${i}.${k}`) ?? 0) + 1); });
  const draehteAnzeige = [...(aufbau.drahte ?? []).map((d, k) => ({ d, k: -1 - k })), ...input.drahte.map((d, k) => ({ d, k }))].filter(({ d }) => m.teile[d[0]]?.gesetzt && m.teile[d[2]]?.gesetzt);

  // nur nennen, was in dieser Aufgabe wirklich reagiert (nur Schalter, nur Lampen oder beides)
  const stellbar = (f: (a: SchaltArt) => boolean) => m.teile.some((t) => t.gesetzt && f(t.art) && darfUmlegen(g, t.art));
  const mitSchalter = stellbar(istSchalterArt), mitLampe = stellbar((a) => a === "lampe");
  // fehlt im Plan schon eine Lampe, muss sie eingedreht werden (Tippen schaltet um): der Satz nennt dann beides
  const lampeFehlt = m.teile.some((t) => t.gesetzt && t.art === "lampe" && t.weg);
  const stellenHinweis = mitSchalter && mitLampe ? "Schalter legst du um, Lampen drehst du ein oder heraus." : mitSchalter ? "Tippe auf Schalter, um sie umzulegen." : mitLampe ? (lampeFehlt ? "Tippe auf die Lampe, um sie einzudrehen." : "Tippe auf Lampen, um sie herauszudrehen.") : "";
  const beschr = modus === "lesen" ? "Schaltplan: Tippe die Verbraucher an, die arbeiten." : modus === "stellen" ? `Schaltplan: ${stellenHinweis}` : modus === "bauen" ? "Schaltplan bauen." : "Schaltplan.";
  // Legende für das gestrichelte Zeichen (herausgedrehte Lampe, ausgebauter Motor); beim Stellen schon vorab reserviert, damit nichts springt
  const wegArt = m.teile.filter((t) => t.gesetzt && t.weg);
  const gestrichelt = wegArt.length ? (wegArt.every((t) => t.art === "motor") ? "gestrichelt = ausgebaut" : "gestrichelt = herausgedreht") : modus === "stellen" && mitLampe ? "gestrichelt = herausgedreht" : "";
  // Buchstaben im Plan erklären („B Batterie, L Lampe“): nur die, die wirklich vorkommen, einfache Namen
  const buchstaben = modus === "bauen" ? "" : (() => {
    const WORT_BUCHSTABE: Partial<Record<SchaltArt, string>> = { quelle: "Batterie", strommesser: "Strommesser", lampe: "Lampe", motor: "Motor", schalter: "Schalter", wechsler: "Wechselschalter", widerstand: "Widerstand" };
    const gefunden = new Map<string, string>();
    for (const t of m.teile) {
      const wort = WORT_BUCHSTABE[t.art];
      const b = t.name?.split("_")[0];
      if (t.gesetzt && wort && b && b.length === 1 && !gefunden.has(b)) gefunden.set(b, wort);
    }
    return [...gefunden].sort(([x], [y]) => x.localeCompare(y)).map(([b, w]) => `${b} ${w}`).join(", ");
  })();
  const legende = [buchstaben, gestrichelt].filter(Boolean).join(" · ");
  const keineText = m.teile.some((t) => t.gesetzt && (t.art === "motor" || t.art === "led")) ? "Kein Verbraucher arbeitet" : "Keine Lampe leuchtet";
  const hatSchalter = m.teile.some((t) => t.gesetzt && istSchalterArt(t.art));
  const standardHinweis = modus === "bauen"
    ? (wahlLeiste !== null ? `Tippe auf einen Punkt im Raster, um ${teilLabel(leiste[wahlLeiste]!.art, leiste[wahlLeiste]!.name)} zu setzen.` : wartet ? "Tippe jetzt auf die zweite Klemme." : "Bauteile ins Raster ziehen, zwei Klemmen nacheinander antippen.")
    : modus === "stellen" ? stellenHinweis : "";

  return (
    <div className={"ct-schalt" + (gap ? markClass(view) : "")} data-gap={gap && view.index >= 0 ? view.index : undefined}>
      {modus === "bauen" && editierbar && (
        <div className="pb-leiste sp-leiste" role="group" aria-label="Bauteile">
          {leiste.map((t, j) => {
            const gesetzt = !!input.teile[j];
            const gew = wahlLeiste === j || (auswahl?.art === "teil" && auswahl.i === nFest + j);
            return (
              <button key={j} type="button" className={"pb-chip sp-chip" + (gew ? " gewaehlt" : "") + (gesetzt ? " fertig" : "") + (leisteZiel?.j === j ? " zieht" : "")} aria-pressed={gew}
                aria-label={`${teilLabel(t.art, t.name)}${gesetzt ? ", schon gesetzt" : ""}`}
                onPointerDown={leisteRunter(j)} onPointerMove={leisteZiehen} onPointerUp={leisteHoch} onPointerCancel={() => { leisteZug.current = null; setLeisteZiel(null); }}
                onClick={() => {
                  if (leisteGezogen.current) { leisteGezogen.current = false; return; }
                  view.activate();
                  if (gesetzt) { setAuswahl({ art: "teil", i: nFest + j }); setWahlLeiste(null); setWartet(null); return; }
                  setWahlLeiste(wahlLeiste === j ? null : j); setAuswahl(null); setWartet(null);
                }}>
                <LeistenSymbol art={t.art} />
                <span className="sp-chip-text">{t.name ? <FormulaStatic latex={nameMath(t.name).slice(1, -1)} fallback={t.name} /> : ARTWORT[t.art]}</span>
              </button>
            );
          })}
        </div>
      )}
      {modus === "bauen" && editierbar && (() => {
        // Knöpfe erst mit einer Auswahl zeigen; die Zeile behält ihre Höhe, damit das Raster nicht springt
        const teilGewaehlt = auswahl?.art === "teil" && auswahl.i >= nFest, drahtGewaehlt = auswahl?.art === "draht";
        return (
          <div className="pb-leiste sp-werkzeug" role="group" aria-label="Werkzeuge">
            {(wahlLeiste !== null || teilGewaehlt) && <button type="button" className="pb-chip" onClick={drehen} aria-label="Bauteil drehen"><RotateCw size={18} aria-hidden="true" /><span>Drehen</span></button>}
            {(teilGewaehlt || drahtGewaehlt) && <button type="button" className="pb-chip" onClick={entfernen} aria-label={drahtGewaehlt ? "Leitung löschen" : "Bauteil entfernen"}><Trash2 size={18} aria-hidden="true" /><span>{drahtGewaehlt ? "Leitung löschen" : "Entfernen"}</span></button>}
            {(wartet || wahlLeiste !== null) && <button type="button" className="pb-chip" onClick={() => { setWartet(null); setWahlLeiste(null); setHinweis(""); }} aria-label="Abbrechen"><X size={18} aria-hidden="true" /><span>Abbrechen</span></button>}
          </div>
        );
      })()}
      <svg ref={svgRef} className={"ct-svg sp-svg" + (editierbar || (baufertig && hatSchalter) ? " editierbar" : "") + (fehler ? " is-error" : "")} viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: maxBreite, "--sp-schrift": `${schrift}px` } as CSSProperties}
        role="group" aria-label={beschr}
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => { drag.current = null; setDragZiel(null); }}>
        <rect className="sp-flaeche" x={0} y={0} width={W} height={H} rx={8} />
        {modus === "bauen" && Array.from({ length: B * Hh }, (_, n) => {
          const cx = px(n % B), cy = py(Math.floor(n / B));
          // unter einer Beschriftung keine Rasterpunkte
          const verdeckt = [...namenPos].some(([i, q]) => Math.abs(cx - q[0]) < (m.teile[i]!.name!.length > 1 ? 15 : 9) + 7 && Math.abs(cy - q[1]) < 12 + 3);
          return verdeckt ? null : <circle key={"g" + n} className="sp-gitter" cx={cx} cy={cy} r={3.6} />;
        })}
        {draehteAnzeige.map(({ d, k }, n) => {
          const pfad = (k >= 0 ? wegKind(k, d) : drahtGitter(d)).map((q) => `${px(q[0])},${py(q[1])}`).join(" ");
          const sel = auswahl?.art === "draht" && auswahl.k === k;
          return (
            <g key={"d" + n} className={"sp-draht-g" + (sel ? " gewaehlt" : "")}>
              <polyline className="sp-draht" points={pfad} />
              {editierbar && k >= 0 && <polyline className="sp-draht-treffer" points={pfad} />}
            </g>
          );
        })}
        {m.teile.map((_, i) => zeichneTeil(i))}
        {m.teile.flatMap((t, i) => {
          if (!t.gesetzt || t.art === "knoten") return [];
          return klemmenPunkte(t.art, t).map((q, k) => {
            const verbunden = enden.has(`${i}.${k}`);
            const hier = wartet && wartet[0] === i && wartet[1] === k;
            const viele = (enden.get(`${i}.${k}`) ?? 0) >= 3;
            return (
              <g key={`k${i}.${k}`} className="sp-klemme-g">
                {modus === "bauen" && editierbar && <circle className="sp-klemme-hof" cx={px(q[0])} cy={py(q[1])} r={13} />}
                {/* Gefüllter Punkt nur bei einer Verzweigung (ab drei Leitungsenden); an einer Klemme mit einer Leitung bleibt nur das Bauteil und die Leitung */}
                {(!verbunden || viele || hier) && <circle className={"sp-klemme" + (verbunden ? " verbunden" : " frei") + (hier ? " wartet" : "") + (viele ? " viele" : "")} cx={px(q[0])} cy={py(q[1])} r={viele ? 6 : 4.8} />}
              </g>
            );
          });
        })}
        {/* Namen beim Bauen zuletzt zeichnen: kein Bauteil darf sie verdecken */}
        {modus === "bauen" && [...namenPos].map(([i, q]) => <TeilName key={"n" + i} name={m.teile[i]!.name!} x={q[0]} y={q[1]} size={schrift} />)}
        {abzweigPunkte.map((q, n) => <circle key={"az" + n} className="sp-klemme viele" cx={px(q[0])} cy={py(q[1])} r={6} />)}
        {leisteZiel && (() => {
          const art = leiste[leisteZiel.j]!.art, a = ankerFuerMitte(art, leisteZiel.p, dreh), platz: Platz = { x: a[0], y: a[1], dreh };
          const ok = platzPruefen(art, platz, nFest + leisteZiel.j).frei;
          return (
            <g className={"sp-vorschau" + (ok ? "" : " kein-platz")}>
              {art !== "knoten" ? <g transform={`translate(${px(a[0])} ${py(a[1])}) rotate(${dreh})`}><Schaltzeichen art={art} dreh={dreh} z={{ zu: false }} /></g> : <circle className="sp-knoten" cx={px(a[0])} cy={py(a[1])} r={6.5} />}
              {klemmenPunkte(art, platz).map((q, k) => <circle key={"lz" + k} className="sp-geist" cx={px(q[0])} cy={py(q[1])} r={9} />)}
            </g>
          );
        })()}
        {dragZiel && drag.current && (() => { const t = m.teile[drag.current.i]!; const a = ankerFuerMitte(t.art, dragZiel, t.dreh); return klemmenPunkte(t.art, { x: a[0], y: a[1], dreh: t.dreh }).map((q, k) => <circle key={"dz" + k} className="sp-geist" cx={px(q[0])} cy={py(q[1])} r={9} />); })()}
        {(() => {
          const gezaehlt = new Map<number, number>();
          const viele = (aufbau.marken ?? []).length >= 3;
          return (aufbau.marken ?? []).map((mk, n) => {
            const t = m.teile[mk.teil];
            if (!t) return null;
            const k = gezaehlt.get(mk.teil) ?? 0, anzahl = markenJeTeil.get(mk.teil) ?? 1;
            gezaehlt.set(mk.teil, k + 1);
            const mid = koerperMitte(t.art, t);
            const vertikal = t.dreh === 90 || t.dreh === 270;
            // senkrecht: rechts vom Teil, Zeilen um die Mitte verteilt (bei drei und mehr Marken etwas tiefer, zwischen Messgerät und Verbraucher: oben stünden sie dicht am nächsten Teilnamen); waagerecht: über dem Teil, die erste Marke am nächsten
            return <MarkenText key={"m" + n} symbol={mk.symbol} wert={mk.wert} size={Math.max(20, schrift + 1)} x={vertikal ? px(mid[0]) + (mk.wert.trim() ? 1.55 : 1.15) * SC : px(mid[0])} y={vertikal ? py(mid[1]) + (k - (anzahl - 1) / 2) * 26 + (viele && mk.wert.trim() ? 0.95 * SC : 0) : py(mid[1]) - 0.8 * SC - k * 26 - MARKE_RAND * 0} />;
          });
        })()}
      </svg>

      {modus === "lesen" && editierbar && (
        <div className="pb-leiste" role="group" aria-label="Antwort">
          <button type="button" className={"pb-chip" + (keine ? " gewaehlt" : "")} aria-pressed={keine} onClick={() => set({ wahl: keine ? [] : [-1] })}>{keineText}</button>
        </div>
      )}
      {baufertig && !editierbar && hatSchalter && <p className="ze-hinweis">Tippe auf einen Schalter und schau, was {geraeteWort(m.teile)} tun.</p>}
      {legende && <p className="sp-legende">{legende}</p>}
      {gap && (hinweis || standardHinweis) && editierbar && <p className="ze-hinweis" aria-live="polite">{hinweis || standardHinweis}</p>}
      {gap && <ErrorFlag show={fehler} ok={okFlag(view)} className="corner" />}
      {node.caption && <p className="pb-caption">{node.caption}</p>}
    </div>
  );
}
