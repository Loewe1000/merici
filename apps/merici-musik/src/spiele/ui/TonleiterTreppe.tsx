// Tonleiter-Treppe (Oberfläche). Regeln, Texte und Tests: ../tonleiter-treppe.ts. Bedienung: Antippen oder Tasten 1, 2, 3; Anhalten mit
// P oder Esc (nie die Leertaste). Ohne Ton spielbar; der Ton ist ein Zusatz (Lautsprecher-Taste, Standard aus).
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import { Check, Pause, Play, X } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { ImSpielKopf } from "@schule/kern/src/ui/spiele/kopfSlot";
import { Klaviatur, type TastenMarke } from "@schule/noten/src/Klaviatur";
import { spieleTon } from "@schule/noten/src/klang";
import { DUR_ABSTAENDE } from "@schule/noten/src/tonleiter";
import { istSchwarz, midi, STAEMME, type Stamm, type Vorzeichen } from "@schule/noten/src/tonhoehe";
import { zufall } from "../../content/musik/zufall";
import { abzeichenSetzen } from "../abzeichen";
import { freischaltungen, istFrei, neueFreischaltungen, registriereSammlung } from "../sammlung";
import {
  FEHLER_GRENZE, MELDUNG_MIN, NEBEL_PUNKT_TEXT, SPIEL_ID,
  bauFertig, bauStart, bauWahl, detFertig, detFreieTasten, detStart, detTippe, detWahl, flaggeVerdient, geschafft,
  hoehenSichtbar, loesungText, meldungHaelt, nebelAnteil, nebelNeu, nebelTick, nebelZurueck, neueRunde, nebelText, optionenFuer,
  riegelKarte, riegelKarten, riegelStart, steckVersuch, tastenText, treppeBauen,
  type BauZustand, type DetZustand, type Nebel, type RiegelKarte, type RiegelZustand, type Treppe,
} from "../tonleiter-treppe";
import { TONARTEN } from "@schule/noten/src/tonleiter";
import { Rueckmeldung, type Meldung } from "./treppe-meldung";
import { TonSchalter } from "./treppe-ton";
import { useSpielUhr } from "./treppe-uhr";
import { useBenutzerId } from "./benutzer";
import "./treppe.css";

registriereSammlung(SPIEL_ID, ["Morgenrot", "Regenbogen", "Sternenhimmel"]);

const EINHEIT = 11;
const BASIS = 56;
const KREUZE_PFAD = "kreuz" as const;

type Phase = "treppe" | "riegel" | "zwischen" | "ende";

const hoeheBis = (treppe: Treppe, i: number): number => treppe.hoehen.slice(0, i).reduce<number>((s, h) => s + h, 0);

/** Läuferin: einfache Figur aus SVG (keine Bilder) */
function Laeuferin() {
  return (
    <svg className="treppe-laeuferin" viewBox="0 0 24 32" width="26" height="34" aria-hidden="true">
      <circle cx="12" cy="6" r="4.5" fill="currentColor" />
      <path d="M12 11 L12 21 M12 14 L6 19 M12 14 L18 11 M12 21 L7 29 M12 21 L17 29" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" fill="none" />
    </svg>
  );
}

function Flagge() {
  return (
    <svg className="treppe-flagge" viewBox="0 0 24 34" width="40" height="56" aria-label="Flagge: fehlerfrei hinaufgestiegen" role="img">
      <path d="M5 3 L5 32" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M5 4 L21 9 L5 15 Z" fill="currentColor" />
    </svg>
  );
}

type StufenStatus = "gebaut" | "geist" | "leer" | "falsch" | "geprueft" | "gefunden" | "gewaehlt" | "fest";

interface StufenbildProps {
  treppe: Treppe;
  /** angezeigtes Vorzeichen je Stufe (null: noch nicht gebaut) */
  vzs: (Vorzeichen | null)[];
  status: StufenStatus[];
  hoehenAn: boolean;
  /** Index der Stufe, auf der die Läuferin steht (null: keine) */
  laeufer: number | null;
  flagge: boolean;
  /** Stufe, die gerade gesetzt wurde (leuchtet kurz auf) */
  frisch: number | null;
  nebel: number;
  nebelAktiv: boolean;
  onTippe?: (i: number) => void;
}

function Stufenbild({ treppe, vzs, status, hoehenAn, laeufer, flagge, frisch, nebel, nebelAktiv, onTippe }: StufenbildProps) {
  return (
    <div className="treppe-bild">
      <div className="treppe-stufen" role={onTippe ? "group" : "img"} aria-label={onTippe ? "Treppe: Tippe die Stufe, deren Name nicht zur Höhe passt" : `Treppe in ${treppe.tonart.name}`}>
        {treppe.toene.map((ton, i) => {
          const s = status[i];
          const gebaut = vzs[i] !== null;
          const hoch = gebaut || hoehenAn;
          const h = BASIS + (hoch ? hoeheBis(treppe, i) * EINHEIT : 0);
          const text = gebaut ? tastenText(ton.stamm, vzs[i] as Vorzeichen) : null;
          const klickbar = !!onTippe && i >= 1 && i <= 6 && s !== "gefunden" && s !== "geprueft";
          const inhalt = (
            <>
              {laeufer === i && <Laeuferin />}
              {flagge && i === 7 && <Flagge />}
              <span className="treppe-name" aria-hidden="true">
                {text ? <><b>{text.gross}</b><i>{text.klein || " "}</i></> : <><b className="treppe-frage">{ton.stamm}</b><i> </i></>}
              </span>
              {(s === "geprueft" || s === "gefunden") && <span className="treppe-haken" aria-hidden="true"><Check size={16} strokeWidth={3} /></span>}
              {s === "gewaehlt" && <span className="treppe-haken suche" aria-hidden="true">?</span>}
            </>
          );
          const label = text ? `Stufe ${i + 1}: ${text.lesen}` : `Stufe ${i + 1}: noch nicht gebaut, Buchstabe ${ton.stamm}`;
          const klasse = `treppe-stufe ${s}${frisch === i ? " frisch" : ""}`;
          return onTippe ? (
            <button key={i} type="button" className={klasse} style={{ height: h }} disabled={!klickbar} aria-label={label} aria-pressed={s === "gewaehlt"} onClick={(e) => { onTippe(i); if (e.detail > 0) e.currentTarget.blur(); }}>
              {inhalt}
            </button>
          ) : (
            <div key={i} className={klasse} style={{ height: h }} aria-label={label}>{inhalt}</div>
          );
        })}
        {nebelAktiv && <div className="treppe-nebel" style={{ height: `${Math.round(nebel * 100)}%` }} aria-hidden="true">{nebel > 0.12 && <span>Nebel</span>}</div>}
      </div>
      <div className="treppe-schritte" aria-hidden={!hoehenAn}>
        {treppe.toene.map((_, i) => (
          <span key={i} className={hoehenAn && i > 0 ? (treppe.hoehen[i - 1] === 1 ? "halb" : "ganz") : "leer"}>
            {hoehenAn && i > 0 ? (treppe.hoehen[i - 1] === 1 ? "Halbton" : "Ganzton") : " "}
          </span>
        ))}
      </div>
    </div>
  );
}

function Taste({ vz, stamm, nr, weg, onWahl }: { vz: Vorzeichen; stamm: Stamm; nr: number; weg: boolean; onWahl: () => void }) {
  const t = tastenText(stamm, vz);
  return (
    <button type="button" className={"treppe-taste" + (weg ? " weg" : "")} disabled={weg} aria-label={t.lesen + (weg ? ", schon falsch" : "")} onClick={(e) => { onWahl(); if (e.detail > 0) e.currentTarget.blur(); }}>
      <span className="treppe-taste-nr" aria-hidden="true">{nr}</span>
      <b>{t.gross}</b>
      <i>{t.klein || " "}</i>
      {weg && <X className="treppe-taste-kreuz" size={22} strokeWidth={3} aria-hidden="true" />}
    </button>
  );
}

function KartenZeile({ karte }: { karte: Pick<RiegelKarte, "art" | "staemme"> }) {
  const vz: Vorzeichen = karte.art === KREUZE_PFAD ? 1 : -1;
  return (
    <span className="treppe-karte-zeile">
      {karte.staemme.map((s) => {
        const t = tastenText(s, vz);
        return <span key={s} className="treppe-token"><b>{t.gross}</b><i>{t.klein}</i></span>;
      })}
    </span>
  );
}

/** Klaviatur nur zum Zeigen: deaktiviert, ohne onTaste (die Eingabe geht über die Tasten unter der Treppe) */
function Tasten({ treppe, vzs }: { treppe: Treppe; vzs: (Vorzeichen | null)[] }) {
  const m0 = midi(treppe.toene[0]);
  let von = m0;
  while (istSchwarz(von)) von--;
  let bis = m0 + 12;
  while (istSchwarz(bis)) bis++;
  const marken: Record<number, TastenMarke> = {};
  treppe.toene.forEach((t, i) => {
    const vz = vzs[i];
    if (vz !== null) marken[midi({ ...t, vz })] = "aktiv";
  });
  return (
    <div className="treppe-klaviatur" aria-hidden="true">
      <Klaviatur von={von} bis={bis} weissBreite={20} hoehe={50} marken={marken} deaktiviert />
    </div>
  );
}

function spieleTonleiter(treppe: Treppe) {
  treppe.toene.forEach((t, i) => spieleTon(midi(t), { nach: i * 0.35, dauer: 0.9 }));
}

export function TonleiterTreppe({ stufe, onFertig }: SoloProps) {
  const benutzer = useBenutzerId();
  const seed = useMemo(() => 1 + Math.floor(Math.random() * 1_000_000_000), []);
  const runde = useMemo(() => neueRunde(stufe, seed), [stufe, seed]);

  const [ti, setTi] = useState(0);
  const treppe = runde[ti];
  const [phase, setPhase] = useState<Phase>("treppe");
  const [bau, setBau] = useState<BauZustand>(bauStart);
  const [det, setDet] = useState<DetZustand>(() => detStart(runde[0]));
  const [karten, setKarten] = useState<RiegelKarte[]>([]);
  const [riegelZ, setRiegelZ] = useState<RiegelZustand>(riegelStart);
  const [steckArt, setSteckArt] = useState<"kreuz" | "b" | null>(null);
  const [steckFolge, setSteckFolge] = useState<Stamm[]>([]);
  const [steckVorher, setSteckVorher] = useState(0);
  const [fehler, setFehler] = useState(0);
  const [fehlerT, setFehlerT] = useState(0);
  const [flaggen, setFlaggen] = useState(0);
  const [flaggeJetzt, setFlaggeJetzt] = useState(false);
  const [nebel, setNebel] = useState<Nebel | null>(() => (runde[0].nebelFrist ? nebelNeu(runde[0].nebelFrist) : null));
  const [meldungen, setMeldungen] = useState<Meldung[]>([]);
  const [ton, setTon] = useState(false);
  const [frisch, setFrisch] = useState<number | null>(null);
  const [freiNr, setFreiNr] = useState(0);

  const fehlerTRef = useRef(0);
  const nebelRef = useRef<Nebel | null>(nebel);
  const alterRef = useRef(99);
  const meldungNr = useRef(0);
  const meldungSeit = useRef(0);
  const feldRef = useRef<HTMLDivElement>(null);

  const meldung = useCallback((text: string | null) => {
    if (!text) return;
    meldungNr.current += 1;
    const id = meldungNr.current;
    setMeldungen((m) => [...m.slice(-1), { id, text }]);
    alterRef.current = 0;
    meldungSeit.current = performance.now();
  }, []);

  /** Eine richtige Eingabe räumt Meldungen ab, die schon lange genug standen (sie gehören zu einer Stufe, die nicht mehr gefragt ist) */
  const raeume = useCallback(() => {
    if (performance.now() - meldungSeit.current >= MELDUNG_MIN[stufe] * 1000) setMeldungen((m) => (m.length ? [] : m));
  }, [stufe]);

  const zaehle = useCallback((n: number) => {
    if (n <= 0) return;
    fehlerTRef.current += n;
    setFehlerT(fehlerTRef.current);
    if (treppe.zaehlt) setFehler((f) => f + n);
  }, [treppe.zaehlt]);

  const nebelLaeuft = phase === "treppe" && treppe.modus === "bauen" && !!nebel && treppe.zaehlt && !bauFertig(bau);
  const uhr = useSpielUhr({
    laeuft: nebelLaeuft,
    onSchritt: (dtMs) => {
      const dt = dtMs / 1000;
      alterRef.current += dt;
      const n = nebelRef.current;
      if (!n || meldungHaelt(stufe, alterRef.current)) return;
      const r = nebelTick(n, dt);
      nebelRef.current = r.nebel;
      setNebel(r.nebel);
      if (r.punkt) {
        zaehle(1);
        meldung(NEBEL_PUNKT_TEXT);
      }
    },
  });

  const setzeNebel = (n: Nebel | null) => { nebelRef.current = n; setNebel(n); };

  /* ---- Treppe beendet ---- */
  const treppeFertig = useCallback(() => {
    if (treppe.riegel) {
      if (treppe.riegel === "karten") setKarten(riegelKarten(treppe.tonart, zufall(1 + Math.floor(Math.random() * 1_000_000_000))));
      setRiegelZ(riegelStart());
      setSteckArt(null);
      setSteckFolge([]);
      setSteckVorher(0);
      setPhase("riegel");
    } else {
      setPhase("zwischen");
      const flagge = flaggeVerdient(fehlerTRef.current, 0);
      setFlaggeJetzt(flagge);
      if (flagge && treppe.zaehlt) setFlaggen((f) => f + 1);
      if (ton) spieleTonleiter(treppe);
    }
  }, [treppe, ton]);

  const riegelFertig = useCallback(() => {
    setPhase("zwischen");
    const flagge = flaggeVerdient(fehlerTRef.current, 0);
    setFlaggeJetzt(flagge);
    if (flagge && treppe.zaehlt) setFlaggen((f) => f + 1);
    if (ton) spieleTonleiter(treppe);
  }, [treppe, ton]);

  /* ---- Eingaben beim Bauen ---- */
  const waehleBau = useCallback((vz: Vorzeichen) => {
    if (phase !== "treppe" || treppe.modus === "detektiv" || uhr.pausiert) return;
    const r = bauWahl(treppe, bau, vz);
    if (r.ergebnis.art === "ignoriert") return;
    setBau(r.zustand);
    zaehle(r.ergebnis.fehler);
    if (r.ergebnis.art === "richtig") raeume();
    meldung(r.ergebnis.meldung);
    if (r.ergebnis.art === "richtig" || r.ergebnis.art === "gesetzt") {
      setFrisch(bau.schritt);
      if (ton) spieleTon(midi(treppe.toene[bau.schritt]), { dauer: 0.9 });
      if (r.ergebnis.art === "richtig" && nebelRef.current) setzeNebel(nebelZurueck(nebelRef.current));
    }
    if (bauFertig(r.zustand)) treppeFertig();
  }, [phase, treppe, bau, ton, uhr.pausiert, zaehle, meldung, raeume, treppeFertig]);

  /* ---- Eingaben beim Detektiv ---- */
  const tippeStufe = useCallback((i: number) => {
    if (phase !== "treppe" || treppe.modus !== "detektiv" || uhr.pausiert) return;
    const r = detTippe(treppe, det, i);
    if (r.ergebnis.art === "ignoriert" && !r.ergebnis.meldung) return;
    setDet(r.zustand);
    zaehle(r.ergebnis.fehler);
    meldung(r.ergebnis.meldung);
  }, [phase, treppe, det, uhr.pausiert, zaehle, meldung]);

  const waehleDet = useCallback((vz: Vorzeichen) => {
    if (phase !== "treppe" || treppe.modus !== "detektiv" || uhr.pausiert) return;
    const r = detWahl(treppe, det, vz);
    if (r.ergebnis.art === "ignoriert") return;
    setDet(r.zustand);
    zaehle(r.ergebnis.fehler);
    if (r.ergebnis.art === "richtig") raeume();
    meldung(r.ergebnis.meldung);
    if (r.ergebnis.art === "richtig" || r.ergebnis.art === "gesetzt") {
      setFrisch(det.gewaehlt);
      if (ton && det.gewaehlt !== null) spieleTon(midi(treppe.toene[det.gewaehlt]), { dauer: 0.9 });
      if (detFertig(r.zustand)) treppeFertig();
    }
  }, [phase, treppe, det, ton, uhr.pausiert, zaehle, meldung, raeume, treppeFertig]);

  /* ---- Riegel ---- */
  const waehleKarte = useCallback((i: number) => {
    if (phase !== "riegel" || treppe.riegel !== "karten" || uhr.pausiert) return;
    const r = riegelKarte(treppe.tonart, karten, riegelZ, i);
    if (r.zustand === riegelZ) return;
    setRiegelZ(r.zustand);
    zaehle(r.fehler);
    if (r.richtig) {
      meldung(loesungText(treppe.tonart));
      riegelFertig();
    } else meldung(r.meldung);
  }, [phase, treppe, karten, riegelZ, uhr.pausiert, zaehle, meldung, riegelFertig]);

  const stecke = useCallback((s: Stamm) => {
    if (phase !== "riegel" || treppe.riegel !== "stecken" || uhr.pausiert) return;
    setSteckFolge((f) => (f.includes(s) || f.length >= 7 ? f : [...f, s]));
  }, [phase, treppe, uhr.pausiert]);

  const steckFertig = useCallback(() => {
    if (phase !== "riegel" || treppe.riegel !== "stecken" || uhr.pausiert || steckArt === null || steckFolge.length === 0) return;
    const r = steckVersuch(treppe.tonart, steckArt, steckFolge, steckVorher);
    zaehle(r.fehler);
    if (r.ok) {
      meldung(loesungText(treppe.tonart));
      riegelFertig();
    } else {
      meldung(r.meldung);
      setSteckVorher((v) => v + 1);
      if (r.fertig) riegelFertig();
    }
  }, [phase, treppe, steckArt, steckFolge, steckVorher, uhr.pausiert, zaehle, meldung, riegelFertig]);

  /* ---- Weiter zur nächsten Treppe ---- */
  const weiter = useCallback(() => {
    if (phase !== "zwischen") return;
    if (ti + 1 >= runde.length) { setPhase("ende"); return; }
    const naechste = runde[ti + 1];
    setTi(ti + 1);
    setBau(bauStart());
    setDet(detStart(naechste));
    fehlerTRef.current = 0;
    setFehlerT(0);
    setFlaggeJetzt(false);
    setFrisch(null);
    setMeldungen([]);
    alterRef.current = 99;
    setzeNebel(naechste.nebelFrist ? nebelNeu(naechste.nebelFrist) : null);
    setPhase("treppe");
  }, [phase, ti, runde]);

  /* ---- Tastatur: 1, 2, 3 (und 4), P und Esc zum Anhalten; Leertaste löst nichts aus ---- */
  const tasteRef = useRef<(e: KeyboardEvent) => void>(() => undefined);
  tasteRef.current = (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (phase === "ende") return;
    if (e.key === "p" || e.key === "P" || e.key === "Escape") {
      e.preventDefault();
      if (uhr.pausiert) uhr.weiter(); else uhr.anhalten();
      return;
    }
    if (e.key === " ") { e.preventDefault(); return; }
    if (uhr.pausiert) return;
    const zahl = /^[1-4]$/.test(e.key) ? Number(e.key) : 0;
    if (phase === "treppe" && treppe.modus !== "detektiv" && !bauFertig(bau) && zahl) {
      const alle = optionenFuer(treppe.toene[bau.schritt].stamm);
      const vz = alle[zahl - 1];
      if (vz !== undefined) { e.preventDefault(); waehleBau(vz); }
    } else if (phase === "treppe" && treppe.modus === "detektiv" && det.gewaehlt === null && /^[2-7]$/.test(e.key)) {
      e.preventDefault();
      tippeStufe(Number(e.key) - 1);
    } else if (phase === "treppe" && treppe.modus === "detektiv" && det.gewaehlt !== null && zahl) {
      const vz = optionenFuer(treppe.toene[det.gewaehlt].stamm)[zahl - 1];
      if (vz !== undefined) { e.preventDefault(); waehleDet(vz); }
    } else if (phase === "riegel" && treppe.riegel === "karten" && zahl) {
      e.preventDefault();
      waehleKarte(zahl - 1);
    } else if (phase === "riegel" && treppe.riegel === "stecken") {
      if (e.key === "Enter") { e.preventDefault(); steckFertig(); }
      else if (e.key === "Backspace") { e.preventDefault(); setSteckFolge((f) => f.slice(0, -1)); }
      else if ((STAEMME as readonly string[]).includes(e.key.toLowerCase())) { e.preventDefault(); stecke(e.key.toLowerCase() as Stamm); }
    }
  };
  useEffect(() => {
    const h = (e: KeyboardEvent) => tasteRef.current(e);
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  /* Leertaste auf einer fokussierten Taste löst weder beim Drücken noch beim Loslassen etwas aus */
  const leerSperre = (e: ReactKeyboardEvent) => { if (e.key === " ") e.preventDefault(); };

  /* ---- Ende ---- */
  const gemeldet = useRef(false);
  const ok = geschafft(stufe, fehler);
  const [neu, setNeu] = useState<string[]>([]);
  useEffect(() => {
    if (phase !== "ende" || gemeldet.current) return;
    gemeldet.current = true;
    if (ok) {
      const vorher = freischaltungen(benutzer, SPIEL_ID);
      if (abzeichenSetzen(benutzer, SPIEL_ID, stufe)) {
        setNeu(neueFreischaltungen(vorher, freischaltungen(benutzer, SPIEL_ID)).map((f) => f.name));
        setFreiNr((n) => n + 1);
      }
    }
    onFertig(ok);
  }, [phase, ok, benutzer, stufe, onFertig]);

  const frei = useMemo(() => freischaltungen(benutzer, SPIEL_ID), [benutzer, phase, freiNr]);
  const himmel = istFrei(frei, 3) ? 3 : istFrei(frei, 2) ? 2 : istFrei(frei, 1) ? 1 : 0;

  /* ---- Darstellung ---- */
  const detektiv = treppe.modus === "detektiv";
  const bauend = !detektiv;
  const gebaut = phase === "zwischen" || phase === "riegel" || phase === "ende" || (bauend && bauFertig(bau));
  const vzs: (Vorzeichen | null)[] = detektiv
    ? det.angezeigt.map((v) => v)
    : treppe.toene.map((t, i) => (i <= bau.schritt - 1 || gebaut ? t.vz : null));
  const status: StufenStatus[] = treppe.toene.map((_, i) => {
    if (detektiv) {
      if (det.gewaehlt === i) return "gewaehlt";
      if (treppe.falsch.includes(i) && !det.offen.includes(i)) return "gefunden";
      if (det.geprueft.includes(i)) return "geprueft";
      return "fest";
    }
    return vzs[i] !== null ? "gebaut" : hoehenSichtbar(treppe, fehlerT) ? "geist" : "leer";
  });
  const hoehenAn = hoehenSichtbar(treppe, fehlerT);
  const naechster = bauend && !bauFertig(bau) ? treppe.toene[bau.schritt] : null;
  const gesamtFehler = Math.max(0, FEHLER_GRENZE[stufe] - fehler);

  let aufforderung = "";
  if (phase === "treppe" && naechster) aufforderung = `Stufe ${bau.schritt + 1} von 8: Welches Vorzeichen hat ${naechster.stamm}?`;
  else if (phase === "treppe" && detektiv) aufforderung = det.gewaehlt !== null
    ? `Welches Vorzeichen gehört bei ${treppe.toene[det.gewaehlt].stamm} hin?`
    : `Tippe die Stufe, deren Name nicht zur Höhe passt (am Rechner Taste 2 bis 7). Noch ${det.offen.length === 1 ? "eine falsche Stufe" : `${det.offen.length} falsche Stufen`}.`;
  else if (phase === "riegel" && treppe.riegel === "karten") aufforderung = `Welche Vorzeichen hat ${treppe.tonart.name}? Tippe die richtige Karte.`;
  else if (phase === "riegel") aufforderung = `Stecke die Vorzeichen von ${treppe.tonart.name} in der richtigen Reihenfolge.`;
  else if (phase === "zwischen") aufforderung = flaggeJetzt ? "Gipfel! Fehlerfrei, die Flagge weht." : "Gipfel erreicht.";

  return (
    <div className={"treppe-feld" + (uhr.pausiert ? " angehalten" : "") + (uhr.reduziert ? " ruhig" : "") + ` himmel-${himmel}`} ref={feldRef} onKeyDown={leerSperre} onKeyUp={leerSperre}>
      <ImSpielKopf>
        <span className="treppe-zaehler" aria-label={`Treppe ${ti + 1} von ${runde.length}`}>{treppe.zaehlt ? `Treppe ${ti + (runde[0].zaehlt ? 1 : 0)} von ${runde.filter((t) => t.zaehlt).length}` : "Probetreppe"}</span>
        <span className="treppe-zaehler" aria-label={`Fehler ${fehler}, erlaubt höchstens ${FEHLER_GRENZE[stufe]}`}>Fehler {fehler} von {FEHLER_GRENZE[stufe]}</span>
        <TonSchalter an={ton} onAendern={setTon} />
        <button type="button" className="treppe-ton" onClick={() => (uhr.pausiert ? uhr.weiter() : uhr.anhalten())} aria-pressed={uhr.pausiert} title="Spiel anhalten (P oder Esc)">
          {uhr.pausiert ? <Play size={20} aria-hidden="true" /> : <Pause size={20} aria-hidden="true" />}<span>{uhr.pausiert ? "Weiter" : "Anhalten"}</span>
        </button>
      </ImSpielKopf>

      <div className="treppe-szene">
        <h2 className="treppe-titel">{treppe.tonart.name}{treppe.zaehlt ? "" : ", zum Üben"}{detektiv ? ": Finde den Fehler" : ""}</h2>
        <Stufenbild
          treppe={treppe}
          vzs={vzs}
          status={status}
          hoehenAn={hoehenAn}
          laeufer={detektiv ? null : Math.min(bau.schritt - 1 + (gebaut ? 1 : 0), 7)}
          flagge={phase !== "treppe" && flaggeJetzt}
          frisch={phase === "treppe" ? frisch : null}
          nebel={nebel ? nebelAnteil(nebel) : 0}
          nebelAktiv={!!nebel && phase === "treppe" && treppe.zaehlt}
          onTippe={detektiv && phase === "treppe" ? tippeStufe : undefined}
        />
        {!detektiv && <Tasten treppe={treppe} vzs={vzs} />}
        {uhr.pausiert && (
          <div className="treppe-halt" role="dialog" aria-label="Spiel angehalten">
            <p><b>Spiel angehalten</b></p>
            <p>{nebel ? "Der Nebel steht still. " : ""}Mit P oder Esc geht es weiter.</p>
            <button type="button" className="button primary treppe-gross" onClick={uhr.weiter}>Weiter</button>
          </div>
        )}
      </div>

      <p className={"treppe-auftrag" + (phase === "zwischen" && flaggeJetzt ? " stolz" : "")} aria-live="polite">{aufforderung}</p>

      {phase === "treppe" && naechster && (
        <div className="treppe-tasten" role="group" aria-label="Vorzeichen wählen">
          {optionenFuer(naechster.stamm).map((vz, k) => (
            <Taste key={vz} vz={vz} stamm={naechster.stamm} nr={k + 1} weg={bau.versucht.includes(vz)} onWahl={() => waehleBau(vz)} />
          ))}
        </div>
      )}

      {phase === "treppe" && detektiv && det.gewaehlt !== null && (
        <div className="treppe-tasten" role="group" aria-label="Vorzeichen wählen">
          {optionenFuer(treppe.toene[det.gewaehlt].stamm).map((vz, k) => (
            <Taste key={vz} vz={vz} stamm={treppe.toene[det.gewaehlt as number].stamm} nr={k + 1} weg={!detFreieTasten(treppe, det).includes(vz)} onWahl={() => waehleDet(vz)} />
          ))}
        </div>
      )}

      {phase === "riegel" && treppe.riegel === "karten" && (
        <div className="treppe-karten" role="group" aria-label="Karten mit Vorzeichen">
          {karten.map((k, i) => {
            const weg = riegelZ.versucht.includes(i) || riegelZ.fertig;
            return (
              <button key={i} type="button" className={"treppe-karte" + (riegelZ.versucht.includes(i) ? " weg" : "")} disabled={weg}
                aria-label={`Karte ${i + 1}: ${k.staemme.map((s) => tastenText(s, k.art === "kreuz" ? 1 : -1).lesen).join(", ")}${riegelZ.versucht.includes(i) ? ", schon falsch" : ""}`}
                onClick={(e) => { waehleKarte(i); if (e.detail > 0) e.currentTarget.blur(); }}>
                <span className="treppe-taste-nr" aria-hidden="true">{i + 1}</span>
                <span className="treppe-karte-art" aria-hidden="true">{k.art === "kreuz" ? "Kreuze" : "b"}</span>
                <KartenZeile karte={k} />
                {riegelZ.versucht.includes(i) && <X className="treppe-taste-kreuz" size={22} strokeWidth={3} aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      )}

      {phase === "riegel" && treppe.riegel === "stecken" && (
        <div className="treppe-stecken">
          <div className="treppe-art" role="radiogroup" aria-label="Kreuze oder b">
            {(["kreuz", "b"] as const).map((a) => (
              <button key={a} type="button" role="radio" aria-checked={steckArt === a} className={"treppe-knopf" + (steckArt === a ? " an" : "")} onClick={(e) => { setSteckArt(a); if (e.detail > 0) e.currentTarget.blur(); }}>
                {steckArt === a && <Check size={18} strokeWidth={3} aria-hidden="true" />} {a === "kreuz" ? "Kreuze ♯" : "b ♭"}
              </button>
            ))}
          </div>
          <div className="treppe-folge" aria-label="Gesteckte Vorzeichen" aria-live="polite">
            {steckFolge.length === 0 ? <span className="muted">{steckArt === null ? "Wähle Kreuze oder b und tippe die Buchstaben in der richtigen Reihenfolge." : "Tippe die Buchstaben in der richtigen Reihenfolge."}</span>
              : steckFolge.map((s) => { const t = tastenText(s, steckArt === "kreuz" ? 1 : steckArt === "b" ? -1 : 0); return <span key={s} className="treppe-token"><b>{t.gross}</b><i>{t.klein}</i></span>; })}
          </div>
          <div className="treppe-leiste" role="group" aria-label="Buchstaben">
            {STAEMME.map((s) => (
              <button key={s} type="button" className={"treppe-buchstabe" + (steckFolge.includes(s) ? " benutzt" : "")} disabled={steckFolge.includes(s)} onClick={(e) => { stecke(s); if (e.detail > 0) e.currentTarget.blur(); }}>{s}</button>
            ))}
          </div>
          <div className="treppe-knopfreihe">
            <button type="button" className="button treppe-knopf" disabled={steckFolge.length === 0} onClick={(e) => { setSteckFolge((f) => f.slice(0, -1)); if (e.detail > 0) e.currentTarget.blur(); }}>Zurück</button>
            <button type="button" className="button primary treppe-knopf" disabled={steckArt === null || steckFolge.length === 0} onClick={(e) => { steckFertig(); if (e.detail > 0) e.currentTarget.blur(); }}>Fertig</button>
          </div>
        </div>
      )}

      {phase === "zwischen" && (
        <div className="treppe-knopfreihe">
          <button type="button" className="button primary treppe-gross" onClick={weiter}>{ti + 1 >= runde.length ? "Zum Ergebnis" : "Nächste Treppe"}</button>
        </div>
      )}

      {phase !== "ende" && <Rueckmeldung meldungen={meldungen} leer={nebel && phase === "treppe" && treppe.zaehlt ? nebelText(nebel) : undefined} />}

      {phase === "ende" && (
        <div className="treppe-endkarte" role="status">
          <p><b>{runde.filter((t) => t.zaehlt).length} Treppen, {flaggen} davon fehlerfrei.</b></p>
          <p>Fehler: {fehler} (erlaubt höchstens {FEHLER_GRENZE[stufe]}){fehler > FEHLER_GRENZE[stufe] ? `, ${fehler - FEHLER_GRENZE[stufe]} zu viel` : `, ${gesamtFehler === 0 ? "kein Fehler mehr übrig" : `noch ${gesamtFehler} übrig`}`}.</p>
          {ok && benutzer && <p>Abzeichen für Stufe {stufe}: {himmelName(stufe)}.{neu.length > 0 ? ` Neu freigeschaltet: ${neu.join(", ")}.` : ""}</p>}
          {benutzer && (
            <div className="treppe-himmel-reihe" aria-label="Deine Himmel">
              {[1, 2, 3].map((n) => (
                <span key={n} className={`treppe-himmel-chip himmel-${n}` + (istFrei(frei, n) ? " frei" : " zu") + (neu.includes(himmelName(n)) ? " neu" : "")}>
                  {istFrei(frei, n) ? <Check size={14} strokeWidth={3} aria-hidden="true" /> : null}{himmelName(n)}{istFrei(frei, n) ? "" : " (noch zu)"}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const himmelName = (stufe: number): string => ["", "Morgenrot", "Regenbogen", "Sternenhimmel"][stufe] ?? "";

/** Kleine Vorschau für „Aufgaben verteilen“: eine Treppe aus acht Stufen */
export function TreppeVorschau() {
  const treppe = treppeBauen(TONARTEN[0], { modus: "bauen", hilfe: "immer" });
  return (
    <div className="treppe-vorschau" aria-hidden="true">
      {DUR_ABSTAENDE.map((a, i) => <span key={i} style={{ height: 14 + a * 4 }}>{treppe.toene[i].stamm}</span>)}
    </div>
  );
}
