// Erklär-Level eines Kurses: eine ruhige Lese-Seite (Text, Abbildungen und kleine Widgets, Formeln, Merkkästen) mit kurzer Abschlussfrage.
// Kein Simulator, kein three.js: Die Seite lädt schnell und liest sich auf dem iPad hoch und quer. Der Fortschritt geht wie bei jedem Level
// über fortschritt.ts (versuche, geschafft, verstanden, antwort der ersten Frage).
import { Suspense, useMemo, useRef, useState, type ReactNode } from "react";
import { ArrowRight, BookOpen, Check, ChevronLeft, X } from "lucide-react";
import { useKursMelden, type MeldendePerson } from "@schule/kern/src/ui/useKursMelden";
import { MathView } from "@schule/luecken/src/ui/content/MathView";
import { RichText } from "../../ui/content/richText";
import { hatErklaerBild } from "../erklaer/bildIds";
import { ERKLAER_BILDER } from "../erklaer/register";
import type { ErklaerBlock, ErklaerLevel, KursKapitel } from "../kern/kurs";
import type { KursEintrag } from "../kurse";
import { aktualisiere, folgeLevel, type LevelStand } from "./fortschritt";
import { fortschrittSpeicher } from "./speicher";
import { Auswahl } from "./Auswahl";
import { Kapitelschluss } from "./Kapitelschluss";
import { erklaerAusEntwurf, erklaerEntwurf } from "./entwurf";
import { leseEntwurf } from "./serverSpeicher";
import { useEntwurf } from "./useEntwurf";
import "./kursui.css";
import "./erklaer.css";

/** Text mit Zeilenumbrüchen: Zeilen „1. …“ bilden eine nummerierte Liste (Schritte im Kasten), alle anderen Zeilen je einen Absatz */
function Absaetze({ text }: { text: string }) {
  const zeilen = text.split("\n").map((z) => z.trim()).filter(Boolean);
  const teile: ReactNode[] = [];
  let liste: string[] = [];
  const leeren = () => {
    if (liste.length) teile.push(<ol key={`l${teile.length}`}>{liste.map((z, i) => <li key={i}><RichText text={z} /></li>)}</ol>);
    liste = [];
  };
  for (const z of zeilen) {
    const m = /^\d+\.\s+(.*)$/.exec(z);
    if (m) liste.push(m[1]!);
    else { leeren(); teile.push(<p key={`p${teile.length}`}><RichText text={z} /></p>); }
  }
  leeren();
  return <>{teile}</>;
}

export function Block({ b }: { b: ErklaerBlock }) {
  switch (b.typ) {
    case "text":
      return <div className="erkl-text"><Absaetze text={b.text} /></div>;
    case "bild": {
      const Bild = hatErklaerBild(b.bild) ? ERKLAER_BILDER[b.bild] : null;
      return (
        <figure className="erkl-bild">
          {Bild
            ? <Suspense fallback={<p className="erkl-laedt" role="status">Die Abbildung wird geladen …</p>}><Bild /></Suspense>
            : <p className="erkl-laedt">Abbildung „{b.bild}“ fehlt.</p>}
          {b.unterschrift && <figcaption><RichText text={b.unterschrift} /></figcaption>}
        </figure>
      );
    }
    case "formel":
      return (
        <div className="erkl-formel">
          <div className="erkl-formel-tex"><MathView tex={b.tex} label={b.tex} /></div>
          {b.text && <p><RichText text={b.text} /></p>}
        </div>
      );
    case "merke":
      return (
        <aside className="erkl-merke" aria-label="Merke">
          <p className="erkl-merke-kopf">Merke</p>
          <Absaetze text={b.text} />
        </aside>
      );
  }
}

export function ErklaerAnsicht({ kurs, kapitel, level, nummer: nr, vorschau = false, person }: { person: MeldendePerson; kurs: KursEintrag; kapitel: KursKapitel; level: ErklaerLevel; /** Nummer im ganzen Kurs (über alle Kapitel gezählt) */ nummer?: number; /** Lehrkraft sieht die Seite als Vorschau */ vorschau?: boolean }) {
  const speicher = fortschrittSpeicher();
  const { oeffne: melde, dialog } = useKursMelden(person);
  const [alt] = useState<LevelStand | null>(() => speicher.lesen(kurs.id)[level.id] ?? null);
  const [wahl, setWahl] = useState<(number | null)[]>(() => erklaerAusEntwurf(level, leseEntwurf(level.id)) ?? level.fragen.map(() => null));
  /** Auswahl beim letzten Prüfen: nur sie wird als richtig oder falsch markiert, bis das Kind etwas ändert */
  const [geprueft, setGeprueft] = useState<(number | null)[] | null>(null);
  const [meldung, setMeldung] = useState<"leer" | "nein" | null>(null);
  const [geschafft, setGeschafft] = useState(false);
  useEntwurf(level.id, () => (geschafft ? null : erklaerEntwurf(wahl)));
  const folge = useMemo(() => folgeLevel(kurs.kapitel, level.id), [kurs, level.id]);
  const nummer = nr ?? kurs.kapitel.flatMap((k) => k.level).findIndex((l) => l.id === level.id) + 1;
  const fertigEl = useRef<HTMLElement>(null);
  const rueckEl = useRef<HTMLParagraphElement>(null);

  const pruefen = () => {
    if (wahl.some((w) => w === null)) {
      // ohne Antwort nur erinnern, das zählt nicht als Versuch
      setMeldung("leer");
      rueckEl.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
      return;
    }
    const alle = level.fragen.every((f, i) => wahl[i] === f.richtig);
    setGeprueft(wahl);
    setMeldung(alle ? null : "nein");
    // Verständnis und Antwort gelten für die erste Frage (so kennt sie auch der Server-Katalog); auch falsche Antworten, solange das Level nicht geschafft ist,
    // damit die Lehrkraft sieht, was gewählt wurde (der Server behält ein früheres „richtig“)
    aktualisiere(speicher, kurs.id, level.id, (a) => ({ versuche: a.versuche + 1, geschafft: alle, ...(alle || !a.geschafft ? { verstanden: wahl[0] === level.fragen[0]!.richtig, antwort: wahl[0]! } : {}) }));
    if (alle) {
      setGeschafft(true);
      window.setTimeout(() => fertigEl.current?.scrollIntoView({ block: "start", behavior: "smooth" }), 50);
    } else rueckEl.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  };

  const urteil = (i: number): "richtig" | "falsch" | null => {
    const w = wahl[i];
    return w !== null && geprueft?.[i] === w ? (w === level.fragen[i]!.richtig ? "richtig" : "falsch") : null;
  };

  return (
    <main className="page kurs-erklaer">
      <nav className="erkl-nav" aria-label="Navigation">
        <a className="erkl-chip" href={`#/kurs/${kurs.id}`}><ChevronLeft size={18} aria-hidden="true" /> Kurs</a>
        <span className="erkl-chip" aria-label={`${kapitel.titel}, Level ${nummer}`}>Level {nummer}</span>
        {vorschau && <span className="erkl-chip erkl-vorschau" title="So sehen es die Kinder. Als Lehrkraft sind alle Level offen.">Vorschau</span>}
        <button type="button" className="erkl-chip erkl-melden" onClick={() => melde({ id: kurs.id, titel: kurs.titel, level: { id: level.id, titel: level.titel }, art: "kurs", stand: level.fragen.map((f, i) => (wahl[i] === null ? "" : `Frage ${i + 1}: ${f.optionen[wahl[i]!] ?? wahl[i]}`)).filter(Boolean).join("\n") })}>Fehler melden</button>
      </nav>
      {dialog}
      <article className="erkl-seite">
        <header className="erkl-kopf">
          <p className="erkl-art"><BookOpen size={18} aria-hidden="true" /> Erklärung · {kapitel.titel}</p>
          <h1>{level.titel}</h1>
          {alt?.geschafft && <span className="kurs-schon-schild"><Check size={14} aria-hidden="true" /> schon geschafft</span>}
        </header>
        {level.anknuepfung && <p className="kurs-anknuepfung"><RichText text={level.anknuepfung} /></p>}
        {level.bloecke.map((b, i) => <Block key={i} b={b} />)}

        <section className="erkl-pruefen" aria-labelledby="erkl-pruefen-h">
          <h2 id="erkl-pruefen-h">Kurz prüfen</h2>
          {level.fragen.map((f, i) => (
            <div key={i} className="erkl-frage">
              <Auswahl
                def={f} saat={`${level.id}:${i}`}
                wahl={wahl[i]!}
                fest={geschafft}
                aufloesen={geschafft}
                urteil={urteil(i)}
                onWahl={(w) => setWahl((alt2) => alt2.map((x, j) => (j === i ? w : x)))}
              />
              {geschafft && f.erklaerung && <p className="erkl-erklaerung"><RichText text={f.erklaerung} /></p>}
              {/* falsche Wahl: sagen, warum; die Erklärung verschwindet, sobald neu gewählt wird */}
              {!geschafft && urteil(i) === "falsch" && f.erklaerung && <p className="erkl-erklaerung falsch" role="status"><RichText text={f.erklaerung} /></p>}
            </div>
          ))}
          <p ref={rueckEl} className={"kurs-rueck" + (geschafft ? " ok" : meldung === "nein" ? " nein" : "")} role="status" aria-live="polite">
            {geschafft && <><Check size={22} aria-hidden="true" /><span>Richtig. Du hast die Erklärung geschafft.</span></>}
            {!geschafft && meldung === "nein" && <><X size={22} aria-hidden="true" /><span>Noch nicht ganz. Lies, warum, und wähle dann neu.</span></>}
            {!geschafft && meldung === "leer" && <span>Beantworte zuerst alle Fragen.</span>}
          </p>
          {!geschafft && <div className="kurs-knoepfe"><button type="button" className="button primary big" onClick={pruefen}>Prüfen</button></div>}
        </section>

        {geschafft && (
          <section ref={fertigEl} className="erkl-weiter" aria-label="Weiter">
            <Kapitelschluss kurs={kurs} levelId={level.id} />
            <div className="kurs-knoepfe">
              {folge
                ? <a className="button primary big" href={`#/kurs/${kurs.id}/${folge}`}>Nächstes Level <ArrowRight size={20} aria-hidden="true" /></a>
                : <a className="button primary big" href={`#/kurs/${kurs.id}`}>Kurs fertig, zur Übersicht</a>}
              <a className="button secondary" href={`#/kurs/${kurs.id}`}>Zur Übersicht</a>
            </div>
          </section>
        )}
      </article>
    </main>
  );
}
