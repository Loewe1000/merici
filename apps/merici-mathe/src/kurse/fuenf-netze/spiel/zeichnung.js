// Zeichnung über dem Feld (SVG und kleine Schilder): Achsenzahlen, Pfosten A(3|2), Kreuze, Tipps, rechte Winkel, Schritte, Pfeile.
// Alles in Gitterkoordinaten. auf(p) liefert den Bildpunkt.
const NS = "http://www.w3.org/2000/svg";

export function baueZeichnung(r, auf) {
  const flaeche = r.$("schilder"),
    svg = document.createElementNS(NS, "svg"),
    schichten = {};
  svg.setAttribute("aria-hidden", "true");
  for (const n of ["kreuze", "pfeile", "tipp", "figur", "fehler"]) {
    schichten[n] = { g: document.createElementNS(NS, "g"), tu: null, text: document.createElement("div") };
    schichten[n].g.setAttribute("class", n);
    schichten[n].text.className = "texte " + n;
    svg.append(schichten[n].g);
  }
  const achsen = document.createElement("div"),
    pfosten = document.createElement("div");
  flaeche.append(svg, achsen, ...Object.values(schichten).map((s) => s.text), pfosten);
  let achsenTu = null,
    pfostenTu = null,
    extra = [];

  const schild = (wo, klasse, html, [x, y], dx = 0, dy = 0) => {
    const e = document.createElement("span");
    e.className = klasse;
    e.innerHTML = html;
    Object.assign(e.style, { left: x + dx + "px", top: y + dy + "px" });
    wo.append(e);
    return e;
  };
  const punkt = (p) => ((q) => [q.x, q.y])(auf(p));
  const einheit = () => Math.abs(punkt([1, 0])[0] - punkt([0, 0])[0]);
  const linie = (a, b, klasse) => `<path class="${klasse}" d="M${a.map((z) => z.toFixed(1))}L${b.map((z) => z.toFixed(1))}"/>`;
  const richtung = (a, b) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l, l];
  };

  function neu(name) {
    const s = schichten[name];
    s.text.innerHTML = "";
    s.g.innerHTML = s.tu ? s.tu(s.text) : "";
  }
  /** Ecke der rechtwinkligen Schritte: erst nach rechts oder links, mit hoch erst nach oben oder unten */
  const knick = ([a, b], hoch) => (hoch ? [a[0], b[1]] : [b[0], a[1]]);
  /** Zahlen an den Schritten, außen am Dreieck: [Wert, Gitterpunkt, Richtung nach außen] */
  function zahlen([a, b], hoch) {
    const e = knick([a, b], hoch), dx = b[0] - a[0], dy = b[1] - a[1], v = hoch ? -1 : 1, l = [];
    if (dx) l.push([Math.abs(dx), [(a[0] + b[0]) / 2, e[1]], [0, (dy >= 0 ? -0.24 : 0.24) * v]]);
    if (dy) l.push([Math.abs(dy), [e[0], (a[1] + b[1]) / 2], [(dx >= 0 ? 0.22 : -0.22) * v, 0]]);
    return l;
  }
  function treppe(a, b, klasse, text, hoch = false) {
    const u = Math.max(46, einheit());
    for (const [wert, p, [x, y]] of zahlen([a, b], hoch)) schild(text, "zahl " + klasse, wert, punkt(p), x * u, -y * u);
    return a[0] !== b[0] && a[1] !== b[1] ? `<path class="schritt ${klasse}" d="M${punkt(a)}L${punkt(knick([a, b], hoch))}L${punkt(b)}"/>` : "";
  }
  /** Für zwei Seiten so knicken, dass ihre Schritte möglichst nicht auf derselben Linie liegen */
  function knicke(seiten) {
    const stuecke = (s, hoch) => [[s[0], knick(s, hoch)], [knick(s, hoch), s[1]]],
      gemeinsam = ([a, b], [c, d]) => [0, 1].reduce((z, i) => (a[i] === b[i] && c[i] === d[i] && a[i] === c[i]
        ? z + Math.max(0, Math.min(Math.max(a[1 - i], b[1 - i]), Math.max(c[1 - i], d[1 - i]))
          - Math.max(Math.min(a[1 - i], b[1 - i]), Math.min(c[1 - i], d[1 - i]))) : z), 0);
    return [[false, false], [false, true], [true, false], [true, true]]
      .map((w) => ({ w, z: stuecke(seiten[0], w[0]).flatMap((p) => stuecke(seiten[1], w[1]).map((q) => gemeinsam(p, q))).reduce((x, y) => x + y) }))
      .reduce((a, b) => (b.z < a.z ? b : a)).w;
  }
  const spitze = (A, B, klasse, g) => {
    const [ux, uy] = richtung(A, B),
      k = [B[0] - ux * g, B[1] - uy * g];
    return `<path class="spitze ${klasse}" d="M${B}L${[k[0] - uy * g * 0.55, k[1] + ux * g * 0.55]}L${[k[0] + uy * g * 0.55, k[1] - ux * g * 0.55]}Z"/>`;
  };

  const z = {
    achsen([X, Y]) {
      achsenTu = () => {
        achsen.innerHTML = "";
        const u = einheit(),
          ab = Math.max(19, u * 0.6); // neben den Tieren, die auf den Achsen sitzen
        for (let x = 0; x <= X; x++) schild(achsen, "achse mathe", x, punkt([x, 0]), x ? 0 : -ab * 0.7, x ? ab : ab * 0.8);
        for (let y = 1; y <= Y; y++) schild(achsen, "achse mathe", y, punkt([0, y]), -ab, 0);
        schild(achsen, "achse mathe v", "x", punkt([X + 0.62, 0]), 0, ab);
        schild(achsen, "achse mathe v", "y", punkt([0, Y + 0.62]), -ab, 0);
      };
      achsenTu();
    },
    /** liste: [{ name, ort }], aktiv: Nummer des Pfostens unter dem Finger, voll: besetzte Gitterpunkte, die frei bleiben sollen */
    pfosten(liste, aktiv = -1, voll = []) {
      extra = [];
      pfostenTu = () => {
        pfosten.innerHTML = "";
        const q = liste.map((p) => punkt(p.ort)),
          v = [...voll, ...extra].map(punkt).concat(q),
          n = Math.max(1, q.length),
          m = [0, 1].map((i) => q.reduce((s, p) => s + p[i], 0) / n),
          B = r.wurzel.host.clientWidth,
          u = einheit(),
          gelegt = [];
        liste.forEach((p, i) => {
          const finger = i === aktiv,
            e = schild(pfosten, "pfosten mathe" + (finger ? " aktiv" : ""), `${p.name}(${p.ort[0]}|${p.ort[1]})`, q[i]),
            w = e.offsetWidth / 2,
            h = e.offsetHeight / 2;
          let best = null;
          if (finger) best = { x: q[i][0], y: q[i][1] < 130 ? q[i][1] + 66 : q[i][1] - 66 };
          else
            for (let a = 0; a < 16; a++) {
              // rundherum probieren: außen, frei von Tieren und anderen Schildern
              const c = Math.cos((a * Math.PI) / 8), s = Math.sin((a * Math.PI) / 8),
                x = q[i][0] + c * (w + u * 0.2), y = q[i][1] + s * (h + u * 0.24) - (s < -0.3 ? u * 0.26 : u * 0.05),
                [ux, uy] = n > 1 ? richtung(m, q[i]) : [0, -1];
              let last = -(c * ux + s * uy) * 0.8;
              for (const t of v) last += 2 * Math.max(0, 1 - Math.max(Math.abs(t[0] - x) / (w + u * 0.3), Math.abs(t[1] - y) / (h + u * 0.36)) ** 2);
              for (const t of gelegt) if (Math.abs(t.x - x) < w + t.w && Math.abs(t.y - y) < h + t.h) last += 4;
              if (x < w || x > B - w) last += 9;
              if (!best || last < best.last) best = { x, y, last };
            }
          gelegt.push({ ...best, w, h });
          Object.assign(e.style, { left: Math.max(w + 2, Math.min(B - w - 2, best.x)) + "px", top: best.y + "px" });
        });
      };
      pfostenTu();
    },
    /** Pfeile der Schwärme: [{ von, nach, art }] */
    pfeile(liste) {
      schichten.pfeile.tu = (text) =>
        liste
          .map(({ von, nach, art }) => {
            const [A, B] = [von, nach].map(punkt),
              [ux, uy] = richtung(A, B),
              rad = Math.min(24, einheit() * 0.3),
              a = [A[0] + ux * rad, A[1] + uy * rad],
              kl = "art" + art,
              g = Math.max(13, einheit() * 0.22);
            return treppe(von, nach, kl, text) + linie(a, [B[0] - ux * g * 0.7, B[1] - uy * g * 0.7], "pfeil " + kl) + spitze(a, B, kl, g);
          })
          .join("");
      neu("pfeile");
    },
    /** Kreuze, die sich das Kind gesetzt hat: Gitterpunkte */
    kreuze(liste) {
      schichten.kreuze.tu = () => {
        const g = Math.max(8, einheit() * 0.17);
        return ["schatten", "strich"].map((k) => liste.map(punkt).map(([x, y]) =>
          `<path class="kreuz ${k}" d="M${x - g} ${y - g}L${x + g} ${y + g}M${x + g} ${y - g}L${x - g} ${y + g}"/>`).join("")).join("");
      };
      neu("kreuze");
    },
    /** Tipp: Ringe um eine Gruppe (klein = false) oder um die Stellen für zwei Pfosten (klein = true) */
    tipp(liste, klein = false) {
      schichten.tipp.tu = () => liste.map(punkt).map(([x, y]) =>
        `<circle class="hinweis" cx="${x}" cy="${y}" r="${einheit() * (klein ? 0.24 : 0.46)}"/>`
        + (klein ? `<circle class="hinweismitte" cx="${x}" cy="${y}" r="${Math.max(3.5, einheit() * 0.07)}"/>` : "")).join("");
      neu("tipp");
    },
    /** Name der gespannten Figur. e: Ecken, m: { paar: [Farbe je Seite, 0 = keine], rechte: [Ecken] }. Zusammengehörige Seiten haben dieselbe Farbe */
    figur(e, name, m) {
      schichten.figur.tu =
        e &&
        ((text) => {
          const P = e.map(punkt),
            g = Math.max(9, einheit() * 0.13);
          let s = m.paar.map((n, i) => (n ? linie(P[i], P[(i + 1) % 4], "paar paar" + n) : "")).join("");
          for (const i of m.rechte) {
            const E = P[i], [ax, ay] = richtung(E, P[(i + 1) % 4]), [bx, by] = richtung(E, P[(i + 3) % 4]), q = g * 2.3;
            s += `<path class="zeichen" d="M${[E[0] + ax * q, E[1] + ay * q]}A${q} ${q} 0 0 0 ${[E[0] + bx * q, E[1] + by * q]}"/>`;
            s += `<circle class="winkelpunkt" cx="${E[0] + (ax + bx) * q * 0.42}" cy="${E[1] + (ay + by) * q * 0.42}" r="${g * 0.24}"/>`;
          }
          if (name) schild(text, "figurname", name, [P.reduce((t, p) => t + p[0], 0) / 4, Math.min(...P.map((p) => p[1])) - einheit() * 0.55]);
          return s;
        });
      neu("figur");
    },
    /** Zwei Seiten, die nicht passen, mit ihren Schritten. seiten: [[von, nach], [von, nach]], ecke: Gitterpunkt */
    fehler(seiten, ecke) {
      const hoch = seiten && knicke(seiten);
      // Die Zahlen an den Schritten sollen die Schilder der Pfosten frei lassen
      extra = seiten ? seiten.flatMap((q, i) => zahlen(q, hoch[i]).map(([, p, a]) => [p[0] + a[0], p[1] + a[1]])) : [];
      if (seiten) pfostenTu?.();
      schichten.fehler.tu =
        seiten &&
        ((text) => {
          let s = seiten.map(([a, b], i) => treppe(a, b, "seite" + i, text, hoch[i]) + linie(punkt(a), punkt(b), "seite seite" + i)).join("");
          if (ecke) s += `<circle class="ecke" cx="${punkt(ecke)[0]}" cy="${punkt(ecke)[1]}" r="${Math.max(12, einheit() * 0.2)}"/>`;
          return s;
        });
      neu("fehler");
    },
    /** Nach einer Größenänderung alles an die neue Stelle */
    neu() {
      achsenTu?.();
      pfostenTu?.();
      for (const n in schichten) neu(n);
    },
    leer() {
      pfostenTu = null;
      pfosten.innerHTML = "";
      for (const n in schichten) (schichten[n].tu = null), neu(n);
    },
  };
  return z;
}
