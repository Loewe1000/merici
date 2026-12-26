// Einstieg in die Murmelbahn. Der Ordner ist in sich geschlossen und läuft in einem Shadow-DOM, wie der Term-Transporter,
// von dem er auch die Schriften (Jost und die Matheschrift) mitbenutzt.
import "../../term-transporter/spiel/schriften.css";
import css from "./spiel.css?inline";
import { baueKarte } from "./fuehrung.js";
import { baueKlang } from "./klang.js";
import { baueSpiel } from "./spiel.js";
import { baueSzene } from "./szene.js";

const GERUEST = `
  <canvas id="bild"></canvas>
  <header id="kopfzeile">
    <div class="leiste" id="kopf">
      <button id="zurueck" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
      <h1 id="name"></h1>
    </div>
    <div class="leiste" id="rechtsoben">
      <button id="vorschau" type="button" hidden>Vorschau zeigen</button>
      <span id="zaehler" role="img"></span>
      <button id="hilfe" type="button" aria-label="Hilfe" aria-expanded="false" aria-controls="auswahl">?</button>
      <button id="ton" type="button"></button>
      <div id="auswahl" hidden><button id="tipp" type="button">Tipp</button><button id="erklaerung" type="button">Erklärung</button><button id="fehler" type="button" hidden>Fehler melden</button></div>
    </div>
  </header>
  <div id="schilder" aria-hidden="true"></div>
  <section id="tisch" aria-label="Bedienfeld">
    <div id="regal"></div>
    <div id="mitte"><p id="satz" role="status"></p><div id="term"></div></div>
    <div id="rechts"><button id="los" type="button"></button></div>
  </section>`;
const SCHRIFTEN = ['500 40px "Jost"', '700 40px "Jost"', '40px "Mathe"', 'italic 40px "Mathe"'];

/** Baut das Spiel in `element` (das braucht eine Größe): { starte(bahn, ort), beende() }. Optionen siehe index.d.ts */
export async function starteSpiel(element, { hinaus, stumm = false, ton, melde = {}, melden }) {
  // Die Achsenzahlen stehen auf einer Leinwand: Dort wird nichts nachgezeichnet, wenn eine Schrift später kommt.
  await Promise.all(SCHRIFTEN.map((s) => document.fonts.load(s, "x0Ä").catch(() => {})));
  const wurzel = element.shadowRoot ?? element.attachShadow({ mode: "open" });
  // „rem“ hinge an der Schriftgröße der fremden Seite, darum eine eigene Einheit
  wurzel.innerHTML = `<style>${css.replace(/(-?[\d.]+)rem\b/g, "calc($1 * var(--rem))")}</style><div id="blatt">${GERUEST}</div>`;
  const $ = (id) => wurzel.getElementById(id);
  $("zurueck").setAttribute("aria-label", hinaus.text);
  $("zurueck").title = hinaus.text;
  const klang = baueKlang();
  klang.stumm = stumm;
  const szene = baueSzene($("bild"));
  const spiel = baueSpiel({ wurzel, $, s: szene, klang, karte: baueKarte($("blatt")), hinaus, melde, melden, merkeTon: ton });
  if (import.meta.env.DEV) element.probe = spiel.probe; // für Prüfungen im Browser
  return {
    starte: spiel.starte,
    beende() { spiel.beende(); klang.beende(); szene.beende(); wurzel.innerHTML = ""; },
  };
}
