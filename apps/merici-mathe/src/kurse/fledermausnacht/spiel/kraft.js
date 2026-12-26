// Bedienfeld: Friedas Kraft je nach Stufe als Leiste mit Rest, als Fahrtenbuch (immer nur eine offene Rechnung, sofort geprüft)
// oder als Merkzettel (ein beschriftetes Feld je Schritt, verglichen wird erst am Morgen).
import { MINUS, formel, mit, zahl } from "../../spielwerk/satz.js";
import { PLAETZE, wo } from "./regeln.js";

const TASTEN = ["1", "2", "3", "4", "5", "weg", "6", "7", "8", "9", "0", ","];
const LOESCHEN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5h11v14H9l-6-7zM12 9.5l5 5M17 9.5l-5 5"/></svg>',
  PFEIL = '<svg class="hakenbild" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M12.5 6l6 6-6 6"/></svg>',
  BEEREN = '<svg class="beerenbild" viewBox="0 0 24 24" aria-hidden="true">' +
    '<circle cx="8" cy="15" r="5"/><circle cx="16.5" cy="14" r="4.6"/><circle cx="12" cy="7.5" r="4.6"/></svg>';
const FRUEHER = '<svg class="hakenbild" viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5L8 12l6.5 6.5"/></svg>';
export const HAKEN = '<svg class="hakenbild" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.8 4.8L19.5 7"/></svg>';

/** Rechnung der ganzen Nacht in einzelnen Stücken, umbrochen wird nur dazwischen: 3 − 0,4 − 0,8 + 0,5 */
export const terme = (start, flug) =>
  [
    `<span>${zahl(start / 100)}</span>`,
    ...flug.flatMap((f) => [
      `<span><i>${MINUS}</i>${zahl(f.d / 100)}</span>`,
      ...(f.plus ? [`<span class="plus"><i>+</i>${zahl(f.plus / 100)}</span>`] : []),
    ]),
  ].join(" ");
const stellen = (d) => (d % 100 === 0 ? 0 : d % 10 === 0 ? 1 : 2);

export function baueKraft(r, w) {
  const feld = r.$("feld");
  feld.innerHTML = '<div id="kraft"></div>';
  const k = r.$("kraft");
  let art = "rest",
    voll = 300,
    platzVon = () => "hoehle", // Ort → Schlüssel des Platzes
    beiSchritt = () => {}, // bekommt den Weg, der gerade zu rechnen ist (oder −1)
    unterwegs = false,
    /** Stufe 2. rest: was das Kind sicher weiß, schritte: was davon noch abzuziehen oder dazuzuzählen ist, das älteste zuerst */
    buch = { rest: 300, schritte: [], text: "" },
    /** Stufe 3. felder: [{ was: start, flug oder beeren, ort, platz, weg, plus, war (richtiger Rest), text }], dran: Nummer des offenen Felds */
    zettel = { felder: [], dran: -1 },
    nr = 0; // laufende Anzeige, eine neue löst die alte ab

  const km = (d) => mit(d / 100, "km"),
    zuMathe = (d) => formel(km(d)),
    lesen = (t) => (/^\d+(,\d*)?$/.test(t) ? Math.round(parseFloat(t.replace(",", ".")) * 100) : null),
    kurz = (platz) => ({ kirche: "Kirche", scheuche: "Scheuche", heu: "Heu", beere: "Strauch" })[platz] ?? PLAETZE[platz].split(" ")[1],
    wert = (s) => (s.was === "flug" ? -s.d : s.d),
    offen = () => unterwegs && (art === "zettel" ? zettel.dran > 0 : art === "rechnung" && buch.schritte.length > 0),
    /** Nummer des nächsten leeren Felds, sonst des letzten, −1: Man ist schon dort */
    weiteres = () => {
      const n = zettel.felder.length - 1,
        leer = zettel.felder.findIndex((f, i) => i > zettel.dran && !f.text);
      return leer > 0 ? leer : zettel.dran < n ? n : -1;
    },
    /** Das Feld nach der letzten aufgeschriebenen Zahl: Nur dort fehlt genau eine Rechnung */
    folgendes = () => zettel.felder.findLastIndex((f) => f.text) + 1,
    leereBlaetter = () => {
      buch = { rest: voll, schritte: [], text: "" };
      zettel = { felder: [{ was: "start", war: voll, text: zahl(voll / 100) }], dran: -1 };
    };

  // ---------- Stufe 1
  function leiste(st, vorher = null) {
    // Abgeschnittene Stücke stehen rechts, das letzte ganz außen am Rest
    const stuecke = [...st.flug].reverse()
      .map((f) => `<i style="flex-grow:${Math.min(f.d, f.vorher)}">${f.d >= voll * 0.06 ? zahl(f.d / 100) : ""}</i>`);
    k.innerHTML = `<div class="kopfzeile"><span>Kraft übrig</span><b class="mathe">${km(vorher ?? st.rest)}</b></div>` +
      `<div class="leiste-km"><b style="flex-grow:${Math.max(0.001, st.rest)}"></b>${stuecke.join("")}</div>`;
  }

  // ---------- Stufe 2 und 3
  function tastenAn() {
    const an = offen(),
      p = r.$("pruefe");
    for (const b of r.$("tasten").children) b.disabled = !an;
    p.disabled = !an || (art === "rechnung" ? lesen(buch.text) === null : weiteres() < 0);
  }
  const glied = (zahlen, unten, klasse = "") => `<span class="glied ${klasse}"><b>${zahlen}</b><small>${unten}</small></span>`,
    schild = (s) => (s.was === "flug"
      ? glied(zahl(s.d / 100), `<span class="lang">${wo(s.platz, "zu")}</span><span class="kurz">Flug</span>`, "flug")
      : glied(zahl(s.d / 100), `${BEEREN}Beeren`, "beeren")),
    zeichen = (s) => `<i>${s.was === "flug" ? MINUS : "+"}</i>`;
  /** Die eine offene Rechnung. Was danach noch kommt, wartet klein in der Kopfzeile */
  function schreibeBuch() {
    const [jetzt, ...danach] = buch.schritte;
    r.$("notiz").innerHTML = jetzt && unterwegs
      ? glied(zahl(buch.rest / 100), "übrig") + zeichen(jetzt) + schild(jetzt) + "<i>=</i>" + glied(buch.text, "jetzt übrig", "kasten")
      : glied(jetzt ? "" : km(buch.rest), jetzt ? "" : "übrig", "stand");
    r.$("spaeter").innerHTML = jetzt && unterwegs && danach.length
      ? `<span>danach</span>${danach.slice(0, 3)
        .map((s) => `<b class="mathe ${s.was}">${s.was === "flug" ? MINUS : "+"}\u202f${zahl(s.d / 100)}</b>`).join("")}` +
        (danach.length > 3 ? `<span>und ${danach.length - 3} ${danach.length === 4 ? "weiterer" : "weitere"}</span>` : "")
      : "";
    beiSchritt(jetzt && unterwegs && jetzt.was === "flug" ? jetzt.weg : -1);
    tastenAn();
  }
  /** Zettel: ein Feld je Schritt, beschriftet mit dem Platz. Offen ist genau eins, andere kann man antippen */
  function schreibeZettel() {
    const f = zettel.felder[zettel.dran];
    r.$("notiz").innerHTML = `<button type="button" id="frueher" aria-label="Frühere Felder">${FRUEHER}</button>` + zettel.felder.map((x, i) =>
      `<button type="button" class="glied ${x.was} ${i === zettel.dran && unterwegs ? "kasten" : ""}" data-feld="${i}"${i ? "" : " disabled"}>` +
      `<b>${x.text}</b><small>${x.was === "start" ? "Start" : x.was === "flug" ? kurz(x.platz) : BEEREN + "Beeren"}</small></button>`).join("");
    r.$("was").innerHTML = !f || !unterwegs || !zettel.dran ? "Kraft in km"
      : f.was === "flug" ? `Nach dem Flug <span class="lang">${wo(f.platz, "zu")} </span>übrig, in km`
        : `Mit den Beeren (${formel("+\u202f" + zahl(f.plus / 100))}) übrig, in km`;
    // Nur ganze Felder zeigen, die neuesten: Ältere holt der Pfeil links zurück
    const [frueher, ...felder] = r.$("notiz").children,
      letztes = zettel.dran < 1 ? felder.length - 1 : zettel.dran,
      breit = felder[0].offsetWidth + parseFloat(getComputedStyle(r.$("notiz")).columnGap),
      platz = r.$("notiz").clientWidth - 12,
      alle = felder.length * breit <= platz,
      n = Math.max(1, Math.floor((platz - 44) / breit)),
      ab = alle ? 0 : Math.max(0, Math.min(letztes - (letztes < felder.length - 1 ? 1 : 0), felder.length - n));
    frueher.hidden = !ab;
    felder.forEach((x, i) => (x.hidden = !alle && (i < ab || i >= ab + n)));
    beiSchritt(offen() && f.was === "flug" ? f.weg : -1);
    tastenAn();
  }
  const schreibe = () => (art === "rechnung" ? schreibeBuch() : schreibeZettel());
  const getippt = (t, z) => (z === "weg" ? t.slice(0, -1) : (z === "," ? t && !t.includes(",") : t.length < 4) ? t + z : t);
  function taste(z) {
    if (!offen()) return;
    r.klang.tipp();
    const n = art === "zettel" ? zettel.felder[zettel.dran] : buch;
    n.text = getippt(n.text, z);
    schreibe();
  }
  /** Stufe 2: Stimmt der Rest, geht es mit ihm weiter. Stufe 3: nächstes leeres Feld, ohne Prüfung */
  function pruefe() {
    if (!offen()) return;
    if (art === "zettel") {
      const i = weiteres();
      if (i < 0) return;
      r.klang.tipp();
      zettel.dran = i;
      return schreibe();
    }
    const n = lesen(buch.text),
      s = buch.schritte[0],
      soll = buch.rest + wert(s);
    if (n === null) return;
    if (n === soll) {
      buch.rest = n;
      buch.schritte.shift();
      r.klang.glocke(880);
      const folgt = buch.schritte[0];
      r.satz(!folgt ? `Stimmt, es sind noch ${zuMathe(n)} übrig.`
        : folgt.was === "beeren" ? "Stimmt. Jetzt kommen die Beeren dazu." : `Stimmt. Jetzt kommt der Flug ${wo(folgt.platz, "zu")}.`, true);
    } else {
      r.klang.schade();
      const [a, b] = [buch.rest, s.d].map(stellen),
        kuerzer = a < b ? buch.rest : s.d,
        voller = (kuerzer / 100).toFixed(Math.max(a, b)).replace(".", ",");
      r.satz(`${formel(buch.text)} stimmt nicht. ` + (a === b ? "Rechne noch einmal, Komma unter Komma."
        : `Schreib ${formel(zahl(kuerzer / 100))} als ${formel(voller)} und rechne noch einmal.`), true);
    }
    buch.text = "";
    schreibe();
  }
  r.hoer(k, "click", (e) => {
    const t = e.target.closest("[data-z]"),
      f = e.target.closest("[data-feld]");
    if (t) taste(t.dataset.z);
    else if (e.target.closest("#pruefe")) pruefe();
    else if (e.target.closest("#frueher")) {
      zettel.dran = [...r.$("notiz").children].findIndex((x, i) => i && !x.hidden) - 2; // das Feld vor dem ersten sichtbaren
      r.klang.tipp();
      schreibe();
    }
    else if (f && unterwegs && zettel.felder.length > 1 && +f.dataset.feld) (zettel.dran = +f.dataset.feld), r.klang.tipp(), schreibe();
  });
  r.hoer(window, "keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || !k.isConnected || art === "rest" || !r.$("karte").hidden) return;
    const z = e.key === "Backspace" ? "weg" : e.key === "." ? "," : e.key;
    if (TASTEN.includes(z)) e.composedPath()[0].blur?.(), taste(z);
    else if (e.key === "Enter" && offen() && !r.$("pruefe").disabled) e.preventDefault(), pruefe(); // sonst drückt sie den zuletzt berührten Knopf
  });

  r.beiMass(() => art === "zettel" && zettel.felder.length && schreibeZettel()); // wie viele Felder nebeneinander passen

  const s = {
    /** Darstellung eines Levels: rest, rechnung, zettel. platz: Ort → Schlüssel, schritt: bekommt den Weg zur offenen Rechnung */
    art(a, kraft, platz, schritt) {
      art = a;
      voll = kraft;
      platzVon = platz;
      beiSchritt = schritt;
      leereBlaetter(); // die Felder der alten Karte passen nicht zur neuen
      unterwegs = false;
      r.$("blatt").dataset.anzeige = a;
      if (a === "rest") return;
      k.innerHTML =
        `<div id="zettel"><div class="kopfzeile"><span id="was">Kraft in km</span><span id="spaeter"></span></div>` +
        `<div id="papier"><div id="notiz" class="mathe"></div>` +
        `<button type="button" id="pruefe" aria-label="${a === "rechnung" ? "Rest prüfen" : "Nächstes Feld"}">` +
        `${a === "rechnung" ? HAKEN : PFEIL}</button></div></div>` +
        `<div id="tasten">${TASTEN.map((z) => `<button type="button" class="taste mathe" data-z="${z}"${z === "weg" ? ' aria-label="Löschen"' : ""}>` +
          `${z === "weg" ? LOESCHEN : z}</button>`).join("")}</div>`;
    },
    nacht(st) {
      leereBlaetter();
      s.zeige(st);
    },
    /** fertiger Stand, ohne Bewegung */
    zeige(st) {
      nr++;
      unterwegs = st.phase === "unterwegs";
      if (art === "rest") leiste(st);
      else schreibe();
    },
    /** Flug von alt nach neu: der Rest läuft mit, die Rechnung bekommt ein neues Stück */
    flug(alt, neu, dauer) {
      const f = neu.flug.at(-1);
      unterwegs = neu.phase === "unterwegs";
      if (art === "rechnung") {
        if (unterwegs) buch.schritte.push({ was: "flug", d: f.d, platz: platzVon(f.nach), weg: f.weg });
        return schreibe();
      }
      if (art === "zettel") {
        if (unterwegs) {
          zettel.felder.push({ was: "flug", ort: f.nach, platz: platzVon(f.nach), weg: f.weg, war: alt.rest - f.d, text: "" });
          zettel.dran = folgendes();
        }
        return schreibe();
      }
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
        .then(() => {
          if (zug !== nr) return;
          zahlfeld.innerHTML = km(neu.rest);
          if (unterwegs && !f.plus) zahlfeld.insertAdjacentHTML("beforebegin",
            `<span class="mathe">${zahl(alt.rest / 100)} ${MINUS} ${zahl(f.d / 100)}\u202f=</span>`);
        });
    },
    /** Beeren gegessen: ein eigener Schritt nach dem Flug */
    beeren(st) {
      const { plus, nach } = st.flug.at(-1);
      if (art === "rechnung") buch.schritte.push({ was: "beeren", d: plus });
      if (art === "zettel") {
        zettel.felder.push({ was: "beeren", ort: nach, plus, war: st.rest, text: "" });
        if (zettel.felder[zettel.dran].text) zettel.dran = folgendes();
      }
      s.zeige(st);
    },
    /** Zettel am Morgen: erstes falsches Feld { stand, war, was, ort } oder null, leere Felder, alle Felder. Ohne Zettel null */
    urteil() {
      if (art !== "zettel" || zettel.felder.length < 2) return null;
      const alle = zettel.felder.slice(1).map((f) => ({ ...f, stand: lesen(f.text) }));
      // Beeren gleich mitgerechnet und das zweite Feld leer gelassen: auch richtig
      alle.forEach((f, i) => {
        const b = alle[i + 1];
        if (b?.was === "beeren" && b.stand === null && f.stand === b.war) (f.stand = f.war), (b.stand = b.war);
      });
      return {
        falsch: alle.find((f) => f.stand !== null && f.stand !== f.war) ?? null,
        leer: alle.filter((f) => f.stand === null).length,
        alle: alle.length,
      };
    },
    /** aufheben, solange die Erklärung läuft */
    sichere: () => structuredClone({ buch, zettel }),
    lade: (x) => ({ buch, zettel } = x),
    /** nur für Prüfungen: was dasteht und was ins offene Feld gehört */
    inhalt: () => ({
      felder: art === "zettel" ? zettel.felder.map((f) => f.text) : null,
      soll: !offen() ? null : zahl((art === "zettel" ? zettel.felder[zettel.dran].war : buch.rest + wert(buch.schritte[0])) / 100),
      text: art === "rest" ? null : r.$("notiz").innerText.replace(/\s+/g, " "),
    }),
    beende: () => nr++,
  };
  return s;
}
