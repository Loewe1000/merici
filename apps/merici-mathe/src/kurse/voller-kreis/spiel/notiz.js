// Notizen: Das Kind schreibt einen Winkel, den es ausgerechnet hat, an die gewählte Ecke. Das Spiel sagt nicht, ob er stimmt.
const STIFT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.200-4.800L16.500 3.900l3.600 3.600L8.800 18.800z"/></svg>';

/** Mehr Ziffern kommen nicht: 100 bis 199 hat drei, alles andere zwei */
export const vollstaendig = (text) => text.length === (text[0] === "1" ? 3 : 2);
/** Dasselbe Teil hat in jedem Versuch denselben Schlüssel, auch wenn inzwischen eine Zahl aufgedruckt wurde */
const schluessel = (t) => [t.art, ...t.w, t.farbe].join();

/** Alle Notizen einer Lage. Sie überstehen „Noch einmal“ */
export function baueBuch() {
  let seiten = {};
  return {
    lies: (t) => seiten[schluessel(t)] ?? {},
    schreib: (t, ecke, zahl) => (seiten = { ...seiten, [schluessel(t)]: { ...seiten[schluessel(t)], [ecke]: zahl } }),
    streiche(t, ecke) {
      const { [ecke]: _, ...rest } = seiten[schluessel(t)] ?? {};
      seiten = { ...seiten, [schluessel(t)]: rest };
    },
    leere: () => (seiten = {}),
    leer: () => !Object.values(seiten).some((s) => Object.keys(s).length),
  };
}

/**
 * Knopf „Notiz“ und Zifferntasten. Beides liegt über der Bühne, direkt über dem Bedienfeld: So bleibt das Teil mit seinen Zahlen zu sehen.
 * mitte(): x-Wert des gewählten Platzes auf der Bühne. geaendert(): Ecke neu zeichnen
 */
export function baueNotiz(r, { mitte, geaendert }) {
  const buch = baueBuch(),
    e = document.createElement("div"),
    taste = (x, text = x) => `<button type="button" data-taste="${x}">${text}</button>`;
  e.id = "notiz";
  e.hidden = true;
  const reihe = (l) => l.map((x) => taste(x)).join("");
  e.innerHTML = `<button class="stift" type="button">${STIFT}Notiz</button><div class="tasten" hidden>` +
    `${reihe([1, 2, 3, 4, 5])}${taste("weg", "Löschen")}${reihe([6, 7, 8, 9, 0])}${taste("zu", "Fertig")}</div>`;
  r.$("blatt").append(e);
  const [knopf, tasten] = e.children;
  let ziel = null, // { t, ecke }
    text = null; // angefangene Zahl, null: Tasten sind zu
  function lage() {
    if (e.hidden) return;
    const q = r.$("pult").getBoundingClientRect(),
      o = r.$("blatt").getBoundingClientRect(),
      seite = q.height > o.height * 0.8, // Bedienfeld rechts
      rechts = seite ? q.left - o.left - 6 : o.width - 8,
      x = seite ? rechts : mitte() + e.offsetWidth / 2;
    e.style.left = Math.max(8, Math.min(x, rechts) - e.offsetWidth) + "px";
    e.style.top = (seite ? o.height : q.top - o.top) - e.offsetHeight - 8 + "px";
  }
  function oeffne(auf) {
    if (auf === (text !== null)) return;
    text = auf ? "" : null;
    knopf.hidden = auf;
    tasten.hidden = !auf;
    lage();
    geaendert();
  }
  function tippe(x) {
    if (x === "zu") return oeffne(false);
    if (x === "weg") {
      if (text) text = text.slice(0, -1);
      else return void (buch.streiche(ziel.t, ziel.ecke), oeffne(false));
      return geaendert();
    }
    if (!text && x === "0") return;
    text += x;
    if (!vollstaendig(text)) return geaendert();
    buch.schreib(ziel.t, ziel.ecke, +text);
    oeffne(false);
  }
  r.hoer(knopf, "click", () => (r.klang.tipp(), oeffne(true)));
  r.hoer(tasten, "click", (ev) => {
    const x = ev.target.closest("[data-taste]")?.dataset.taste;
    if (x && text !== null) (r.klang.tipp(), tippe(x));
  });
  return {
    buch,
    feld: e,
    lage,
    offen: () => text !== null,
    /** Ecke, zu der die Notiz gehört, null: keine */
    fuer(t, ecke) {
      if (text !== null && (ziel?.t !== t || ziel.ecke !== ecke)) oeffne(false);
      ziel = t ? { t, ecke } : null;
      e.hidden = !t;
      lage();
    },
    /** Was an den Ecken des Teils steht: { Ecke: Text } */
    an: (t) => (text !== null && ziel.t === t ? { ...buch.lies(t), [ziel.ecke]: text || "?" } : buch.lies(t)),
    /** Taste der Tastatur, true: verbraucht */
    druecke(key) {
      if (text === null) return false;
      const x = { Backspace: "weg", Enter: "zu", Escape: "zu" }[key] ?? (/^\d$/.test(key) ? key : null);
      if (x) tippe(x);
      return !!x;
    },
  };
}
