// Klang über die Web-Audio-Schnittstelle.
//
// Vorher lief das über `<audio>`-Elemente: eines je Klang, für jeden Ton ein
// Klon, später ein kleiner Vorrat, den die Töne reihum benutzten. Beides klang
// richtig — und beides hielt in Safari den Hauptthread an. Gemessen mit
// `?debug`, an derselben Fabrik einmal mit und einmal ohne Ton:
//
//                       ohne Klang        mit Klang
//   eigene Zeit          6–10 %           54–76 %
//   klang.spiele()       0 ms / 81×       1152 ms / 51×, längste 504 ms
//   Bilder pro Sekunde   84–89            28–32
//   Aussetzer            keine            20, bis zu 1654 ms
//
// Ein einzelner `play()`-Aufruf blockierte also bis zu einer halben Sekunde.
// Das ist keine Eigenart dieses Spiels: `<audio>` ist für Musik und Videoton
// gedacht, nicht für kurze Geräusche, die mehrmals pro Sekunde kommen.
//
// Web Audio ist genau dafür da. Jede Datei wird einmal geholt und dekodiert;
// abgespielt wird danach aus dem fertigen Puffer. Das Starten kostet
// praktisch nichts, Töne dürfen sich beliebig überlagern, und es entstehen
// keine Medienelemente mehr.
//
// Die einzige Hürde bleibt dieselbe wie vorher: Ton darf erst nach einer
// echten Nutzergeste laufen. Deshalb `entsperre()`, das beim ersten Antippen
// den Audio-Kontext öffnet und die Dateien im Hintergrund lädt.

import { tonquelle } from "../../spielwerk/tonquelle.js";

// Einzeln aufgeführt, damit der Bau jede Datei findet.
const DATEIEN = {
  place_belt: new URL("./klaenge/place_belt.mp3", import.meta.url),
  place_processor: new URL("./klaenge/place_processor.mp3", import.meta.url),
  remove: new URL("./klaenge/remove.mp3", import.meta.url),
  correct_1: new URL("./klaenge/correct_1.mp3", import.meta.url),
  correct_2: new URL("./klaenge/correct_2.mp3", import.meta.url),
  correct_3: new URL("./klaenge/correct_3.mp3", import.meta.url),
  correct_4: new URL("./klaenge/correct_4.mp3", import.meta.url),
  victory: new URL("./klaenge/victory.mp3", import.meta.url),
  wrong_placement: new URL("./klaenge/wrong_placement.mp3", import.meta.url),
};

export class Klang {
  constructor() {
    this.stumm = false;
    this.kontext = null;
    /** überlebt Fensterwechsel */
    this.quelle = tonquelle(undefined, () => !this.stumm);
    /** Name -> AudioBuffer, sobald dekodiert. */
    this.puffer = new Map();
    /** Name -> laufender Ladevorgang, damit nichts doppelt geholt wird. */
    this.laden = new Map();
  }

  /**
   * Einmal beim ersten Antippen aufrufen — danach darf das Spiel tönen.
   * Öffnet den Audio-Kontext und holt alle Dateien im Hintergrund.
   */
  entsperre() {
    // Nach einem Fensterwechsel ist der Kontext neu, die dekodierten Dateien bleiben gültig.
    if (!this.wach()) return; // ohne Web Audio oder bei „Ton aus“ bleibt es still
    for (const name of Object.keys(DATEIEN)) this.hole(name);
  }

  /** Der laufende Audio-Kontext oder null */
  wach() {
    this.kontext = this.quelle.hole()?.ac ?? null;
    return this.kontext;
  }

  /** Holt und dekodiert eine Datei. Mehrfachaufrufe teilen sich den Vorgang. */
  hole(name) {
    if (this.puffer.has(name)) return this.laden.get(name);
    if (this.laden.has(name)) return this.laden.get(name);

    const vorgang = fetch(DATEIEN[name])
      .then((antwort) => antwort.arrayBuffer())
      .then(
        (roh) =>
          new Promise((fertig, fehlgeschlagen) => {
            // Die Rückruf-Form, weil ältere Safari-Fassungen die
            // Promise-Form von decodeAudioData nicht kennen.
            this.kontext.decodeAudioData(roh, fertig, fehlgeschlagen);
          })
      )
      .then((puffer) => {
        this.puffer.set(name, puffer);
        return puffer;
      })
      .catch(() => {
        // Ein Klang, der sich nicht laden lässt, ist kein Grund für einen
        // Fehler im Spiel. Er bleibt eben stumm.
        this.laden.delete(name);
        return null;
      });

    this.laden.set(name, vorgang);
    return vorgang;
  }

  /**
   * Spielt einen Klang. Kostet praktisch nichts: ein Knoten wird erzeugt,
   * angehängt und gestartet; um das Aufräumen kümmert sich der Browser.
   * Töne dürfen sich überlagern.
   */
  spiele(name) {
    if (!DATEIEN[name] || !this.wach()) return;

    const puffer = this.puffer.get(name);
    if (!puffer) {
      // Noch nicht fertig dekodiert — dann fällt dieser eine Ton aus.
      this.hole(name);
      return;
    }

    try {
      const quelle = this.kontext.createBufferSource();
      quelle.buffer = puffer;
      quelle.connect(this.kontext.destination);
      quelle.start();
    } catch (fehler) {
      // Etwa wenn der Kontext gerade geschlossen wurde.
    }
  }

  /** Beim Verlassen: Browser erlauben nur wenige offene Audio-Kontexte. */
  beende() { this.quelle.beende(); this.kontext = null; this.puffer.clear(); this.laden.clear(); }
}
