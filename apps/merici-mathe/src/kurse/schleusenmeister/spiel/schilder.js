// Zahlen und Knöpfe über der Bühne: Höhen, Ziel, alte Wasserstände, Tore, Rechnung. Nichts verdeckt eine Zahl.
import { breite } from "./regeln.js";
import { zahl } from "../../spielwerk/satz.js";

export const TOR = "ABCD";
export const WORT = { min: "mindestens", max: "höchstens", genau: "genau" };
/** höchstens zwei Nachkommastellen */
export const genau2 = (h) => Math.abs(h * 100 - Math.round(h * 100)) < 1e-6;
export const auf2 = (h) => zahl(Math.round(h * 100) / 100);
const RAND = 2; // Abstand zwischen zwei Schildern in Pixeln
const DOPPELT = 17.6; // dm, über dem höchsten Wasser

export function baueSchilder(r, s, { klein, waehle }) {
  const S = r.$("schilder");
  let c = null, // Kanal, zu dem die Schilder gehören
    hoehe = [],
    tor = [],
    alt = [], // { i, h, e }, neueste zuerst
    doppelt = [],
    ziel = null,
    formel = null,
    dran = null; // Tor, über dem die Rechnung steht

  /** gerundete Höhen mit ≈, am Handy nur mit einer Nachkommastelle */
  const kurz = (h) => (genau2(h) ? auf2(h) : "≈" + (klein.matches ? zahl(Math.round(h * 10) / 10) : " " + auf2(h)));
  const schild = (klasse, html, art = "div") => {
    const e = document.createElement(art);
    e.className = "schild " + klasse;
    e.innerHTML = html;
    S.append(e);
    return e;
  };
  /** Mitte des Schilds auf p, gibt den belegten Kasten zurück */
  function setz(e, p) {
    e.style.transform = `translate(-50%, -50%) translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`;
    return kasten(p, e.offsetWidth, e.offsetHeight);
  }
  const kasten = (p, b, h) => ({ l: p.x - b / 2, r: p.x + b / 2, o: p.y - h / 2, u: p.y + h / 2 });
  const trifft = (a, b) => a.l < b.r + RAND && b.l < a.r + RAND && a.o < b.u + RAND && b.o < a.u + RAND;
  const zeig = (e, da) => (e.style.visibility = da ? "" : "hidden");

  function becken(i, h, belegt) {
    const boot = i === c.boot,
      links = s.amBecken(i, 0, 0).x + (boot ? Math.max(9, s.pixel().becken * 0.09) : 3), // neben der Messlatte
      rechts = s.amBecken(i, 0, 1).x - 2,
      spiegel = s.amBecken(i, h[i]).y,
      boden = s.amBecken(i, 0).y,
      e = hoehe[i],
      b = e.offsetWidth,
      g = e.offsetHeight,
      da = [...belegt],
      marken = [];
    const otter = boot && {
      l: s.amBecken(i, 0, 0.32).x,
      r: s.amBecken(i, 0, 0.62).x,
      o: spiegel - s.pixel().becken * 0.62,
      u: spiegel - s.pixel().becken * 0.14,
    };
    if (otter) da.push(otter);
    // jede alte Marke steht genau auf ihrer Linie, dicht liegende nebeneinander
    for (const a of alt.filter((x) => x.i === i)) {
      const w = a.e.offsetWidth,
        p = { x: links + w / 2, y: s.amBecken(i, a.h).y };
      for (let n = 0; n < 9; n++) {
        const k = da.find((x) => trifft(kasten(p, w, a.e.offsetHeight), x));
        if (!k) break;
        p.x = k.r + RAND + 0.5 + w / 2;
      }
      let passt = p.x + w / 2 <= rechts;
      if (boot && !passt && !marken.length) ((p.x = links + w / 2), (passt = true)); // der Endstand steht immer da, zur Not vor dem Otter
      zeig(a.e, passt);
      if (passt) (da.push(setz(a.e, p)), marken.push({ e: a.e, k: da.at(-1) }));
    }
    if (otter) da.splice(da.indexOf(otter), 1);
    if (!e.textContent) return;
    // die Höhe steht im Wasser, möglichst dicht unter der Oberfläche; findet sie keinen Platz, weicht die älteste Marke
    const oben = spiegel + (boot ? s.pixel().becken * (klein.matches ? 0.14 : 0.13) : 0) + g * 0.72,
      mitte = (links + rechts) / 2,
      ys = Array.from({ length: 40 }, (_, j) => oben + j * 3).filter((y, j) => !j || y + g / 2 < boden),
      xs = [mitte, rechts - b / 2 - 2, links + b / 2 + 2];
    const orte = ys.flatMap((y) => xs.map((x) => ({ x, y: Math.min(y, boden - g * 0.5) }))),
      frei = (liste) => orte.find((q) => !liste.some((k) => trifft(kasten(q, b, g * 0.8), k))),
      striche = alt
        .filter((x) => x.i === i)
        .map((a) => s.amBecken(i, a.h).y)
        .map((y) => ({ l: links, r: rechts, o: y - g * 0.12, u: y + g * 0.12 }));
    for (;;) {
      const p = frei([...da, ...striche]) ?? frei(da); // möglichst auch nicht durchgestrichen
      if (p || !marken.length) return void setz(e, p ?? { x: mitte, y: Math.min(oben, boden - g * 0.5) });
      const weg = marken.pop();
      zeig(weg.e, false);
      da.splice(da.indexOf(weg.k), 1);
    }
  }
  function stelle() {
    if (!s.steht() || !c || S.classList.contains("weg")) return;
    const h = s.hoehen(),
      B = r.$("bild").clientWidth;
    tor.forEach((e, t) => setz(e, s.amTor(t)));
    // Das Zielschild sitzt links an der Messlatte und zeigt mit der Spitze auf die Marke
    const z = s.amBecken(c.boot, c.ziel.h, 0);
    z.x = Math.max(ziel.offsetWidth / 2 + 2, z.x - ziel.offsetWidth / 2 - 4);
    const belegt = [setz(ziel, z)];
    for (const { i, e } of doppelt)
      belegt.push(setz(e, i === c.boot ? s.amBecken(i, DOPPELT - (klein.matches ? 0.8 : 0), 0.84) : s.amBecken(i, DOPPELT)));
    for (let i = 0; i < c.h.length; i++) becken(i, h, belegt);
    if (dran !== null) {
      const p = s.amTor(dran),
        b = formel.offsetWidth / 2 + 6;
      p.x = Math.max(b, Math.min(B - b, p.x));
      p.y = Math.max(r.frei().y + formel.offsetHeight / 2, p.y);
      setz(formel, p);
    }
  }
  s.w.jeBild(stelle);

  const t = {
    /** Schilder für einen Kanal, alte: Wasserstände des letzten Laufs { i, h } in der Reihenfolge des Laufs */
    baue(kanal, alte = []) {
      S.innerHTML = "";
      S.classList.remove("weg");
      c = kanal;
      dran = null;
      hoehe = c.h.map(() => schild("hoehe", ""));
      doppelt = c.h
        .map((_, i) => ({ i }))
        .filter(({ i }) => breite(c, i) > 1)
        .map(({ i }) => ({ i, e: schild("doppelt", i === c.boot ? "doppelt<br>breit" : "doppelt breit") }));
      ziel = schild("ziel", `<small>${WORT[c.ziel.art]}</small><b>${zahl(c.ziel.h)}</b>`);
      alt = alte.map((l) => ({ ...l, e: schild("alt", kurz(l.h)) })).reverse();
      formel = schild("formel mathe", "");
      formel.hidden = true;
      tor = c.h.slice(1).map((_, i) => {
        const b = schild("torknopf", TOR[i], "button");
        b.type = "button";
        b.setAttribute("aria-label", `Tor ${TOR[i]} öffnen`);
        b.append(document.createElement("small")); // an welcher Stelle das Tor aufgeht
        b.addEventListener("click", (e) => waehle(i, e.timeStamp));
        return b;
      });
      t.zahlen(c.h);
      stelle();
    },
    /** Höhen in den Becken, null blendet sie aus */
    zahlen(h) {
      hoehe.forEach((e, i) => {
        e.innerHTML = h ? kurz(h[i]) : "";
        e.classList.toggle("eng", !!h && !genau2(h[i]));
        e.classList.remove("still");
      });
    },
    /** beide Becken an einem offenen Tor zeigen keine Zahl */
    still: (i) => (hoehe[i].classList.add("still"), hoehe[i + 1].classList.add("still")),
    /** Rechnung über Tor i, mit fertig() erscheint das Ergebnis; null räumt sie weg */
    rechnung(i, html = "") {
      dran = i;
      formel.hidden = i === null;
      formel.classList.remove("da");
      if (i !== null) formel.innerHTML = html;
      stelle();
    },
    fertig: () => formel.classList.add("da"),
    weg: () => S.classList.add("weg"),
    tore: () => tor,
    /** an jedem Tor, wann es dran ist („1. 3.“). lockt: Die Knöpfe zeigen, dass man sie antippen kann */
    marken(folge, lockt = false) {
      tor.forEach((b, t) => {
        b.lastChild.textContent = folge.flatMap((x, i) => (x === t ? [i + 1 + "."] : [])).join(" ");
        b.classList.toggle("lockt", lockt);
      });
    },
    /** alle Tore einmal hervorheben */
    winke() {
      for (const b of tor) {
        b.classList.remove("winkt");
        void b.offsetWidth;
        b.classList.add("winkt");
      }
    },
    /** Tor unter dem Punkt der Bühne oder null */
    torBei(x, y) {
      if (!c || S.classList.contains("weg")) return null;
      const oben = s.amTor(0).y,
        unten = s.amBecken(0, 0).y,
        nah = tor.map((_, t) => ({ t, d: Math.abs(s.amTor(t).x - x) })).sort((a, b) => a.d - b.d)[0];
      return y > oben && y < unten && nah.d < 24 ? nah.t : null;
    },
    laeuft: (ja) => S.classList.toggle("laeuft", ja),
  };
  return t;
}
