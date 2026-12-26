// Zahlen und Gleichungen auf der Tafel. Jedes Schild sucht sich einen Platz, an dem es nichts verdeckt.
// Alle Orte in Kästchen: [x, y, halbe Breite, halbe Höhe, Gewicht].
import { STEIN } from "./teile.js";

const T = 5.55,
  R = 6.55;
const deckt = ([x, y, b, h], voll) =>
  voll.reduce((s, [vx, vy, vb, vh, w]) => {
    const dx = Math.min(x + b, vx + vb) - Math.max(x - b, vx - vb),
      dy = Math.min(y + h, vy + vh) - Math.max(y - h, vy - vh);
    return dx > 0 && dy > 0 ? s + w * (0.2 + dx * dy) : s;
  }, 0);

/** Läuft die Gerade durch das Schild? */
const kreuzt = ([x, y, b, h], g) => Math.abs(y - g.m * x - g.b) < Math.abs(g.m) * b + h;

export function baueSchilder(r, szene) {
  const wo = r.$("schilder"),
    liste = document.createElement("div"),
    chips = Object.fromEntries(["b", "rechts", "hoch", "daneben"].map((art) => [art, neu("chip " + art)]));
  liste.id = "liste";
  wo.append(liste);
  let spuren = [], // { el, m, b, ort }
    strecke = null; // { x, y, ort }: wozu das Schild daneben gehört und wo es liegt

  function neu(klasse) {
    const e = document.createElement("div");
    e.className = klasse;
    e.hidden = true;
    wo.append(e);
    return e;
  }
  function lege(e, x, y) {
    const p = szene.schirm(x, y);
    e.style.left = p.x + "px";
    e.style.top = p.y + "px";
  }
  function mass(e) {
    e.hidden = false;
    return [e.offsetWidth / 2 / szene.einheit() + 0.04, e.offsetHeight / 2 / szene.einheit() + 0.04];
  }
  /** Bester von mehreren Orten [x, y, Aufschlag] */
  function platz(orte, b, h, voll) {
    let top = Infinity,
      wahl = null;
    for (const [x, y, k = 0] of orte) {
      if (Math.abs(x) + b > R || Math.abs(y) + h > T) continue;
      const s = k + deckt([x, y, b, h], voll);
      if (s < top) ((top = s), (wahl = [x, y]));
    }
    return wahl;
  }
  /** Achsenzahlen. Die in Höhe b ist ausgeblendet, dort steht das Schild von b */
  const achsen = (b) => [
    ...[-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6].map((x) => [x, -0.52, 0.28, 0.2, 3]),
    ...[-5, -4, -3, -2, -1, 1, 2, 3, 4, 5].filter((y) => y !== b).map((y) => [-0.45, y, 0.26, 0.24, 3]),
  ];
  const dinge = (da) => da.map((t) => [t.x, t.y, STEIN + 0.04, STEIN + 0.04, 8]);

  function spurOrt(s, da) {
    const [b, h] = mass(s.el),
      laenge = Math.hypot(1, s.m),
      weg = (Math.abs(s.m) * b + h) / laenge + 0.07, // so weit weg berührt das Schild die Gerade nicht
      voll = [
        ...dinge(da),
        ...achsen(),
        [0, 0, 0.8, T, 2],
        [0, 0, R, 0.05, 3],
        [6.36, 0.45, 0.2, 0.25, 5],
        ...(s.besetzt ? [s.besetzt] : []),
        ...spuren.filter((q) => q !== s && q.ort).map((q) => [...q.ort, 9]),
      ],
      orte = [];
    for (let x = -R; x <= R; x += 0.2)
      for (const seite of [1, -1]) {
        const y = s.m * x + s.b;
        if (Math.abs(y) > T) continue;
        // am liebsten weit außen, rechts vor links
        orte.push([x - (seite * weg * s.m) / laenge, y + (seite * weg) / laenge, 0.5 - Math.hypot(x, y - s.b) * 0.05 + (x < 0 ? 0.12 : 0)]);
      }
    // andere Geraden sollen nicht durch die Schrift laufen
    for (const o of orte) for (const q of spuren) if (q !== s && kreuzt([...o.slice(0, 2), b, h], q)) o[2] += 6;
    const ort = platz(orte, b, h, voll) ?? [s.m > 0 ? 4 : -4, 5];
    s.ort = [...ort, b, h];
    lege(s.el, ...ort);
  }

  function legeDaneben(da = []) {
    chips.daneben.hidden = !strecke || szene.schmal();
    if (strecke) strecke.ort = null;
    if (chips.daneben.hidden) return;
    const { x, y } = strecke,
      [b, h] = mass(chips.daneben),
      seite = x > 5 ? -1 : 1,
      orte = [seite, -seite].flatMap((s, i) => [0, 0.3, -0.3, 0.5, -0.5].map((d, k) => [x + s * (b + 0.12), y + d, 0.1 * i + 0.02 * k]));
    for (const o of orte) for (const g of spuren) if (kreuzt([o[0], o[1], b, h], g)) o[2] += 1;
    const ort =
      platz(orte, b, h, [...dinge(da), ...achsen(), [0, 0, 0.6, T, 1], ...spuren.filter((g) => g.ort).map((g) => [...g.ort, 9])]) ?? orte[0];
    strecke.ort = [ort[0], ort[1], b, h];
    lege(chips.daneben, ort[0], ort[1]);
  }

  const schilder = {
    leere() {
      strecke = null;
      for (const s of spuren) s.el.remove();
      spuren = [];
      liste.innerHTML = "";
      for (const c of Object.values(chips)) c.hidden = true;
      for (const e of wo.querySelectorAll(".plus")) e.remove();
    },
    /** Gleichung einer geschossenen Geraden: am Handy in der Liste, sonst an der Geraden. besetzt: ein Platz, der frei bleiben soll */
    spur(html, farbe, m, b, da, besetzt) {
      const el = neu("spur");
      el.innerHTML = html;
      el.style.color = farbe;
      spuren.push({ el, m, b, besetzt, ort: null });
      schilder.ordne(da);
    },
    ordne(da) {
      const schmal = szene.schmal();
      wo.classList.toggle("schmal", schmal);
      // Eine neue Gerade läuft durch ein altes Schild: Es sucht sich einen neuen Platz
      for (const s of spuren) if (s.ort && spuren.some((q) => q !== s && kreuzt(s.ort, q))) s.ort = null;
      for (const s of spuren) {
        if (schmal && s.el.parentNode !== liste) liste.append(s.el);
        if (!schmal && s.el.parentNode !== wo) wo.append(s.el);
        s.el.hidden = false;
        if (schmal) s.ort = null;
        else if (!s.ort || Math.abs(s.fuer / szene.einheit() - 1) > 0.06) (spurOrt(s, da), (s.fuer = szene.einheit()));
        else lege(s.el, s.ort[0], s.ort[1]);
      }
      legeDaneben(da);
      // Am Handy steht die Liste unter der Tafel, quer im Bedienfeld
      const quer = r.frei().b < r.$("blatt").clientWidth * 0.9;
      if (quer && liste.parentNode === wo) r.$("satz").after(liste);
      if (!quer && liste.parentNode !== wo) wo.append(liste);
      liste.removeAttribute("style");
      liste.className = spuren.length > 4 ? "viele" : "";
      if (schmal && !quer) {
        const unten = szene.schirm(-6.6, -5.75),
          f = r.frei();
        Object.assign(liste.style, { left: f.x + 8 + "px", top: unten.y + 8 + "px", width: f.b - 16 + "px" });
      }
    },
    /** Zahlen an der Kanone: b auf der y-Achse und die beiden Seiten des Steigungsdreiecks. dreieck: { rechts, hoch, nach, auf } oder null */
    kanone({ b, bText, dreieck, da }) {
      const an = !szene.schmal();
      chips.b.hidden = !an;
      chips.rechts.hidden = chips.hoch.hidden = !an || !dreieck;
      if (!an) return;
      const seite = Math.sign(dreieck?.rechts ?? 1),
        voll = [
          ...[...dinge(da), ...achsen(b), [0, b, 0.55, 0.4, 9], [0, b + 0.4, 0.3, 0.35, 9]],
          ...spuren.filter((q) => q.ort).map((q) => [...q.ort, 9]),
          ...(strecke?.ort ? [[...strecke.ort, 9]] : []),
        ];
      const zeige = (c, html, orte) => {
        if (c.innerHTML !== html) c.innerHTML = html;
        const [bb, hh] = mass(c),
          ort = platz(orte(bb, hh), bb, hh, voll) ?? orte(bb, hh)[0];
        voll.push([...ort, bb, hh, 9]);
        lege(c, ...ort);
      };
      if (dreieck) {
        const { rechts, hoch } = dreieck,
          s = Math.sign(hoch),
          x = [0.5, 0.35, 0.65, 0.8, 0.2].map((k) => k * rechts),
          y = [0.5, 0.35, 0.65, 0.8, 0.2].map((k) => b + k * hoch);
        zeige(chips.rechts, dreieck.nach, (bb, hh) =>
          x.flatMap((q, i) => [
            [q, b - s * (hh + 0.1), i * 0.02],
            [q, b - s * (hh + 0.35), 0.1 + i * 0.02],
          ]),
        );
        zeige(chips.hoch, dreieck.auf, (bb) =>
          y.flatMap((q, i) => [
            [rechts + seite * (bb + 0.12), q, i * 0.02],
            [rechts + seite * (bb + 0.4), q, 0.1 + i * 0.02],
          ]),
        );
      }
      const steigt = dreieck ? Math.sign(dreieck.hoch * seite) : 0;
      zeige(chips.b, bText, (bb, hh) => [
        [-seite * (0.62 + bb), b],
        [-seite * (0.3 + bb), b + steigt * (hh + 0.35), 0.05],
        [-seite * (0.62 + bb), b - 0.55, 0.1],
        [-seite * (0.62 + bb), b + 0.55, 0.1],
        [seite * (0.4 + bb), b - steigt * 0.75, 0.6],
      ]);
    },
    ohneKanone() {
      chips.b.hidden = chips.rechts.hidden = chips.hoch.hidden = true;
    },
    /** Zahl neben der Strecke zwischen Kristall und Gerade, ohne Angabe weg */
    daneben(html, x, y, da) {
      strecke = html ? { x, y } : null;
      if (html) chips.daneben.innerHTML = html;
      legeDaneben(da);
    },
    /** +4 am zersprungenen Kristall */
    plus(text, x, y, stark, minus) {
      const e = neu("plus" + (minus ? " minus" : ""));
      e.hidden = false;
      e.textContent = text;
      e.style.setProperty("--stark", Math.min(stark, 6));
      lege(e, x, y);
    },
    ohnePlus() {
      for (const e of wo.querySelectorAll(".plus")) {
        e.classList.add("weg");
        setTimeout(() => e.remove(), 400);
      }
    },
  };
  return schilder;
}
