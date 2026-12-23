// Spielbaustein „Paare finden“ (Memory). Verdeckte Karten drehen sich im Raum um; das Kind deckt der Reihe nach Karten auf (zwei
// bei Paaren, bis zu vier bei Quartetten). Gehören alle zusammen, fliegen sie zur Bühne und es folgt ein Pflichtzug auf der großen
// Bühne (PaareZug.tsx: Leuchtturm, Stern, Waage und Schloss) mit 0 bis 3 Punkten, nie mit Herzverlust. Sonst nennt die Rückmeldung,
// warum es nicht passt. Allein (Herzen, Stern ab einer Punktzahl, Rekord) oder zu zweit als Duell an einem Gerät. Kein Zeitdruck.
// Regeln und Karten: ../paare.ts und die Erzeuger paare-*.ts.
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useGefuehl } from "@schule/kern/src/ui/spiele/gefuehl/kontext";
import { funken, wenigBewegung } from "@schule/kern/src/ui/spiele/gefuehl/funken";
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import { profil } from "@schule/kern/src/shared/profil";
import { decke, deckeZu, mindestPunkte, neuerStand, ZUG_MAX, type PaareAufgabe, type Stand } from "../paare";
import { RichText } from "../../ui/content/richText";
import { Rueckmeldung, RundenKopf, useRunden } from "./runden";
import { ZugBuehne } from "./PaareZug";
import { KartenInhalt, ArtZeichen, grosseBrueche } from "./PaareKarten";
import { Buehne, FARBEN, type BuehnenArt } from "./PaareBuehne";
import "./paare.css";

/** Art der Karte, steht auf der Rückseite: so sucht man gezielt und deckt nicht zwei Karten derselben Art auf */
const ART: Record<string, string> = {
  bild: "Bild", bruch: "Bruch", dezimal: "Dezimalzahl", prozent: "Prozent", text: "Text", tabelle: "Tabelle", graph: "Graph",
  term: "Term", aufgabe: "Aufgabe", waage: "Waage", gleichung: "Gleichung", schritt: "Umformung", loesung: "Lösung",
};

/** Wie lange ein Fehlpaar offen bleibt, bevor es sich umdreht (ms). Ein Tipp auf eine andere Karte beendet es früher. */
const FEHL_ANZEIGE = 2800;
/** so lange bleibt die Ausbeute stehen, wenn niemand auf „Weiter“ tippt (ms) */
const HOEHEPUNKT = 12000;
/** so lange sieht man die gefundenen Karten fliegen, bevor die große Bühne aufgeht (ms) */
const AUFTRITT = 900;
const TEAMS = ["Team Blau", "Team Orange"];

/** Karten spalten sich auf: quer und hochkant so, dass alle ohne Rollen sichtbar sind */
const raster = (n: number) => ({ quer: n > 16 ? 5 : 4, hoch: 4 });

/** persönlicher Rekord auf diesem Gerät: mehr Punkte sind besser, bei gleich vielen weniger Züge */
interface Rekord { punkte: number; zuege: number }
const besser = (a: Rekord, b: Rekord | null) => !b || a.punkte > b.punkte || (a.punkte === b.punkte && a.zuege < b.zuege);
function liesRekord(key: string): Rekord | null {
  try {
    const r = JSON.parse(localStorage.getItem(key) ?? "null") as Rekord | null;
    return r && Number.isFinite(r.punkte) && Number.isFinite(r.zuege) ? r : null;
  } catch { return null; }
}
function liesZahl(key: string): number {
  try { return Number(localStorage.getItem(key)) || 0; } catch { return 0; }
}
const punkteText = (n: number) => (n === 1 ? "1 Punkt" : `${n} Punkte`);

/** kleine Abbilder der gefundenen Karten fliegen zur Bühne */
function fliege(von: Element[], ziel: Element) {
  if (wenigBewegung()) return;
  const z = ziel.getBoundingClientRect();
  von.forEach((el, i) => {
    const r = el.getBoundingClientRect();
    const g = document.createElement("div");
    g.className = "pa-flug";
    g.setAttribute("aria-hidden", "true");
    Object.assign(g.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
    document.body.appendChild(g);
    const dx = z.left + z.width / 2 - (r.left + r.width / 2), dy = z.top + z.height / 2 - (r.top + r.height / 2);
    if (!g.animate) { g.remove(); return; }
    g.animate(
      [{ transform: "none", opacity: 1 }, { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 60}px) scale(.7) rotate(8deg)`, opacity: 1, offset: 0.5 }, { transform: `translate(${dx}px, ${dy}px) scale(.08) rotate(30deg)`, opacity: 0.2 }],
      { duration: 650, delay: 250 + i * 70, easing: "cubic-bezier(.4,0,.3,1)", fill: "both" },
    ).onfinish = () => g.remove();
    setTimeout(() => g.remove(), 1600);
  });
}

export function Paare({ aufgabe, art, stufe, onFertig, onNeu, duell, onDuell, einheit = "Paare" }: {
  aufgabe: PaareAufgabe; art: BuehnenArt; stufe: number; onFertig: (geschafft: boolean) => void;
  /** neue Karten (Revanche) */
  onNeu: () => void;
  /** zu zweit an einem Gerät: ohne Herzen und ohne Sterne */
  duell: boolean; onDuell: (an: boolean) => void; einheit?: string;
}) {
  const r = useRunden({ runden: 1, fehler: duell ? 0 : aufgabe.fehlerMax, onFertig });
  const { melde } = useGefuehl();
  const [stand, setStand] = useState<Stand>(neuerStand);
  /** Gruppe, deren Zug noch aussteht */
  const [offen, setOffen] = useState<number | null>(null);
  const [buehneAuf, setBuehneAuf] = useState(false);
  /** Punkte je gefundener Gruppe */
  const [punkte, setPunkte] = useState<Record<number, number>>({});
  const [zuege, setZuege] = useState(0);
  const [dran, setDran] = useState(0);
  const [konto, setKonto] = useState([0, 0]);
  const rekordKey = `${profil.storage.dot}.memory-punkte:${art}:${stufe}`;
  const bildKey = `${profil.storage.dot}.memory-sternbilder`;
  /** Rekord vor diesem Spiel */
  const [rekord] = useState(() => liesRekord(rekordKey));
  const [bilder, setBilder] = useState(() => liesZahl(bildKey));
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ende = useRef<ReturnType<typeof setTimeout> | null>(null);
  const auftritt = useRef<ReturnType<typeof setTimeout> | null>(null);
  const buehne = useRef<HTMLDivElement>(null);
  const feld = useRef<HTMLDivElement>(null);
  useEffect(() => () => { for (const t of [timer, ende, auftritt]) if (t.current) clearTimeout(t.current); }, []);

  const gespielt = stand.gefunden.filter((g) => g !== offen);
  const summe = gespielt.reduce((a, g) => a + (punkte[g] ?? 0), 0);
  const gold = gespielt.filter((g) => punkte[g] === ZUG_MAX);
  const mindest = mindestPunkte(aufgabe.gruppen), hoechst = aufgabe.gruppen * ZUG_MAX;
  const alles = stand.gefunden.length >= aufgabe.gruppen;
  const verloren = r.vorbei && !alles;
  const fertig = alles && offen === null;
  const reicht = summe >= mindest;

  // Höhepunkt: alles gefunden und gespielt. Die Ausbeute bleibt stehen, bis „Weiter“ getippt wird.
  const beenden = useRef(r.beenden);
  beenden.current = r.beenden;
  const gemeldet = useRef(false);
  const abschluss = useRef<boolean | null>(null);
  abschluss.current = fertig && !duell ? reicht : null;
  const weiter = () => {
    if (gemeldet.current || abschluss.current === null) return;
    gemeldet.current = true;
    if (ende.current) clearTimeout(ende.current);
    beenden.current(abschluss.current);
  };
  useEffect(() => {
    if (!fertig) return;
    klang("fanfare");
    if (buehne.current) funken(buehne.current, { anzahl: 36, weite: 170 });
    if (duell) return;
    const jetzt = { punkte: summe, zuege };
    try {
      if (besser(jetzt, rekord)) localStorage.setItem(rekordKey, JSON.stringify(jetzt));
      if (art === "himmel" && gold.length >= aufgabe.gruppen) { localStorage.setItem(bildKey, String(bilder + 1)); setBilder(bilder + 1); }
    } catch { /* ohne Speicher kein Rekord */ }
    ende.current = setTimeout(weiter, HOEHEPUNKT);
    return () => { if (ende.current) clearTimeout(ende.current); };
  }, [fertig]);
  // wer vorher zurückgeht, hat die Stufe trotzdem geschafft
  useEffect(() => () => { if (abschluss.current) weiter(); }, []);

  /** der Zug auf der großen Bühne ist gespielt */
  const gezogen = (p: number) => {
    if (offen === null) return;
    const g = offen;
    setOffen(null);
    setBuehneAuf(false);
    setPunkte((x) => ({ ...x, [g]: p }));
    if (p >= 2) { melde("teil", true); if (buehne.current) funken(buehne.current, { anzahl: 18, weite: 90, farben: ["#ffd166", "#fff3c4"] }); }
    if (!duell) { r.info(aufgabe.gefunden(g) + (p > 0 ? ` Dafür gibt es ${punkteText(p)}.` : "")); return; }
    // Duell: ein Punkt für den Fund, dazu die Punkte vom Zug; wer gut trifft, bleibt dran
    setKonto((k) => k.map((v, i) => (i === dran ? v + 1 + p : v)));
    if (p >= 2) r.info(`${TEAMS[dran]} trifft und darf noch einmal.`);
    else { r.info(`${TEAMS[dran]} bekommt ${punkteText(1 + p)}. Jetzt ist ${TEAMS[1 - dran]} dran.`); setDran(1 - dran); }
  };

  const tippen = (index: number) => {
    if (r.vorbei || offen !== null) return;
    let st = stand;
    if (st.sperre) { if (timer.current) clearTimeout(timer.current); st = deckeZu(st); }
    const { stand: neu, folge } = decke(aufgabe, st, index);
    setStand(neu);
    if (folge.art === "ignoriert") return;
    klang("plopp");
    if (st.offen.length === 0) r.info("");
    if (folge.art === "gruppe") {
      setZuege((z) => z + 1);
      setOffen(folge.gruppe);
      r.gut(aufgabe.gefunden(folge.gruppe));
      const karten = aufgabe.karten.filter((k) => k.gruppe === folge.gruppe).map((k) => feld.current?.children[k.id]).filter((e): e is Element => !!e);
      karten.forEach((k) => funken(k, { anzahl: 8, weite: 55 }));
      if (buehne.current) fliege(karten, buehne.current);
      auftritt.current = setTimeout(() => setBuehneAuf(true), wenigBewegung() ? 500 : AUFTRITT);
    }
    if (folge.art === "fehl") {
      setZuege((z) => z + 1);
      const warum = aufgabe.warum(folge.a, folge.b);
      if (duell) { r.daneben(`${warum} Jetzt ist ${TEAMS[1 - dran]} dran.`); setDran(1 - dran); }
      // Konnte das Kind es nicht wissen, ist es Erkunden: Rückmeldung ohne Herzverlust
      else if (!folge.zaehlt) r.info(warum + " Das konntest du noch nicht wissen, dein Herz bleibt.");
      else r.falsch(folge.neu ? warum + " Die passende Karte war schon einmal offen." : warum);
      if (duell || neu.fehler <= aufgabe.fehlerMax) timer.current = setTimeout(() => setStand((s) => deckeZu(s)), FEHL_ANZEIGE);
    }
  };

  const n = aufgabe.karten.length, sp = raster(n);
  const stil = { "--sp-quer": sp.quer, "--sp-hoch": sp.hoch, "--z-quer": Math.ceil(n / sp.quer), "--z-hoch": Math.ceil(n / sp.hoch) } as CSSProperties;
  const gewinner = konto[0] === konto[1] ? "Unentschieden!" : `${TEAMS[konto[0] > konto[1] ? 0 : 1]} gewinnt!`;

  return (
    <div className={`pa pa-${art}`} style={stil}>
      {!duell && <RundenKopf r={r} />}
      <div className="pa-seite">
        {duell ? (
          <p className="pa-stand pa-duell">
            {TEAMS.map((t, i) => <span key={t} className={"pa-team t" + i + (dran === i && !fertig ? " dran" : "")} aria-current={dran === i && !fertig ? "true" : undefined}>{t}: <strong>{konto[i]}</strong></span>)}
          </p>
        ) : (
          <div className="pa-stand">
            <span>{einheit}: <strong>{gespielt.length}</strong> von {aufgabe.gruppen}</span>
            <span>Züge: <strong>{zuege}</strong></span>
            <span className="pa-gold">Punkte: <strong>{summe}</strong> von {hoechst}</span>
            <span className={"pa-balken" + (reicht ? " voll" : "")} aria-hidden="true"><i style={{ width: `${(100 * summe) / hoechst}%` }} /><b style={{ left: `${(100 * mindest) / hoechst}%` }}>★</b></span>
            <span className="pa-rekord">{reicht ? "Der Stern ist dir sicher." : `Stern ab ${punkteText(mindest)}.`}{rekord && ` Rekord: ${punkteText(rekord.punkte)}.`}{art === "himmel" && bilder > 0 && ` Sternbilder: ${bilder}.`}</span>
          </div>
        )}
        <div className="pa-buehne" ref={buehne}>
          <Buehne art={art} trophaeen={aufgabe.trophaeen} gefunden={gespielt} gold={gold} anteil={summe / hoechst} fertig={fertig} />
        </div>
        <div className="pa-info">
          {fertig && (
            <div className="pa-ernte" role="status">
              {duell ? (
                <>
                  <p className="pa-ernte-titel">{gewinner}</p>
                  <p>{TEAMS[0]}: <strong>{konto[0]}</strong>, {TEAMS[1]}: <strong>{konto[1]}</strong></p>
                  <button type="button" className="button primary" onClick={onNeu}>Revanche</button>
                  <button type="button" className="pa-weiter" onClick={() => onDuell(false)}>Allein weiterspielen</button>
                </>
              ) : (
                <>
                  <p className="pa-ernte-titel">{gold.length >= aufgabe.gruppen ? (art === "himmel" ? "Dein Sternbild leuchtet!" : "Alles golden!") : "Alles gefunden!"}</p>
                  <p className="pa-ernte-gold" aria-label={`Volltreffer: ${gold.length} von ${aufgabe.gruppen}`}>
                    {Array.from({ length: aufgabe.gruppen }, (_, i) => <span key={i} className={i < gold.length ? "voll" : ""} style={{ animationDelay: `${0.2 + i * 0.18}s` }} aria-hidden="true">{i < gold.length ? "★" : "☆"}</span>)}
                  </p>
                  <p><strong>{summe} von {hoechst}</strong> Punkten</p>
                  <p>{!reicht ? `Für den Stern fehlen noch ${punkteText(mindest - summe)}.` : besser({ punkte: summe, zuege }, rekord) ? (rekord ? "Neuer Rekord!" : "Dein erster Rekord. Schlägst du ihn?") : `Dein Rekord: ${punkteText(rekord!.punkte)}`}</p>
                  <button type="button" className="button primary" onClick={weiter} disabled={r.vorbei}>Weiter</button>
                </>
              )}
            </div>
          )}
          {!r.meldung?.text && <p className="pa-auftrag">{aufgabe.groesse === 2 ? "Decke zwei Karten auf, die zusammengehören." : `Decke ${aufgabe.groesse} Karten auf, die zusammengehören.`}</p>}
          {r.meldung?.text && !fertig && <Rueckmeldung r={r} />}
          {zuege === 0 && stand.offen.length === 0 && (
            <div className="pa-modus" role="group" aria-label="Wer spielt?">
              <button type="button" className="button" aria-pressed={!duell} onClick={() => duell && onDuell(false)}>Allein</button>
              <button type="button" className="button" aria-pressed={duell} onClick={() => !duell && onDuell(true)}>Zu zweit</button>
            </div>
          )}
          {art !== "turm" && gespielt.length > 0 && !fertig && (
            <ul className="pa-sammlung" aria-label="Gefunden">
              {gespielt.map((g, i) => <li key={g} style={{ "--farbe": FARBEN[i % FARBEN.length] } as CSSProperties}><RichText text={grosseBrueche(aufgabe.trophaeen[g].zeile)} /></li>)}
            </ul>
          )}
        </div>
      </div>
      {offen !== null && buehneAuf && (
        <ZugBuehne t={aufgabe.trophaeen[offen]} fenster={gespielt.map((g) => aufgabe.trophaeen[g].turm!).filter(Boolean)} sonderfaelle={art === "tresor" && stufe === 3} team={duell ? TEAMS[dran] : undefined} onFertig={gezogen} />
      )}
      <div className="pa-karten" ref={feld}>
        {aufgabe.karten.map((k) => {
          const gefunden = stand.gefunden.includes(k.gruppe);
          const auf = stand.offen.includes(k.id);
          const zeigen = verloren && !gefunden && !auf;
          const sichtbar = gefunden || auf || zeigen;
          const klasse = `pa-karte pa-s-${k.sorte}` + (sichtbar ? " offen" : "") + (gefunden ? " gefunden" : "") + (auf && stand.sperre ? " fehl" : "") + (zeigen ? " zeigen" : "");
          return (
            <button key={k.id} type="button" className={klasse} onClick={() => tippen(k.id)} aria-label={sichtbar ? `Karte ${k.id + 1}: ${k.label}` : `Karte ${k.id + 1}, verdeckt, ${ART[k.sorte]}`}>
              <span className="pa-dreh" style={{ animationDelay: `${k.id * 25}ms` }}>
                <span className="pa-rueck" aria-hidden="true"><ArtZeichen sorte={k.sorte} /><span className="pa-art">{ART[k.sorte]}</span><span className="pa-nr">{k.id + 1}</span></span>
                <span className="pa-vorn"><span className="pa-nr" aria-hidden="true">{k.id + 1}</span><KartenInhalt inhalt={k.inhalt} /></span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
