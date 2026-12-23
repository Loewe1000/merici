import * as THREE from "three";
import { Bau, FARBE, fass, kiste, klemme, misch, Q, schein, verlauf, zahnrad } from "../welt";
import { fassung, GELB, GRUEN, type Maschine, Modell, netz, ROT, schrauben, sockel, type Werkzeug } from "./automatModell";

/**
 * Maschinen aus Werkstatt und Technik: Prüfstation am Förderband, Funkgerät, Tür mit Prüfer, Lichterkette, Rechenmaschine,
 * Terminal, Schreibmaschine (Grammatiken), Hydraulikpresse und das Rechenwerk mit Zahnrädern, das zu jeder Aufgabe passt.
 */

const wortText = (w: string) => (w === "" ? "ε" : w);

// ------------------------------------------------------------------ Prüfstation am Förderband

export function foerderband({ kunst, alphabet }: Werkzeug): Maschine {
  const b = new Bau();
  sockel(b, 3.5, 1.7);
  b.quader(3.3, 0.5, 1.1, FARBE.holz, { p: [0, 0.46, 0] }, 0.05).quader(3.4, 0.14, 1.16, FARBE.metallDunkel, { p: [0, 0.76, 0] }, 0.06);
  for (const x of [-1.62, 1.62]) b.rohr(0.13, 0.13, 1.2, FARBE.messing, { p: [x, 0.76, 0], r: [Q, 0, 0] }, 18);
  for (let i = 0; i < 9; i++) b.kugel(0.04, FARBE.messing, { p: [-1.5 + i * 0.375, 0.62, 0.56] }, 8);
  // Bogen mit Prüfauge
  for (const x of [-0.78, 0.78]) b.quader(0.26, 2.0, 0.76, FARBE.rot, { p: [x, 1.5, 0] }, 0.07).quader(0.3, 0.12, 0.8, FARBE.messing, { p: [x, 0.92, 0] }, 0.03);
  b.quader(2.1, 0.74, 0.96, FARBE.creme, { p: [0, 2.58, 0] }, 0.12).quader(2.2, 0.1, 1.04, FARBE.rot, { p: [0, 2.98, 0] }, 0.04).quader(2.2, 0.08, 1.04, FARBE.rot, { p: [0, 2.2, 0] }, 0.03)
    .profil([[0.34, 0], [0.3, 0.12], [0.16, 0.26], [0, 0.26]], FARBE.messing, { p: [0, 1.98, 0] }, 20).quader(1.1, 0.4, 0.06, FARBE.dunkel, { p: [-0.3, 2.6, 0.47] }, 0.05);
  schrauben(b, 0, 2.58, 0.48, 0.96, 0.28);
  fassung(b, 0.68, 2.6, 0.5, 0.17);
  const ware = [new Bau(), new Bau(), new Bau()];
  kiste(ware[0], 0, 0, 0, 0.62);
  fass(ware[1], 0, 0, 0, 0.84);
  ware[2].quader(0.6, 0.5, 0.56, FARBE.petrol, { p: [0, 0.25, 0] }, 0.08).quader(0.64, 0.1, 0.6, FARBE.creme, { p: [0, 0.42, 0] }, 0.03);
  const formen = ware.map((w) => kunst.teile(w.geometrie()));
  const farben = [FARBE.rotDunkel, FARBE.blauDunkel, FARBE.petrolDunkel];
  const zeichen = [" ", " ", " ", " "]; // von rechts (neu) nach links (alt)
  let erster = true;
  const m = new Modell(
    { weit: 0 },
    (t, alt) => {
      if (t.anfang) zeichen.fill(" ");
      else if (t.zeichen) { zeichen.pop(); zeichen.unshift(t.zeichen); }
      erster = true;
      return { weit: alt.weit + (t.zeichen ? 1 : 0) };
    },
    (h, stoss, t, u) => {
      const schub = t.zeichen && !t.anfang ? 1 - verlauf.weich(u) : 0;
      if (erster) {
        erster = false;
        teile.forEach((teil, i) => {
          const z = zeichen[i];
          teil.visible = z !== " ";
          if (z === " ") return;
          const n = Math.min(2, Math.max(0, alphabet.indexOf(z)));
          teil.geometry = formen[n];
          (teil.children[0] as THREE.Mesh).material = kunst.textMat(z, 0.42, 0.36, { grund: "#fff7e2", farbe: farben[n], gewicht: 800, gross: 0.95, luft: 0.1 });
          teil.children[0].position.z = n === 1 ? 0.27 : 0.31;
        });
      }
      teile.forEach((teil, i) => {
        const x = (-i + schub) * 1.12;
        teil.position.x = x;
        teil.scale.setScalar(klemme((1.75 - Math.abs(x)) / 0.35));
      });
      rippen.position.x = -(((h.weit * 1.12) % 0.3) + 0.3) % 0.3;
      strahl.material.opacity = t.zeichen && !t.anfang ? 0.5 * stoss : 0;
      if (war !== t.endzustand) kunst.stelle(licht, (war = t.endzustand) ? GRUEN : ROT, true);
      schirm.setze(t.name || (t.ausgabe ? t.ausgabe : t.gelesen ? wortText(t.gelesen.slice(-6)) : "bereit"), "#ffc94d");
    },
  );
  let war: boolean | null = null;
  netz(kunst, m.gruppe, b);
  const r = new Bau();
  for (let i = 0; i < 11; i++) r.quader(0.05, 0.03, 0.98, "#6d7a85", { p: [-1.35 + i * 0.3, 0.84, 0] }, 0);
  const rippen = netz(kunst, m.gruppe, r);
  const teile = zeichen.map(() => {
    const teil = new THREE.Mesh(formen[0], kunst.mat);
    teil.castShadow = teil.receiveShadow = true;
    teil.position.set(0, 0.85, 0.05);
    teil.add(kunst.text("a", 0.42, 0.36, { grund: "#fff7e2" }, [0, 0.27, 0.31]));
    m.gruppe.add(teil);
    return teil;
  });
  const strahl = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.15, 20, 1, true), new THREE.MeshBasicMaterial({ color: "#ffdf8a", transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false }));
  strahl.position.set(0, 1.42, 0.05);
  strahl.renderOrder = 4;
  const licht = kunst.lampe(0.17, [0.68, 2.6, 0.51]);
  const schirm = kunst.anzeige(1.02, 0.33, { gewicht: 800, gross: 0.8, farbe: "#ffc94d", luft: 0.12 }, [-0.3, 2.6, 0.51]);
  m.gruppe.add(strahl, licht, schirm.netz);
  return m;
}

// ------------------------------------------------------------------ Funkgerät

export function funkgeraet({ kunst, alphabet, bedeutung }: Werkzeug): Maschine {
  const b = new Bau();
  sockel(b, 3.3, 1.7);
  b.quader(2.9, 1.86, 1.0, FARBE.holz, { p: [0, 1.12, -0.1] }, 0.26).quader(2.94, 0.12, 1.04, FARBE.holzDunkel, { p: [0, 0.34, -0.1] }, 0.05).quader(2.6, 1.42, 0.05, FARBE.creme, { p: [0, 1.18, 0.41] }, 0.12);
  // Lautsprecher
  b.rohr(0.56, 0.56, 0.05, "#a4583a", { p: [-0.7, 1.2, 0.44], r: [Q, 0, 0] }, 32).ring(0.57, 0.055, FARBE.messing, { p: [-0.7, 1.2, 0.45] });
  for (let i = -3; i <= 3; i++) b.quader(2 * Math.sqrt(0.5 ** 2 - (i * 0.14) ** 2), 0.045, 0.05, FARBE.cremeDunkel, { p: [-0.7, 1.2 + i * 0.14, 0.48] }, 0.01);
  // Skala, Knöpfe, Morsetaste
  b.quader(1.18, 0.66, 0.05, FARBE.messing, { p: [0.62, 1.5, 0.44] }, 0.06).quader(1.06, 0.54, 0.03, "#fff3d0", { p: [0.62, 1.5, 0.465] }, 0.03);
  for (let i = 0; i <= 8; i++) { const w = Math.PI * (0.2 + (i / 8) * 0.6); b.quader(0.02, i % 2 ? 0.05 : 0.09, 0.01, FARBE.tinte, { p: [0.62 + Math.cos(w) * 0.42, 1.28 + Math.sin(w) * 0.42, 0.485], r: [0, 0, w - Q] }, 0); }
  for (const x of [0.28, 0.96]) b.rohr(0.13, 0.15, 0.12, FARBE.rot, { p: [x, 0.88, 0.48], r: [Q, 0, 0] }, 18).quader(0.03, 0.12, 0.03, FARBE.creme, { p: [x, 0.93, 0.55] }, 0);
  b.quader(0.8, 0.08, 0.5, FARBE.holzDunkel, { p: [0.62, 0.24, 0.72] }, 0.03).rohr(0.05, 0.05, 0.14, FARBE.messing, { p: [0.72, 0.32, 0.72] }, 10);
  // Antenne
  b.rohr(0.16, 0.22, 0.16, FARBE.messing, { p: [-0.9, 2.12, -0.1] }, 16).rohr(0.025, 0.045, 0.9, FARBE.metallHell, { p: [-0.9, 2.6, -0.1] }, 10).kugel(0.09, FARBE.rot, { p: [-0.9, 3.06, -0.1] });
  fassung(b, 0.62, 2.18, 0.0, 0.17);
  b.rohr(0.2, 0.24, 0.16, FARBE.messing, { p: [0.62, 2.08, -0.05] }, 18);
  const m = new Modell(
    { zeiger: 0 },
    (t) => ({ zeiger: t.anfang ? 0.12 : 0.2 + ((t.nummer * 0.29) % 0.75) }),
    (h, stoss, t, u) => {
      const lang = alphabet.indexOf(t.zeichen) > 0;
      const klingt = !!t.zeichen && !t.anfang && !/still|pause/i.test(bedeutung[t.zeichen] ?? "");
      zeiger.rotation.z = misch(0.95, -0.95, klemme(h.zeiger + stoss * 0.1));
      taste.rotation.z = klingt ? -0.12 * (lang ? klemme(stoss * 1.8) : stoss) : 0;
      wellen.forEach((w, i) => {
        const p = klemme(u * 1.5 - i * 0.24);
        w.visible = klingt && u < 1 && p > 0 && p < 1 && (lang || i < 2);
        w.scale.setScalar(0.3 + p * 1.9);
        w.material.opacity = (1 - p) * 0.95;
        w.material.color.set(lang ? "#ff8b52" : "#4fc0c4");
      });
      if (war !== t.endzustand) kunst.stelle(licht, (war = t.endzustand) ? GRUEN : ROT, true);
    },
  );
  let war: boolean | null = null;
  netz(kunst, m.gruppe, b);
  const zeiger = netz(kunst, m.gruppe, new Bau().quader(0.026, 0.4, 0.02, FARBE.rot, { p: [0, 0.2, 0] }, 0).rohr(0.05, 0.05, 0.04, FARBE.dunkel, { r: [Q, 0, 0] }, 12), [0.62, 1.29, 0.5]);
  const taste = netz(kunst, m.gruppe, new Bau().quader(0.62, 0.05, 0.12, FARBE.messing, { p: [-0.1, 0, 0] }, 0.02).rohr(0.11, 0.09, 0.09, FARBE.rot, { p: [-0.38, 0.05, 0] }, 14), [0.8, 0.4, 0.72]);
  const wellen = [0, 1, 2].map(() => {
    const w = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.028, 8, 36), new THREE.MeshBasicMaterial({ color: "#4fc0c4", transparent: true, depthWrite: false, toneMapped: false }));
    w.position.set(-0.9, 3.06, 0.05);
    w.visible = false;
    m.gruppe.add(w);
    return w;
  });
  const licht = kunst.lampe(0.18, [0.62, 2.3, 0.0]);
  m.gruppe.add(licht);
  return m;
}

// ------------------------------------------------------------------ Tür mit Prüfer

export function tuer({ kunst, alphabet }: Werkzeug): Maschine {
  const b = new Bau();
  sockel(b, 3.4, 1.6);
  // Mauer mit Ziegeln, dahinter ein heller Raum
  for (const [x, breit] of [[-1.38, 0.64], [1.06, 1.28]] as const) b.quader(breit, 2.86, 0.5, "#c97a5b", { p: [x, 1.6, -0.2] }, 0.03);
  b.quader(3.4, 0.5, 0.5, "#c97a5b", { p: [0, 2.8, -0.2] }, 0.03);
  for (let r = 0; r < 10; r++) for (const [x0, x1] of [[-1.68, -1.08], [0.44, 1.68]] as const) b.quader(x1 - x0, 0.025, 0.02, "#e8b9a0", { p: [(x0 + x1) / 2, 0.42 + r * 0.26, 0.055] }, 0);
  b.quader(3.56, 0.14, 0.64, FARBE.creme, { p: [0, 3.08, -0.2] }, 0.04).quader(0.14, 2.42, 0.6, FARBE.creme, { p: [-1.05, 1.38, -0.16] }, 0.03).quader(0.14, 2.42, 0.6, FARBE.creme, { p: [0.42, 1.38, -0.16] }, 0.03).quader(1.62, 0.14, 0.6, FARBE.creme, { p: [-0.32, 2.56, -0.16] }, 0.03).quader(1.4, 0.05, 0.7, FARBE.messing, { p: [-0.32, 0.2, 0.2] }, 0.02);
  // Klingelbrett
  b.quader(0.74, 1.06, 0.08, FARBE.messing, { p: [1.08, 1.5, 0.08] }, 0.06).quader(0.52, 0.26, 0.05, FARBE.dunkel, { p: [1.08, 1.84, 0.12] }, 0.03);
  for (let i = 0; i < 3; i++) b.quader(0.42, 0.025, 0.03, FARBE.metallHell, { p: [1.08, 1.78 + i * 0.06, 0.145] }, 0);
  fassung(b, 1.08, 2.36, 0.08, 0.17);
  const zeichen = alphabet.slice(0, 4);
  const knopfBei = (i: number): [number, number] => [1.08 + (zeichen.length < 2 ? 0 : (i % 2) * 0.32 - 0.16), 1.42 - Math.floor(i / 2) * 0.3];
  zeichen.forEach((_, i) => { const [x, y] = knopfBei(i); b.rohr(0.13, 0.13, 0.08, FARBE.creme, { p: [x, y, 0.14], r: [Q, 0, 0] }, 18); });
  const m = new Modell(
    { auf: 0 },
    (t) => ({ auf: t.endzustand ? 1 : 0 }),
    (h, stoss, t, u) => {
      blatt.rotation.y = -1.45 * verlauf.feder(klemme(h.auf)) + (h.auf < 0.02 && t.zeichen && !t.anfang ? Math.sin(u * 30) * stoss * 0.02 : 0);
      raum.material.color.set("#5d4738").lerp(new THREE.Color("#ffdf9c"), h.auf);
      const i = zeichen.indexOf(t.zeichen);
      knopf.visible = i >= 0 && !t.anfang && u < 1;
      if (i >= 0) { const [x, y] = knopfBei(i); knopf.position.set(x, y, 0.16 - 0.04 * stoss); }
      if (war !== t.endzustand) kunst.stelle(licht, (war = t.endzustand) ? GRUEN : ROT, true);
    },
  );
  let war: boolean | null = null;
  netz(kunst, m.gruppe, b);
  const raum = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.4), new THREE.MeshBasicMaterial({ color: "#5d4738" }));
  raum.position.set(-0.32, 1.38, -0.4);
  m.gruppe.add(raum);
  const d = new Bau().quader(1.32, 2.3, 0.12, FARBE.rot, { p: [0.66, 0, 0] }, 0.04);
  for (const y of [-0.62, 0.0]) d.quader(1.0, 0.46, 0.05, FARBE.rotDunkel, { p: [0.66, y - 0.08, 0.06] }, 0.04);
  d.rohr(0.3, 0.3, 0.06, "#cfeef5", { p: [0.66, 0.66, 0.05], r: [Q, 0, 0] }, 26).ring(0.31, 0.05, FARBE.messing, { p: [0.66, 0.66, 0.08] }).kugel(0.08, FARBE.messing, { p: [1.18, -0.06, 0.12] }).quader(0.4, 0.05, 0.02, FARBE.messing, { p: [0.66, 0.28, 0.07] }, 0.01);
  for (const y of [-0.9, 0.9]) d.quader(0.3, 0.07, 0.03, FARBE.messing, { p: [0.16, y, 0.07] }, 0.01);
  const blatt = netz(kunst, m.gruppe, d, [-0.98, 1.38, 0.0]);
  const knopf = netz(kunst, m.gruppe, new Bau().rohr(0.14, 0.14, 0.08, FARBE.orange, { r: [Q, 0, 0] }, 18));
  zeichen.forEach((z, i) => { const [x, y] = knopfBei(i); m.gruppe.add(kunst.text(z, 0.2, 0.2, { gewicht: 800, gross: 0.95, luft: 0 }, [x, y, 0.205])); });
  const licht = kunst.lampe(0.17, [1.08, 2.36, 0.1]);
  m.gruppe.add(licht);
  return m;
}

// ------------------------------------------------------------------ Lichterkette mit zwei Schaltern

export function lichterkette({ kunst, alphabet }: Werkzeug): Maschine {
  const b = new Bau();
  sockel(b, 3.4, 1.4);
  b.quader(0.16, 2.8, 0.16, FARBE.holz, { p: [-1.52, 1.55, -0.3] }, 0.04).quader(0.16, 2.8, 0.16, FARBE.holz, { p: [1.52, 1.55, -0.3] }, 0.04).kugel(0.13, FARBE.rot, { p: [-1.52, 3.0, -0.3] }).kugel(0.13, FARBE.rot, { p: [1.52, 3.0, -0.3] });
  b.quader(2.8, 1.42, 0.24, FARBE.creme, { p: [0, 0.94, -0.05] }, 0.08).quader(2.66, 1.28, 0.05, FARBE.holzHell, { p: [0, 0.94, 0.08] }, 0.05);
  const lage = [-0.68, 0.68];
  for (const x of lage) b.quader(0.56, 1.06, 0.06, FARBE.metallDunkel, { p: [x, 0.94, 0.13] }, 0.05).quader(0.12, 0.12, 0.16, FARBE.messing, { p: [x, 1.28, 0.18] }, 0.02).quader(0.12, 0.12, 0.16, FARBE.messing, { p: [x, 0.6, 0.18] }, 0.02);
  const seil = (t: number): [number, number, number] => [-1.46 + 2.92 * t, 2.92 - 0.78 * Math.sin(Math.PI * t), -0.16];
  b.schlauch(Array.from({ length: 13 }, (_, i) => seil(i / 12)), 0.026, FARBE.dunkel);
  const [an, aus] = [new Bau(), new Bau()];
  const bunt = [ROT, GELB, "#4aa8ff", GRUEN, "#ff8bb0", GELB, "#4aa8ff", ROT, GRUEN];
  bunt.forEach((f, i) => {
    const [x, y, z] = seil((i + 0.7) / 9.4);
    b.rohr(0.07, 0.07, 0.12, FARBE.messing, { p: [x, y - 0.08, z] }, 10);
    const form: [number, number][] = [[0, -0.36], [0.09, -0.32], [0.14, -0.22], [0.12, -0.12], [0.06, -0.04]];
    an.profil(form, f, { p: [x, y - 0.06, z] }, 12);
    aus.profil(form, `#${new THREE.Color(f).lerp(new THREE.Color("#6e5b4c"), 0.62).getHexString()}`, { p: [x, y - 0.06, z] }, 12);
  });
  const m = new Modell(
    { a: 0, b: 0, an: 0 },
    (t, alt) => {
      const n = /A\s*(an|aus).*B\s*(an|aus)/i.exec(t.name);
      if (n && t.anfang) return { a: /an/i.test(n[1]) ? 1 : 0, b: /an/i.test(n[2]) ? 1 : 0, an: t.endzustand ? 1 : 0 };
      return { a: t.zeichen === alphabet[0] ? 1 - alt.a : alt.a, b: t.zeichen === alphabet[1] ? 1 - alt.b : alt.b, an: t.endzustand ? 1 : 0 };
    },
    (h) => {
      hebel[0].rotation.x = misch(0.95, -0.95, h.a);
      hebel[1].rotation.x = misch(0.95, -0.95, h.b);
      hell.visible = h.an > 0.5;
      dunkel.visible = !hell.visible;
      strahlen.material.opacity = 0.75 * h.an;
    },
  );
  netz(kunst, m.gruppe, b);
  const hell = new THREE.Mesh(an.geometrie(), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
  const dunkel = netz(kunst, m.gruppe, aus);
  const strahlen = schein("#ffd98a", 1, 0);
  strahlen.scale.set(2.1, 1.15, 1);
  strahlen.position.set(0, 2.2, 0.1);
  m.gruppe.add(hell, strahlen);
  const hebel = lage.map((x, i) => {
    m.gruppe.add(kunst.text((alphabet[i] ?? "").toUpperCase(), 0.3, 0.3, { grund: "#fff7e2", rand: FARBE.holz, gewicht: 800, gross: 0.86, luft: 0 }, [x - 0.48, 0.94, 0.12]));
    m.gruppe.add(kunst.text("an", 0.3, 0.18, { gewicht: 800, farbe: FARBE.tinte, gross: 1, luft: 0 }, [x + 0.45, 1.28, 0.12]), kunst.text("aus", 0.3, 0.18, { gewicht: 800, farbe: FARBE.tinte, gross: 1, luft: 0 }, [x + 0.45, 0.6, 0.12]));
    return netz(kunst, m.gruppe, new Bau().quader(0.09, 0.09, 0.5, FARBE.messing, { p: [0, 0, 0.25] }, 0.02).kugel(0.12, i ? FARBE.blau : FARBE.rot, { p: [0, 0, 0.54] }), [x, 0.94, 0.16]);
  });
  return m;
}

// ------------------------------------------------------------------ Rechenmaschine und Terminal

/** Tasten mit den Zeichen des Alphabets und ein Bildschirm, auf dem der gelesene Teil des Worts steht */
export function tastenwerk({ kunst, alphabet }: Werkzeug, terminal: boolean): Maschine {
  const b = new Bau();
  sockel(b, 3.2, 1.8);
  const grund = terminal ? FARBE.cremeDunkel : FARBE.rot;
  if (terminal) {
    b.quader(2.5, 1.9, 1.05, FARBE.creme, { p: [0, 2.05, -0.28] }, 0.2).quader(1.9, 1.24, 0.08, FARBE.metallDunkel, { p: [-0.14, 2.16, 0.24] }, 0.14).quader(1.5, 0.2, 0.9, FARBE.holzDunkel, { p: [0, 1.08, -0.28] }, 0.05).quader(2.9, 0.42, 1.0, FARBE.creme, { p: [0, 0.44, 0.24], r: [0.12, 0, 0] }, 0.1).quader(1.7, 0.6, 0.6, FARBE.cremeDunkel, { p: [0, 0.82, -0.5] }, 0.06);
    for (let i = 0; i < 4; i++) b.quader(1.1, 0.03, 0.03, FARBE.cremeDunkel, { p: [-0.2, 1.26 + i * 0.06, 0.25] }, 0);
  } else {
    b.quader(2.8, 1.5, 1.25, grund, { p: [0, 0.92, -0.05] }, 0.16).quader(2.6, 1.2, 0.9, grund, { p: [0, 2.0, -0.22] }, 0.2).quader(2.2, 0.8, 0.08, FARBE.messing, { p: [0, 2.05, 0.23] }, 0.1).quader(2.56, 1.06, 0.06, FARBE.creme, { p: [0, 0.9, 0.58] }, 0.08).quader(1.6, 0.2, 0.5, FARBE.holzDunkel, { p: [0, 2.66, -0.25] }, 0.05).rohr(0.14, 0.14, 1.4, FARBE.creme, { p: [0, 2.78, -0.25], r: [0, 0, Q] }, 18)
      .rohr(0.09, 0.09, 0.2, FARBE.metallHell, { p: [1.42, 1.5, 0], r: [0, 0, Q] }, 14);
  }
  // Oben Zierreihen, darunter die großen Tasten der Aufgabe
  const z0 = terminal ? 0.72 : 0.62;
  const y0 = terminal ? 0.5 : 0.66;
  const n = Math.max(1, alphabet.length);
  const w = Math.min(0.6, 2.4 / n - 0.1);
  const tasteX = (i: number) => (i - (n - 1) / 2) * (w + 0.1);
  if (!terminal) for (let i = 0; i < 8; i++) b.rohr(0.09, 0.1, 0.07, i % 3 ? FARBE.messing : FARBE.rot, { p: [-1.05 + i * 0.3, 1.24, 0.63], r: [Q, 0, 0] }, 14);
  for (let i = 0; i < n; i++) b.quader(w, terminal ? 0.34 : 0.42, 0.14, FARBE.weiss, { p: [tasteX(i), y0, z0] }, 0.06);
  const licht0: [number, number, number] = terminal ? [1.0, 2.62, 0.26] : [1.0, 2.66, 0.12];
  fassung(b, licht0[0], licht0[1], licht0[2], 0.14);
  const m = new Modell(
    { kurbel: 0 },
    (t, alt) => ({ kurbel: alt.kurbel + (t.anfang ? 0 : 1) }),
    (h, stoss, t, u) => {
      const i = alphabet.indexOf(t.zeichen);
      taste.visible = i >= 0 && !t.anfang && u < 1;
      if (i >= 0) taste.position.set(tasteX(i), y0, z0 + 0.012 - 0.05 * stoss);
      if (kurbel) kurbel.rotation.x = -h.kurbel * Math.PI * 2;
      schirm.setze(t.gelesen ? t.gelesen.slice(-9) : terminal ? "_" : "bereit", t.endzustand ? "#9af2b4" : t.gelesen ? "#ffe2a0" : "#9dbab2");
      const farbe = t.endzustand ? GRUEN : t.gelesen ? GELB : ROT;
      if (war !== farbe) kunst.stelle(licht, (war = farbe), true);
    },
  );
  let war = "";
  netz(kunst, m.gruppe, b);
  const schirm = kunst.anzeige(terminal ? 1.7 : 2.0, terminal ? 1.02 : 0.62, { grund: "#1f3f3b", rund: 0.14, gewicht: 800, gross: terminal ? 0.44 : 0.72, weite: 0.08, luft: 0.14 }, terminal ? [-0.14, 2.16, 0.285] : [0, 2.05, 0.275]);
  const licht = kunst.lampe(0.14, licht0);
  m.gruppe.add(schirm.netz, licht);
  const taste = netz(kunst, m.gruppe, new Bau().quader(w + 0.02, terminal ? 0.36 : 0.44, 0.14, FARBE.orange, {}, 0.06));
  alphabet.forEach((z, i) => m.gruppe.add(kunst.text(z, w * 0.8, 0.34, { gewicht: 800, gross: 0.95, luft: 0 }, [tasteX(i), y0, z0 + 0.085])));
  const kurbel = terminal ? null : netz(kunst, m.gruppe, new Bau().quader(0.08, 0.62, 0.1, FARBE.metallHell, { p: [0, 0.26, 0] }, 0.03).rohr(0.09, 0.09, 0.28, FARBE.holzDunkel, { p: [0.1, 0.54, 0], r: [0, 0, Q] }, 14), [1.52, 1.5, 0]);
  return m;
}

// ------------------------------------------------------------------ Schreibmaschine (Regelwerk der Grammatiken)

export function schreibmaschine({ kunst }: Werkzeug): Maschine {
  const b = new Bau();
  sockel(b, 3.4, 1.8);
  b.quader(3.0, 0.9, 1.3, FARBE.petrol, { p: [0, 0.66, 0] }, 0.18).quader(2.7, 0.6, 0.7, FARBE.petrol, { p: [0, 1.2, -0.25] }, 0.16).quader(1.3, 0.26, 0.05, FARBE.messing, { p: [0, 1.26, 0.12] }, 0.05);
  for (let r = 0; r < 3; r++) for (let i = 0; i < 9 - (r % 2); i++) b.rohr(0.1, 0.1, 0.06, FARBE.creme, { p: [-1.12 + i * 0.28 + (r % 2) * 0.14, 0.98 - r * 0.24, 0.56 + r * 0.09], r: [Q * 0.75, 0, 0] }, 14).ring(0.105, 0.018, FARBE.messing, { p: [-1.12 + i * 0.28 + (r % 2) * 0.14, 0.99 - r * 0.24, 0.585 + r * 0.09], r: [-0.3, 0, 0] });
  fassung(b, 1.2, 1.26, 0.12, 0.12);
  const m = new Modell(
    { wagen: 0 },
    (t, alt) => ({ wagen: t.anfang ? 0 : Math.min(alt.wagen + 1, 8) }),
    (h, stoss, t, u) => {
      wagen.position.x = 0.2 - h.wagen * 0.05;
      hammer.rotation.x = t.anfang || u >= 1 ? -1.2 : -1.2 + 1.1 * stoss;
      blatt.setze(wortText(t.name || t.gelesen), FARBE.tinte);
      if (war !== t.endzustand) kunst.stelle(licht, (war = t.endzustand) ? GRUEN : GELB, true);
    },
  );
  let war: boolean | null = null;
  netz(kunst, m.gruppe, b);
  const wagen = new THREE.Group();
  netz(kunst, wagen, new Bau().rohr(0.17, 0.17, 2.7, FARBE.dunkel, { p: [0, 1.62, -0.2], r: [0, 0, Q] }, 22).rohr(0.22, 0.22, 0.12, FARBE.messing, { p: [-1.4, 1.62, -0.2], r: [0, 0, Q] }, 20).rohr(0.22, 0.22, 0.12, FARBE.messing, { p: [1.4, 1.62, -0.2], r: [0, 0, Q] }, 20).quader(2.36, 1.5, 0.03, "#fffaf0", { p: [0, 2.36, -0.36], r: [-0.06, 0, 0] }, 0.01)
    .rohr(0.03, 0.03, 2.4, FARBE.metallHell, { p: [0, 1.84, -0.06], r: [0, 0, Q] }, 8));
  const blatt = kunst.anzeige(2.2, 0.72, { gewicht: 800, gross: 0.74, luft: 0.08 }, [0, 2.44, -0.33]);
  wagen.add(blatt.netz);
  m.gruppe.add(wagen, kunst.text("REGELWERK", 1.2, 0.22, { gewicht: 800, gross: 0.86, weite: 0.1, luft: 0.1 }, [0, 1.26, 0.15]));
  const hammer = netz(kunst, m.gruppe, new Bau().quader(0.04, 0.5, 0.03, FARBE.metallHell, { p: [0, 0.25, 0] }, 0).quader(0.1, 0.1, 0.06, FARBE.metallHell, { p: [0, 0.5, 0] }, 0.01), [0.2, 1.36, 0.16]);
  const licht = kunst.lampe(0.12, [1.2, 1.26, 0.13]);
  m.gruppe.add(licht);
  return m;
}

// ------------------------------------------------------------------ Hydraulikpresse

export function presse({ kunst, alphabet }: Werkzeug): Maschine {
  const b = new Bau();
  sockel(b, 3.2, 1.7);
  b.quader(2.7, 0.5, 1.3, FARBE.rot, { p: [0, 0.42, 0] }, 0.08).quader(1.5, 0.16, 1.0, FARBE.metall, { p: [0, 0.74, 0] }, 0.03).quader(2.8, 0.52, 1.1, FARBE.rot, { p: [0, 2.86, 0] }, 0.1).quader(1.2, 0.3, 0.05, FARBE.creme, { p: [-0.5, 2.86, 0.56] }, 0.05);
  for (const x of [-1.12, 1.12]) b.rohr(0.13, 0.13, 2.1, FARBE.messing, { p: [x, 1.66, 0] }, 20).rohr(0.19, 0.19, 0.12, "#c98d22", { p: [x, 0.74, 0] }, 18).rohr(0.19, 0.19, 0.12, "#c98d22", { p: [x, 2.56, 0] }, 18);
  b.rohr(0.36, 0.36, 0.3, FARBE.metallDunkel, { p: [0, 2.5, 0] }, 22).rohr(0.3, 0.3, 0.1, FARBE.messing, { p: [0.72, 2.86, 0.56], r: [Q, 0, 0] }, 24).rohr(0.24, 0.24, 0.12, "#fff3d0", { p: [0.72, 2.86, 0.56], r: [Q, 0, 0] }, 24);
  b.schlauch([[1.42, 2.7, 0], [1.72, 2.2, 0.1], [1.6, 1.2, 0.2], [1.36, 0.5, 0.1]], 0.055, FARBE.dunkel);
  // Maßstab an der linken Säule: ein Strich je Takt
  for (let i = 0; i < 6; i++) b.quader(0.2, 0.025, 0.03, FARBE.creme, { p: [-1.12, 0.98 + i * 0.24, 0.14] }, 0);
  const m = new Modell(
    { hub: 0, unter: 0 },
    (t, alt) => {
      const d = t.zeichen === alphabet[0] ? 1 : t.zeichen === alphabet[1] ? -1 : 0;
      return { hub: klemme(alt.hub + d, 0, 5), unter: d < 0 && alt.hub <= 0 ? 1 : 0 };
    },
    (h, stoss, t, u) => {
      const y = 1.02 + h.hub * 0.24 + (h.unter > 0 ? Math.sin(u * 40) * stoss * 0.03 : 0);
      stempel.position.y = y;
      kolben.scale.y = 2.5 - (y + 0.2);
      kolben.position.y = y + 0.2 + kolben.scale.y / 2;
      zeiger.rotation.z = 2.0 - h.hub * 0.8;
      if (war !== t.endzustand) kunst.stelle(licht, (war = t.endzustand) ? GRUEN : GELB, war);
    },
  );
  let war: boolean | null = null;
  netz(kunst, m.gruppe, b);
  const stempel = netz(kunst, m.gruppe, new Bau().quader(1.86, 0.34, 0.84, FARBE.creme, {}, 0.06).quader(1.7, 0.1, 0.9, FARBE.metallDunkel, { p: [0, -0.16, 0] }, 0.02).quader(1.88, 0.07, 0.86, FARBE.rot, { p: [0, 0.06, 0] }, 0.02));
  const kolben = netz(kunst, m.gruppe, new Bau().rohr(0.21, 0.21, 1, FARBE.metallHell, {}, 20));
  const zeiger = netz(kunst, m.gruppe, new Bau().quader(0.03, 0.2, 0.02, FARBE.rotDunkel, { p: [0, 0.08, 0] }, 0), [0.72, 2.86, 0.63]);
  const licht = kunst.lampe(0.13, [-0.92, 2.86, 0.6]);
  m.gruppe.add(licht, kunst.text("PRESSE", 0.72, 0.24, { gewicht: 800, farbe: FARBE.rotDunkel, gross: 0.84, weite: 0.06, luft: 0 }, [-0.34, 2.86, 0.59]));
  return m;
}

// ------------------------------------------------------------------ Rechenwerk (passt zu jeder Aufgabe)

export function rechenwerk({ kunst }: Werkzeug, mitAusgabe: boolean): Maschine {
  const b = new Bau();
  sockel(b, 3.4, 1.6);
  b.quader(3.0, 2.3, 1.05, FARBE.holz, { p: [0, 1.34, -0.1] }, 0.14).quader(3.1, 0.12, 1.15, FARBE.messing, { p: [0, 2.48, -0.1] }, 0.04).quader(3.1, 0.12, 1.15, FARBE.messing, { p: [0, 0.3, -0.1] }, 0.04).quader(2.74, 1.9, 0.05, FARBE.creme, { p: [0, 1.39, 0.43] }, 0.1);
  schrauben(b, 0, 1.39, 0.46, 1.26, 0.84);
  for (const x of [-0.92, 0.92]) b.quader(0.74, 0.86, 0.1, FARBE.messing, { p: [x, 1.6, 0.46] }, 0.08).quader(0.6, 0.72, 0.03, FARBE.dunkel, { p: [x, 1.6, 0.5] }, 0.05);
  b.rohr(0.13, 0.17, 0.5, FARBE.metall, { p: [-1.0, 2.76, -0.2] }, 16).rohr(0.19, 0.19, 0.08, FARBE.messing, { p: [-1.0, 3.02, -0.2] }, 16).quader(1.0, 0.36, 0.05, FARBE.holzDunkel, { p: [0, 0.72, 0.46] }, 0.05);
  b.rohr(0.24, 0.28, 0.12, FARBE.messing, { p: [0.95, 2.58, -0.1] }, 20);
  const m = new Modell(
    { dreh: 0 },
    (t, alt) => ({ dreh: alt.dreh + (t.anfang ? 0 : 1) }),
    (h, _stoss, t, u) => {
      gross.rotation.z = -h.dreh * 0.5;
      klein.rotation.z = h.dreh * 0.5 * (14 / 9) + 0.17;
      const roll = t.anfang ? 0 : 1 - verlauf.aus(klemme(u * 1.4));
      ein.setze(t.imKopf || "·", FARBE.tinte);
      // Im Programm rollt nur die Walze, auf der sich etwas ändert.
      ein.netz.scale.y = t.zeichen || !t.ausgabe ? 1 - roll * 0.85 : 1;
      aus.setze(mitAusgabe ? t.ausgabe || "·" : t.name || "·", FARBE.rotDunkel);
      aus.netz.scale.y = 1 - roll * 0.85;
      const farbe = t.endzustand || t.ausgabe ? GRUEN : GELB;
      if (war !== farbe) kunst.stelle(licht, (war = farbe), true);
    },
  );
  let war = "";
  netz(kunst, m.gruppe, b);
  const stil = { grund: "#fff7e2", rund: 0.08, gewicht: 800, gross: 0.86, luft: 0.06 };
  const ein = kunst.anzeige(0.54, 0.66, stil, [-0.92, 1.6, 0.53]);
  const aus = kunst.anzeige(0.54, 0.66, stil, [0.92, 1.6, 0.53]);
  const licht = kunst.lampe(0.2, [0.95, 2.8, -0.1]);
  m.gruppe.add(ein.netz, aus.netz, licht);
  m.gruppe.add(kunst.text("EIN", 0.6, 0.2, { gewicht: 800, weite: 0.1, gross: 0.95, luft: 0 }, [-0.92, 2.16, 0.47]), kunst.text(mitAusgabe ? "AUS" : "ZUSTAND", 0.76, 0.2, { gewicht: 800, weite: mitAusgabe ? 0.1 : 0.02, gross: 0.95, luft: 0 }, [0.92, 2.16, 0.47]), kunst.text(mitAusgabe ? "RECHENWERK" : "AUTOMAT", 0.94, 0.26, { gewicht: 800, farbe: FARBE.creme, gross: 0.8, weite: 0.06, luft: 0.1 }, [0, 0.72, 0.49]));
  const [g, k] = [new Bau(), new Bau()];
  zahnrad(g, 0.44, 14, FARBE.rot, [0, 0, 0], 0.12);
  for (let i = 0; i < 4; i++) g.rohr(0.075, 0.075, 0.14, FARBE.rotDunkel, { p: [Math.cos(i * Q) * 0.24, Math.sin(i * Q) * 0.24, 0], r: [Q, 0, 0] }, 12);
  zahnrad(k, 0.28, 9, FARBE.messing, [0, 0, 0], 0.12);
  const gross = netz(kunst, m.gruppe, g, [0, 1.42, 0.54]);
  const klein = netz(kunst, m.gruppe, k, [0.05, 2.12, 0.54]);
  return m;
}
