// Karten legen: tippen oder ziehen. Tippen auf eine Karte legt sie auf den gewählten bzw. den nächsten freien Platz. Tippen auf einen Platz
// wählt ihn, ein zweites Tippen nimmt die Karte zurück, Tippen auf einen anderen Platz tauscht.
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { formatNumber } from "../../content/check";
import { freierPlatz, imVorrat, legeKarte, nimmKarte, passtAuf, tausche, versuch, type KartenBrett, type Teil } from "../../content/knobel";
import { masse, type BrettProps } from "./typen";

type Quelle = { von: "vorrat"; karte: number } | { von: "platz"; platz: number };
type Zug = { quelle: Quelle; x: number; y: number; dx: number; dy: number; laeuft: boolean; ziel: number | null };

const ort = (teil: { x: number; y: number; b?: number; h?: number }): CSSProperties =>
  ({ left: `calc(var(--u) * ${teil.x})`, top: `calc(var(--u) * ${teil.y})`, width: `calc(var(--u) * ${teil.b ?? 1})`, height: `calc(var(--u) * ${teil.h ?? 1})` });

/** Lange Aufschriften („0,25“) kleiner setzen, damit sie auf die Karte passen */
const passend = (text: string): CSSProperties => {
  const breit = [...text].reduce((s, z) => s + (/[,.;: ]/.test(z) ? 0.3 : 0.62), 0);
  return breit * 0.52 > 0.8 ? { fontSize: `calc(var(--u) * ${(0.8 / breit).toFixed(3)})` } : {};
};

/** Karten je Reihe im Vorrat: so breit wie die Anordnung, mindestens 6, höchstens 9 */
export const vorratSpalten = (brett: KartenBrett): number => Math.min(brett.karten.length, Math.max(6, Math.min(9, Math.floor(brett.breite / 1.12))));

/** gezackte Kante für Zettel und Riss */
const zacken = (n: number) => `polygon(${Array.from({ length: n + 1 }, (_, i) => `${(i / n) * 100}% ${i % 2 ? 8 : 0}%`).join(",")},${Array.from({ length: n + 1 }, (_, i) => `${100 - (i / n) * 100}% ${i % 2 ? 92 : 100}%`).join(",")})`;

export function KartenAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<KartenBrett>) {
  const da = imVorrat(brett, stand);
  const v = versuch(brett, stand);
  /** gewählter Platz bzw. (wenn alles belegt ist) gewählte Karte */
  const [wahl, setWahl] = useState<Quelle | null>(null);
  const [zug, setZug] = useState<Zug | null>(null);
  const zugRef = useRef<Zug | null>(null);
  const gezogen = useRef(false);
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
    if (!spielt) return;
    if (wahl?.von === "vorrat") { setze(legeKarte(brett, stand, wahl.karte, platz)); return; }
    if (wahl?.von === "platz") {
      if (wahl.platz === platz) { if (stand.plaetze[platz] !== null) setze(nimmKarte(stand, platz)); else setWahl(null); return; }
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
      if (!spielt || e.button !== 0 || (quelle.von === "platz" ? stand.plaetze[quelle.platz] === null : !da[quelle.karte])) return;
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
      else if (z.ziel === null) setze(nimmKarte(stand, z.quelle.platz));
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

  // Tastatur: Ziffer bzw. Zeichen einer Karte legt sie, Rücktaste nimmt die gewählte bzw. letzte zurück
  const taste = useRef<(e: KeyboardEvent) => void>(() => {});
  taste.current = (e) => {
    if (!spielt || e.metaKey || e.ctrlKey || e.altKey || document.querySelector("[role=dialog]")) return;
    if (e.key === "Backspace" || e.key === "Delete") {
      const platz = wahl?.von === "platz" ? wahl.platz : stand.plaetze.reduce<number>((letzter, k, i) => (k === null ? letzter : i), -1);
      if (platz >= 0) { e.preventDefault(); setze(nimmKarte(stand, platz)); }
      return;
    }
    const zeichen = { "-": "−", "*": "·", "/": ":" }[e.key] ?? e.key;
    const karte = brett.karten.findIndex((k, i) => k.text === zeichen && da[i]);
    if (karte >= 0) { e.preventDefault(); tippKarte(karte); }
  };
  useEffect(() => {
    if (!spielt) return;
    const hoere = (e: KeyboardEvent) => taste.current(e);
    window.addEventListener("keydown", hoere);
    return () => window.removeEventListener("keydown", hoere);
  }, [spielt]);

  let nummer = -1;
  const teil = (t: Teil, i: number) => {
    if (t.k === "flaeche") return <div key={i} className={`knb-flaeche knb-${t.stil}`} style={{ ...ort(t), ...(t.stil === "kasten" ? {} : { clipPath: zacken(t.stil === "zettel" ? 28 : 12) }) }} aria-hidden="true" />;
    if (t.k === "linie") return null;
    if (t.k === "text" && t.form === "karte") return <div key={i} className="knb-text" style={ort(t)}><span className="knb-karte fest" style={passend(t.text)}>{t.text}</span></div>;
    if (t.k === "text") return <div key={i} className={"knb-text" + (t.form ? ` knb-${t.form} fest` : "") + (t.klein ? " klein" : "") + (t.links ? " links" : "")} style={ort(t)}>{t.text}</div>;
    if (t.k === "wert") {
      const wert = v.messe(t.wert);
      return (
        <div key={i} className={"knb-wert" + (t.form ? ` knb-${t.form}` : "") + (wert === null ? " offen" : "")} style={ort(t)} aria-label={`${t.name ?? "Ergebnis"}: ${wert === null ? "noch offen" : wert}`}>
          <span key={String(wert)} className="knb-zahl">{wert === null ? "" : typeof wert === "number" ? formatNumber(wert) : wert}</span>
        </div>
      );
    }
    const platz = ++nummer, k = stand.plaetze[platz], text = k === null ? null : brett.karten[k].text;
    const gewaehlt = wahl?.von === "platz" && wahl.platz === platz;
    const klassen = "knb-platz" + (t.form ? ` knb-${t.form}` : "") + (text === null ? " leer" : "") + (gewaehlt ? " gewaehlt" : "") + (zug?.laeuft && zug.ziel === platz ? " ziel" : "");
    const inhalt = text !== null && <span key={k} className="knb-karte" style={{ ...passend(text), ...zieht({ von: "platz", platz }) }}>{text}</span>;
    if (!spielt) return <div key={i} className={klassen} style={ort(t)}>{inhalt}</div>;
    return (
      <button
        key={i} type="button" className={klassen} style={ort(t)} data-platz={platz} data-keep-enter aria-pressed={gewaehlt}
        aria-label={`Platz ${t.name ?? platz + 1}: ${text ?? "frei"}`} onClick={klick(() => tippPlatz(platz))} {...greife({ von: "platz", platz })}
      >{inhalt}</button>
    );
  };

  const jeReihe = vorratSpalten(brett), reihen = Math.ceil(brett.karten.length / jeReihe);
  const breite = Math.max(brett.breite, jeReihe * 1.12), hoehe = brett.hoehe + (spielt || imSpiel || !brett.mehrfach ? 0.45 + reihen * 1.12 : 0);
  return (
    <div className="knb knb-karten" style={masse(breite, hoehe)}>
      <div className="knb-anordnung" style={{ width: `calc(var(--u) * ${brett.breite})`, height: `calc(var(--u) * ${brett.hoehe})` }}>
        {brett.teile.some((t) => t.k === "linie") && (
          <svg className="knb-linien" viewBox={`0 0 ${brett.breite} ${brett.hoehe}`} aria-hidden="true">
            {brett.teile.map((t, i) => t.k === "linie" && <line key={i} x1={t.von[0]} y1={t.von[1]} x2={t.bis[0]} y2={t.bis[1]} />)}
          </svg>
        )}
        {brett.teile.map(teil)}
      </div>
      <div className="knb-vorrat" role="group" aria-label="Karten" style={{ width: `calc(var(--u) * ${jeReihe * 1.12})` }}>
        {brett.karten.map((karte, i) => (
          <span key={i} className="knb-fach">
            {da[i] && (spielt
              ? (
                <button
                  type="button" className={"knb-karte" + (wahl?.von === "vorrat" && wahl.karte === i ? " gewaehlt" : "")} style={{ ...passend(karte.text), ...zieht({ von: "vorrat", karte: i }) }} data-keep-enter
                  aria-label={`Karte ${karte.text}`} onClick={klick(() => tippKarte(i))} {...greife({ von: "vorrat", karte: i })}
                >{karte.text}</button>
              )
              : <span className="knb-karte" style={passend(karte.text)}>{karte.text}</span>)}
          </span>
        ))}
      </div>
    </div>
  );
}
