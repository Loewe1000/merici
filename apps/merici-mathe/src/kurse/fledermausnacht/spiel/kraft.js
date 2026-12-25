// Bedienfeld: Friedas Kraft je nach Stufe als Leiste mit Rest, als Rechnung mit geprüftem Zwischenstand oder als Zettel ohne Prüfung.
import { MINUS, mit, zahl } from "../../spielwerk/satz.js";

const TASTEN = ["1", "2", "3", "4", "5", "weg", "6", "7", "8", "9", "0", ","];
const LOESCHEN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5h11v14H9l-6-7zM12 9.5l5 5M17 9.5l-5 5"/></svg>';
export const HAKEN = '<svg class="hakenbild" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.8 4.8L19.5 7"/></svg>';

/**
 * Start und Strecken als einzelne Stücke, umbrochen wird nur dazwischen: 3 − 0,4 − 0,8 + 0,5.
 * ohnePlus: Flug, dessen Beeren noch nicht gegessen sind
 */
export const terme = (start, flug, ohnePlus = null) =>
  [
    `<span>${zahl(start / 100)}</span>`,
    ...flug.flatMap((f) => [
      `<span><i>${MINUS}</i>${zahl(f.d / 100)}</span>`,
      ...(f.plus && f !== ohnePlus ? [`<span class="plus"><i>+</i>${zahl(f.plus / 100)}</span>`] : []),
    ]),
  ].join(" ");

export function baueKraft(r, w) {
  const feld = r.$("feld");
  feld.innerHTML = '<div id="kraft"></div>';
  const k = r.$("kraft");
  let art = "rest",
    voll = 300,
    stand = null,
    zettel = [], // Stufe 3: [{ text, war (richtiger Rest in Hundertstel), nach }]
    basis = { wert: 300, ab: 0 }, // Stufe 2: ab hier wird weitergerechnet
    text = "", // Stufe 2: eingetippter Rest
    ohnePlus = null,
    nr = 0; // laufende Anzeige, eine neue löst die alte ab

  const km = (d) => mit(d / 100, "km"),
    lesen = (t) => (/^\d+(,\d*)?$/.test(t) ? Math.round(parseFloat(t.replace(",", ".")) * 100) : null),
    offen = () => (art === "zettel" ? zettel.length > 1 : art === "rechnung" && stand?.phase === "unterwegs" && stand.flug.length > basis.ab);
  function leiste(st, jetzt = st.rest) {
    // Abgeschnittene Stücke stehen rechts, das letzte ganz außen am Rest
    const stuecke = [...st.flug].reverse()
      .map((f) => `<i style="flex-grow:${Math.min(f.d, f.vorher)}">${f.d >= voll * 0.06 ? zahl(f.d / 100) : ""}</i>`);
    k.innerHTML = `<div class="kopfzeile"><span>Kraft übrig</span><b>${km(jetzt)}</b></div>` +
      `<div class="leiste-km"><b style="flex-grow:${Math.max(0.001, st.rest)}"></b>${stuecke.join("")}</div>`;
  }
  function tastenAn() {
    const an = offen();
    for (const b of r.$("tasten").children) b.disabled = !an;
    if (r.$("pruefe")) r.$("pruefe").disabled = !an || lesen(text) === null;
  }
  function rechne() {
    r.$("notiz").innerHTML = terme(basis.wert, stand.flug.slice(basis.ab), ohnePlus) +
      (offen() ? ` <span class="offen"><i>=</i>${text || "<em>?</em>"}</span>` : "");
    tastenAn();
  }
  function schreibe() {
    const liste = zettel.map((z, i) => {
      const letzter = i === zettel.length - 1;
      return `<span class="${letzter && i ? "offen" : ""}${!letzter && !z.text ? "leer" : ""}">${z.text || (letzter ? "" : "?")}</span>`;
    });
    r.$("notiz").innerHTML = liste.join("");
    r.$("notiz").scrollLeft = 9999;
    tastenAn();
  }
  const getippt = (t, z) => (z === "weg" ? t.slice(0, -1) : (z === "," ? t && !t.includes(",") : t.length < 4) ? t + z : t);
  function taste(z) {
    if (!offen()) return;
    r.klang.tipp();
    if (art === "zettel") {
      const n = zettel.at(-1);
      n.text = getippt(n.text, z);
      return schreibe();
    }
    text = getippt(text, z);
    rechne();
  }
  /** Stufe 2: stimmt der Rest, geht die Rechnung mit ihm kürzer weiter */
  function pruefe() {
    const n = lesen(text);
    if (art !== "rechnung" || !offen() || n === null || ohnePlus) return;
    if (n === stand.rest) {
      basis = { wert: n, ab: stand.flug.length };
      r.klang.glocke(880);
      r.satz(`Stimmt, es sind noch ${km(n)} übrig.`, true);
    } else {
      r.klang.schade();
      r.satz(`${km(n)} stimmt nicht. Rechne noch einmal, Komma unter Komma.`, true);
    }
    text = "";
    rechne();
  }
  r.hoer(k, "click", (e) => {
    const t = e.target.closest("[data-z]");
    if (t) taste(t.dataset.z);
    else if (e.target.closest("#pruefe")) pruefe();
  });
  r.hoer(window, "keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || !k.isConnected || art === "rest" || !r.$("karte").hidden) return;
    const z = e.key === "Backspace" ? "weg" : e.key === "." ? "," : e.key;
    if (TASTEN.includes(z)) e.composedPath()[0].blur?.(), taste(z);
    else if (e.key === "Enter" && text) e.preventDefault(), pruefe(); // sonst drückt sie den zuletzt berührten Knopf
  });

  const s = {
    /** Darstellung eines Levels: rest, rechnung, zettel */
    art(a, kraft) {
      art = a;
      voll = kraft;
      r.$("blatt").dataset.anzeige = a;
      if (a === "rest") return;
      k.innerHTML =
        `<div id="zettel"><div class="kopfzeile"><span>Kraft in km</span></div><div id="papier"><div id="notiz" class="mathe"></div>` +
        `${a === "rechnung" ? `<button type="button" id="pruefe" aria-label="Rest prüfen">${HAKEN}</button>` : ""}</div></div>` +
        `<div id="tasten">${TASTEN.map((z) => `<button type="button" class="taste" data-z="${z}"${z === "weg" ? ' aria-label="Löschen"' : ""}>` +
          `${z === "weg" ? LOESCHEN : z}</button>`).join("")}</div>`;
    },
    nacht(st) {
      zettel = [{ text: zahl(voll / 100), war: voll }];
      basis = { wert: voll, ab: 0 };
      text = "";
      s.zeige(st);
    },
    /** fertiger Stand, ohne Bewegung */
    zeige(st) {
      nr++;
      stand = st;
      ohnePlus = null;
      if (art === "rest") leiste(st);
      else if (art === "rechnung") rechne();
      else schreibe();
    },
    /** Flug von alt nach neu: der Rest läuft mit, die Rechnung bekommt ein neues Stück */
    flug(alt, neu, dauer) {
      const f = neu.flug.at(-1);
      stand = neu;
      if (art === "zettel") {
        if (neu.phase === "unterwegs") zettel.push({ text: "", war: neu.rest, nach: f.nach });
        return schreibe();
      }
      ohnePlus = f.plus ? f : null; // das Plus steht erst da, wenn sie die Beeren gegessen hat
      text = "";
      if (art === "rechnung") return rechne();
      leiste(neu, alt.rest);
      const zahlfeld = k.querySelector(".kopfzeile b"),
        rest = k.querySelector(".leiste-km > b"),
        stueck = k.querySelector(".leiste-km > i"),
        weg = Math.min(f.d, alt.rest),
        zug = ++nr;
      stueck.style.flexGrow = 0;
      void w
        .lauf(dauer, (t) => {
          if (zug !== nr) return;
          rest.style.flexGrow = Math.max(0.001, alt.rest - weg * t);
          stueck.style.flexGrow = weg * t;
        })
        .then(() => zug === nr && (zahlfeld.innerHTML = km(neu.rest)));
    },
    /** Zettel am Morgen: erster falscher Eintrag { stand, war, nach } oder null, leere Einträge, alle Einträge. Ohne Zettel null */
    urteil() {
      if (art !== "zettel" || zettel.length < 2) return null;
      const alle = zettel.slice(1).map((z) => ({ stand: lesen(z.text), war: z.war, nach: z.nach }));
      return {
        falsch: alle.find((z) => z.stand !== null && z.stand !== z.war) ?? null,
        leer: alle.filter((z) => z.stand === null).length,
        alle: alle.length,
      };
    },
    /** aufheben, solange die Erklärung läuft */
    sichere: () => ({ zettel, basis, text }),
    lade: (x) => ({ zettel, basis, text } = x),
    eintraege: () => (art === "zettel" ? zettel.map((z) => z.text) : art === "rechnung" ? r.$("notiz").textContent : null),
    beende: () => nr++,
  };
  return s;
}
