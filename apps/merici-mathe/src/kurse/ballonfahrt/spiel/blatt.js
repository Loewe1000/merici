// Der Fahrplan auf Millimeterpapier: Punkte setzen, ziehen, wählen. SVG über der ganzen Bühne, damit Höhen von Welt und Graph zusammenfallen.
import { ENDE, fahrplan, HOCH, hoehe, ordne, zuSteil } from "./regeln.js";

const FREMD = 1000, // Strafe für ein Zahlenpaar, das zu einem fremden Punkt zu gehören scheint
  /** Abstand eines Punkts vom Rand eines Schilds mit Mitte (x, y) */
  weite = (x, y, u, v, B, H) => Math.hypot(Math.max(0, Math.abs(u - x) - B), Math.max(0, Math.abs(v - y) - H));
const klemm = (x, a, b) => Math.max(a, Math.min(b, x)),
  STERN = (x, y, r) => "M" + Array.from({ length: 10 }, (_, i) => {
    const a = (i * Math.PI) / 5 - Math.PI / 2, q = i % 2 ? r * 0.5 : r;
    return (x + Math.cos(a) * q).toFixed(1) + " " + (y + Math.sin(a) * q).toFixed(1);
  }).join("L") + "Z";

/** o: { aendert(art) nach jeder Änderung: "neu" | "zieht" | "fertig" | "wahl" | "weg", voll() kein Punkt mehr frei,
  fest() Start oder Landung angefasst } */
export function baueBlatt(r, o) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.id = "graph";
  svg.innerHTML = '<g class="papier"></g><g class="spur"></g><g class="hilf"></g><g class="plan"></g><g class="beute"></g><g ' +
    'class="lauf"></g><rect class="fang" fill="transparent"/><g class="blase"></g>';
  r.$("schilder").after(svg);
  const [papier, spur, hilf, plan, beute, lauf, fang, blase] = svg.children;
  let m = null, // Maße { x0, y0, sx, sy, links, rechts, oben, unten, eng }
    punkte = [],
    wahl = -1, // Zeit des gewählten Punkts, -1 = keiner
    hoechstens = 5,
    offen = false,
    zug = null,
    alt = null;
  const X = (t) => m.x0 + t * m.sx,
    Y = (h) => m.y0 - h * m.sy,
    weg = (l) => l.map(([t, h], i) => (i ? "L" : "M") + X(t).toFixed(1) + " " + Y(h).toFixed(1)).join("");

  function masse(neu) {
    m = neu;
    const { x0, y0, sx, sy, links, rechts, oben, unten, eng } = m,
      ex = X(ENDE),
      ey = Y(HOCH),
      fein = sx >= 34 ? 10 : 5;
    let duenn = "", mittel = "", dick = "";
    for (let i = 0; i <= ENDE * fein; i++) {
      const s = `M${(x0 + (i * sx) / fein).toFixed(1)} ${ey.toFixed(1)}V${y0.toFixed(1)}`;
      if (i % fein === 0) dick += s;
      else if (fein === 10 && i % 5 === 0) mittel += s;
      else duenn += s;
    }
    const fy = sy >= 34 ? 10 : 5;
    for (let i = 0; i <= HOCH * fy; i++) {
      const s = `M${x0.toFixed(1)} ${(y0 - (i * sy) / fy).toFixed(1)}H${ex.toFixed(1)}`;
      if (i % fy === 0) dick += s;
      else if (fy === 10 && i % 5 === 0) mittel += s;
      else duenn += s;
    }
    const jede = sx >= 24 ? 1 : 2;
    let zahlen = "";
    for (let t = 0; t <= ENDE; t += 1) if (t % jede === 0) zahlen += `<text class="ax" data-t="${t}" x="${X(t)}" y="${y0 + (eng ? 16.5 : 26)}" ` +
      `text-anchor="middle">${t}</text>`;
    for (let h = 1; h <= HOCH; h++) zahlen += `<text class="ax" data-h="${h}" x="${x0 - (eng ? 7 : 12)}" y="${Y(h)}" dy="0.35em" ` +
      `text-anchor="end">${h}</text>`;
    const pf = eng ? 4 : 6,
      ueber = Math.min(rechts - 6, ex + (eng ? 6 : 14)),
      hoch = Math.max(oben + (eng ? 4 : 8), ey - (eng ? 9 : 16));
    papier.innerHTML =
      `<rect class="bogen" x="${links}" y="${oben}" width="${rechts - links}" height="${unten - oben}" rx="${eng ? 6 : 10}"/>` +
      `<path class="duenn" d="${duenn}"/><path class="mittel" d="${mittel}"/><path class="dick" d="${dick}"/>` +
      `<path class="achse" d="M${x0} ${y0}H${ueber}M${x0} ${y0}V${hoch}"/>` +
      `<path class="spitze" d="M${ueber + 2} ${y0}l${-pf * 1.6} ${-pf * 0.8}v${pf * 1.6}zM${x0} ${hoch - 2}l${-pf * 0.8} ` +
        `${pf * 1.6}h${pf * 1.6}z"/>` +
      zahlen +
      `<text class="name" x="${x0 + (eng ? 8 : 14)}" y="${Math.max(oben + (eng ? 13 : 20), ey - (eng ? 5 : 12))}">Höhe in m</text>` +
      `<text class="name" x="${rechts - (eng ? 5 : 12)}" y="${Math.min(unten - 3, y0 + (eng ? 33 : 48))}" ` +
        `text-anchor="end">Zeit in s</text>`;
    for (const [k, v] of Object.entries({ x: links, y: oben, width: rechts - links, height: unten - oben })) fang.setAttribute(k, v);
    svg.classList.toggle("eng", eng);
    male();
    zeigeSpur(alt);
  }

  // ---------- Zeichnen ----------
  /** Schild neben einem Punkt: der erste Platz, an dem es weder die Linie noch ein anderes Schild trifft. Liegt jeder Platz näher an einem
   * fremden Punkt, bleibt es weg, außer der Punkt ist gewählt */
  function schild(l, i, belegt) {
    const [t, h] = l[i],
      B = 27, // halbe Breite und halbe Höhe eines Schilds
      H = 11,
      px = X(t),
      py = Y(h);
    let beste = null;
    for (const [dx, dy] of [[0, -24], [-34, -22], [34, -22], [0, 26], [34, 24], [-34, 24], [44, 0], [-44, 0]]) {
      const x = klemm(px + dx, m.x0 + B + 4, m.rechts - B - 4),
        y = py + dy;
      let last = y - H < m.oben + 2 ? 50 : y + H > m.y0 - 2 ? 8 : 0;
      for (const [u, v] of belegt) if (Math.abs(u - x) < 2 * B && Math.abs(v - y) < 2 * H) last += 60;
      const eigen = weite(x, y, px, py, B, H);
      l.forEach(([u, v], k) => {
        if (Math.abs(X(u) - x) < B + 8 && Math.abs(Y(v) - y) < H + 6) last += 20;
        if (k !== i && weite(x, y, X(u), Y(v), B, H) < eigen + 8) last += FREMD;
      });
      for (let k = 1; k < l.length; k++) {
        for (let s = 0; s <= 40; s++) {
          const u = X(l[k - 1][0] + ((l[k][0] - l[k - 1][0]) * s) / 40),
            v = Y(l[k - 1][1] + ((l[k][1] - l[k - 1][1]) * s) / 40);
          if (Math.abs(u - x) < B && Math.abs(v - y) < H) last++;
        }
      }
      if (!beste || last < beste.last) beste = { x, y, last };
    }
    if (beste.last >= FREMD && t !== wahl) return "";
    belegt.push([beste.x, beste.y]);
    return `<text class="ort" x="${beste.x.toFixed(1)}" y="${(beste.y + 6).toFixed(1)}" text-anchor="middle">(${t} | ${h})</text>`;
  }
  function male() {
    if (!m) return;
    const l = fahrplan(punkte),
      steil = zuSteil(l),
      belegt = [],
      r0 = m.eng ? 6.5 : 9;
    let s = "";
    for (let i = 1; i < l.length; i++) s += `<path class="linie${steil.some((q) => q.nr === i - 1) ? " steil" : ""}" d="${weg([l[i - 1], l[i]])}"/>`;
    for (const [t, h] of [l[0],
      l.at(-1)]) s += `<rect class="fest" x="${X(t) - r0 * 0.8}" y="${Y(h) - r0 * 0.8}" width="${r0 * 1.6}" height="${r0 * 1.6}" rx="2"/>`;
    const w = l.findIndex((p) => p[0] === wahl);
    if (w > 0 && !m.eng && !zug) s += schild(l, w, belegt); // der gewählte Punkt sucht sich zuerst einen Platz
    l.slice(1, -1).forEach(([t, h], i) => {
      if (t === wahl) s += `<circle class="hof" cx="${X(t)}" cy="${Y(h)}" r="${r0 * 1.9}"/>`;
      s += `<circle class="punkt" cx="${X(t)}" cy="${Y(h)}" r="${r0}"/>`;
      if (!m.eng && t !== wahl) s += schild(l, i + 1, belegt);
    });
    plan.innerHTML = s;
    const q = zug && punkte.find((p) => p[0] === wahl);
    for (const e of papier.querySelectorAll(".ax")) e.classList.toggle("an", !!q && (e.dataset.t === String(q[0]) || e.dataset.h === String(q[1])));
    hilf.innerHTML = q ? `<path d="M${X(q[0])} ${m.y0}V${Y(q[1])}H${m.x0}"/>` : "";
    blase.innerHTML = "";
    if (q) {
      const b = m.eng ? 74 : 92,
        hh = m.eng ? 34 : 42,
        ueber = Y(q[1]) - (zug.finger ? 58 : 26) - hh,
        passt = ueber > m.oben + 2, // sonst neben den Punkt
        seite = X(q[0]) + b / 2 + 34 < m.rechts ? 1 : -1,
        x = klemm(X(q[0]) + (passt ? 0 : seite * (b / 2 + 30)), m.links + b / 2 + 4, m.rechts - b / 2 - 4),
        y = passt ? ueber : Math.max(m.oben + 3, Y(q[1]) - hh / 2);
      blase.innerHTML = `<rect x="${x - b / 2}" y="${y}" width="${b}" height="${hh}" rx="9"/><text x="${x}" y="${y + hh / 2}" dy="0.34em" ` +
        `text-anchor="middle">(${q[0]} | ${q[1]})</text>`;
    }
  }
  /** alte Fahrt: { plan, bis, sterne: [{ t, h }], treffer (Absturz), knapp (hier fehlte ein Stern) } oder null */
  function zeigeSpur(neu) {
    alt = neu;
    beute.innerHTML = spur.innerHTML = "";
    if (!m || !alt) return;
    const l = alt.plan.filter((p) => p[0] < alt.bis);
    l.push([alt.bis, hoehe(alt.plan, alt.bis)]);
    const g = m.eng ? 7 : 11,
      T = alt.treffer;
    beute.innerHTML = alt.sterne.map((s) => `<path class="stern" d="${STERN(X(s.t), Y(s.h), m.eng ? 9 : 13)}"/>`).join("");
    spur.innerHTML =
      `<path class="alt" d="${weg(l)}"/>` +
      (alt.knapp ? `<circle class="knapp" cx="${X(alt.knapp.t)}" cy="${Y(alt.knapp.h)}" r="${g * 1.7}"/>` : "") +
      (T ? `<circle class="wo" cx="${X(T.t)}" cy="${Y(T.h)}" r="${g * 1.7}"/><path class="kreuz" d="M${X(T.t) - g * 0.7} ` +
        `${Y(T.h) - g * 0.7}l${g * 1.4} ${g * 1.4}m0 ${-g * 1.4}l${-g * 1.4} ${g * 1.4}"/>` : "");
  }
  /** Lichtpunkt der Fahrt, vonX: Bildschirmstelle des Ballons */
  function licht(t, h, vonX) {
    if (t === null) return void (lauf.innerHTML = "");
    if (!lauf.firstChild) lauf.innerHTML = '<path class="faden"/><path class="gefahren"/><circle class="schein" r="16"/><circle class="licht" ' +
      'r="7"/>';
    const [faden, gef, schein, punkt] = lauf.children,
      l = fahrplan(punkte).filter((p) => p[0] < t);
    l.push([t, h]);
    faden.setAttribute("d", `M${vonX} ${Y(h)}H${X(t)}`);
    gef.setAttribute("d", weg(l));
    for (const e of [schein, punkt]) (e.setAttribute("cx", X(t)), e.setAttribute("cy", Y(h)));
  }

  // ---------- Bedienen ----------
  const beiOrt = (x, y) => [klemm(Math.round((x - m.x0) / m.sx), 0, ENDE), klemm(Math.round((m.y0 - y) / m.sy), 0, HOCH)];
  /** Punkt neu setzen. Liegt zur selben Zeit schon einer, wandert er */
  function setze(t, h) {
    if (t <= 0 || t >= ENDE) return o.fest(), false;
    const da = punkte.find((p) => p[0] === t);
    if (da) da[1] = h;
    else if (punkte.length >= hoechstens) return o.voll(), false;
    else punkte = ordne([...punkte, [t, h]]);
    wahl = t;
    o.aendert("neu");
    return true;
  }
  r.hoer(fang, "pointerdown", (e) => {
    if (!offen || zug || (e.button ?? 0) > 0) return;
    const q = svg.getBoundingClientRect(),
      x = e.clientX - q.left,
      y = e.clientY - q.top,
      finger = e.pointerType !== "mouse",
      naehe = (p) => Math.hypot(X(p[0]) - x, Y(p[1]) - y),
      weit = finger ? 30 : 20;
    let p = punkte.reduce((a, b) => (!a || naehe(b) < naehe(a) ? b : a), null);
    const neu = beiOrt(x, y);
    if (!p || naehe(p) > weit || (m.sx < 30 && naehe(p) > 13 && neu[0] !== p[0])) {
      if (!punkte.some((a) => a[0] === neu[0]) && [[0, 0], [ENDE, 0]].some((a) => naehe(a) < weit * 0.8)) return o.fest();
      if (!setze(...neu)) return;
      p = punkte.find((a) => a[0] === wahl);
    } else {
      wahl = p[0];
      o.aendert("wahl");
    }
    zug = { id: e.pointerId, dx: X(p[0]) - x, dy: Y(p[1]) - y, finger };
    fang.setPointerCapture(e.pointerId);
    male();
  });
  r.hoer(fang, "pointermove", (e) => {
    if (!zug || e.pointerId !== zug.id) return;
    if (!offen) return ende();
    const q = svg.getBoundingClientRect(),
      p = punkte.find((a) => a[0] === wahl);
    let [t, h] = beiOrt(e.clientX - q.left + zug.dx, e.clientY - q.top + zug.dy);
    t = klemm(t, 1, ENDE - 1);
    if (t !== p[0] && punkte.some((a) => a[0] === t)) t = p[0]; // zur selben Zeit nur ein Punkt
    if (t === p[0] && h === p[1]) return;
    p[0] = wahl = t;
    p[1] = h;
    punkte = ordne(punkte);
    o.aendert("zieht");
    male();
  });
  function ende() {
    if (!zug) return;
    zug = null;
    male();
    o.aendert("fertig");
  }
  for (const art of ["pointerup", "pointercancel", "lostpointercapture"]) r.hoer(fang, art, (e) => zug && e.pointerId === zug.id && ende());
  function loesche() {
    if (!offen || wahl < 0) return;
    punkte = punkte.filter((p) => p[0] !== wahl);
    wahl = -1;
    zug = null;
    male();
    o.aendert("weg");
  }
  /** Tastatur: gewählten Punkt um eine Kästchenbreite rücken */
  function ruecke(dt, dh) {
    const p = punkte.find((a) => a[0] === wahl);
    if (!offen || !p) return;
    const t = klemm(p[0] + dt, 1, ENDE - 1);
    if (t !== p[0] && punkte.some((a) => a[0] === t)) return;
    p[0] = wahl = t;
    p[1] = klemm(p[1] + dh, 0, HOCH);
    punkte = ordne(punkte);
    male();
    o.aendert("fertig");
  }
  return {
    masse,
    licht,
    spur: zeigeSpur,
    loesche,
    ruecke,
    /** wie ein Tipp auf das Kästchen */
    tippe(t, h) {
      if (!offen) return;
      setze(t, h);
      male();
      o.aendert("fertig");
    },
    punkte: () => punkte.map((p) => [...p]),
    gewaehlt: () => punkte.find((p) => p[0] === wahl) ?? null,
    zieht: () => !!zug,
    lade(neu, n) {
      punkte = ordne(neu.map((p) => [...p]));
      hoechstens = n;
      wahl = -1;
      zug = null;
      male();
    },
    offen(ja) {
      offen = ja;
      if (!ja) (wahl = -1), (zug = null);
      svg.classList.toggle("zu", !ja);
      male();
    },
    ort: (t, h) => ({ x: X(t), y: Y(h) }),
    feld: () => m,
  };
}
