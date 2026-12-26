// Zahlen am Schacht: Messlatte, Goldtiefen rechts, Marken der Fahrten links. Liegen zwei zu dicht, rücken sie auseinander, eine Linie
// zeigt die wahre Tiefe.
import { mit } from "../../spielwerk/satz.js";
import { ROEMISCH } from "./tafel.js";

export function baueSchilder(r, sz) {
  const feld = r.$("schilder");
  feld.innerHTML = '<svg id="linien"></svg><div id="skala"></div><div id="marken"></div><div id="tiefen"></div>';
  const linien = r.$("linien"),
    skala = r.$("skala"),
    marken = r.$("marken"),
    tiefen = r.$("tiefen");
  let gold = [],
    fahrten = [];
  const schild = (eltern, art, html) => {
    const e = document.createElement("div");
    e.className = art;
    e.innerHTML = html;
    eltern.append(e);
    return e;
  };
  /** Mitten so verschieben, dass zwischen ihnen mindestens der Abstand a bleibt */
  function verteile(l, a, oben, unten) {
    l.sort((p, q) => p.soll - q.soll);
    for (const e of l) e.y = e.soll;
    for (let n = 0; n < 60; n++) {
      let ruhig = true;
      for (let i = 1; i < l.length; i++) {
        const f = a - (l[i].y - l[i - 1].y);
        if (f > 0.2) ((l[i - 1].y -= f / 2), (l[i].y += f / 2), (ruhig = false));
      }
      for (const e of l) e.y = Math.min(unten, Math.max(oben, e.y));
      if (ruhig) break;
    }
  }
  function stelle() {
    if (!gold.length) return;
    const f = r.frei(), eng = f.b < 520, u = sz.einheit(), links = sz.latteLinks(), pfade = [];
    feld.classList.toggle("eng", eng);
    for (const e of skala.children) {
      const o = sz.skalaOrt(+e.dataset.d);
      Object.assign(e.style, { left: o.x + "px", top: o.y + "px" });
    }
    const unten = f.y + f.h - 14, hoehe = (l) => (l[0]?.e.offsetHeight ?? 20) + 3;
    for (const m of fahrten) m.soll = sz.skalaOrt(m.d).y;
    verteile(fahrten, hoehe(fahrten), sz.skalaOrt(0).y + 8, unten);
    for (const m of fahrten) {
      const x = Math.max(links - (eng ? 6 : 16), m.e.offsetWidth + 2);
      Object.assign(m.e.style, { left: x + "px", top: m.y + "px" });
      pfade.push(`<path d="M${x} ${m.y}L${links} ${m.soll}H${links + 0.52 * u}"/>`);
    }
    for (const g of gold) {
      g.ort = sz.goldOrt(g.d);
      g.soll = g.ort.y - 0.33 * u * sz.nische();
    }
    verteile(gold, hoehe(gold), 0, unten);
    for (const g of gold) {
      const x = Math.min(g.ort.x + 0.56 * u * sz.nische() + (eng ? 0 : 6), f.x + f.b - g.e.offsetWidth - 2);
      Object.assign(g.e.style, { left: x + "px", top: g.y + "px" });
    }
    linien.innerHTML = pfade.join("");
  }
  r.beiMass(stelle);
  return {
    neu(lage) {
      skala.innerHTML = marken.innerHTML = tiefen.innerHTML = "";
      fahrten = [];
      for (let d = 10; d <= lage.tief; d += 10) schild(skala, "strich mathe", d).dataset.d = d;
      gold = lage.gold.map((d) => ({ d, e: schild(tiefen, "tiefe mathe", `${d}<span class="m">${"\u202f"}m</span>`) }));
      stelle();
    },
    marke(nr, d, neu) {
      fahrten.push({ nr, d, e: schild(marken, "marke mathe" + (neu ? " neu" : " alt"),
        `<b>${ROEMISCH[nr]}</b><span class="m">${mit(d, "m")}</span>`) });
      stelle();
    },
    geholt: (d) => gold.find((g) => g.d === d)?.e.classList.add("weg"),
    blass: (an) => feld.classList.toggle("blass", an),
  };
}
