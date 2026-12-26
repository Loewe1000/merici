// Zahlenschilder unter der Leine und Landezahlen darüber: HTML, damit sie überall scharf sind. Fäden als SVG.
/** Verschiebt Kästen (Breite b, Wunschort x, nach x sortiert) so wenig wie möglich, bis keiner den nächsten berührt */
export function ruecke(kaesten, von, bis, luft = 5) {
  const ab = [];
  let s = 0;
  kaesten.forEach((k, i) => {
    if (i) s += (kaesten[i - 1].b + k.b) / 2 + luft;
    ab.push(s);
  });
  const haufen = [];
  kaesten.forEach((k, i) => {
    haufen.push({ summe: k.x - ab[i], n: 1 });
    while (haufen.length > 1 && haufen.at(-2).summe / haufen.at(-2).n > haufen.at(-1).summe / haufen.at(-1).n) {
      const h = haufen.pop();
      haufen.at(-1).summe += h.summe;
      haufen.at(-1).n += h.n;
    }
  });
  const y = haufen.flatMap((h) => Array(h.n).fill(h.summe / h.n));
  if (!kaesten.length) return [];
  const lo = von + kaesten[0].b / 2,
    hi = bis - kaesten.at(-1).b / 2 - ab.at(-1);
  return y.map((q, i) => ab[i] + (hi < lo ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, q))));
}

export function baueSchilder(r, sz) {
  const feld = r.$("schilder"),
    NS = "http://www.w3.org/2000/svg",
    svg = document.createElementNS(NS, "svg"),
    marken = document.createElement("div"),
    unten = document.createElement("div"),
    oben = document.createElement("div");
  svg.id = "faeden";
  feld.append(svg, marken, unten, oben);
  let zahlen = [], // { el, a, faden }
    lande = [], // { el, a, floh, faden }
    wochen = [], // ganze Zahlen
    ende = 3,
    versteckt = false,
    imGlas = false,
    hoehe = 0;
  const strich = (klasse) => {
    const p = document.createElementNS(NS, "path");
    p.setAttribute("class", klasse);
    svg.append(p);
    return p;
  };
  const kasten = (wo, klasse, html) => {
    const e = document.createElement("div");
    e.className = klasse;
    e.innerHTML = html;
    wo.append(e);
    return e;
  };

  /** Reihen und Knicke der Fäden: so viele Reihen wie nötig, damit kein Schild weit von seiner Stelle rückt */
  function plane(liste, B) {
    let wahl = null;
    for (const n of [1, 2, 3]) {
      const plan = liste.map((k, i) => ({ ...k, reihe: i % n, knick: [] }));
      let kosten = n * (r.frei().h < 330 ? 26 : 9);
      for (let q = 0; q < n; q++) {
        const da = plan.filter((k) => k.reihe >= q),
          x = ruecke(da.map((k) => ({ x: k.knick.at(-1) ?? k.x, b: k.reihe === q ? k.b : 5 })), 4, B, 4);
        da.forEach((k, i) => k.knick.push(x[i]));
      }
      for (const k of plan) kosten += Math.max(0, Math.abs(k.knick.at(-1) - k.x) - 6) * 1.2;
      if (!wahl || kosten < wahl.kosten) wahl = { kosten, plan, n };
    }
    return wahl;
  }
  function ordne() {
    if (!zahlen.length) return;
    const f = r.frei(),
      B = f.b - 6;
    if (!f.b) return;
    const markeH = wochen[0]?.el.offsetHeight ?? 18,
      kopf = 9 + markeH + 5;
    const liste = zahlen.map((z) => ({ z, b: z.el.offsetWidth, h: z.el.offsetHeight, x: sz.schirm(z.a).x })).sort((p, q) => p.x - q.x),
      H = Math.max(...liste.map((k) => k.h)) + 8,
      offen = plane(liste, B),
      spinnen = plane(liste.filter((k) => k.z.spinne), B),
      // Bei versteckten Fliegen stehen ihre Schilder gemischt in einer Reihe, Spinnen hängen an ihrem Platz
      wahl = imGlas ? spinnen : offen,
      lose = imGlas ? liste.filter((k) => !k.z.spinne) : [],
      neu = kopf + (versteckt ? Math.max(offen.n, spinnen.n + 1) : offen.n) * H + 4;
    if (Math.abs(neu - hoehe) > 1) {
      hoehe = neu;
      sz.platzUnten(neu);
      return ordne();
    }
    const y0 = sz.schirm(0).y;
    for (const k of wahl.plan) {
      const oben2 = y0 + kopf + k.reihe * H;
      const x = k.knick.at(-1);
      k.z.el.style.transform = `translate(${x - k.b / 2}px, ${oben2}px)`;
      let d = `M${k.x} ${y0}L${k.x} ${y0 + markeH * 0.5 + 6}`;
      k.knick.forEach((q, i) => (d += `L${q} ${y0 + kopf + i * H}L${q} ${y0 + kopf + (i + (i < k.reihe ? 0.9 : 0.1)) * H}`));
      k.z.faden.setAttribute("d", d);
      k.z.faden.style.opacity = "";
    }
    if (lose.length) {
      const reihe = [...lose].sort((p, q) => p.z.platz - q.z.platz),
        summe = reihe.reduce((a, k) => a + k.b + 12, -12);
      let x = (f.b - summe) / 2;
      for (const k of reihe) {
        k.z.el.style.transform = `translate(${x}px, ${y0 + kopf + wahl.n * H}px)`;
        k.z.faden.style.opacity = 0;
        x += k.b + 12;
      }
    }
    for (const m of wochen) m.el.style.transform = `translate(${sz.schirm(m.a).x - m.el.offsetWidth / 2}px, ${y0 + 9}px)`;
    ordneLande();
  }
  /** Landezahlen: je Floh eine Reihe über der Leine. Wo es zu eng wird, bleiben Treffer und jede zweite stehen */
  function ordneLande() {
    if (!lande.length) return;
    const y0 = sz.schirm(0).y,
      zwei = new Set(lande.map((l) => l.floh)).size > 1,
      reihen = [0, 1].reduce((h, floh) => h + Math.max(0, ...lande.filter((x) => x.floh === floh).map((x) => x.el.offsetHeight)), 0),
      platz = y0 - r.frei().y - reihen, // so viel bleibt zwischen Leine und Kopfzeile neben den Zahlen
      luft = zwei ? Math.min(6, Math.max(2, platz - 24)) : 0,
      fuss = Math.min(y0 - sz.schirm(0, 1.26).y, Math.max(14, platz - luft)); // kleines Handy: näher an die Leine, sonst lägen sie hinter der Kopfzeile
    let hoch = 0;
    for (const floh of [0, 1]) {
      const l = lande.filter((x) => x.floh === floh).map((z) => ({ z, x: sz.schirm(z.a).x, b: z.el.offsetWidth,
        h: z.el.offsetHeight })).sort((p, q) => p.x - q.x);
      if (!l.length) continue;
      const rang = (k) => (k.z.wichtig ? 0 : k.z.treffer ? 1 : 2 + (k.z.nr % 2)),
        zeig = [];
      for (const k of [...l].sort((p, q) => rang(p) - rang(q))) if (rang(k) < 2 ||
        zeig.every((q) => Math.abs(q.x - k.x) >= (q.b + k.b) / 2 + 3)) zeig.push(k);
      zeig.sort((p, q) => p.x - q.x);
      const x = ruecke(zeig, 2, r.frei().b - 2, 2),
        y = y0 - fuss - (zwei && floh === 1 ? hoch + luft : 0);
      hoch = Math.max(...l.map((k) => k.h));
      for (const k of l) {
        const i = zeig.indexOf(k);
        k.z.el.style.visibility = i < 0 ? "hidden" : "";
        k.z.faden.style.visibility = i < 0 ? "hidden" : "";
        if (i < 0) continue;
        k.z.el.style.transform = `translate(${x[i] - k.b / 2}px, ${y - k.h}px)`;
        k.z.faden.setAttribute("d", `M${k.x} ${y0 - 3}L${x[i]} ${y - 2}`);
      }
    }
  }
  r.beiMass(ordne);

  return {
    ordne,
    /** liste: [{ html, a, spinne }], ganze: Zahl am Ende der Leine */
    neu(liste, ganze, glas) {
      ende = ganze;
      imGlas = versteckt = !!glas;
      hoehe = 0;
      svg.innerHTML = marken.innerHTML = unten.innerHTML = oben.innerHTML = "";
      lande = [];
      zahlen = liste.map((l) => ({ ...l, faden: strich("faden" + (l.spinne ? " spinne" : "")), el: kasten(unten,
        "zahl" + (l.spinne ? " spinne" : ""), l.html) }));
      wochen = Array.from({ length: ende + 1 }, (_, i) => ({ a: i / ende, el: kasten(marken, "marke", i) }));
      ordne();
    },
    /** Schilder neu beschriften, liste wie bei neu: [html] */
    schreibe(liste) {
      zahlen.forEach((z, i) => (z.el.innerHTML = liste[i]));
      ordne();
    },
    /** Schilder zu ihren Stellen oder zurück unter das Glas */
    glas(an) {
      if (imGlas === an) return;
      imGlas = an;
      unten.classList.add("fliegt");
      ordne();
      setTimeout(() => unten.classList.remove("fliegt"), 700);
    },
    /** Schild i der Fliegen: art „rot“, „blau“, „fehlt“ oder leer */
    faerbe(i, art) {
      const z = zahlen.filter((q) => !q.spinne)[i];
      z.el.className = "zahl " + art + (z.gemeint ? " gemeint" : "");
    },
    /** Diese Fliegen (Nummern) meint der offene Tipp */
    meine(liste) {
      zahlen.filter((q) => !q.spinne).forEach((z, i) => z.el.classList.toggle("gemeint", (z.gemeint = liste.includes(i))));
    },
    spinne: (i, an) => zahlen.filter((q) => q.spinne)[i].el.classList.toggle("getroffen", an),
    /** Landezahl über der Leine */
    lande(floh, a, html, { treffer = false } = {}) {
      const art = floh ? "blau" : "rot";
      lande.push({ floh, a, treffer, nr: lande.length, faden: strich("stiel " + art), el: kasten(oben, "lande " + art, html) });
      ordneLande();
    },
    betone(floh, nr) {
      const l = lande.filter((x) => x.floh === floh)[nr];
      if (!l) return;
      l.wichtig = true;
      l.el.classList.add("wichtig");
      ordneLande();
    },
    blass: (an) => feld.classList.toggle("blass", an),
    /** Stehen Landezahlen über der Leine? */
    gelandet: () => lande.length > 0,
    landeWeg() {
      for (const l of lande) (l.el.remove(), l.faden.remove());
      lande = [];
    },
    leer() {
      svg.innerHTML = marken.innerHTML = unten.innerHTML = oben.innerHTML = "";
      zahlen = lande = [];
    },
  };
}
