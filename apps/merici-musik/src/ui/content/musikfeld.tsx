// Bausteine der Musik im gemeinsamen Aufgabenformat: `musikbild` (Noten, Rhythmus, Klaviatur, Fachwort als Anzeige) und `musikfeld`
// (Note setzen, Taste oder Tastenfolge tippen, Halbtonschritte markieren, Vorzeichen setzen). Geprüft wird nie hier (content/check.ts);
// die Lösung erscheint nur, wenn der Schritt fertig ist oder die Lösung gezeigt wird.
import { useState } from "react";
import { NoteSetzen } from "@schule/noten/src/NoteSetzen";
import type { NotenKopf } from "@schule/noten/src/Notensystem";
import type { TastenMarke } from "@schule/noten/src/Klaviatur";
import { entsperren, spieleTon } from "@schule/noten/src/klang";
import { gleich, midi, positionVon, type Ton } from "@schule/noten/src/tonhoehe";
import { useGap, type GapView } from "@schule/luecken/src/ui/content/gaps";
import type { Anzeige, AufgabeH, AufgabeK, AufgabeN, AufgabeV, Eingaben } from "../../content/musik/aufgaben";
import { richtigeAntwort } from "../../content/musik/antworten";
import type { MusikEingabe, MusikLuecke } from "../../content/musik/luecken";
import { pruefeFolge } from "../../content/musik/pruefen";
import AnzeigeBild, { KlaviaturBild } from "../exercise/musik/AnzeigeBild";
import { naechstesZeichen, ReiheH, ReiheV } from "../exercise/musik/Reihe";
import "../exercise/musik/musik.css";

export function MusikbildView({ node }: { node: { bild: Anzeige; klein?: boolean } }) {
  return <div className={"mu-knoten" + (node.klein ? " mu-knoten--klein" : "")}><AnzeigeBild anzeige={node.bild} klein={node.klein} /></div>;
}

/** Ton beim Setzen und Tippen: leise und kurz, erst nach einer Berührung (Autoplay-Regeln der Browser) */
function klingen(m: number) {
  try {
    entsperren();
    spieleTon(m, { dauer: 0.6, pegel: 0.5 });
  } catch {
    /* ohne Web Audio geht es auch */
  }
}

/** Positionsbereich des Notensystems zum Setzen: von a (unter dem System) bis c‴ (darüber) */
const SETZEN_MIN = -5;
const SETZEN_MAX = 13;

/** Stand eines Feldes: offen · fehler (nach einem Fehlversuch, eigene Eingabe) · richtig · loesung (Lösung steht da, eigene Eingabe war falsch) */
type Stand = "offen" | "fehler" | "richtig" | "loesung";
interface FeldProps<A> { a: A; e: Eingaben; setze: (e: Eingaben) => void; fest: boolean; stand: Stand }

const standVon = (view: GapView<MusikEingabe>): Stand =>
  view.mode === "solution" ? (view.ownCorrect ? "richtig" : "loesung") : view.mode === "done" ? "richtig" : view.mark === "error" ? "fehler" : view.mark === "ok" ? "richtig" : "offen";

export function MusikfeldView({ node }: { node: { feld: MusikLuecke } }) {
  const gap = node.feld;
  const a = gap.aufgabe;
  const view = useGap<MusikEingabe>(gap, { kind: "musik", e: richtigeAntwort(a) });
  const props = { e: view.input.e, setze: (e: Eingaben) => { view.activate(); view.set({ kind: "musik", e }); }, fest: !view.editable, stand: standVon(view) };
  return (
    <div className="mu-feld" data-gap={view.index >= 0 && !view.frozen ? view.index : undefined} data-stand={props.stand}>
      {a.format === "N" ? <NoteFeld a={a} {...props} />
        : a.format === "K" ? (a.ziele ? <FolgeFeld a={{ ...a, ziele: a.ziele }} {...props} /> : <TasteFeld a={a} {...props} />)
          : a.format === "H" ? <HalbtonFeld a={a} {...props} />
            : <VorzeichenFeld a={a} {...props} />}
    </div>
  );
}

function NoteFeld({ a, e, setze, fest, stand }: FeldProps<AufgabeN>) {
  return (
    <NoteSetzen
      feste={a.gegeben?.map((t) => ({ ton: t }))}
      schluessel={a.schluessel}
      abstand={16}
      versatz={56}
      minPos={SETZEN_MIN}
      maxPos={SETZEN_MAX}
      wert={e.ton ?? null}
      onWert={(t) => setze(t ? { ton: t } : {})}
      rueckmeldung={fest ? notenStand(a, e.ton ?? null, stand) : null}
      deaktiviert={fest}
      nameZeigen="nie"
      vorzeichenKnoepfe={a.vorzeichen}
      onTon={(t, art) => { if (art === "lang") klingen(midi(t)); }}
      breiteInAbstaenden={16}
    />
  );
}

/** Notenköpfe nach dem Prüfen: die eigene Note (grün oder rot) und, wenn die Lösung gezeigt wird, die Lösungsnote daneben */
function notenStand(a: AufgabeN, ton: Ton | null, stand: Stand): NotenKopf[] | null {
  if (!ton) return stand === "loesung" ? [{ ton: a.ziel, art: "loesung" }] : null;
  if (stand === "richtig") return [{ ton, art: "richtig" }];
  if (stand === "offen") return null;
  if (stand === "fehler") return [{ ton, art: "falsch" }];
  // bei „nur der Name zählt“ die Oktave, die der eigenen Note am nächsten liegt
  let ziel = a.ziel;
  if (a.nurName) {
    const kandidaten = [-2, -1, 0, 1, 2].map((o) => ({ ...a.ziel, oktave: a.ziel.oktave + o })).filter((t) => {
      const p = positionVon(t, a.schluessel);
      return p >= SETZEN_MIN && p <= SETZEN_MAX;
    });
    ziel = kandidaten.reduce((best, t) => (Math.abs(midi(t) - midi(ton)) < Math.abs(midi(best) - midi(ton)) ? t : best), a.ziel);
  }
  return gleich(ton, ziel) ? [{ ton, art: "richtig" }] : [{ ton, art: "falsch" }, { ton: ziel, art: "loesung", dx: 2.6 }];
}

const vorgaben = (a: AufgabeK): Record<number, TastenMarke> => Object.fromEntries((a.vorgabe ?? []).map((m) => [m, "vorgabe" as const]));

function TasteFeld({ a, e, setze, fest, stand }: FeldProps<AufgabeK>) {
  const marken = vorgaben(a);
  if (e.taste !== undefined) marken[e.taste] = stand === "richtig" ? "richtig" : stand === "offen" ? "aktiv" : "falsch";
  if (stand === "loesung") marken[a.ziel] = "richtig";
  return (
    <>
      <KlaviaturBild von={a.von} bis={a.bis} namen={a.namen} marken={marken} deaktiviert={fest} beschreibung="Klaviatur: Tippe die passende Taste"
        onTaste={(m) => { if (fest) return; klingen(m); setze({ taste: m }); }} />
      {!fest && <p className="mu-klein" aria-live="polite">{e.taste === undefined ? "Noch keine Taste gewählt." : "Taste gewählt. Du kannst sie noch ändern, dann prüfe."}</p>}
    </>
  );
}

/** Folge tippen: die Tasten der Reihe nach, jede klingt; nach einem Fehlversuch ist die erste falsche rot */
function FolgeFeld({ a, e, setze, fest, stand }: FeldProps<AufgabeK & { ziele: readonly number[] }>) {
  const [meldung, setMeldung] = useState("");
  const n = a.ziele.length;
  const tasten = e.tasten ?? [];
  const gezeigt = stand === "loesung" ? a.ziele : tasten;
  const stelle = stand === "offen" ? -1 : stand === "fehler" ? (pruefeFolge(a, tasten).stelle ?? n) : n;
  const marken = vorgaben(a);
  gezeigt.forEach((m, i) => { marken[m] = stelle < 0 ? "aktiv" : i < stelle ? "richtig" : i === stelle ? "falsch" : "aktiv"; });
  return (
    <>
      {!fest && <p className="ct-note">Tippe die Tasten der Reihe nach. Es sind {n} Tasten, jede klingt.</p>}
      <KlaviaturBild von={a.von} bis={a.bis} namen={a.namen} marken={marken} deaktiviert={fest} beschreibung="Klaviatur: Tippe die Tasten der Reihe nach"
        onTaste={(m) => {
          if (fest) return;
          klingen(m);
          if (tasten.length >= n) { setMeldung(`Es sind genau ${n} Tasten. Lösche die letzte, wenn du etwas ändern willst.`); return; }
          setMeldung("");
          setze({ tasten: [...tasten, m] });
        }} />
      {!fest && (
        <div className="mu-folge">
          <p className="mu-klein" aria-live="polite">{meldung || `${tasten.length} von ${n} Tasten getippt.`}</p>
          <div className="mu-folge__knoepfe">
            <button type="button" className="mu-folge__knopf" onClick={() => { setMeldung(""); setze({ tasten: tasten.slice(0, -1) }); }} disabled={tasten.length === 0}>Letzte löschen</button>
            <button type="button" className="mu-folge__knopf" onClick={() => { setMeldung(""); setze({ tasten: [] }); }} disabled={tasten.length === 0}>Von vorn</button>
          </div>
        </div>
      )}
    </>
  );
}

/** Halbtonschritte markieren. Nach einem Fehlversuch stehen die falsch gesetzten Häkchen rot; wo die richtigen liegen, bleibt offen. */
function HalbtonFeld({ a, e, setze, fest, stand }: FeldProps<AufgabeH>) {
  const markiert = e.luecken ?? [];
  const n = markiert.length;
  const zeichen: Record<number, "richtig" | "falsch"> = {};
  if (stand !== "offen") for (const k of markiert) { if (!a.halbtoene.includes(k)) zeichen[k] = "falsch"; else if (stand !== "fehler") zeichen[k] = "richtig"; }
  return (
    <>
      <ReiheH schluessel={a.schluessel} toene={a.toene} markiert={markiert} stand={zeichen}
        onToggle={fest ? undefined : (k) => setze({ luecken: markiert.includes(k) ? markiert.filter((x) => x !== k) : [...markiert, k].sort((x, y) => x - y) })}
        loesung={stand === "loesung" ? a.halbtoene : undefined} />
      {!fest && <p className="mu-klein">{n === 0 ? "Tippe auf die Kreise zwischen den Noten. Tippe noch einmal, um ein Häkchen wegzunehmen." : `${n} ${n === 1 ? "Stelle" : "Stellen"} markiert.`}</p>}
    </>
  );
}

/** Vorzeichen setzen. Nach einem Fehlversuch stehen Zeichen, die nicht stimmen, rot; fehlende Zeichen und die richtigen Werte bleiben offen. */
function VorzeichenFeld({ a, e, setze, fest, stand }: FeldProps<AufgabeV>) {
  const eigene = e.zeichen ?? a.toene.map(() => 0);
  const zeichen = stand === "loesung" ? [...a.ziel] : eigene;
  const marken: Record<number, "richtig" | "falsch"> = {};
  if (stand === "fehler") eigene.forEach((z, i) => { if (z !== 0 && z !== a.ziel[i]) marken[i] = "falsch"; });
  if (stand === "richtig" || stand === "loesung") a.ziel.forEach((_, i) => { marken[i] = "richtig"; });
  // Die Klaviatur zeigt, was die Noten gerade meinen: die Tasten der Reihe mit den bisher gesetzten Zeichen
  const reiz: Anzeige | undefined = a.reiz?.art === "klaviatur"
    ? { ...a.reiz, markiert: [...new Set(a.toene.map((t, i) => midi({ ...t, vz: (zeichen[i] ?? 0) as -1 | 0 | 1 })))] }
    : a.reiz;
  return (
    <>
      {reiz && <AnzeigeBild anzeige={reiz} />}
      <ReiheV schluessel={a.schluessel} toene={a.toene} zeichen={zeichen} stand={marken}
        onTippe={fest ? undefined : (i) => setze({ zeichen: eigene.map((z, j) => (j === i ? naechstesZeichen(z) : z)) })} />
      {!fest && <p className="mu-klein">Tippe eine Note: Jedes Tippen schaltet weiter, ohne Zeichen, ♯, ♭. Danach prüfe.</p>}
    </>
  );
}
