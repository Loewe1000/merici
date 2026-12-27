// Karten legen: tippen oder ziehen. Tippen auf eine Karte legt sie auf den gewählten bzw. den nächsten freien Platz. Tippen auf einen Platz
// wählt ihn, ein zweites Tippen nimmt die Karte zurück, Tippen auf einen anderen Platz tauscht. Beim Wegnehmen (schalter) liegt schon alles:
// Antippen nimmt die Karte weg und legt sie wieder hin. Hat das Brett eine zweite Anordnung (schmal), nimmt die Ansicht die, die größer wird.
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { Lock } from "lucide-react";
import { formatNumber } from "../../content/check";
import { freierPlatz, imVorrat, istGesperrt, kartenWert, legeKarte, nimmKarte, passtAuf, plaetzeVon, schalteKarte, tausche, versuch, type Karte, type KartenBrett, type Messwert, type Teil } from "../../content/knobel";
import { eigenerAufdruck } from "./ansichten";
import { gesprochen, Term, termGroesse } from "./Gesetzt";
import { useLage } from "./lage";
import { DiebKopf, KartenBildAnsicht, Zeichen } from "./KartenBilder";
import { masse, type BrettProps } from "./typen";

type Quelle = { von: "vorrat"; karte: number } | { von: "platz"; platz: number };
type Zug = { quelle: Quelle; x: number; y: number; dx: number; dy: number; laeuft: boolean; ziel: number | null };

const ort = (teil: { x: number; y: number; b?: number; h?: number }): CSSProperties =>
  ({ left: `calc(var(--u) * ${teil.x})`, top: `calc(var(--u) * ${teil.y})`, width: `calc(var(--u) * ${teil.b ?? 1})`, height: `calc(var(--u) * ${teil.h ?? 1})` });

const breiteVon = (text: string) => [...text].reduce((summe, z) => summe + (/[,.;: ]/.test(z) ? 0.3 : 0.62), 0);
/** Lange Aufschriften („0,25“) kleiner setzen, damit sie auf die Karte bzw. in den Kasten passen */
const eigeneSchrift = (karte: Karte) => !!karte.form;
const termSchrift = (text: string, b = 1, h = 1, normal = 0.5): CSSProperties => ({ fontSize: `calc(var(--u) * ${termGroesse(text, b, h, normal).toFixed(3)})` });
/** Schriftgröße einer Karte der Größe b × h */
const kartenSchrift = (karte: Karte, b = 1, h = 1): CSSProperties => (karte.form === "term" ? termSchrift(karte.text, b, h) : eigeneSchrift(karte) ? {} : passend(karte.text, b));
const sprich = (karte: Karte): string => (karte.form === "term" ? gesprochen(karte.text) : karte.text);
/** gesetzt werden mitlaufende Werte und feste Texte nur auf Brettern mit Bruch- oder Termkarten */
const mitTermen = (brett: KartenBrett): boolean => brett.karten.some((k) => k.form === "term");
const istTerm = (text: string): boolean => /\d\/\d|^[\d\s,+−·:=()a-z]*\d[\d\s,+−·:=()a-z]*$/.test(text) && !/[a-z]{3}/i.test(text);
const passend = (text: string, b = 1, normal = 0.52): CSSProperties => {
  const breit = breiteVon(text), platz = b - 0.3;
  return breit * normal > platz ? { fontSize: `calc(var(--u) * ${(platz / breit).toFixed(3)})` } : {};
};

/** Karten je Reihe im Vorrat: so breit wie die Anordnung; Karten der Größe 1 mindestens 6 und höchstens 9 */
export const vorratSpalten = (brett: KartenBrett): number => {
  const fach = (brett.karteB ?? 1) + 0.12, hinein = Math.floor((brett.breite + 0.12) / fach);
  return Math.max(1, Math.min(brett.karten.length, brett.karteB ? Math.max(1, hinein) : Math.max(6, Math.min(9, hinein))));
};

/** ganze Fläche mit Vorrat, in Einheiten */
export function kartenMasse(brett: KartenBrett, mitVorrat = true): { breite: number; hoehe: number; jeReihe: number } {
  const jeReihe = vorratSpalten(brett), reihen = Math.ceil(vorratKarten(brett).length / jeReihe), da = mitVorrat && !brett.schalter;
  return { breite: Math.max(brett.breite, da ? jeReihe * ((brett.karteB ?? 1) + 0.12) : 0), hoehe: brett.hoehe + (da ? 0.45 + reihen * ((brett.karteH ?? 1) + 0.12) : 0), jeReihe };
}
/** Karten mit Schloss liegen schon und gehören nicht in den Vorrat */
const vorratKarten = (brett: KartenBrett): number[] => { const fest = new Set(plaetzeVon(brett).map((p) => p.fest)); return brett.karten.map((_, i) => i).filter((i) => !fest.has(i)); };
export const schmalesBrett = (brett: KartenBrett): KartenBrett => (brett.schmal ? { ...brett, ...brett.schmal, schmal: undefined } : brett);

/** Welche Anordnung wird auf dieser Fläche größer? Ohne feste Höhe (Vorschau, Verlauf) zählt nur, ob die breite lesbar bleibt. */
function useAnordnung(brett: KartenBrett, mitVorrat: boolean) {
  const flaeche = useRef<HTMLDivElement>(null), [schmal, setSchmal] = useState(false);
  useLayoutEffect(() => {
    const kasten = flaeche.current?.parentElement;
    if (!brett.schmal || !kasten) { setSchmal(false); return; }
    const a = kartenMasse(brett, mitVorrat), b = kartenMasse(schmalesBrett(brett), mitVorrat), spielfeld = kasten.classList.contains("knobel-brettfeld");
    const miss = () => {
      const w = kasten.clientWidth, h = kasten.clientHeight;
      if (!w) return;
      // im Hochformat am Handy richtet sich die Höhe nach dem Brett: dort entscheidet allein die Breite
      setSchmal(!spielfeld || w < 560 ? w / a.breite < 44 : Math.min(w / b.breite, h / b.hoehe) > Math.min(w / a.breite, h / a.hoehe) * 1.02);
    };
    miss();
    const beobachter = new ResizeObserver(miss);
    beobachter.observe(kasten);
    return () => beobachter.disconnect();
  }, [brett, mitVorrat]);
  return { flaeche, anordnung: schmal ? schmalesBrett(brett) : brett };
}

/** Gleiche Zahlen derselben Gruppe bekommen dasselbe Zeichen: Gruppe und Zahl → Nummer des Zeichens */
function gleicheZahlen(brett: KartenBrett, werte: Map<Teil, Messwert>, geloest: boolean): (teil: Teil) => number | null {
  const zahlen = new Map<string, number>();
  const schluessel = (t: Teil) => { const w = werte.get(t); return !(t.k === "wert" && t.erst && !geloest) && "gruppe" in t && t.gruppe && typeof w === "number" ? `${t.gruppe}|${formatNumber(w)}` : null; };
  for (const t of brett.teile) { const s = schluessel(t); if (s) zahlen.set(s, (zahlen.get(s) ?? 0) + 1); }
  const mehrfach = [...zahlen].filter(([, n]) => n > 1).map(([s]) => s).sort((a, b) => a.localeCompare(b, "de", { numeric: true }));
  return (t) => { const s = schluessel(t), nr = s ? mehrfach.indexOf(s) : -1; return nr < 0 ? null : nr; };
}

/** Aufdruck einer Karte: Zahl, Preisschild, Aussage oder Dieb */
function Aufdruck({ karte }: { karte: Karte }) {
  const Eigen = eigenerAufdruck(karte.form);
  if (Eigen) return <Eigen karte={karte} />;
  if (karte.form === "term") return <Term text={karte.text} />;
  if (karte.form === "dieb") return <><DiebKopf /><span className="knb-aufdruck">{karte.text}</span></>;
  if (karte.form === "preis") return <><i className="knb-loch" aria-hidden="true" /><span className="knb-aufdruck">{karte.text}</span></>;
  return <span className="knb-aufdruck">{karte.text}</span>;
}

/** gezackte Kante für Zettel und Riss */
const zacken = (n: number) => `polygon(${Array.from({ length: n + 1 }, (_, i) => `${(i / n) * 100}% ${i % 2 ? 8 : 0}%`).join(",")},${Array.from({ length: n + 1 }, (_, i) => `${100 - (i / n) * 100}% ${i % 2 ? 92 : 100}%`).join(",")})`;

export function KartenAnsicht({ brett: ganz, stand, onStand, imSpiel, stellen, pruefung, geloest }: BrettProps<KartenBrett>) {
  const { flaeche, anordnung: brett } = useAnordnung(ganz, !!onStand || !!imSpiel || !ganz.mehrfach);
  const da = imVorrat(brett, stand);
  const v = versuch(brett, stand);
  /** gewählter Platz bzw. (wenn alles belegt ist) gewählte Karte */
  const [wahl, setWahl] = useState<Quelle | null>(null);
  const [zug, setZug] = useState<Zug | null>(null);
  const zugRef = useRef<Zug | null>(null);
  const gezogen = useRef(false);
  /** angetippte Eckensumme: ihre drei Flächen leuchten */
  const [ecke, setEcke] = useState<readonly number[] | null>(null);
  const spielt = !!onStand;
  useEffect(() => { if (!spielt) { setWahl(null); setZug(null); } }, [spielt]);

  const setze = (naechster: typeof stand) => { if (naechster !== stand) onStand?.(naechster); setWahl(null); };

  const tippKarte = (karte: number) => {
    if (!spielt || !da[karte]) return;
    if (wahl?.von === "vorrat" && wahl.karte === karte) { setWahl(null); return; }
    const platz = wahl?.von === "platz" && passtAuf(brett, karte, wahl.platz) ? wahl.platz : freierPlatz(brett, stand, karte);
    if (platz < 0) { setWahl({ von: "vorrat", karte }); return; }
    setze(legeKarte(brett, stand, karte, platz));
  };
  const tippPlatz = (platz: number) => {
    if (!spielt || istGesperrt(brett, platz)) return;
    if (brett.schalter) { setze(schalteKarte(brett, stand, platz)); return; }
    if (wahl?.von === "vorrat") { setze(legeKarte(brett, stand, wahl.karte, platz)); return; }
    if (wahl?.von === "platz") {
      if (wahl.platz === platz) { if (stand.plaetze[platz] !== null) setze(nimmKarte(stand, platz, brett)); else setWahl(null); return; }
      const getauscht = tausche(brett, stand, wahl.platz, platz);
      if (getauscht !== stand) { setze(getauscht); return; }
    }
    setWahl({ von: "platz", platz });
  };

  // Ziehen
  const merke = (z: Zug | null) => { zugRef.current = z; setZug(z); };
  const greife = (quelle: Quelle) => ({
    onPointerDown: (e: ReactPointerEvent<HTMLElement>) => {
      gezogen.current = false;
      if (!spielt || brett.schalter || e.button !== 0 || (quelle.von === "platz" && istGesperrt(brett, quelle.platz)) || (quelle.von === "platz" ? stand.plaetze[quelle.platz] === null : !da[quelle.karte])) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      merke({ quelle, x: e.clientX, y: e.clientY, dx: 0, dy: 0, laeuft: false, ziel: null });
    },
    onPointerMove: (e: ReactPointerEvent<HTMLElement>) => {
      const z = zugRef.current;
      if (!z) return;
      const dx = e.clientX - z.x, dy = e.clientY - z.y;
      if (!z.laeuft && Math.hypot(dx, dy) < 7) return;
      const unter = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-platz]");
      merke({ ...z, dx, dy, laeuft: true, ziel: unter && unter.closest(".knb-karten") === e.currentTarget.closest(".knb-karten") ? Number(unter.dataset.platz) : null });
    },
    onPointerUp: () => {
      const z = zugRef.current;
      merke(null);
      if (!z?.laeuft) return;
      gezogen.current = true;
      if (z.quelle.von === "vorrat") { if (z.ziel !== null) setze(legeKarte(brett, stand, z.quelle.karte, z.ziel)); }
      else if (z.ziel === null) setze(nimmKarte(stand, z.quelle.platz, brett));
      else setze(tausche(brett, stand, z.quelle.platz, z.ziel));
    },
    onPointerCancel: () => merke(null),
  });
  /** Klick nach dem Ziehen zählt nicht als Tippen */
  const klick = (tun: () => void) => () => { if (gezogen.current) { gezogen.current = false; return; } tun(); };
  const zieht = (quelle: Quelle): CSSProperties | undefined => {
    if (!zug?.laeuft || JSON.stringify(zug.quelle) !== JSON.stringify(quelle)) return undefined;
    return { transform: `translate(${zug.dx}px, ${zug.dy}px)`, transition: "none", zIndex: 5, pointerEvents: "none" };
  };

  // Tastatur: Ziffer bzw. Zeichen einer Karte legt sie, Rücktaste nimmt die gewählte bzw. letzte zurück. Tragen die Karten mehr als ein
  // Zeichen (Preise, Aussagen, Kommazahlen), zählt die Ziffer die Karten im Vorrat ab: 3 = dritte Karte.
  const taste = useRef<(e: KeyboardEvent) => void>(() => {});
  const vorrat = vorratKarten(brett), abzaehlen = vorrat.some((i) => brett.karten[i].text.length > 1);
  taste.current = (e) => {
    if (!spielt || e.metaKey || e.ctrlKey || e.altKey || document.querySelector("[role=dialog]")) return;
    if (brett.schalter) {
      const platz = /^[1-9]$/.test(e.key) ? Number(e.key) - 1 : -1;
      if (platz >= 0 && platz < stand.plaetze.length) { e.preventDefault(); tippPlatz(platz); }
      return;
    }
    if (e.key === "Backspace" || e.key === "Delete") {
      const platz = wahl?.von === "platz" ? wahl.platz : stand.plaetze.reduce<number>((letzter, k, i) => (k === null || istGesperrt(brett, i) ? letzter : i), -1);
      if (platz >= 0) { e.preventDefault(); setze(nimmKarte(stand, platz, brett)); }
      return;
    }
    const zeichen = { "-": "−", "*": "·", "/": ":" }[e.key] ?? e.key;
    const karte = abzaehlen ? (/^[1-9]$/.test(e.key) ? vorrat[Number(e.key) - 1] ?? -1 : -1) : vorrat.find((i) => brett.karten[i].text === zeichen && da[i]) ?? -1;
    if (karte >= 0) { e.preventDefault(); tippKarte(karte); }
  };
  useEffect(() => {
    if (!spielt) return;
    const hoere = (e: KeyboardEvent) => taste.current(e);
    window.addEventListener("keydown", hoere);
    return () => window.removeEventListener("keydown", hoere);
  }, [spielt]);

  // Werte vorweg: gleiche Zahlen einer Gruppe tragen dasselbe Zeichen
  const werte = new Map<Teil, Messwert>();
  let zaehler = -1;
  // Werte mit erst: "geprueft" rechnen mit dem zuletzt geprüften Versuch
  const lage = useLage(), vorher = lage.geprueft?.art === "karten" && brett.teile.some((t) => t.k === "wert" && t.erst === "geprueft") ? versuch(brett, lage.geprueft) : null;
  const terme = mitTermen(brett);
  for (const t of brett.teile) {
    if (t.k === "platz") { zaehler++; const k = stand.plaetze[zaehler]; werte.set(t, k === null ? null : kartenWert(brett.karten[k])); }
    else if (t.k === "wert") werte.set(t, t.erst === "geprueft" ? vorher?.messe(t.wert) ?? null : v.messe(t.wert));
  }
  const gleich = gleicheZahlen(brett, werte, !!geloest);
  const hinweis = new Set((stellen ?? []).map((s) => s[0]));
  const eckenPlaetze = new Set<number>();
  for (const t of brett.teile) if (t.k === "bild" && t.bild.art === "ecken") for (const i of ecke ?? []) { const s = t.bild.seiten[i]; if (typeof s === "number") eckenPlaetze.add(s); }

  let nummer = -1;
  const teil = (t: Teil, i: number) => {
    if (t.k === "flaeche") return <div key={i} className={`knb-flaeche knb-${t.stil}`} style={{ ...ort(t), ...(t.stil === "zettel" || t.stil === "riss" ? { clipPath: zacken(t.stil === "zettel" ? 28 : 12) } : {}) }} aria-hidden="true" />;
    if (t.k === "linie") return null;
    if (t.k === "bild") return <KartenBildAnsicht key={i} bild={t.bild} b={t.b} h={t.h} v={v} pruefung={pruefung} ecke={ecke} waehleEcke={imSpiel ? setEcke : undefined} ort={ort(t)} brett={brett} onStand={onStand} />;
    if (t.k === "text" && terme && istTerm(t.text)) return <div key={i} className={"knb-text" + (t.form && t.form !== "karte" ? ` knb-${t.form} fest` : "") + (t.klein ? " klein" : "") + (t.links ? " links" : "") + (t.leise ? " leise" : "")} style={{ ...ort(t), ...termSchrift(t.text, (t.b ?? 1) + 0.2, (t.h ?? 1) + 0.1, t.klein ? 0.36 : 0.5) }}>{t.form === "karte" ? <span className="knb-karte fest" style={{ fontSize: "inherit" }}><Term text={t.text} /></span> : <Term text={t.text} />}</div>;
    if (t.k === "text" && t.form === "karte") return <div key={i} className="knb-text" style={ort(t)}><span className="knb-karte fest" style={passend(t.text, t.b)}>{t.text}</span></div>;
    if (t.k === "text") return <div key={i} className={"knb-text" + (t.form ? ` knb-${t.form} fest` : "") + (t.klein ? " klein" : "") + (t.links ? " links" : "") + (t.leise ? " leise" : "")} style={ort(t)}>{t.text}</div>;
    if (t.k === "wert") {
      if (t.erst === "geloest" && !geloest) return null;
      const wert = werte.get(t) ?? null, text = wert === null ? (t.erst === "geprueft" ? "?" : "") : typeof wert === "number" ? formatNumber(wert) : wert, nr = gleich(t);
      const ganzer = [t.vor, text, wert === null ? "" : t.einheit].filter(Boolean).join(" "), gross = t.klein ? 0.34 : t.form === "anzeige" ? 0.4 : 0.5;
      const term = terme && istTerm(text), alt = t.erst === "geprueft" && lage.alt && wert !== null;
      return (
        <div key={i} className={"knb-wert" + (t.form ? ` knb-${t.form}` : "") + (wert === null ? " offen" : "") + (t.klein ? " klein" : "") + (t.links ? " links" : "") + (alt ? " alt" : "")} style={{ ...ort(t), ...(term ? termSchrift(ganzer, t.b, t.h, gross) : passend(ganzer, t.b, gross)) }} aria-label={`${t.name ?? "Ergebnis"}: ${wert === null ? "noch offen" : `${term ? gesprochen(text) : text}${t.einheit ? ` ${t.einheit}` : ""}${alt ? ", zuletzt geprüft" : ""}`}`}>
          {t.vor && (!t.klein || wert !== null) && <span className="knb-vor">{t.vor}</span>}
          <span key={String(wert)} className="knb-zahl">{term ? <Term text={text} /> : text}{wert !== null && t.einheit ? `\u202f${t.einheit}` : ""}</span>
          {nr !== null && <Zeichen nr={nr} />}
        </div>
      );
    }
    const platz = ++nummer, k = stand.plaetze[platz], karte = k === null ? null : brett.karten[k], text = karte?.text ?? null, nr = gleich(t);
    const gewaehlt = wahl?.von === "platz" && wahl.platz === platz, gesperrt = t.fest !== undefined, weg = !!brett.schalter && k === null;
    const klassen = "knb-platz" + (t.form ? ` knb-${t.form}` : "") + (text === null ? (weg ? " weg" : " leer") : "") + (gewaehlt ? " gewaehlt" : "") + (zug?.laeuft && zug.ziel === platz && !gesperrt ? " ziel" : "") + (gesperrt ? " knb-gesperrt" : "") + (hinweis.has(platz) ? " knb-hinweis" : "") + (eckenPlaetze.has(platz) ? " an" : "");
    const inhalt = karte
      ? <span key={k} className={"knb-karte" + (karte.form ? ` knb-${karte.form}` : "") + (gesperrt ? (karte.text.length > 1 ? " fest lang" : " fest") : "")} style={{ ...(karte.form === "term" ? kartenSchrift(karte, t.b, t.h) : eigeneSchrift(karte) ? {} : passend(karte.text)), ...zieht({ von: "platz", platz }) }}><Aufdruck karte={karte} />{gesperrt && <Lock className="knb-schloss" aria-hidden="true" />}{nr !== null && <Zeichen nr={nr} />}</span>
      : weg && <span className="knb-karte knb-aussage knb-geist"><Aufdruck karte={brett.karten[platz]} /></span>;
    const name = `Platz ${t.name ?? platz + 1}: ${text === null ? (weg ? `${sprich(brett.karten[platz])}, weggenommen` : "frei") : sprich(karte!)}${gesperrt ? ", liegt fest" : ""}`;
    if (!spielt || gesperrt) return <div key={i} className={klassen} style={ort(t)} role="img" aria-label={name} {...(spielt ? { "data-platz": platz } : {})}>{inhalt}</div>;
    return (
      <button
        key={i} type="button" className={klassen} style={ort(t)} data-platz={platz} data-keep-enter aria-pressed={brett.schalter ? k !== null : gewaehlt}
        aria-label={name} onClick={klick(() => tippPlatz(platz))} {...greife({ von: "platz", platz })}
      >{inhalt}</button>
    );
  };

  const { breite, hoehe, jeReihe } = kartenMasse(brett, spielt || !!imSpiel || !brett.mehrfach), fach = { b: brett.karteB ?? 1, h: brett.karteH ?? 1 };
  return (
    <div ref={flaeche} className="knb knb-karten" style={masse(breite, hoehe)}>
      <div className="knb-anordnung" style={{ width: `calc(var(--u) * ${brett.breite})`, height: `calc(var(--u) * ${brett.hoehe})` }}>
        {brett.teile.some((t) => t.k === "linie") && (
          <svg className="knb-linien" viewBox={`0 0 ${brett.breite} ${brett.hoehe}`} aria-hidden="true">
            {brett.teile.map((t, i) => t.k === "linie" && <line key={i} x1={t.von[0]} y1={t.von[1]} x2={t.bis[0]} y2={t.bis[1]} />)}
          </svg>
        )}
        {brett.teile.map(teil)}
      </div>
      {!brett.schalter && (
        <div className="knb-vorrat" role="group" aria-label="Karten" style={{ width: `calc(var(--u) * ${(jeReihe * (fach.b + 0.12)).toFixed(3)} + 1px)` }}>
          {vorrat.map((i) => {
            const karte = brett.karten[i], stil = kartenSchrift(karte, fach.b, fach.h), klasse = "knb-karte" + (karte.form ? ` knb-${karte.form}` : "");
            return (
              <span key={i} className="knb-fach" style={{ width: `calc(var(--u) * ${fach.b + 0.12})`, height: `calc(var(--u) * ${fach.h + 0.12})` }}>
                {da[i] && (spielt
                  ? (
                    <button
                      type="button" className={klasse + (wahl?.von === "vorrat" && wahl.karte === i ? " gewaehlt" : "")} style={{ ...stil, ...zieht({ von: "vorrat", karte: i }) }} data-keep-enter
                      aria-label={`Karte ${sprich(karte)}`} onClick={klick(() => tippKarte(i))} {...greife({ von: "vorrat", karte: i })}
                    ><Aufdruck karte={karte} /></button>
                  )
                  : <span className={klasse} style={stil}><Aufdruck karte={karte} /></span>)}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}
