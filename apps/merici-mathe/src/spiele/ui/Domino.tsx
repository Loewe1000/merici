// Spielbaustein „Domino-Kette“ (Oberfläche). Regeln und Generator: ../domino.ts.
// Ein Dominotisch: Jeder Stein der Kette hat seinen festen Platz (Kreis als Ring rund um die Tischmitte, offene Kette als
// Schlange). Stein im Vorrat antippen: Passt er, fliegt er an seinen Platz (im Ring an das rechte oder linke Ende), sonst
// wackelt er und eine Rückmeldung sagt warum. Jeder passende Stein baut am Bild des Spiels weiter (Glocke steigt im Turm,
// Glockenturm, Rakete, Baum) und bringt Punkte, in Serie mehr; wer schnell ist, bekommt den Blitzbonus, ab drei Treffern
// am Stück gibt es Sammelstücke (Tauben, Sterne, Äpfel). Ist die Kette fertig, kippen alle Steine um (Dominoeffekt).
// Die letzte Runde ist ein offenes Duell gegen eine Spielfigur: Man sieht ihre Steine, legt möglichst so, dass sie nicht
// passt, und darf einmal ein Ende sperren. Wer zuerst keinen Stein mehr hat, gewinnt; sonst gibt es eine Revanche.
import { useEffect, useLayoutEffect, useRef, useState, type ComponentType, type CSSProperties } from "react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import type { GegnerStufe } from "@schule/kern/src/spiele/types";
import { funken, wenigBewegung } from "@schule/kern/src/ui/spiele/gefuehl/funken";
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import { RichText } from "../../ui/content/richText";
import { Auftrag, Knopfleiste, Rueckmeldung, RundenKopf, useRunden, zufall, type Runden } from "./runden";
import { leseBest, merkeBest } from "./zufalls-bestwert";
import {
  DUELL, anfangHaelfte, appWahl, darf, duellSpez, endeHaelfte, erzeugeRunde, lege, neuerStand, passende, teileAus, vorratRest, ziehe,
  type DominoRunde, type DominoSpiel, type DominoStand, type Duell, type Haelfte, type Seite, type Stein,
} from "../domino";
import { GEGNER, Gegner, Szene, SAMMEL, type DominoThema } from "./DominoBilder";
import "./domino.css";

const FARBEN = 6;
/** Mindestbreite je Platz; Terme sind länger als Wurzeln und Einheiten */
const STEIN_BREITE = { rakete: 138, baum: 120, glocke: 120 } as const;
/** so lange gibt es für den nächsten Stein den Blitzbonus (ms) */
const BLITZ = 15000;
const uhrzeit = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** Platz von Stein i (Spalte, Zeile ab 1) bei `n` Plätzen und `c` Spalten */
function plaetze(n: number, c: number, kreis: boolean): { x: number; y: number; dreh: boolean }[] {
  if (!kreis) return Array.from({ length: n }, (_, i) => {
    const y = Math.floor(i / c), dreh = y % 2 === 1;
    return { x: (dreh ? c - 1 - (i % c) : i % c) + 1, y: y + 1, dreh };
  });
  const seite = Math.max(1, Math.ceil((n - 2 * c) / 2));
  const oben = Array.from({ length: c }, (_, i) => ({ x: i + 1, y: 1, dreh: false }));
  const rechts = Array.from({ length: seite }, (_, i) => ({ x: c, y: i + 2, dreh: false }));
  const unten = Array.from({ length: c }, (_, i) => ({ x: c - i, y: seite + 2, dreh: true }));
  const linksZahl = n - 2 * c - seite;
  const links = Array.from({ length: Math.max(0, linksZahl) }, (_, i) => ({ x: 1, y: seite + 1 - i, dreh: false }));
  return [...oben, ...rechts, ...unten, ...links].slice(0, n);
}

/** Spaltenzahl aus der Breite des Tisches; im Ring bleibt in der Mitte Platz (mindestens eine Seitenzeile) */
function useSpalten(ref: React.RefObject<HTMLDivElement | null>, n: number, kreis: boolean, min: number): number {
  const [breite, setBreite] = useState(600);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const messe = () => setBreite(el.clientWidth);
    messe();
    const b = new ResizeObserver(messe);
    b.observe(el);
    return () => b.disconnect();
  }, [ref]);
  const c = Math.max(2, Math.min(4, Math.floor(breite / min)));
  return kreis ? Math.min(c, Math.max(2, Math.floor((n - 1) / 2))) : c;
}

function HalfteAnsicht({ h, klasse }: { h: Haelfte; klasse: string }) {
  return (
    <span className={`dm-h ${klasse}${h.wert.startsWith("§") ? " dm-rand" : ""}`}>
      <RichText text={h.text} />
    </span>
  );
}

/** Umrechnung in Stücken „a“, „= b“, „= c“: Lange Rechnungen brechen am Gleichheitszeichen um, nie mitten im Term */
export function gleichungsTeile(zeile: string): string[] {
  if (/^\$[^$]*\$$/.test(zeile)) return zeile.slice(1, -1).split("=").map((t, i) => `$${i ? "=" : ""}${t}$`);
  // gemischte Angaben brechen auch vor dem Pluszeichen um, sonst läuft die Zwischenrechnung aus der Tischmitte
  return zeile.split(/ (?=[=+] )/);
}

/** Punkte und Serie über alle Runden eines Spiels */
interface Konto { punkte: number; rekord: number | null; plus: (n: number) => number; fehler: () => void; serie: number }

function useKonto(schluessel: string): Konto {
  const stand = useRef({ punkte: 0, serie: 0 });
  const [rekord] = useState(() => leseBest(schluessel));
  const [, neu] = useState(0);
  const zeige = () => { if (stand.current.punkte > 0) merkeBest(schluessel, stand.current.punkte); neu((n) => n + 1); };
  return {
    punkte: stand.current.punkte, serie: stand.current.serie, rekord,
    plus: (n) => {
      stand.current.serie += n ? 0 : 1;
      const gewinn = n || 10 * Math.min(stand.current.serie, 5);
      stand.current.punkte += gewinn;
      zeige();
      return gewinn;
    },
    fehler: () => { stand.current.serie = 0; zeige(); },
  };
}

interface BrettProps {
  runde: DominoRunde; r: Runden; spiel: DominoSpiel; thema: DominoThema; stufe: GegnerStufe; konto: Konto; duell?: boolean;
  /** neues Duell nach einer Niederlage */
  revanche?: () => void;
}

/** Eine Kette (eine Runde): Tisch mit den Plätzen und Bild darunter, Vorrat bzw. beide Hände daneben */
export function DominoBrett({ runde, r, spiel, thema, stufe, konto, duell, revanche }: BrettProps) {
  const [rnd] = useState(() => zufall());
  const [spielstand, setSpielstand] = useState<Duell>(() => (duell ? teileAus(runde, DUELL[stufe].karten, rnd) : { stand: neuerStand(), hand: [], app: [], stapel: [] }));
  const stand: DominoStand = spielstand.stand;
  const [dran, setDran] = useState<"du" | "app">("du");
  const [ansage, setAnsage] = useState("");
  const [wackel, setWackel] = useState<number | null>(null);
  /** Steine, die an die aktuellen Enden schon einmal nicht gepasst haben */
  const [versucht, setVersucht] = useState<number[]>([]);
  const [zeile, setZeile] = useState<string | null>(null);
  const [fallen, setFallen] = useState(false);
  const [lebt, setLebt] = useState(false);
  const [verloren, setVerloren] = useState(false);
  const [gewinn, setGewinn] = useState<{ text: string; nr: number } | null>(null);
  const [sammel, setSammel] = useState(0);
  /** Duell: das gesperrte Ende (gilt für den nächsten Zug des Gegners); die Sperre gibt es einmal */
  const [gesperrt, setGesperrt] = useState<Seite | null>(null);
  const [sperreWeg, setSperreWeg] = useState(false);
  const [sekunden, setSekunden] = useState(0);
  const [bestzeit] = useState(() => { const b = leseBest(`${spiel.id}.${stufe}.zeit`); return b === null ? null : -b; });
  const uhren = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => uhren.current.forEach(clearTimeout), []);
  const spaeter = (ms: number, f: () => void) => { uhren.current.push(setTimeout(f, ms)); };
  const tisch = useRef<HTMLDivElement>(null);
  const werk = useRef<HTMLDivElement>(null);
  const gegnerLeiste = useRef<HTMLDivElement>(null);
  const flug = useRef<{ id: number; von: DOMRect } | null>(null);
  const start = useRef<number | null>(null);
  const seitWann = useRef(Date.now());
  /** beim nächsten Stein schon einmal danebengegriffen: kein Blitzbonus */
  const patzer = useRef(false);
  const aktuell = useRef({ r, konto });
  aktuell.current = { r, konto };

  const n = runde.vorrat.filter((s) => !s.ablenker).length + 1;
  const c = useSpalten(tisch, n, runde.kreis, STEIN_BREITE[thema]);
  const orte = plaetze(n, c, runde.kreis);
  const hole = (id: number) => runde.vorrat.find((s) => s.id === id)!;
  const vorrat = duell ? spielstand.hand.map(hole) : vorratRest(runde, stand);
  const sperre = r.wartet || r.vorbei || fallen || verloren || dran === "app";
  const hatFangsteine = runde.vorrat.some((s) => s.ablenker);
  const rechtsAn = stand.ids.length;
  const linksAn = stand.links?.length ?? 0;
  const gelegt = 1 + rechtsAn + linksAn;
  const zu = gelegt === n;
  const gegner = GEGNER[thema];
  const stueck = SAMMEL[thema];

  const belegt = new Map<number, Stein>([[0, runde.start]]);
  stand.ids.forEach((id, i) => belegt.set(i + 1, hole(id)));
  (stand.links ?? []).forEach((id, j) => belegt.set(n - 1 - j, hole(id)));
  const ende = endeHaelfte(runde, stand), anfang = anfangHaelfte(runde, stand);

  // laufende Uhr der Kette
  useEffect(() => {
    if (duell || fallen) return;
    const uhr = setInterval(() => { if (start.current !== null) setSekunden(Math.round((Date.now() - start.current) / 1000)); }, 500);
    return () => clearInterval(uhr);
  }, [duell, fallen]);
  useEffect(() => { seitWann.current = Date.now(); patzer.current = false; }, [gelegt]);

  // Der angelegte Stein fliegt vom Vorrat (oder vom Gegner) an seinen Platz
  useLayoutEffect(() => {
    const f = flug.current;
    flug.current = null;
    if (!f || wenigBewegung()) return;
    const ziel = tisch.current?.querySelector<HTMLElement>(`[data-stein="${f.id}"]`);
    if (!ziel) return;
    const nach = ziel.getBoundingClientRect();
    ziel.animate(
      [{ transform: `translate(${f.von.left - nach.left}px, ${f.von.top - nach.top}px) rotate(-6deg) scale(1.1)`, zIndex: 5 }, { transform: "none", zIndex: 5 }],
      { duration: 420, easing: "cubic-bezier(.3,.9,.3,1.1)" },
    );
  }, [stand]);

  /** Ein Funke springt vom letzten Stein ins Bild */
  const funke = (id: number) => {
    const von = tisch.current?.querySelector<HTMLElement>(`[data-stein="${id}"]`)?.getBoundingClientRect();
    const nach = werk.current?.getBoundingClientRect();
    if (!von || !nach || wenigBewegung()) return;
    const k = document.createElement("i");
    k.className = "dm-funke";
    k.setAttribute("aria-hidden", "true");
    document.body.appendChild(k);
    const a = [von.left + von.width / 2, von.top + von.height / 2], b = [nach.left + nach.width / 2, nach.top + nach.height / 2];
    const lauf = k.animate(
      [a, [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 70], b].map(([x, y]) => ({ transform: `translate(${x}px, ${y}px)` })),
      { duration: 450, easing: "ease-in" },
    );
    lauf.onfinish = () => k.remove();
    spaeter(700, () => k.remove());
  };

  /** Dominoeffekt: erst fliegt der letzte Stein, dann kippen alle der Reihe nach, ein Funke springt über und das Bild wird lebendig */
  const schluss = (steine: number, letzter: number, text: string) => {
    setFallen(true);
    const ruhig = wenigBewegung();
    if (!ruhig) for (let i = 0; i < steine; i++) spaeter(700 + i * 150, () => klang("plopp"));
    const gekippt = ruhig ? 300 : 700 + steine * 150 + 200;
    if (!ruhig) spaeter(gekippt, () => funke(letzter));
    const fertig = gekippt + (ruhig ? 0 : 450);
    spaeter(fertig, () => { setLebt(true); if (werk.current) funken(werk.current, { anzahl: 30, weite: 170 }); klang("fanfare"); });
    spaeter(fertig + 2600, () => aktuell.current.r.richtig(text));
  };

  const merkeZug = (a: Haelfte, b: Haelfte) => setZeile(spiel.erklaere ? spiel.erklaere(a, b) : `${a.text} = ${b.text}`);

  const tippe = (id: number, knopf: HTMLElement) => {
    if (sperre) return;
    start.current ??= Date.now();
    const res = lege(runde, stand, id);
    if (!res.ok) {
      if (versucht.includes(id)) r.info(res.hinweis);
      else { r.falsch(res.hinweis); konto.fehler(); setVersucht([...versucht, id]); }
      patzer.current = true;
      setZeile(null);
      setWackel(id);
      spaeter(500, () => setWackel(null));
      return;
    }
    const stein = hole(id);
    const [a, b] = res.seite === "rechts" ? [ende, stein.links] : [stein.rechts, anfang];
    merkeZug(a, b);
    flug.current = { id, von: knopf.getBoundingClientRect() };
    const hand = spielstand.hand.filter((x) => x !== id);
    const neu = { ...spielstand, stand: res.stand, hand };
    setSpielstand(neu);
    setVersucht([]);
    let punkte = konto.plus(0);
    const zusatz: string[] = [];
    if (!duell && !patzer.current && Date.now() - seitWann.current < BLITZ) { punkte += konto.plus(20); zusatz.push("Blitzschnell"); }
    if (konto.serie >= 3) { punkte += konto.plus(10); setSammel((x) => x + 1); zusatz.push(stueck.ein); }
    setGewinn({ text: `+${punkte}${zusatz.length ? " · " + zusatz.join(" · ") : ""}`, nr: gelegt });

    if (duell ? hand.length > 0 : !res.fertig) {
      klang("plopp");
      if (duell) {
        // Kann der Gegner nach diesem Zug noch? Seine Steine liegen offen.
        const kann = neu.app.some((x) => darf(runde, res.stand, x, gesperrt));
        r.gut(kann ? "Passt." : `Passt. Und ${gegner.name} kommt nicht dran!`);
        setAnsage(`${gegner.name} überlegt.`);
        setDran("app");
      } else r.gut("Passt.");
      return;
    }
    if (duell) {
      konto.plus(100);
      r.info("Deine Hand ist leer. Du gewinnst das Duell!");
      setAnsage("Gewonnen!");
      schluss(gelegt + 1, id, "Du hast das Duell gewonnen! 100 Punkte extra.");
      return;
    }
    const sek = Math.max(1, Math.round((Date.now() - start.current) / 1000));
    setSekunden(sek);
    const key = `${spiel.id}.${stufe}.zeit`, alt = leseBest(key);
    merkeBest(key, -sek);
    const rekord = alt === null ? "" : sek < -alt ? " Neue Bestzeit!" : ` Deine Bestzeit: ${uhrzeit(-alt)}.`;
    const text = `${runde.kreis ? "Der Ring ist geschlossen" : "Die Kette ist fertig"}. Zeit: ${uhrzeit(sek)}.${rekord}`;
    r.info(text + (hatFangsteine ? " Die übrigen Steine waren Fangsteine." : ""));
    schluss(n, id, text);
  };

  // Zug der Spielfigur
  useEffect(() => {
    if (!duell || dran !== "app" || aktuell.current.r.vorbei) return;
    const uhr = setTimeout(() => {
      if (aktuell.current.r.vorbei) return;
      const id = appWahl(runde, spielstand, stufe, rnd, gesperrt);
      setGesperrt(null);
      if (id === null) {
        const zieht = spielstand.stapel.length > 0;
        const konnte = spielstand.app.some((x) => darf(runde, spielstand.stand, x, gesperrt));
        const was = zieht ? "zieht" : "passt";
        if (!konnte) {
          const g = aktuell.current.konto.plus(30);
          setGewinn({ text: `+${g} · ausgebremst`, nr: 100 + spielstand.stapel.length });
          klang("treffer");
          setAnsage(`${gegner.name} kann nicht und ${was}. Du bist dran.`);
        } else setAnsage(`${gegner.name} übersieht etwas und ${was}. Du bist dran.`);
        setSpielstand(ziehe(spielstand, "app"));
        setDran("du");
        return;
      }
      const res = lege(runde, spielstand.stand, id);
      if (!res.ok) return;
      const stein = hole(id);
      const [a, b] = res.seite === "rechts" ? [ende, stein.links] : [stein.rechts, anfang];
      merkeZug(a, b);
      if (gegnerLeiste.current) flug.current = { id, von: gegnerLeiste.current.getBoundingClientRect() };
      const app = spielstand.app.filter((x) => x !== id);
      setSpielstand({ ...spielstand, stand: res.stand, app });
      setVersucht([]);
      klang("plopp");
      if (app.length) { setAnsage(`${gegner.name} legt ${res.seite === "rechts" ? "hinten" : "vorn"} an. Du bist dran.`); setDran("du"); return; }
      setAnsage(`${gegner.name} hat keinen Stein mehr.`);
      setVerloren(true);
      klang("schade");
      aktuell.current.r.info(`${gegner.name} war schneller. Diese Partie ist verloren. Willst du eine Revanche?`);
    }, 1500);
    return () => clearTimeout(uhr);
  }, [dran]); // eslint-disable-line react-hooks/exhaustive-deps

  const zieheStein = () => {
    if (sperre) return;
    if (passende(runde, stand, spielstand.hand).length) { r.daneben("Schau noch einmal. Einer deiner Steine passt."); konto.fehler(); return; }
    r.info(spielstand.stapel.length ? "Du ziehst einen Stein." : "Du passt.");
    klang("plopp");
    setSpielstand(ziehe(spielstand, "hand"));
    setAnsage(`${gegner.name} überlegt.`);
    setDran("app");
  };

  const sperreEnde = (s: Seite) => {
    if (sperre || sperreWeg) return;
    setGesperrt(s);
    setSperreWeg(true);
    klang("plopp");
    r.info(`${s === "links" ? "Vorn" : "Hinten"} ist gesperrt, bis ${gegner.name} dran war. Lege jetzt deinen Stein.`);
  };

  const zeilen = Math.max(...orte.map((o) => o.y));
  const farbe = (i: number) => `dm-c${((i % FARBEN) + FARBEN) % FARBEN}`;
  const stilVon = (i: number): CSSProperties => ({ gridColumn: orte[i].x, gridRow: orte[i].y, ["--i" as string]: i });
  const mittePlatz: CSSProperties = runde.kreis
    ? (c > 2 ? { gridColumn: `2 / ${c}`, gridRow: `2 / ${zeilen}` } : { gridColumn: "1 / -1", gridRow: zeilen + 1 })
    : { gridColumn: "1 / -1", gridRow: zeilen + 1 };

  return (
    <div className="dm-brett">
      <Auftrag
        angaben={duell ? `Du siehst die Steine von ${gegner.name}. Lege so, dass kein Stein davon passt.` : (runde.kreis ? "Du darfst an beiden Enden anlegen." : "Lege immer an das Ende der Kette an.") + (hatFangsteine ? " Fangsteine passen nirgends." : "")}
        kennzahl={<>
          Punkte <strong>{konto.punkte}</strong>{konto.rekord !== null && <> · Rekord {Math.max(konto.rekord, konto.punkte)}</>}
          {!duell && <> · Zeit <strong>{uhrzeit(sekunden)}</strong>{bestzeit !== null && <> · Bestzeit {uhrzeit(bestzeit)}</>}</>}
        </>}
      >
        {duell ? `Duell gegen ${gegner.name}: Wer zuerst keinen Stein mehr hat, gewinnt.` : runde.kreis ? "Schließe den Ring, dann fallen alle Steine um." : "Baue die Kette vom Start bis zum Ziel."}
      </Auftrag>
      <Rueckmeldung r={r} />

      <div className={"dm-flaeche" + (duell ? " dm-duell" : "")}>
        <div className="dm-links">
          <div className={"dm-tisch" + (fallen ? " dm-fallen" : "")} ref={tisch}>
            <div className="dm-raster" style={{ gridTemplateColumns: `repeat(${c}, minmax(0, 1fr))` }} role="list" aria-label="Deine Kette">
              {orte.map((_, i) => {
                const s = belegt.get(i);
                const offenRechts = !zu && i === rechtsAn + 1;
                const offenLinks = !zu && runde.kreis && i === n - 1 - linksAn;
                if (!s) {
                  const zuSperr = (offenRechts && gesperrt === "rechts") || (offenLinks && gesperrt === "links");
                  return (
                    <div key={"p" + i} role="listitem" className={"dm-platz" + (offenRechts || offenLinks ? " dm-platz-offen" : "") + (zuSperr ? " dm-platz-zu" : "")} style={stilVon(i)}>
                      {(offenRechts || offenLinks) && (zuSperr
                        ? <span>gesperrt</span>
                        : <span className="dm-platz-name">{runde.kreis ? (offenLinks && !offenRechts ? "vorn" : "hinten") : "?"}</span>)}
                    </div>
                  );
                }
                const erster = i === 0, letzter = !runde.kreis && i === n - 1;
                const linksKlasse = !runde.kreis && erster ? "dm-start" : farbe(runde.kreis ? (i - 1 + n) % n : i - 1);
                const rechtsKlasse = letzter ? "dm-ziel" : farbe(i);
                // offene Enden leuchten
                const lOffen = !zu && runde.kreis && i === (linksAn ? n - linksAn : 0);
                const rOffen = !zu && i === rechtsAn;
                return (
                  <div key={s.id} data-stein={s.id} role="listitem" className="dm-stein dm-gelegt" style={stilVon(i)}>
                    <HalfteAnsicht h={s.links} klasse={lOffen ? "dm-offen" : linksKlasse} />
                    <HalfteAnsicht h={s.rechts} klasse={rOffen ? "dm-offen" : rechtsKlasse} />
                  </div>
                );
              })}
              <div className="dm-mitte" style={mittePlatz} aria-live="polite">
                {zeile
                  ? <p className="dm-erklaerung" key={zeile}>{gleichungsTeile(zeile).map((t, i) => <span key={i}><RichText text={t} /></span>)}</p>
                  : <div className="dm-suche">
                      {runde.kreis && <p>Vorn passt zu <span className="dm-ende"><RichText text={anfang.text} /></span></p>}
                      <p>{runde.kreis ? "Hinten passt zu" : "Gesucht ist"} <span className="dm-ende"><RichText text={ende.text} /></span></p>
                    </div>}
              </div>
            </div>
          </div>
          <div className={"dm-werk" + (lebt ? " dm-werk-fertig" : "")} ref={werk}>
            <Szene thema={thema} teile={n - 1} fertigeTeile={gelegt - 1} sammel={sammel} lebt={lebt} />
            {gewinn && <span key={gewinn.nr} className="dm-plus">{gewinn.text}</span>}
            {sammel > 0 && <span className="dm-sammel">{sammel} {sammel === 1 ? stueck.ein : stueck.viele}</span>}
            {!duell && !fallen && (
              <span className="dm-blitz" aria-label="Blitzbonus für den nächsten Stein">
                <span>Blitzbonus</span><i key={gelegt} style={{ animationDuration: `${BLITZ}ms` }} />
              </span>
            )}
          </div>
        </div>

        <div className="dm-seite">
          {duell && (
            <div className={"dm-gegner" + (dran === "app" && !verloren ? " dm-denkt" : "")} ref={gegnerLeiste}>
              <div className="dm-gegner-kopf">
                <Gegner thema={thema} />
                <div className="dm-gegner-text">
                  <p><strong>{gegner.name}</strong> <span className="dm-rest">noch {spielstand.app.length} {spielstand.app.length === 1 ? "Stein" : "Steine"}</span></p>
                  <p role="status">{ansage || "Du beginnst."}</p>
                </div>
              </div>
              <div className="dm-gegnerhand" role="group" aria-label={`Steine von ${gegner.name}`}>
                {spielstand.app.map((id) => (
                  <span key={id} className="dm-stein dm-fremd">
                    <HalfteAnsicht h={hole(id).links} klasse="dm-neutral" />
                    <HalfteAnsicht h={hole(id).rechts} klasse="dm-neutral" />
                  </span>
                ))}
              </div>
            </div>
          )}
          {duell && <p className="dm-meine">Deine Steine</p>}
          <div className="dm-vorrat" role="group" aria-label={duell ? "Deine Steine" : "Vorrat"}>
            {vorrat.map((s) => (
              <button key={s.id} type="button" className={"dm-stein dm-wahl" + (wackel === s.id ? " dm-falsch" : "") + (versucht.includes(s.id) ? " dm-dunkel" : "")} onClick={(e) => tippe(s.id, e.currentTarget)} disabled={sperre}>
                <HalfteAnsicht h={s.links} klasse="dm-neutral" />
                <HalfteAnsicht h={s.rechts} klasse="dm-neutral" />
              </button>
            ))}
            {vorrat.length === 0 && <span className="muted">{duell ? "Deine Hand ist leer." : "Der Vorrat ist leer."}</span>}
          </div>
          {duell && !verloren && (
            <div className="dm-aktionen">
              <button type="button" className="button" disabled={sperre || sperreWeg} onClick={() => sperreEnde("links")}>Vorn sperren</button>
              <button type="button" className="button" disabled={sperre || sperreWeg} onClick={() => sperreEnde("rechts")}>Hinten sperren</button>
              <button type="button" className="button" disabled={sperre} onClick={zieheStein}>
                {spielstand.stapel.length ? `Ziehen (noch ${spielstand.stapel.length})` : "Passen"}
              </button>
            </div>
          )}
          {verloren && !r.vorbei && (
            <Knopfleiste>
              <button type="button" className="button" onClick={() => r.beenden(false)}>Aufhören</button>
              <button type="button" className="button primary" onClick={revanche}>Revanche</button>
            </Knopfleiste>
          )}
        </div>
      </div>
    </div>
  );
}

/** Einzelspiel aus einem Domino-Spiel machen (Stufenwahl, Sterne und „Nochmal“ macht der Rahmen) */
export function dominoSolo(spiel: DominoSpiel, thema: DominoThema): ComponentType<SoloProps> {
  return function DominoSolo({ stufe, onFertig }: SoloProps) {
    const cfg = spiel.spez[stufe];
    const r = useRunden({ runden: cfg.runden, fehler: cfg.fehler, onFertig, pause: 900 });
    const konto = useKonto(`${spiel.id}.${stufe}`);
    // die letzte Runde ist das Duell
    const [runden] = useState(() => {
      const rnd = zufall();
      return Array.from({ length: cfg.runden - 1 }, () => erzeugeRunde(spiel, stufe, rnd));
    });
    const neuesDuell = () => erzeugeRunde(spiel, stufe, zufall(), duellSpez(stufe));
    const [duell, setDuell] = useState(() => ({ nr: 0, runde: neuesDuell() }));
    const i = Math.min(r.runde, cfg.runden - 1);
    const istDuell = i === cfg.runden - 1;
    return (
      <div className={`dm-spiel dm-thema-${thema}`}>
        <RundenKopf r={r} />
        <DominoBrett key={istDuell ? `duell${duell.nr}` : i} runde={istDuell ? duell.runde : runden[i]} r={r} spiel={spiel} thema={thema} stufe={stufe} konto={konto} duell={istDuell}
          revanche={() => { r.info("Neue Partie. Du beginnst."); setDuell((d) => ({ nr: d.nr + 1, runde: neuesDuell() })); }} />
      </div>
    );
  };
}
