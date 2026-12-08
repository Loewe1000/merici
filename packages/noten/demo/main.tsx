/**
 * Testseite für den Prototyp „Note setzen“, „Taste zur Note“ und den Klang- und Takttest.
 * Gedacht zum Ausprobieren auf einem echten Schul-iPad: Werte unter „Einstellungen“ verstellen, bis das
 * Setzen mit dem Finger sicher klappt, und die Messwerte notieren.
 */
import { StrictMode, useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { createRoot } from "react-dom/client";
import { Rhythmus, TaktartBild, type ZeilenEintrag } from "../src/RhythmusZeile.tsx";
import bravuraUrl from "@vexflow-fonts/bravura/bravura.woff2?url";
import "./demo.css";
import { NoteSetzen } from "../src/NoteSetzen.tsx";
import { geometrie, Notensystem, type NotenKopf } from "../src/Notensystem.tsx";
import { Klaviatur, type TastenMarke } from "../src/Klaviatur.tsx";
import { istSchwarz, midi, positionVon, tonAn, tonName, type Schluessel, type Ton, type Vorzeichen } from "../src/tonhoehe.ts";
import * as klang from "../src/klang.ts";

const schrift = document.createElement("style");
schrift.textContent = `@font-face { font-family: "Bravura"; src: url(${bravuraUrl}) format("woff2"); font-display: block; }`;
document.head.appendChild(schrift);

// ---------------------------------------------------------------- Einstellungen

interface Einstellungen {
  abstand: number;
  versatz: number;
  schluessel: Schluessel;
  vorzeichen: boolean;
  tonZiehen: boolean;
  nameZeigen: "nie" | "nachSetzen" | "immer";
  oktaveZaehlt: boolean;
  tonAn: boolean;
  /** Eingemessene Verzögerung in ms (Median der Tipp-Abweichung), null = nicht eingemessen. */
  kalibrierungTonMs: number | null;
  kalibrierungBlitzMs: number | null;
}
const STANDARD: Einstellungen = {
  abstand: 20,
  versatz: 50,
  schluessel: "violin",
  vorzeichen: false,
  tonZiehen: true,
  nameZeigen: "nie",
  oktaveZaehlt: true,
  tonAn: true,
  kalibrierungTonMs: null,
  kalibrierungBlitzMs: null,
};
const KEY = "noten-prototyp:einstellungen";
function ladeEinstellungen(): Einstellungen {
  try {
    return { ...STANDARD, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
  } catch {
    return STANDARD;
  }
}
function speichere(e: Einstellungen) {
  try {
    localStorage.setItem(KEY, JSON.stringify(e));
  } catch {
    /* ohne Speicher gilt die Wahl nur für diese Sitzung */
  }
}

/** Eingabebereich und Zielbereich je Schlüssel (Positionen, 0 = unterste Linie). */
const BEREICH: Record<Schluessel, { min: number; max: number; zielMin: number; zielMax: number; tasteVon: number; tasteBis: number }> = {
  violin: { min: -5, max: 13, zielMin: -2, zielMax: 10, tasteVon: 60, tasteBis: 83 },
  bass: { min: -5, max: 13, zielMin: -2, zielMax: 10, tasteVon: 36, tasteBis: 62 },
};

function useFensterbreite() {
  const [b, setB] = useState(window.innerWidth);
  useEffect(() => {
    const r = () => setB(window.innerWidth);
    window.addEventListener("resize", r);
    window.addEventListener("orientationchange", r);
    return () => {
      window.removeEventListener("resize", r);
      window.removeEventListener("orientationchange", r);
    };
  }, []);
  return b;
}

/** „Nächste Note“ kurz sperren, damit ein schnelles Doppeltippen die Rückmeldung nicht überspringt. */
function useKurzGesperrt(aktiv: boolean, ms = 700) {
  const [gesperrt, setGesperrt] = useState(false);
  useEffect(() => {
    if (!aktiv) return;
    setGesperrt(true);
    const t = setTimeout(() => setGesperrt(false), ms);
    return () => clearTimeout(t);
  }, [aktiv, ms]);
  return gesperrt;
}

const zufall = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1));
const stufenWort = (n: number) => (n === 1 ? "eine Stufe" : `${n} Stufen`);

function neuesZiel(e: Einstellungen, alt?: Ton | null): Ton {
  const b = BEREICH[e.schluessel];
  for (let i = 0; i < 20; i++) {
    const pos = zufall(b.zielMin, b.zielMax);
    let vz: Vorzeichen = 0;
    if (e.vorzeichen && Math.random() < 0.4) vz = Math.random() < 0.5 ? 1 : -1;
    const t = tonAn(pos, e.schluessel, vz);
    // keine eis, his, ces, fes in Klasse 5 bis 7
    if (vz === 1 && (t.stamm === "e" || t.stamm === "h")) continue;
    if (vz === -1 && (t.stamm === "c" || t.stamm === "f")) continue;
    if (alt && tonName(alt) === tonName(t)) continue;
    return t;
  }
  return tonAn(2, e.schluessel);
}

/** Rückmeldung zu einer falsch gesetzten Note: Enharmonik, Oktaven und Stufen getrennt. */
function rueckmeldungSetzen(wert: Ton, ziel: Ton, s: Schluessel): string {
  const gesucht = `Gesucht war ${tonName(ziel)}`;
  if (midi(wert) === midi(ziel)) return `${tonName(wert)} klingt genauso wie ${tonName(ziel)}, wird aber anders geschrieben. ${gesucht}.`;
  const d = positionVon(ziel, s) - positionVon(wert, s);
  if (d === 0) return `Die Stufe stimmt. ${gesucht}, achte auf das Vorzeichen.`;
  const richtung = d > 0 ? "höher" : "tiefer";
  const oktaven = Math.floor(Math.abs(d) / 7);
  const rest = Math.abs(d) % 7;
  if (rest === 0 && wert.vz === ziel.vz) return `Der Name stimmt, aber die Oktave nicht. ${tonName(ziel)} liegt ${oktaven === 1 ? "eine Oktave" : `${oktaven} Oktaven`} ${richtung}.`;
  const weg = oktaven === 0 ? stufenWort(rest) : rest === 0 ? (oktaven === 1 ? "eine Oktave" : `${oktaven} Oktaven`) : `${oktaven === 1 ? "eine Oktave" : `${oktaven} Oktaven`} und ${stufenWort(rest)}`;
  const vzHinweis = rest === 0 ? ", und achte auf das Vorzeichen" : "";
  return `Du hast ${tonName(wert)} gesetzt. ${gesucht}, ${weg} ${richtung}${vzHinweis}.`;
}

function klingt(e: Einstellungen, m: number, art: "kurz" | "lang" = "lang") {
  if (!e.tonAn) return;
  if (art === "kurz") klang.tick(m);
  else klang.spieleTon(m);
}

// ---------------------------------------------------------------- Aufgabe „Note setzen“

function AufgabeNoteSetzen({ e, onZeiger }: { e: Einstellungen; onZeiger: (z: { typ: string; druck: number }) => void }) {
  const [ziel, setZiel] = useState<Ton>(() => neuesZiel(e));
  const [wert, setWert] = useState<Ton | null>(null);
  const [geprueft, setGeprueft] = useState<null | { richtig: boolean; text: string; noten: NotenKopf[] }>(null);
  const [stand, setStand] = useState({ richtig: 0, gesamt: 0 });
  const b = BEREICH[e.schluessel];
  const fenster = useFensterbreite();
  const gesperrt = useKurzGesperrt(!!geprueft);

  useEffect(() => {
    setZiel(neuesZiel(e));
    setWert(null);
    setGeprueft(null);
  }, [e.schluessel, e.vorzeichen]);

  const pruefen = () => {
    if (!wert) return;
    const richtig = tonName(wert) === tonName(ziel);
    let text: string;
    const noten: NotenKopf[] = [];
    if (richtig) {
      text = `Richtig, das ist ${tonName(ziel)}.`;
      noten.push({ ton: wert, art: "richtig" });
      klingt(e, midi(wert));
    } else {
      text = rueckmeldungSetzen(wert, ziel, e.schluessel);
      noten.push({ ton: wert, art: "falsch", beschriftung: tonName(wert) });
      noten.push({ ton: ziel, art: "loesung", dx: 3.2, beschriftung: tonName(ziel) });
      // erst die eigene Note, dann die gesuchte
      if (e.tonAn) {
        klang.spieleTon(midi(wert), { dauer: 0.7 });
        klang.spieleTon(midi(ziel), { nach: 0.8 });
      }
    }
    setGeprueft({ richtig, text, noten });
    setStand((s) => ({ richtig: s.richtig + (richtig ? 1 : 0), gesamt: s.gesamt + 1 }));
  };

  const weiter = () => {
    setZiel(neuesZiel(e, ziel));
    setWert(null);
    setGeprueft(null);
  };

  return (
    <section className="karte">
      <div className="kopfzeile">
        <h2>
          Setze die Note <span className="ziel">{tonName(ziel)}</span>.
        </h2>
        <span className="stand">
          {stand.richtig} von {stand.gesamt} richtig
        </span>
      </div>
      <p className="hinweis">Tippe ins Notensystem, halte und schiebe. Die Note sitzt, wenn du loslässt.</p>
      <NoteSetzen
        schluessel={e.schluessel}
        abstand={e.abstand}
        versatz={e.versatz}
        minPos={b.min}
        maxPos={b.max}
        wert={wert}
        onWert={(t) => {
          setWert(t);
        }}
        rueckmeldung={geprueft?.noten ?? null}
        deaktiviert={!!geprueft}
        vorzeichenKnoepfe={e.vorzeichen}
        nameZeigen={e.nameZeigen}
        onTon={(t, art) => {
          if (art === "kurz" && !e.tonZiehen) return;
          klingt(e, midi(t), art);
        }}
        onZeiger={onZeiger}
        breiteInAbstaenden={Math.min(22, Math.max(13, Math.floor((Math.min(fenster, 1100) - 80) / e.abstand)))}
      />
      {geprueft && (
        <p className={"meldung " + (geprueft.richtig ? "ist-richtig" : "ist-falsch")} role="status">
          <strong>{geprueft.richtig ? "✓ " : "✗ "}</strong>
          {geprueft.text}
        </p>
      )}
      <div className="aktionen">
        {geprueft ? (
          <button type="button" className="haupt" onClick={weiter} disabled={gesperrt}>
            Nächste Note
          </button>
        ) : (
          <button type="button" className="haupt" onClick={pruefen} disabled={!wert}>
            Prüfen
          </button>
        )}
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- Aufgabe „Taste zur Note“

function AufgabeTaste({ e }: { e: Einstellungen }) {
  const b = BEREICH[e.schluessel];
  const [ziel, setZiel] = useState<Ton>(() => neuesZiel(e));
  const [marken, setMarken] = useState<Record<number, TastenMarke>>({});
  const [meldung, setMeldung] = useState<null | { richtig: boolean; text: string }>(null);
  const [stand, setStand] = useState({ richtig: 0, gesamt: 0 });
  const breiteFenster = useFensterbreite();
  const gesperrt = useKurzGesperrt(!!meldung);
  useEffect(() => {
    setZiel(neuesZiel(e));
    setMarken({});
    setMeldung(null);
  }, [e.schluessel, e.vorzeichen]);

  let weisseAnzahl = 0;
  for (let m = b.tasteVon; m <= b.tasteBis; m++) if (!istSchwarz(m)) weisseAnzahl++;
  const weissBreite = Math.max(36, Math.min(64, Math.floor((Math.min(breiteFenster, 1100) - 56) / weisseAnzahl)));
  const g = geometrie({ abstand: 22, schluessel: e.schluessel, minPos: -4, maxPos: 12, breiteInAbstaenden: 10 });

  const taste = (m: number) => {
    klingt(e, m);
    if (meldung) return;
    const soll = midi(ziel);
    const richtig = e.oktaveZaehlt ? m === soll : (m - soll) % 12 === 0;
    if (richtig) {
      setMarken({ [m]: "richtig" });
      setMeldung({ richtig: true, text: `Richtig, das ist ${tonName(ziel)}.` });
    } else {
      setMarken({ [m]: "falsch", [soll]: "richtig" });
      const oktavFehler = (m - soll) % 12 === 0;
      setMeldung({
        richtig: false,
        text: oktavFehler ? `Die Taste heißt richtig, liegt aber in der falschen Oktave. ${tonName(ziel)} ist mit ✓ markiert.` : `Das war nicht ${tonName(ziel)}. Die richtige Taste ist mit ✓ markiert.`,
      });
    }
    setStand((s) => ({ richtig: s.richtig + (richtig ? 1 : 0), gesamt: s.gesamt + 1 }));
  };

  const weiter = () => {
    setZiel(neuesZiel(e, ziel));
    setMarken({});
    setMeldung(null);
  };

  return (
    <section className="karte">
      <div className="kopfzeile">
        <h2>Tippe die Taste zu dieser Note.</h2>
        <span className="stand">
          {stand.richtig} von {stand.gesamt} richtig
        </span>
      </div>
      <div className="mitte">
        <Notensystem g={g} schluessel={e.schluessel} noten={[{ ton: ziel }]} beschreibung="eine Note im Notensystem" />
      </div>
      <div className="mitte klaviatur-rahmen">
        <Klaviatur von={b.tasteVon} bis={b.tasteBis} weissBreite={weissBreite} marken={marken} beschriften={!!meldung} onTaste={taste} />
      </div>
      {meldung && (
        <p className={"meldung " + (meldung.richtig ? "ist-richtig" : "ist-falsch")} role="status">
          <strong>{meldung.richtig ? "✓ " : "✗ "}</strong>
          {meldung.text}
        </p>
      )}
      <div className="aktionen">
        <button type="button" className="haupt" onClick={weiter} disabled={!meldung || gesperrt}>
          Nächste Note
        </button>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- Klang- und Takttest

type Modus = "test" | "messTon" | "messBlitz";
interface Lauf {
  start: number;
  dt: number;
  vorzaehler: number;
  schlaege: number;
  modus: Modus;
  mitTon: boolean;
}

const median = (w: number[]) => {
  const s = [...w].sort((x, y) => x - y);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
};

/**
 * Jedes Gerät verzögert: der Ton kommt später aus dem Lautsprecher, als die Audio-Uhr meint, und eine Berührung
 * wird etwas später erkannt. Beides lässt sich ohne Mikrofon nicht getrennt messen. Deshalb wird eingemessen:
 * Das Kind tippt zu Klicks mit, der Median der Abweichung wird der Ausgleich für dieses Gerät. Einmessen nur mit
 * Blitz misst Bildschirm und Berührung allein; die Differenz beider Werte schätzt die Tonverzögerung, um die
 * der Blitz im Modus mit Ton dann verschoben wird, damit Blitz und Klick zusammenfallen.
 */
function TaktTest({ e, setE }: { e: Einstellungen; setE: (e: Einstellungen) => void }) {
  const [info, setInfo] = useState(klang.info());
  const [lauf, setLauf] = useState<Lauf | null>(null);
  const [wartet, setWartet] = useState(false);
  const metro = useRef<{ stopp: () => void } | null>(null);
  const [tipps, setTipps] = useState<number[]>([]);
  const tippsRef = useRef<number[]>([]);
  const [blitz, setBlitz] = useState(false);
  const [mitTon, setMitTon] = useState(true);
  const [schlagNr, setSchlagNr] = useState(-1);
  const [meldung, setMeldung] = useState<string | null>(null);
  const laufRef = useRef(lauf);
  laufRef.current = lauf;
  const eRef = useRef(e);
  eRef.current = e;

  const tonVerzugMs = e.kalibrierungTonMs !== null && e.kalibrierungBlitzMs !== null ? Math.max(0, e.kalibrierungTonMs - e.kalibrierungBlitzMs) : 0;

  const anhalten = () => {
    metro.current?.stopp();
    metro.current = null;
    setLauf(null);
    setWartet(false);
    setBlitz(false);
  };

  useEffect(() => {
    const t = setInterval(() => setInfo(klang.info()), 1000);
    // beim Wechsel in den Hintergrund oder beim Verlassen der Seite das Metronom anhalten
    const sicht = () => {
      if (document.visibilityState === "hidden") anhalten();
    };
    document.addEventListener("visibilitychange", sicht);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", sicht);
      metro.current?.stopp();
    };
  }, []);

  const fertig = (l: Lauf) => {
    if (l.modus === "test") return;
    const roh = tippsRef.current;
    if (roh.length < 8) {
      setMeldung(`Nur ${roh.length} Tipps erkannt. Bitte noch einmal einmessen und bei jedem Schlag tippen.`);
      return;
    }
    const wert = median(roh);
    const ee = eRef.current;
    if (l.modus === "messTon") setE({ ...ee, kalibrierungTonMs: wert });
    else setE({ ...ee, kalibrierungBlitzMs: wert });
    setMeldung(`Eingemessen: ${wert} ms ${l.modus === "messTon" ? "mit Ton" : "mit Blitz"}. Dieser Wert wird ab jetzt herausgerechnet.`);
  };

  // Blitz: zeigt den Schlag in dem Moment, in dem er zu hören ist (mit Ton um die geschätzte Tonverzögerung später)
  useEffect(() => {
    if (!lauf) return;
    let raf = 0;
    const verzug = lauf.mitTon ? tonVerzugMs / 1000 : 0;
    const schleife = () => {
      const l = laufRef.current;
      if (!l) return;
      const jetzt = klang.aufAudioUhr(performance.now());
      if (jetzt === null) {
        // Uhr steht (Unterbrechung, Sperre): Lauf beenden statt ewig zu warten
        anhalten();
        return;
      }
      const x = (jetzt - verzug - l.start) / l.dt;
      const i = Math.floor(x);
      setBlitz(i >= 0 && i < l.vorzaehler + l.schlaege && x - i < 0.18);
      setSchlagNr(i);
      raf = requestAnimationFrame(schleife);
    };
    raf = requestAnimationFrame(schleife);
    // Ende über einen Zeitgeber erkennen, nicht über requestAnimationFrame (das ruht, wenn die Seite verdeckt ist)
    const ende = setInterval(() => {
      const l = laufRef.current;
      const jetzt = klang.aufAudioUhr(performance.now());
      if (!l || jetzt === null) return;
      if (jetzt >= l.start + (l.vorzaehler + l.schlaege + 0.6) * l.dt) {
        clearInterval(ende);
        metro.current = null;
        setLauf(null);
        setBlitz(false);
        fertig(l);
      }
    }, 50);
    return () => {
      cancelAnimationFrame(raf);
      clearInterval(ende);
    };
  }, [lauf]);

  const starten = (modus: Modus) => {
    anhalten();
    tippsRef.current = [];
    setTipps([]);
    setMeldung(null);
    setWartet(true);
    const ton = modus === "messTon" ? true : modus === "messBlitz" ? false : mitTon;
    const schlaege = modus === "test" ? 16 : 12;
    metro.current = klang.metronom({
      bpm: 80,
      schlaege: 4 + schlaege,
      proTakt: 4,
      ton,
      onStart: (m) => {
        setWartet(false);
        setLauf({ start: m.start, dt: m.dt, vorzaehler: 4, schlaege, modus, mitTon: ton });
      },
    });
  };

  const tippen = (ev: PointerEvent<HTMLDivElement>) => {
    ev.preventDefault();
    const l = laufRef.current;
    if (!l) return;
    const t = klang.aufAudioUhr(ev.timeStamp);
    if (t === null) return;
    const k = Math.round((t - l.start) / l.dt);
    if (k < l.vorzaehler || k >= l.vorzaehler + l.schlaege) return;
    const roh = Math.round((t - (l.start + k * l.dt)) * 1000);
    tippsRef.current = [...tippsRef.current, roh];
    setTipps(tippsRef.current);
  };

  const ausgleich = lauf?.modus === "test" || !lauf ? ((lauf?.mitTon ?? mitTon) ? e.kalibrierungTonMs : e.kalibrierungBlitzMs) ?? 0 : 0;
  const zeigeTest = !lauf || lauf.modus === "test";
  const werte = zeigeTest ? tipps.map((r) => r - ausgleich) : [];
  const mittel = werte.length ? Math.round(werte.reduce((a, b) => a + b, 0) / werte.length) : null;
  const streuung = werte.length > 1 && mittel !== null ? Math.round(Math.sqrt(werte.reduce((a, b) => a + (b - mittel) ** 2, 0) / (werte.length - 1))) : null;
  const imTakt = werte.filter((w) => Math.abs(w) <= 120).length;
  const flaecheText = wartet
    ? "Ton startet …"
    : lauf
      ? schlagNr < 4
        ? `Vorzählen: ${Math.max(1, schlagNr + 1)}`
        : lauf.modus === "test"
          ? "Mittippen!"
          : `Einmessen: ${Math.min(lauf.schlaege, Math.max(0, schlagNr - 3))} von ${lauf.schlaege}`
      : "Hier tippen";
  const ms = (v: number | null) => (v === null ? "noch nicht eingemessen" : `${v} ms`);

  return (
    <>
      <section className="karte">
        <h2>Ton</h2>
        <p className="hinweis">Zuerst einmal „Ton starten“ tippen, sonst bleibt Safari stumm. Danach mit Stummschalter an und aus probieren.</p>
        <div className="aktionen links">
          <button type="button" onClick={() => { klang.entsperren(); setInfo(klang.info()); }}>
            Ton starten
          </button>
          <button type="button" onClick={() => klang.spieleTon(69)}>
            a′ spielen
          </button>
          <button
            type="button"
            onClick={() => {
              [60, 62, 64, 65, 67, 69, 71, 72].forEach((m, i) => klang.spieleTon(m, { nach: 0.05 + i * 0.32, dauer: 0.5 }));
            }}
          >
            C-Dur-Tonleiter
          </button>
        </div>
        <label className="zeile">
          Audio-Sitzung
          <select
            value={info.sitzung ?? ""}
            disabled={!klang.sitzungVerfuegbar()}
            onChange={(ev) => {
              klang.setzeSitzung(ev.target.value as "playback");
              setInfo(klang.info());
            }}
          >
            {!klang.sitzungVerfuegbar() && <option value="">nicht verfügbar</option>}
            <option value="auto">automatisch (auto)</option>
            <option value="playback">Wiedergabe (playback): klingt auch bei Stummschalter</option>
            <option value="ambient">Umgebung (ambient): folgt dem Stummschalter</option>
          </select>
        </label>
        <table className="werte">
          <tbody>
            <tr><th>Zustand</th><td>{info.zustand}</td></tr>
            <tr><th>Abtastrate</th><td>{info.abtastrate ? `${info.abtastrate} Hz` : "?"}</td></tr>
            <tr><th>Grundlatenz (baseLatency)</th><td>{info.baseLatencyMs ?? "?"} ms</td></tr>
            <tr><th>Ausgabelatenz (outputLatency)</th><td>{info.outputLatencyMs ?? "?"} ms</td></tr>
            <tr><th>Audio-Sitzung</th><td>{info.sitzung ?? "nicht verfügbar"}</td></tr>
            <tr><th>Zeitmessung über</th><td>{info.zeitpfad}</td></tr>
          </tbody>
        </table>
      </section>

      <section className="karte">
        <h2>Gerät einmessen</h2>
        <p className="hinweis">
          Jedes iPad verzögert ein wenig: Der Ton kommt etwas später aus dem Lautsprecher, und auch das Tippen wird etwas später erkannt. Tippe einmal zu
          zwölf Klicks mit. Die Seite merkt sich die Verzögerung für dieses Gerät und rechnet sie heraus. Mit Bluetooth-Kopfhörern neu einmessen.
        </p>
        <div className="aktionen links">
          <button type="button" className="haupt" onClick={() => starten("messTon")} disabled={!!lauf || wartet}>
            Einmessen mit Ton
          </button>
          <button type="button" onClick={() => starten("messBlitz")} disabled={!!lauf || wartet}>
            Einmessen nur mit Blitz
          </button>
        </div>
        <table className="werte">
          <tbody>
            <tr><th>Verzögerung mit Ton</th><td>{ms(e.kalibrierungTonMs)}</td></tr>
            <tr><th>Verzögerung nur Blitz (Bildschirm und Berührung)</th><td>{ms(e.kalibrierungBlitzMs)}</td></tr>
            <tr><th>Geschätzte Tonverzögerung (Differenz)</th><td>{e.kalibrierungTonMs !== null && e.kalibrierungBlitzMs !== null ? `${e.kalibrierungTonMs - e.kalibrierungBlitzMs} ms` : "erst nach beiden Messungen"}</td></tr>
          </tbody>
        </table>
        <div className="aktionen links">
          <button type="button" disabled={e.kalibrierungTonMs === null && e.kalibrierungBlitzMs === null} onClick={() => setE({ ...e, kalibrierungTonMs: null, kalibrierungBlitzMs: null })}>
            Einmessung löschen
          </button>
        </div>
      </section>

      <section className="karte">
        <h2>Im Takt tippen</h2>
        <p className="hinweis">Vier Schläge vorzählen, dann sechzehn Mal auf der großen Fläche mittippen. Die eingemessene Verzögerung wird abgezogen.</p>
        <div className="aktionen links">
          {lauf || wartet ? (
            <button type="button" className="haupt" onClick={anhalten}>
              Abbrechen
            </button>
          ) : (
            <button type="button" className="haupt" onClick={() => starten("test")}>
              Start (80 Schläge pro Minute)
            </button>
          )}
          <label className="schalter">
            <input type="checkbox" checked={mitTon} onChange={(ev) => setMitTon(ev.target.checked)} disabled={!!lauf} /> Klick hörbar (aus: nur Blitz)
          </label>
        </div>
        <div className={"tippflaeche" + (blitz ? " blitzt" : "")} onPointerDown={tippen} role="button" aria-label="Tippfläche">
          {flaecheText}
        </div>
        {meldung && (
          <p className="meldung ist-richtig" role="status">
            {meldung}
          </p>
        )}
        {werte.length > 0 && (
          <>
            <div className="punkte" aria-hidden>
              <span className="mitte-strich" />
              {werte.map((w, i) => (
                <span key={i} className="punkt" style={{ left: `calc(50% + ${Math.max(-200, Math.min(200, w)) / 4}%)` }} />
              ))}
              <span className="skala links">200 ms zu früh</span>
              <span className="skala rechts">200 ms zu spät</span>
            </div>
            <table className="werte">
              <tbody>
                <tr><th>Tipps</th><td>{werte.length}</td></tr>
                <tr><th>Mittlere Abweichung</th><td>{mittel} ms {mittel !== null && (mittel > 0 ? "(zu spät)" : mittel < 0 ? "(zu früh)" : "")}</td></tr>
                <tr><th>Streuung</th><td>{streuung ?? "?"} ms</td></tr>
                <tr><th>Im Fenster ±120 ms</th><td>{imTakt} von {werte.length}</td></tr>
                <tr><th>Abgezogen</th><td>{ausgleich} ms{ausgleich === 0 ? " (nicht eingemessen)" : ""}</td></tr>
              </tbody>
            </table>
          </>
        )}
      </section>
    </>
  );
}

// ---------------------------------------------------------------- Einstellungen

function EinstellungenSeite({ e, setE, zeiger }: { e: Einstellungen; setE: (e: Einstellungen) => void; zeiger: { typ: string; druck: number } | null }) {
  const vorschau = useMemo(() => geometrie({ abstand: e.abstand, schluessel: e.schluessel, minPos: -2, maxPos: 10, breiteInAbstaenden: 8 }), [e.abstand, e.schluessel]);
  const schalter = (k: keyof Einstellungen, text: string) => (
    <label className="schalter">
      <input type="checkbox" checked={e[k] as boolean} onChange={(ev) => setE({ ...e, [k]: ev.target.checked })} /> {text}
    </label>
  );
  return (
    <section className="karte">
      <h2>Einstellungen</h2>
      <label className="zeile">
        Linienabstand: {e.abstand} px ({Math.round(e.abstand * 2 * 10) / 10} px je Linie und Zwischenraum)
        <input type="range" min={12} max={32} value={e.abstand} onChange={(ev) => setE({ ...e, abstand: Number(ev.target.value) })} />
      </label>
      <label className="zeile">
        Versatz über dem Finger: {e.versatz} px
        <input type="range" min={0} max={100} step={5} value={e.versatz} onChange={(ev) => setE({ ...e, versatz: Number(ev.target.value) })} />
      </label>
      <div className="zeile">
        Schlüssel
        <div className="aktionen links">
          {(["violin", "bass"] as const).map((s) => (
            <button key={s} type="button" aria-pressed={e.schluessel === s} className={e.schluessel === s ? "gewaehlt" : ""} onClick={() => setE({ ...e, schluessel: s })}>
              {s === "violin" ? "Violinschlüssel" : "Bassschlüssel"}
            </button>
          ))}
        </div>
      </div>
      {schalter("vorzeichen", "Vorzeichen in Aufgaben (♯ und ♭)")}
      {schalter("tonAn", "Ton an")}
      {schalter("tonZiehen", "Kurzer Ton bei jeder Stufe beim Ziehen")}
      <div className="zeile">
        Notenname über dem System bei „Note setzen“
        <div className="aktionen links">
          {(
            [
              ["nie", "nie (verrät sonst die Lösung)"],
              ["nachSetzen", "nach dem Setzen"],
              ["immer", "schon beim Ziehen"],
            ] as const
          ).map(([wert, text]) => (
            <button key={wert} type="button" aria-pressed={e.nameZeigen === wert} className={e.nameZeigen === wert ? "gewaehlt" : ""} onClick={() => setE({ ...e, nameZeigen: wert })}>
              {text}
            </button>
          ))}
        </div>
      </div>
      {schalter("oktaveZaehlt", "Taste zur Note: Oktave muss stimmen")}
      <div className="mitte">
        <Notensystem g={vorschau} schluessel={e.schluessel} noten={[{ ton: tonAn(4, e.schluessel) }]} beschreibung="Vorschau" />
      </div>
      <table className="werte">
        <tbody>
          <tr><th>Letzter Zeiger</th><td>{zeiger ? `${zeiger.typ}, Druck ${zeiger.druck.toFixed(2)}` : "noch keiner"}</td></tr>
          <tr><th>Fenster</th><td>{window.innerWidth} × {window.innerHeight} px, Pixeldichte {window.devicePixelRatio}</td></tr>
          <tr><th>Browser</th><td className="klein">{navigator.userAgent}</td></tr>
        </tbody>
      </table>
      <div className="aktionen links">
        <button type="button" onClick={() => setE({ ...STANDARD, kalibrierungTonMs: e.kalibrierungTonMs, kalibrierungBlitzMs: e.kalibrierungBlitzMs })}>
          Standardwerte
        </button>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- Rhythmus (Anzeige)

function RhythmusSeite() {
  const v = (wert: 1 | 2 | 4 | 8 | 16, mehr: { punkt?: boolean; pause?: boolean } = {}) => ({ wert, ...mehr });
  const beispiele: { titel: string; takt?: { z: number; n: 1 | 2 | 4 | 8 | 16 }; elemente: ZeilenEintrag[] }[] = [
    { titel: "Notenwerte", elemente: [v(1), v(2), v(4), v(8), v(16)] },
    { titel: "Pausen", elemente: [v(1, { pause: true }), v(2, { pause: true }), v(4, { pause: true }), v(8, { pause: true }), v(16, { pause: true })] },
    { titel: "4/4 mit Achteln", takt: { z: 4, n: 4 }, elemente: [v(4), v(8), v(8), v(2), v(8), v(8), v(8), v(8), v(4), v(4, { pause: true })] },
    { titel: "3/4 punktiert", takt: { z: 3, n: 4 }, elemente: [v(2, { punkt: true }), v(4, { punkt: true }), v(8), v(4)] },
    { titel: "2/4 Sechzehntel", takt: { z: 2, n: 4 }, elemente: [v(16), v(16), v(16), v(16), v(8), v(8), v(4), v(8, { pause: true }), v(8)] },
    { titel: "Lücke", takt: { z: 4, n: 4 }, elemente: [v(4), v(4), { luecke: true, dauer: 8 }] },
  ];
  return (
    <section>
      {beispiele.map((b) => (
        <div key={b.titel} style={{ margin: "16px 0" }}>
          <p>{b.titel}</p>
          <Rhythmus elemente={b.elemente} takt={b.takt} abstand={12} />
        </div>
      ))}
      <TaktartBild takt={{ z: 3, n: 4 }} />
    </section>
  );
}

// ---------------------------------------------------------------- Rahmen

const SEITEN = [
  { id: "setzen", titel: "Note setzen" },
  { id: "taste", titel: "Taste zur Note" },
  { id: "takt", titel: "Ton und Takt" },
  { id: "rhythmus", titel: "Rhythmus" },
  { id: "einst", titel: "Einstellungen" },
] as const;
type SeitenId = (typeof SEITEN)[number]["id"];

function App() {
  const [e, setEState] = useState(ladeEinstellungen);
  const [seite, setSeite] = useState<SeitenId>("setzen");
  const [zeiger, setZeiger] = useState<{ typ: string; druck: number } | null>(null);
  const [schriftDa, setSchriftDa] = useState(false);
  const setE = (n: Einstellungen) => {
    setEState(n);
    speichere(n);
  };
  useEffect(() => {
    document.fonts.load('20px "Bravura"').then(() => setSchriftDa(true), () => setSchriftDa(true));
  }, []);
  // Safari: AudioContext erst bei der ersten Berührung irgendwo starten
  // pointerdown zählt in WebKit nicht sicher als Geste für Ton, deshalb auch pointerup, touchend und click;
  // die Hörer bleiben, bis der Kontext wirklich läuft (auch nach einer Unterbrechung)
  useEffect(() => {
    if (!e.tonAn) return;
    const arten = ["pointerup", "touchend", "click"] as const;
    const an = () => {
      klang.entsperren();
    };
    arten.forEach((a) => window.addEventListener(a, an, { passive: true }));
    return () => arten.forEach((a) => window.removeEventListener(a, an));
  }, [e.tonAn]);

  return (
    <div className="rahmen">
      <header>
        <h1>Noten-Prototyp</h1>
        <nav>
          {SEITEN.map((s) => (
            <button key={s.id} type="button" className={seite === s.id ? "gewaehlt" : ""} aria-pressed={seite === s.id} onClick={() => setSeite(s.id)}>
              {s.titel}
            </button>
          ))}
        </nav>
      </header>
      <main>
        {!schriftDa ? (
          <p>Notenschrift wird geladen …</p>
        ) : seite === "setzen" ? (
          <AufgabeNoteSetzen e={e} onZeiger={setZeiger} />
        ) : seite === "taste" ? (
          <AufgabeTaste e={e} />
        ) : seite === "takt" ? (
          <TaktTest e={e} setE={setE} />
        ) : seite === "rhythmus" ? (
          <RhythmusSeite />
        ) : (
          <EinstellungenSeite e={e} setE={setE} zeiger={zeiger} />
        )}
      </main>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
