// Beschriftung der Straße: Steine und Abdrücke in Metern, U und b als Strecken auf der Straße.
// Passt die ganze Straße ins Bild, hängen die Schilder unter dem Maßband.
// Sonst stehen sie in einem Plan über der Bühne (gleicher Maßstab für alles).
import { zahl } from "../../spielwerk/satz.js";
import { FARBEN } from "./szene.js";
import { DRUCK, LANG, STEIN } from "./regeln.js";

const css = (n) => "#" + FARBEN[n].toString(16).padStart(6, "0"),
  NS = "http://www.w3.org/2000/svg",
  KATZE = "M-7 4c-1-6 1-9 6-9 2 0 3 1 4 2l1-3 2 2h2l2-2 .5 4c.5 3-1 5-3 5.5L6 6H-6C-9 6-10 4-9.5 2z",
  GANS = "M-9-1C-7 3-6 6 0 6 5 6 7 3 6.5 0L6.5-6l3 .8-2-2.8C6-9 4-8 4.5-5L4-1C2-3-3-3-9-1z";

export function baueSchilder(r, sz) {
  const box = r.$("schilder");
  box.innerHTML = `<svg id="strecken"></svg><div id="plan"><svg></svg></div><div id="steine"></div><div id="drucke"></div>`;
  const q = (s) => box.querySelector(s),
    plan = q("#plan"),
    svg = q("#plan svg"),
    strecken = q("#strecken");
  let lage = null,
    steine = [], // { e, x }
    drucke = [], // { e, x, rang }
    stand = null,
    strich = null, // { r, bs: [b], k } gezeichnete Strecken
    mass = { zeile: 28, druck: 24 };

  const klein = () => r.frei().b < 560 || r.frei().h < 420;
  /** Maße: Zeilen für Steine und Abdrücke, Höhe des Plans */
  function layout() {
    const f = r.frei(),
      weit = f.b >= 1000,
      k = klein();
    mass = k ? { zeile: 23, druck: 20 } : { zeile: 30, druck: 26 };
    box.classList.toggle("klein", k);
    box.classList.toggle("weit", weit);
    plan.hidden = weit;
    if (weit) {
      sz.rahmen(0, mass.zeile + 2 * mass.druck + 14, false, k);
      return;
    }
    const rand = k ? 6 : 12,
      zeilen = f.b < 560 ? 2 : 1,
      band = k ? 20 : 26,
      hoch = 6 + zeilen * mass.zeile + band + (k ? 17 : 22) + 2 * mass.druck + 2;
    Object.assign(mass, { x: f.x + rand, b: f.b - 2 * rand, y: f.y + 2, hoch, zeilen, band, oben: 4 + zeilen * mass.zeile });
    Object.assign(plan.style, { left: mass.x + "px", top: mass.y + "px", width: mass.b + "px", height: hoch + "px" });
    sz.rahmen(hoch + 4, 4, true, k);
  }
  const imPlan = (x) => 16 + ((x + 0.15) / (LANG + 0.3)) * (mass.b - 32),
    px = (m) => (m / (LANG + 0.3)) * (mass.b - 32);

  function malePlan() {
    if (!lage || !sz.folgt()) return;
    const { oben: y, band, b, hoch } = mass;
    let s = `<rect class="band" x="4" y="${y}" width="${b - 8}" height="${band}" rx="3"/>`;
    for (const t of lage.tiere)
      s += `<rect class="decke ${t.art}" x="${imPlan(t.von)}" y="${y}" width="${px(t.bis - t.von)}" height="${band}"/>` +
        `<path class="tier" d="${t.art === "katze" ? KATZE
          : GANS}" transform="translate(${imPlan((t.von + t.bis) / 2)} ${y + band / 2 + 1}) scale(${band / 21})"/>`;
    lage.steine.forEach((q, i) => {
      const f = stand?.farben[i] ?? [],
        zwei = q.farben === 2,
        x = imPlan(q.x - STEIN),
        w = px(2 * STEIN);
      if (zwei)
        for (const j of [0, 1])
          s +=
            `<rect class="stein" x="${x}" y="${y + 2 + (j * (band - 4)) / 2}" width="${w}" height="${(band - 4) / 2 - 0.7}" ` +
            `style="${f[j] != null ? `fill:${css(f[j])}` : ""}"/>`;
      else s += `<rect class="stein" x="${x}" y="${y + 2}" width="${w}" height="${band - 4}" style="${f[0] != null ? `fill:${css(f[0])}` : ""}"/>`;
    });
    for (let m = 0; m <= LANG; m++) {
      const x = imPlan(m),
        gross = m % 5 === 0;
      s += `<path class="tick" d="M${x} ${y + band}v${gross ? 6 : 3.5}"/>`;
      if (gross) s += `<text class="skala" x="${x}" y="${y + band + (klein() ? 16.5 : 21)}">${m}</text>`;
    }
    for (const d of drucke) s += `<ellipse class="${d.blass ? "blass" : ""}" cx="${imPlan(d.x)}" cy="${y + band / 2}" rx="${Math.max(3,
      px(DRUCK))}" ry="${band / 2 - 3}" style="fill:${css(d.farbe)}"/>`;
    s += `<g id="marke"><circle r="4.5"/></g>`;
    svg.setAttribute("viewBox", `0 0 ${b} ${hoch}`);
    svg.innerHTML = s;
    radMarke();
  }
  let markeX = -1;
  function radMarke() {
    const m = svg.querySelector("#marke");
    if (m) m.setAttribute("transform", `translate(${imPlan(sz.rad.x)} ${mass.oben + mass.band + 1})`);
  }

  /** Schilder in Zeilen: was sich überlappt, rutscht eine Zeile weiter, was nicht mehr passt, fällt weg (Unwichtiges zuerst) */
  function reihe(liste, ort, zeilen, hoehe) {
    const voll = Array.from({ length: zeilen }, () => []);
    for (const s of [...liste].sort((a, b) => (a.rang ?? 0) - (b.rang ?? 0) || a.x - b.x)) {
      const p = ort(s.x),
        halb = s.e.offsetWidth / 2 + 1,
        [l, e] = sz.folgt() ? [mass.x + 3, mass.x + mass.b - 3] : [2, r.frei().b - 2],
        x = Math.max(l + halb, Math.min(e - halb, p.x));
      const z = voll.findIndex((v) => v.every(([a, b]) => x + halb <= a || x - halb >= b));
      s.e.style.visibility = z < 0 ? "hidden" : "";
      if (z < 0) continue;
      voll[z].push([x - halb, x + halb]);
      s.e.style.transform = `translate(${x}px, ${p.y + z * hoehe}px) translate(-50%, 0)`;
    }
  }
  function lege() {
    if (!lage) return;
    if (sz.folgt()) {
      const y = mass.y,
        o = (dy) => (x) => ({ x: mass.x + imPlan(x), y: y + dy });
      // Steine über dem Band: unterste Zeile zuerst
      reihe(steine, (x) => ({ x: mass.x + imPlan(x), y: y + mass.oben - mass.zeile }), mass.zeilen, -mass.zeile);
      reihe(drucke.filter((d) => d.e), o(mass.oben + mass.band + (klein() ? 17 : 22)), 2, mass.druck);
      malePlan();
    } else {
      const o = (dy) => (x) => {
        const p = sz.amBand(x);
        return { x: p.x, y: p.y + dy };
      };
      reihe(steine, o(5), 2, mass.zeile);
      reihe(drucke.filter((d) => d.e), o(9 + mass.zeile), 2, mass.druck);
    }
    maleStrecken();
  }
  function maleStrecken() {
    let s = "";
    if (strich) {
      const { U, bs, k } = strich,
        zwei = bs.length > 1,
        voll = [], // belegte Plätze für Buchstaben
        reihenfolge = bs.map((b, i) => ({ b, i })).sort((p, q) => p.b - q.b),
        lang = reihenfolge.at(-1),
        k0 = klein(),
        gross = k0 ? 1 : parseFloat(getComputedStyle(box).fontSize) / 17.6, // Beamer: Buchstaben wachsen mit der Schrift
        vorn = k0 ? 0.68 : 0.8;
      const linie = (von, bis, z, art, name, ab = von) => {
        const a = sz.aufSpur(von, z),
          e = sz.aufSpur(bis, z);
        if (Math.abs(e.x - a.x) < 9) return;
        const d = `M${a.x} ${a.y - 6}v12M${a.x} ${a.y}H${e.x}M${e.x} ${e.y - 6}v12`,
          l = Math.max(sz.aufSpur(ab, z).x, 0),
          m = (l + Math.min(e.x, r.frei().b)) / 2;
        s += `<path class="saum" d="${d}"/><path class="${art}" d="${d}"/>`;
        if (e.x - l > 34 && voll.every((x) => Math.abs(x - m) > 32)) {
          voll.push(m);
          namen += `<g transform="translate(${m} ${a.y}) scale(${gross})">` +
            `<rect class="feld" x="${k0 ? -11 : -14}" y="${k0 ? -9 : -12}" width="${k0 ? 22
            : 28}" height="${k0 ? 18 : 24}" rx="6"/><text class="${art}" y="${k0 ? 5 : 6}">${name}</text></g>`;
        }
      };
      let namen = "";
      // Der längere Bogen liegt vorn, an ihn schließt U an
      reihenfolge.forEach(({ b, i }, n) => {
        const z = !zwei ? vorn : n ? vorn + 0.15 : vorn - 0.13;
        linie(0, b * Math.min(1, k * 2), z, "b", zwei ? `b<tspan class="tief" dy="4">${i + 1}</tspan>` : "b", n ? reihenfolge[0].b : 0);
      });
      if (k > 0.5 && lang.b + U <= LANG + 0.01) linie(lang.b, lang.b + U * (k * 2 - 1), zwei ? vorn + 0.15 : vorn, "u", "U");
      s += namen;
    }
    strecken.innerHTML = s;
  }
  sz.beiKamera(() => (sz.folgt() ? maleStrecken() : lege()));
  sz.w.jeBild(() => {
    if (!sz.folgt() || Math.abs(markeX - sz.rad.x) < 0.01) return;
    markeX = sz.rad.x;
    radMarke();
  });
  r.hoer(plan, "pointerdown", (e) => {
    const x = ((e.clientX - plan.getBoundingClientRect().left - 16) / (mass.b - 32)) * (LANG + 0.3);
    void sz.schaue(x);
  });

  function faerbe() {
    steine.forEach((s, i) => {
      const f = stand.farben[i],
        zwei = lage.steine[i].farben === 2,
        c = f.map(css);
      s.e.classList.toggle("bunt", f.length > 0);
      s.e.style.background = !f.length ? "" : zwei ? `linear-gradient(90deg, ${c[0]} 50%, ${c[1] ?? "#dfe3e6"} 50%)` : c[0];
      s.e.classList.toggle("dunkel", f.includes(2) || (zwei && f.length === 1));
    });
  }
  let alt = "";
  return {
    neueLage(l, st) {
      lage = l;
      stand = st;
      strich = null;
      drucke = [];
      q("#drucke").innerHTML = "";
      q("#steine").innerHTML = l.steine.map((s) => `<span class="${s.farben === 2 ? "zwei" : ""}">${zahl(s.x)}</span>`).join("");
      steine = [...q("#steine").children].map((e, i) => ({ e, x: l.steine[i].x }));
      faerbe();
      lege();
    },
    /** neue Größe */
    mass() {
      const f = r.frei(),
        neu = [f.x, f.y, f.b, f.h].map(Math.round).join();
      if (neu === alt) return;
      alt = neu;
      layout();
      lege();
    },
    stand(st) {
      stand = st;
      faerbe();
      lege();
    },
    /** Abdruck im Plan, Meterzahl erst mit beschrifte */
    druck(x, farbe) {
      drucke.push({ x, farbe });
      if (sz.folgt()) malePlan();
    },
    /** Metermarken des letzten Laufs. wichtig(p) = 0 zuerst */
    beschrifte(liste, farbe, wichtig) {
      const box = q("#drucke");
      box.innerHTML = "";
      drucke.forEach((d) => (d.e = null));
      for (const p of liste) {
        const e = document.createElement("span");
        e.innerHTML = `<i style="background:${css(farbe)}"></i>${p.x.toFixed(1).replace(".", ",")}`;
        box.append(e);
        const da = drucke.findLast((d) => d.x === p.x && !d.e);
        if (da) Object.assign(da, { e, rang: wichtig(p) });
      }
      lege();
    },
    /** Spuren des Laufs verwaschen */
    blass(ab) {
      drucke.forEach((d, i) => i >= ab && (d.blass = true));
      lege();
    },
    zahlDrucke: () => drucke.length,
    ohneMarken() {
      q("#drucke").innerHTML = "";
      drucke.forEach((d) => (d.e = null));
      strich = null;
      lege();
    },
    leere() {
      drucke = [];
      q("#drucke").innerHTML = "";
      strich = null;
      lege();
    },
    /** b vom Start bis zum ersten Abdruck, U bis zum nächsten desselben Kleckses */
    strecken(U, bs) {
      strich = { U, bs, k: 0 };
      return sz.w.lauf(0.7, (k) => {
        if (!strich) return;
        strich.k = k;
        maleStrecken();
      });
    },
    /** Rechteck um die Strecke U für die Einführung */
    ortU() {
      if (!strich) return null;
      const lang = Math.max(...strich.bs),
        a = sz.aufSpur(lang, 0.8),
        e = sz.aufSpur(lang + strich.U, 0.8);
      return { x: a.x, y: a.y - 14, b: e.x - a.x, h: 28 };
    },
    gemeint(liste) {
      steine.forEach((s, i) => s.e.classList.toggle("gemeint", liste.includes(i)));
    },
    planUnten: () => (sz.folgt() ? mass.y + mass.hoch : 0),
  };
}
