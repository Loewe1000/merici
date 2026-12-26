// Einstieg in das Spiel. Dieser Ordner ist in sich geschlossen: Er bringt Schriften,
// Klänge und Stil mit und weiß nichts von der Seite, auf der er läuft. Alles steckt in
// einem Shadow-DOM, damit sich die Stile beider Seiten nicht in die Quere kommen.

import "./schriften.css";
import css from "./spiel.css?inline";
import { Flaeche } from "./flaeche.js";
import { Klang } from "./klang.js";
import { schriften, stil } from "./plakat.js";
import { Hallenspiel } from "./spiel.js";
import { Zweierspiel } from "./zuzweit.js";

export { KAPITEL, LEVEL, neueZahlen } from "./level.js";

const strich = (pfade) => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${pfade}</svg>`;
const tonbild = (stumm) => strich(`<path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="${stumm ? "M17 9.5l5 5M22 9.5l-5 5" : "M16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11"}"/>`);

const GERUEST = `
  <div id="szene"></div>
  <div id="schilder"></div>
  <div id="spiel">
    <div id="kopf">
      <button id="hinaus" class="rund" type="button"></button>
      <div id="auftrag"><h1 id="name"></h1><p id="text"></p></div>
      <div id="hilfeplatz">
        <button id="hilfe" class="rund" type="button" aria-label="Hilfe" aria-expanded="false" aria-controls="auswahl">?</button>
        <div id="auswahl" hidden><button id="tippKnopf" type="button">Tipp</button><button id="fehler" type="button" hidden>Fehler melden</button></div>
      </div>
      <button id="tonKnopf" class="rund" type="button"></button>
    </div>
    <div id="tafel" role="region" aria-label="Tafel"></div>
    <div id="frei"></div>
    <p id="meldung" role="status" aria-live="polite"></p>
    <div id="leiste"></div>
  </div>`;

/**
 * Baut das Spiel in `element` (das braucht eine Größe) und gibt { starte(level), beende() } zurück.
 * `hinaus`: Knopf links oben, { zeichen, text, tu }. `ton(stumm)` meldet den Lautsprecher.
 * `melde`: siehe Hallenspiel.
 */
export async function starteSpiel(element, { melde = {}, ...rahmen }) {
  return richteEin(element, rahmen, (...teile) => new Hallenspiel(...teile, melde), (spiel) => ({ starte: (level) => spiel.starte(level) }));
}

/** Dasselbe für zwei Geräte: { zeige(stand, sitz, name), beende() }. `senden` siehe Zweierspiel. */
export async function starteZuZweit(element, { senden, ...rahmen }) {
  return richteEin(element, rahmen, (...teile) => new Zweierspiel(...teile, senden), (spiel) => ({ zeige: (...a) => spiel.zeige(...a) }));
}

async function richteEin(element, { hinaus, stumm = false, ton, melden }, mache, griffe) {
  // Auf der Leinwand wird nichts nachgezeichnet, wenn eine Schrift später kommt.
  await Promise.all(schriften.map((s) => document.fonts.load(s, "x0Ä").catch(() => {})));

  const wurzel = element.shadowRoot ?? element.attachShadow({ mode: "open" });
  // „rem“ hinge an der Schriftgröße der fremden Seite, darum eine eigene Einheit.
  wurzel.innerHTML = `<style>${css.replace(/(-?[\d.]+)rem\b/g, "calc($1 * var(--rem))")}</style><div id="blatt">${GERUEST}</div>`;
  const $ = (id) => wurzel.getElementById(id);

  const klang = new Klang();
  klang.stumm = stumm;
  const zeigeTon = () => {
    $("tonKnopf").innerHTML = tonbild(klang.stumm);
    $("tonKnopf").setAttribute("aria-label", klang.stumm ? "Ton einschalten" : "Ton ausschalten");
  };
  $("tonKnopf").addEventListener("click", () => { klang.stumm = !klang.stumm; klang.entsperre(); zeigeTon(); ton?.(klang.stumm); });
  zeigeTon();

  $("hinaus").innerHTML = { karte: strich('<path d="M4 6.5h16M4 12h16M4 17.5h16"/>'), zurueck: strich('<path d="M15 5l-7 7 7 7"/>') }[hinaus.zeichen];
  $("hinaus").setAttribute("aria-label", hinaus.text);
  $("hinaus").title = hinaus.text;
  $("hinaus").addEventListener("click", () => hinaus.tu());

  // „?“ öffnet eine kleine Auswahl: Tipp und „Fehler melden“
  const klappe = (auf) => { $("auswahl").hidden = !auf; $("hilfe").setAttribute("aria-expanded", String(auf)); };
  $("hilfe").addEventListener("click", () => klappe($("auswahl").hidden));
  $("auswahl").addEventListener("click", () => klappe(false));
  $("blatt").addEventListener("pointerdown", (e) => { if (!e.target.closest("#hilfeplatz")) klappe(false); }, true);
  $("fehler").hidden = !melden;
  $("fehler").addEventListener("click", () => melden({ stand: () => spiel.standText(), zurueck: () => $("hilfe").focus({ preventScroll: true }) }));

  const spiel = mache($("blatt"), new Flaeche($("szene"), $("schilder"), stil), klang);
  return {
    spiel,
    ...griffe(spiel),
    beende() { spiel.beende(); klang.beende(); wurzel.innerHTML = ""; },
  };
}
