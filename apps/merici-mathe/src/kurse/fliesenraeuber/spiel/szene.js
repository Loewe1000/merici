// Der Palastboden: Vorrat in Beeten, Teppich mit Rechteck, Räuberin. Kennt keine Regeln, nur Fliesen und Plätze.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { baueWelt, KURVE, leinwand, matt } from "../../spielwerk/welt.js";
import { baueRaeuberin } from "./figuren.js";
import { baueSaal } from "./saal.js";

/** Länge von x in Einern: keine ganze Zahl, damit niemand abzählt */
export const X = 4.6;
const T = 0.12, // Fuge im Boden
  HOCH = 0.42, // Dicke einer Fliese
  FARBE = [0x3cc7b5, 0xffc555, 0xff8a68],
  HELL = ["#3cc7b5", "#ffc555", "#ff8a68"],
  TIEF = ["#0b6f66", "#bf760d", "#b0381f"],
  BREIT = [X, 1, 1],
  TIEFE = [X, X, 1],
  NEIGUNG = 1.62;

/** Muster einer Fliese von oben */
const muster = [
  leinwand(256, 256, (g, b) => {
    g.fillStyle = "#0f9a8b";
    g.fillRect(0, 0, b, b);
    g.strokeStyle = HELL[0];
    g.lineWidth = 5;
    g.strokeRect(22, 22, b - 44, b - 44);
    g.translate(b / 2, b / 2);
    for (let i = 0; i < 8; i++) {
      g.rotate(Math.PI / 4);
      g.fillStyle = i % 2 ? HELL[0] : TIEF[0];
      g.beginPath();
      g.moveTo(0, 0);
      g.quadraticCurveTo(26, -34, 0, -78);
      g.quadraticCurveTo(-26, -34, 0, 0);
      g.fill();
    }
    g.fillStyle = HELL[0];
    g.beginPath();
    g.arc(0, 0, 11, 0, 7);
    g.fill();
    for (let i = 0; i < 4; i++) {
      g.rotate(Math.PI / 2);
      g.fillStyle = TIEF[0];
      g.beginPath();
      g.moveTo(-96, -96);
      g.lineTo(-58, -96);
      g.quadraticCurveTo(-66, -66, -96, -58);
      g.fill();
    }
  }),
  leinwand(64, 256, (g, b, h) => {
    g.fillStyle = "#eda11d";
    g.fillRect(0, 0, b, h);
    g.strokeStyle = HELL[1];
    g.lineWidth = 4;
    g.strokeRect(10, 10, b - 20, h - 20);
    g.fillStyle = TIEF[1];
    for (let i = 0; i < 4; i++) {
      const y = 46 + i * 55;
      g.beginPath();
      g.moveTo(b / 2, y - 17);
      g.lineTo(b / 2 + 9, y);
      g.lineTo(b / 2, y + 17);
      g.lineTo(b / 2 - 9, y);
      g.fill();
    }
  }),
  leinwand(96, 96, (g, b) => {
    g.fillStyle = "#e2522f";
    g.fillRect(0, 0, b, b);
    g.strokeStyle = HELL[2];
    g.lineWidth = 5;
    g.strokeRect(13, 13, b - 26, b - 26);
    g.fillStyle = TIEF[2];
    g.beginPath();
    g.arc(b / 2, b / 2, 14, 0, 7);
    g.fill();
  }),
];

/** Am Handy hochkant steht der Zähler in einer eigenen Zeile unter der Kopfzeile */
export function kopfZusatz(r) {
  const z = r.$("zaehler").getBoundingClientRect(),
    k = r.$("kopf").getBoundingClientRect();
  return z.height && z.top >= k.bottom - 2 ? z.bottom - k.bottom + 2 : 0;
}

export function baueSzene(r) {
  const w = baueWelt(r, {
      himmel: 0x20224a,
      umgebung: 0.32,
      sonne: { farbe: 0xe4eaff, staerke: 2.1, ort: [-9, 20, 7] },
      licht: { oben: 0xd5dcff, unten: 0x5b4d86, staerke: 1.25 },
      schatten: 24,
      oeffnung: 22,
    }),
    form = [0, 1, 2].map((i) => new RoundedBoxGeometry(BREIT[i] - 0.05, HOCH, TIEFE[i] - 0.05, 3, 0.09)),
    stoffe = muster.map((map) => new THREE.MeshStandardMaterial({ map, roughness: 0.34, metalness: 0.02 })),
    sie = baueRaeuberin(),
    saal = baueSaal(w),
    welt = new THREE.Group();
  w.szene.add(welt, sie.g);
  sie.g.scale.setScalar(3.15);
  sie.g.rotation.x = -0.3;
  w.jeBild((dt, zeit) => sie.tick(dt, zeit));

  let fliesen = [], // { s: Sorte, nr: Platz im Beet, feld: Platz im Rechteck oder null, m: Netz, fliegt }
    start = [0, 0, 0], // Vorrat am Anfang des Saals, bestimmt die Beete
    spiel = { formen: [0], bis: 4 },
    plan = null,
    dunkel = 0;

  // ---------- Aufteilung ----------
  const rechteckMass = () => [Math.max(...spiel.formen) * X + spiel.bis, X + spiel.bis];
  /** Beete, Teppich und Räuberin so anordnen, dass alles möglichst groß ins Bild passt */
  function ordne() {
    const f = r.frei(),
      B = f.b - 24,
      H = f.h - termHoehe() - 16,
      [rb, rt] = rechteckMass(),
      LINKS = 3.3, // Platz für die Beschriftung der linken Kante
      OBEN = 2.1,
      FIGUR = 7.6,
      wahl = [];
    for (const reihen of [1, 2, 3]) {
      const hoehe = reihen * (X + T) - T,
        zeilen = Math.floor((hoehe + T) / (1 + T)),
        spalten = [Math.ceil(start[0] / reihen), Math.ceil(start[1] / reihen), Math.ceil(start[2] / zeilen)],
        breiten = spalten.map((n, i) => (n ? n * (BREIT[i] + T) - T : 0)),
        teile = breiten.filter(Boolean).length,
        LUECKE = 1.3,
        vb = breiten.reduce((a, b) => a + b, 0) + LUECKE * (teile - 1),
        gemein = { reihen, zeilen, spalten, breiten, LUECKE, hoehe, vb },
        ab = LINKS + rb + FIGUR;
      wahl.push({ ...gemein, art: "unter", b: Math.max(vb, ab), t: hoehe + OBEN + rt, ab });
      wahl.push({ ...gemein, art: "neben", b: vb + 1 + ab, t: Math.max(hoehe, OBEN * 0.6 + rt), ab });
    }
    const sinus = NEIGUNG / Math.hypot(NEIGUNG, 1),
      gross = (p) => Math.min(B / (p.b + 0.8), H / (p.t * sinus + 1.2));
    const best = wahl.reduce((a, b) => (gross(b) > gross(a) * 1.02 ? b : a)),
      p = { ...best, rb, rt, sicht: f.b / gross(best) },
      links = -p.b / 2,
      oben = -p.t / 2;
    p.beete = [];
    let x = p.art === "unter" ? -p.vb / 2 : links;
    const z0 = p.art === "unter" ? oben : -p.hoehe / 2;
    p.breiten.forEach((b, i) => {
      p.beete.push({ x, z: z0, b, t: i === 2 ? Math.min(p.zeilen, start[2]) * (1 + T) - T : p.hoehe });
      if (b) x += b + p.LUECKE;
    });
    const abLinks = p.art === "unter" ? -p.ab / 2 : links + p.vb + 1;
    p.x0 = abLinks + LINKS;
    p.z0 = p.t / 2 - rt;
    p.sie = [p.x0 + rb + FIGUR * 0.44, 0, p.t / 2 - 0.9];
    return p;
  }
  /** Platz einer Fliese im Beet: Mitte [x, z] */
  function beetOrt(s, nr) {
    const b = plan.beete[s],
      je = s === 2 ? plan.zeilen : Math.max(1, plan.spalten[s]),
      // Einer füllen Spalten, der Rest füllt Reihen
      [i, j] = s === 2 ? [Math.floor(nr / je), nr % je] : [nr % je, Math.floor(nr / je)];
    return [b.x + i * (BREIT[s] + T) + BREIT[s] / 2, b.z + j * (TIEFE[s] + T) + TIEFE[s] / 2];
  }
  /** Alle Plätze eines Rechtecks: { s, x, z, quer } je Fliese, gemessen ab der linken oberen Ecke */
  function felder({ a, b, c }) {
    const l = [];
    for (let k = 0; k < a; k++) l.push({ s: 0, x: (k + 0.5) * X, z: X / 2 });
    for (let i = 0; i < b; i++) l.push({ s: 1, x: a * X + i + 0.5, z: X / 2 });
    for (let k = 0; k < a; k++) for (let j = 0; j < c; j++) l.push({ s: 1, x: (k + 0.5) * X, z: X + j + 0.5, quer: true });
    for (let j = 0; j < c; j++) for (let i = 0; i < b; i++) l.push({ s: 2, x: a * X + i + 0.5, z: X + j + 0.5 });
    return l;
  }
  /** Ruheort einer Fliese: [x, y, z, Drehung] */
  function ruht(f) {
    if (f.feld) return [plan.x0 + f.feld.x, HOCH / 2 + 0.1, plan.z0 + f.feld.z, f.feld.quer ? Math.PI / 2 : 0];
    const [x, z] = beetOrt(f.s, f.nr);
    return [x, HOCH / 2 - 0.16, z, 0];
  }
  function setzeHin(f) {
    const [x, y, z, d] = ruht(f);
    f.m.position.set(x, y, z);
    f.m.rotation.set(0, d, 0);
    f.m.scale.setScalar(1);
  }

  // ---------- Fliesen ----------
  function neueFliese(s, nr) {
    const m = new THREE.Mesh(form[s], stoffe[s]);
    m.castShadow = m.receiveShadow = true;
    welt.add(m);
    const f = { s, nr, feld: null, m, fliegt: false };
    fliesen.push(f);
    return f;
  }
  const weg = (f) => (f.m.removeFromParent(), (fliesen = fliesen.filter((g) => g !== f)));
  /** Fliesen im Boden, letzte zuerst */
  const imBoden = (s) => fliesen.filter((f) => f.s === s && !f.feld).sort((a, b) => b.nr - a.nr);
  /** Viele Fliesen versetzt bewegen. zu(f): Ziel [x, y, z, Drehung, Größe] wird jedes Bild gefragt, übersteht also ein Drehen des Geräts */
  function fliege(liste, zu, { dauer = 0.42, staffel = 0.4, bogen = 2.6, kurve = KURVE.sanft, taumel = 0 } = {}) {
    if (!liste.length) return Promise.resolve();
    const von = liste.map((f) => ((f.fliegt = true), [...f.m.position.toArray(), f.m.rotation.y, f.m.scale.x])),
      ganz = dauer + staffel;
    return w
      .lauf(
        ganz,
        (k) =>
          liste.forEach((f, i) => {
            const t = Math.max(0, Math.min(1, (k * ganz - (staffel * i) / Math.max(1, liste.length - 1)) / dauer)),
              e = kurve(t),
              a = von[i],
              z = zu(f),
              m = (j, ziel = a[j]) => a[j] + (ziel - a[j]) * e;
            f.m.position.set(m(0, z[0]), m(1, z[1]) + bogen * 4 * t * (1 - t), m(2, z[2]));
            f.m.rotation.set(taumel * Math.sin(t * Math.PI) * (i % 2 ? 1 : -1), m(3, z[3]), taumel * Math.sin(t * Math.PI) * 0.7);
            f.m.scale.setScalar(m(4, z[4] ?? 1));
          }),
        KURVE.gerade,
      )
      .then(() => liste.forEach((f) => (f.fliegt = false)));
  }

  // ---------- Rahmen auf dem Teppich ----------
  const rahmen = new THREE.Group(),
    leisten = [0, 1, 2, 3].map(() =>
      new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), matt(0xfff1cf, 0.6, { emissive: 0xfff1cf, emissiveIntensity: 0.35 }))),
    flaeche = new THREE.Mesh(new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ color: 0xfff1cf, transparent: true, opacity: 0.1, depthWrite: false })),
    griff = new THREE.Mesh(new THREE.SphereGeometry(0.5, 24, 18), matt(0xfff1cf, 0.35, { emissive: 0xfff1cf, emissiveIntensity: 0.25 }));
  flaeche.rotation.x = -Math.PI / 2;
  leisten.forEach((l) => ((l.castShadow = false), rahmen.add(l)));
  rahmen.add(flaeche, griff);
  w.szene.add(rahmen);
  let rz = null, // { a, b, c } des Rahmens
    rb = [1, 1];
  function stelleRahmen() {
    if (!rz || !plan) return void (rahmen.visible = false);
    const [b, t] = rb,
      D = 0.16,
      y = 0.2;
    rahmen.visible = true;
    rahmen.position.set(plan.x0, 0, plan.z0);
    [[b / 2, 0, b + D, D], [b / 2, t, b + D, D], [0, t / 2, D, t], [b, t / 2, D, t]].forEach(([x, z, bx, bz], i) => {
      leisten[i].position.set(x, y, z);
      leisten[i].scale.set(bx, 0.16, bz);
    });
    flaeche.position.set(b / 2, 0.14, t / 2);
    flaeche.scale.set(b, t, 1);
    griff.position.set(b, 0.45, t);
  }
  w.jeBild((dt) => {
    if (!rz) return;
    const ziel = [rz.a * X + rz.b, X + rz.c],
      k = 1 - Math.exp(-dt * 24);
    if (Math.abs(ziel[0] - rb[0]) + Math.abs(ziel[1] - rb[1]) < 0.002) return;
    rb = rb.map((x, i) => (Math.abs(ziel[i] - x) < 0.01 ? ziel[i] : x + (ziel[i] - x) * k));
    stelleRahmen();
  });
  /** Lücken eines Rechtecks, das nicht aufgeht */
  const lueckenBild = leinwand(64, 64, (g) => {
      g.strokeStyle = "#ffffff";
      g.lineWidth = 7;
      g.setLineDash([11, 9]);
      g.strokeRect(5, 5, 54, 54);
    }),
    lueckenStoff = new THREE.MeshBasicMaterial({ map: lueckenBild, transparent: true, depthWrite: false });
  let luecken = [];
  function keineLuecken() {
    luecken.forEach((l) => l.removeFromParent());
    luecken = [];
  }
  const rauchForm = new THREE.SphereGeometry(1, 20, 14),
    lueckenForm = [0, 1, 2].map((i) => new THREE.PlaneGeometry(BREIT[i] - 0.12, TIEFE[i] - 0.12).rotateX(-Math.PI / 2));

  // ---------- Licht ----------
  const nacht = saal.nacht;
  function lichte() {
    w.sonne.intensity = 2.1 - 1.15 * dunkel;
    w.himmelslicht.intensity = 1.25 - 0.6 * dunkel;
    nacht.material.opacity = 0.94 * dunkel;
    nacht.visible = dunkel > 0.01;
    for (const f of fliesen) f.m.visible = !!f.feld || dunkel < 0.9; // sonst ließe sich am Rand abzählen
  }

  const termHoehe = () => (r.$("term")?.offsetHeight ?? 40) + 10 + kopfZusatz(r);
  let schluessel = "";
  function stelle() {
    if (!spiel) return;
    plan = ordne();
    saal.stelle(plan, start, { beetOrt, BREIT, TIEFE, T, X });
    for (const f of fliesen) if (!f.fliegt) setzeHin(f);
    for (const l of luecken) l.position.set(plan.x0 + l.userData.x, 0.2, plan.z0 + l.userData.z);
    sie.g.position.set(...plan.sie);
    stelleRahmen();
    w.zeige({
      min: [-plan.b / 2 - 0.4, 0, -plan.t / 2 - 0.2],
      max: [plan.b / 2 + 0.4, 0.4, plan.t / 2 + 0.4],
      richtung: [0, NEIGUNG, 1],
      rand: [termHoehe() + 6, 12, 10, 12],
    });
  }
  r.beiMass(() => {
    const f = r.frei(),
      neu = [f.b, f.h, termHoehe()].map(Math.round).join();
    if (neu === schluessel) return;
    schluessel = neu;
    if (start.some(Boolean)) stelle();
  });

  const s = {
    w,
    sie,
    /** Neuer Saal: Beete für den Vorrat v anlegen, Fliesen steigen in einer Welle aus dem Boden */
    async neu(v, angaben) {
      keineLuecken();
      for (const f of [...fliesen]) weg(f);
      start = [...v];
      spiel = angaben;
      dunkel = 0;
      lichte();
      stelle();
      sie.g.visible = !angaben.allein;
      for (const t of sie.koerper) t.visible = true;
      sie.g.position.set(...plan.sie);
      sie.fuelle(0, true);
      v.forEach((n, i) => { for (let k = 0; k < n; k++) setzeHin(neueFliese(i, k)); });
      const alle = fliesen.map((f) => ({ f, x: f.m.position.x }));
      await w.lauf(0.75, (k) => {
        for (const { f, x } of alle) {
          const t = Math.max(0, Math.min(1, (k * 0.75 - ((x + plan.b / 2) / plan.b) * 0.4) / 0.35));
          f.m.scale.setScalar(0.3 + 0.7 * KURVE.raus(t));
          f.m.position.y = ruht(f)[1] - (1 - t) * 0.7 + Math.sin(t * Math.PI) * 0.6;
        }
      }, KURVE.gerade);
      for (const { f } of alle) setzeHin(f);
    },
    /** Vorrat ohne Bewegung setzen (Rückblick) */
    setze(v) {
      keineLuecken();
      for (const f of [...fliesen]) weg(f);
      v.forEach((n, i) => { for (let k = 0; k < n; k++) setzeHin(neueFliese(i, k)); });
    },
    /** Rahmen auf dem Teppich: { a, b, c } oder null. wer färbt ihn, griff nur, wenn das Kind dran ist */
    rahmen(z, wer = "ich", mitGriff = false) {
      const war = rz;
      rz = z && { ...z };
      griff.visible = mitGriff;
      flaeche.visible = !!z && mitGriff;
      const farbe = wer === "ich" ? 0xfff1cf : 0xd79aec;
      for (const l of leisten) (l.material.color.set(farbe), l.material.emissive.set(farbe));
      if (z && !war) rb = [z.a * X + z.b, X + z.c];
      stelleRahmen();
    },
    /** Fliesen aus dem Boden holen und zum Rechteck legen. Was fehlt, bleibt als gestrichelte Lücke. beiTeil(s) bei jeder Sorte, die liegt */
    async lege(z, beiTeil = () => {}) {
      const vorrat = [0, 1, 2].map(imBoden),
        kommt = [];
      if (dunkel > 0.5) vorrat.forEach((l) => l.sort(() => Math.random() - 0.5));
      for (const f of felder(z)) {
        const n = vorrat[f.s].shift();
        if (n) ((n.feld = f), (n.m.visible = true), kommt.push(n));
        else {
          const l = new THREE.Mesh(lueckenForm[f.s], lueckenStoff);
          l.userData = f;
          l.rotation.y = f.quer ? Math.PI / 2 : 0;
          l.position.set(plan.x0 + f.x, 0.2, plan.z0 + f.z);
          luecken.push(l);
        }
      }
      const gruppen = [0, 1, 2].map((i) => kommt.filter((f) => f.s === i)).filter((l) => l.length);
      await Promise.all(
        gruppen.map(async (l, i) => {
          if (i) await w.warte(0.16 * i);
          await fliege(l, ruht, { dauer: 0.4, staffel: Math.min(0.32, l.length * 0.04) });
          beiTeil(l[0].s);
        }),
      );
      for (const l of luecken) w.szene.add(l);
      await w.lauf(0.16, (k) => {
        for (const f of kommt) f.m.position.y = ruht(f)[1] + Math.sin(k * Math.PI) * 0.14;
      });
    },
    /** Passt nicht: rütteln, dann fallen die Fliesen in ihre Beete zurück */
    async ruettle() {
      const da = fliesen.filter((f) => f.feld);
      await w.lauf(0.45, (k) => {
        for (const [i, f] of da.entries()) {
          const [x, y, z, d] = ruht(f),
            a = Math.sin(k * Math.PI) * 0.16;
          f.m.position.set(x + Math.sin(k * 40 + i) * a, y + Math.abs(Math.sin(k * 26 + i * 2)) * a * 1.6, z + Math.cos(k * 37 + i) * a);
          f.m.rotation.y = d + Math.sin(k * 33 + i) * a * 0.35;
        }
      }, KURVE.gerade);
    },
    async zurueck() {
      const da = fliesen.filter((f) => f.feld);
      keineLuecken();
      for (const f of da) f.feld = null;
      // freie Plätze der Reihe nach, damit die Beete vorn voll bleiben
      [0, 1, 2].forEach((i) => {
        const fest = new Set(fliesen.filter((f) => f.s === i && !da.includes(f)).map((f) => f.nr));
        let nr = 0;
        for (const f of da.filter((g) => g.s === i)) {
          while (fest.has(nr)) nr++;
          f.nr = nr++;
        }
      });
      await fliege(da, ruht, { dauer: 0.32, staffel: 0.12, bogen: 1.8 });
      lichte();
    },
    /** Weggenommene Fliesen kommen von vorn zurück, bis wieder v im Boden liegt */
    async hole(v) {
      const neu = [];
      v.forEach((n, i) => { for (let k = imBoden(i).length; k < n; k++) neu.push(neueFliese(i, k)); });
      for (const f of neu) (f.m.position.set(plan.x0 + 2, 4, plan.t / 2 + 8), f.m.scale.setScalar(0.3));
      await fliege(neu, ruht, { dauer: 0.4, staffel: 0.25, bogen: 1.2 });
    },
    /** Fertiges Rechteck wegräumen: zum Kind (nach vorn) oder in den Sack */
    async raeume(wer) {
      const da = fliesen.filter((f) => f.feld),
        p = plan.sie;
      await fliege(
        da,
        wer === "sie" ? () => [p[0] + 2.55, 2.6, p[2] + 0.2, 0, 0.06] : (f) => [plan.x0 + f.feld.x * 0.4 + 2, 5, plan.t / 2 + 9, 0, 0.3],
        { dauer: 0.34, staffel: 0.2, bogen: wer === "sie" ? 2.4 : 0.6, kurve: KURVE.rein, taumel: wer === "sie" ? 0.6 : 0.2 },
      );
      for (const f of da) weg(f);
    },
    /** Mitte und Kanten des Rechtecks in Weltkoordinaten, für Schilder */
    ort: {
      oben: ({ a, b }) => [plan.x0 + (a * X + b) / 2, 0.2, plan.z0 - 0.62],
      links: ({ c }) => [plan.x0 - 1.05, 0.2, plan.z0 + (X + c) / 2],
      feld: (x, z) => [plan.x0 + x, HOCH + 0.15, plan.z0 + z],
      griff: () => (rz ? [plan.x0 + rb[0], 0.45, plan.z0 + rb[1]] : null),
      /** Mitte ihres Platzes neben dem Teppich */
      frei: () => [plan.sie[0], 0, plan.z0 + plan.rt / 2],
      beet: (i) => plan.beete[i],
    },
    /** Rechteck eines Dings in Pixeln: Beet 0 bis 2 oder "rechteck" */
    pixel(was) {
      const b = was === "rechteck" ? { x: plan.x0, z: plan.z0, b: rb[0], t: rb[1] } : plan.beete[was],
        e = [[b.x, b.z], [b.x + b.b, b.z], [b.x, b.z + b.t], [b.x + b.b, b.z + b.t]].map(([x, z]) => w.schirm([x, 0.3, z])),
        x = Math.min(...e.map((q) => q.x)),
        y = Math.min(...e.map((q) => q.y));
      return { x, y, b: Math.max(...e.map((q) => q.x)) - x, h: Math.max(...e.map((q) => q.y)) - y };
    },
    /** Zeiger auf dem Teppich: Breite und Höhe ab der linken oberen Ecke */
    aufTeppich(e) {
      const p = w.aufEbene(e, 0.2);
      return p && [p.x - plan.x0, p.z - plan.z0];
    },
    async licht(an, dauer = 0.5) {
      const von = dunkel,
        ziel = an ? 0 : 1;
      if (von === ziel) return;
      await w.lauf(dauer, (k) => ((dunkel = von + (ziel - von) * k), lichte()));
    },
    /** Räuberin verschwindet in einer Rauchwolke, der Sack bleibt stehen */
    async verpufft() {
      const [x, , z] = plan.sie,
        rauch = Array.from({ length: 16 }, (_, i) => {
          const m = new THREE.Mesh(rauchForm,
            new THREE.MeshStandardMaterial({ color: i % 3 ? 0xd9d5f2 : 0xb3acdc, roughness: 1, transparent: true })),
            a = i * 2.4;
          m.userData = { a, r: 0.6 + (i % 4) * 0.55, y: 0.8 + (i / 16) * 5, g: 1.1 + (i % 3) * 0.35 };
          w.szene.add(m);
          return m;
        });
      void w
        .lauf(0.95, (k) => {
          const auf = KURVE.raus(Math.min(1, k * 2.2));
          for (const m of rauch) {
            const { a, r, y, g } = m.userData,
              weit = r * (0.4 + auf * 1.1);
            m.position.set(x + Math.cos(a) * weit, y + k * 1.6, z - y * 0.25 + Math.sin(a) * weit);
            m.scale.setScalar(g * (0.15 + auf * 0.85) * (1 + k * 0.25));
            m.material.opacity = k < 0.35 ? 1 : 1 - (k - 0.35) / 0.65;
          }
        }, KURVE.gerade, 0, true)
        .then(() => rauch.forEach((m) => (m.removeFromParent(), m.material.dispose())));
      await w.warte(0.2);
      for (const t of sie.koerper) t.visible = false;
      await w.warte(0.45);
    },
    async huepfe(mal = 2) {
      const p = plan.sie;
      for (let i = 0; i < mal; i++) await w.lauf(0.36, (k) => (sie.g.position.y = p[1] + 1.5 * 4 * k * (1 - k)), KURVE.gerade);
    },
    funken: (farben) => w.funken([plan.x0 + plan.rb / 2, 1.5, plan.z0 + plan.rt / 2], farben ?? FARBE,
      { n: 60, tempo: 9, dauer: 1.3, groesse: 0.42, schwere: 11 }),
    beende: () => {
      for (const g of [...form, ...lueckenForm, rauchForm]) g.dispose();
      w.beende();
    },
    /** Teppich neben statt unter dem Vorrat */
    neben: () => plan.art === "neben",
    zahl: () => [0, 1, 2].map((i) => imBoden(i).length),
  };
  return s;
}
