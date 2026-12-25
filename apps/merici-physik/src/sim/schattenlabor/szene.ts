// Bühne des Schattenlabors (three.js): feste Kamera, Lampen mit echtem Schattenwurf, Griffe direkt mit dem Finger, Etappen und Erfolg. Wird erst beim
// Öffnen geladen. Was auf der Bühne steht, bestimmt aufbau.ts; ob es passt, prüft level.ts mit der Geometrie aus physik.ts.
import {
  ACESFilmicToneMapping, AdditiveBlending, Color, CylinderGeometry, DirectionalLight, Group, HemisphereLight, Mesh, MeshBasicMaterial, PCFShadowMap, PerspectiveCamera, Plane, PointLight, Raycaster, Scene, SpotLight, Vector2, Vector3, WebGLRenderer,
} from "three";
import { entsorgeBaum } from "../ui/buehne";
import { umgebung } from "../ui/material";
import { baueLabor, baueLevel, laborGriffe, v3, type Aufbau, type LaborWahl } from "./aufbau";
import { achsen, passt, startWerte, type Etappe, type Griff, type SchattenLevel, type Werte } from "./level";
import { grenze, winkelDiff } from "./physik";

export interface Pfeil { id: string; art: Griff["art"]; x: number; y: number; winkel: number }
export interface TheaterOpts {
  /** neue Stellung der Griffe (für die Regler der Tastatur) */
  onWerte: (w: Werte) => void;
  /** Lage der Griffe im Bild in px (für die Pfeile), solange das Kind noch nichts angefasst hat */
  onGriffe: (lage: Pfeil[] | null) => void;
  /** nächste Etappe des Levels */
  onEtappe: (nr: number) => void;
  onGeschafft: () => void;
  /** welche Lampen gerade an sind (nur Level mit Schaltern) */
  onLampen: (an: readonly boolean[]) => void;
  /** Probe mit falscher Vorhersage: Das Licht ist an, bis das Kind weiterzieht */
  onProbe: (an: boolean) => void;
  onVerloren: () => void;
}
export interface Theater {
  ladeLevel(level: SchattenLevel): void;
  /** freies Labor; behält die Stellung, wo es die Griffe noch gibt */
  ladeLabor(wahl: LaborWahl): void;
  setze(key: string, wert: number): void;
  /** Lampe an- oder ausschalten */
  schalte(nr: number): void;
  /** Vorhersage prüfen: Licht an */
  pruefe(): void;
  dispose(): void;
}

const SCHRAEG = new Vector3(0.44, 0.36, 1);
/** Rahmen des Nebenbilds in px; die Seite zeichnet den Rand darum (schattenlabor.css) */
export const nebenbildLage = (breite: number, hoehe: number) => ({ links: 18, oben: breite < 860 ? 214 : 84, groesse: Math.round(Math.min(230, breite * 0.24, hoehe * 0.3)) });

export function baueTheater(host: HTMLElement, opts: TheaterOpts): Theater {
  const renderer = new WebGLRenderer({ antialias: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.autoClear = false;
  const canvas = renderer.domElement;
  canvas.style.touchAction = "none";
  canvas.setAttribute("role", "img");
  host.appendChild(canvas);

  const scene = new Scene();
  scene.background = new Color(0x0b0d1f);
  const aufraeumen: (() => void)[] = [];
  umgebung({ scene, renderer, beiEntsorgen: (f) => { aufraeumen.push(f); } }, { staerke: 0.3 });
  const himmel = new HemisphereLight(0xb9c4ff, 0x3a2c22, 0.42), vorn = new DirectionalLight(0xaebcff, 0.35);
  vorn.position.set(5, 8, 12);
  scene.add(himmel, vorn);
  const strahlMat = new MeshBasicMaterial({ color: 0xffc94d, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, toneMapped: false });
  const strahlGeo = new CylinderGeometry(0.028, 0.028, 1, 8);

  let welt = new Group(), A!: Aufbau, griffe: Griff[] = [], etappen: Etappe[] = [], w: Werte = {}, lichter: (SpotLight | PointLight)[] = [], strahlen: Mesh<CylinderGeometry, MeshBasicMaterial>[] = [];
  let angefasst = false, fertig = false, schaltbar = false, vorhersage = false, probe = false, probeSeit = 0, an: boolean[] = [], fertigSeit = 0, passtSeit = 0, stufe = 0;
  const camera = new PerspectiveCamera(32, 1, 0.1, 120);
  const BLICK = new Vector3(0.1, 2.75, 1.4);
  let breite = 1, hoehe = 1;
  const p = new Vector3();
  const erwacht = () => (etappen.length ? grenze((fertigSeit - 0.6) / 0.7, 0, 1) : 0);
  /** wie weit das Licht an ist: nach dem Erfolg oder bei der Probe */
  const licht = () => (probe ? grenze(probeSeit / 0.5, 0, 1) : erwacht());
  const stelleProbe = (neu: boolean) => { if (neu !== probe) { probe = neu; probeSeit = 0; opts.onProbe(neu); } };
  const pruefe = () => { if (!vorhersage || fertig) return; if (passt(etappen[stufe]!, w)) { stelleProbe(false); fertig = true; zug = null; canvas.style.cursor = "default"; } else stelleProbe(true); };

  const passeAn = () => {
    breite = Math.max(1, host.clientWidth); hoehe = Math.max(1, host.clientHeight);
    renderer.setSize(breite, hoehe);
    if (!A) return;
    camera.aspect = breite / hoehe;
    camera.updateProjectionMatrix();
    // so nah wie möglich, aber alles Wichtige im Bild; oben bleibt Platz für den Auftrag
    const oben = 1 - (2 * Math.min(breite < 860 ? 200 : 126, hoehe * 0.2)) / hoehe, unten = etappen.length ? -0.95 : (2 * (breite < 860 ? 250 : 150)) / hoehe - 1; // im Labor Platz für die Leiste
    const richtung = (A.richtung ?? SCHRAEG).clone().normalize(), blick = A.blick ?? BLICK;
    const versatz = new Vector3(), seitlich = new Vector3(), hoch = new Vector3();
    for (let d = 9; d < 90; d *= 1.02) {
      let gut = false;
      // Ausschnitt mittig rücken (parallel verschieben, die Blickrichtung bleibt)
      for (let i = 0; i < 4 && !gut; i++) {
        camera.position.copy(blick).add(versatz).addScaledVector(richtung, d);
        camera.lookAt(p.copy(blick).add(versatz));
        camera.updateMatrixWorld();
        // zu nah: Ein Punkt läge neben oder hinter der Kamera
        if (A.rahmen.some((r) => p.copy(r).applyMatrix4(camera.matrixWorldInverse).z > -3)) { versatz.set(0, 0, 0); break; }
        const q = A.rahmen.map((r) => r.clone().project(camera)), xs = q.map((r) => r.x), ys = q.map((r) => r.y);
        const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
        gut = x0 > -0.97 && x1 < 0.97 && y0 > unten && y1 < oben;
        const halb = d * Math.tan((camera.fov * Math.PI) / 360);
        camera.matrixWorld.extractBasis(seitlich, hoch, p);
        versatz.addScaledVector(seitlich, ((x0 + x1) / 2) * halb * camera.aspect).addScaledVector(hoch, ((y0 + y1 - oben - unten) / 2) * halb);
      }
      if (gut) break;
    }
    if (!angefasst) meldeGriffe();
  };
  const imBild = (q: Vector3) => { p.copy(q).project(camera); return { x: ((p.x + 1) / 2) * breite, y: ((1 - p.y) / 2) * hoehe }; };
  const meldeGriffe = () => opts.onGriffe(griffe.map((g) => {
    const a = imBild(A.griff(g.id, w)), x = g.achsen[0]!;
    if (g.art !== "quer" && g.art !== "tief") return { id: g.id, art: g.art, ...a, winkel: 0 };
    const schritt = (x.max - x.min) / 10, b = imBild(A.griff(g.id, { ...w, [x.key]: w[x.key]! + schritt })), c = imBild(A.griff(g.id, { ...w, [x.key]: w[x.key]! - schritt }));
    return { id: g.id, art: g.art, ...a, winkel: (Math.atan2(b.y - c.y, b.x - c.x) * 180) / Math.PI };
  }));

  const farbmat = new Map<number, MeshBasicMaterial>();
  const farbig = (f: number) => { let m = farbmat.get(f); if (!m) { m = new MeshBasicMaterial({ color: f, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }); farbmat.set(f, m); } return m; };
  const zeigeStrahlen = () => {
    const liste = A.strahlenImmer || fertigSeit >= 0.6 ? A.strahlen(w) : [];
    while (strahlen.length < liste.length) { const m = new Mesh(strahlGeo, strahlMat); strahlen.push(m); scene.add(m); }
    strahlen.forEach((m, i) => {
      const s = liste[i];
      m.visible = !!s;
      if (!s) return;
      m.material = s.farbe === undefined ? strahlMat : farbig(s.farbe);
      m.position.copy(s.von).lerp(s.nach, 0.5);
      m.scale.y = s.von.distanceTo(s.nach);
      m.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), s.nach.clone().sub(s.von).normalize());
    });
  };
  const beleuchte = () => {
    const auf = licht(), raum = A.raum?.(auf) ?? 1;
    himmel.intensity = 0.42 * raum; vorn.intensity = 0.35 * raum; scene.environmentIntensity = 0.3 * Math.min(1, raum);
    A.lampen?.(w, auf).forEach((l, i) => { const s = lichter[i]!; s.position.copy(v3(l.pos)); s.intensity = an[i] === false ? 0 : 260 * (l.staerke ?? 1); });
  };
  const wende = () => { A.stelle(w); beleuchte(); zeigeStrahlen(); renderer.shadowMap.needsUpdate = true; };

  const lade = (baue: (welt: Group) => Aufbau, neueGriffe: Griff[], neueEtappen: Etappe[], start: Werte, label: string) => {
    entsorgeBaum(welt); scene.remove(welt);
    lichter.forEach((l) => { l.shadow.map?.dispose(); l.dispose(); scene.remove(l); if (l instanceof SpotLight) scene.remove(l.target); });
    zug = null; griffe = neueGriffe; etappen = neueEtappen; w = start; fertig = false; fertigSeit = passtSeit = stufe = 0;
    canvas.setAttribute("aria-label", label);
    welt = new Group();
    A = baue(welt);
    scene.add(welt);
    const lampen = A.lampen?.(w, 0) ?? [];
    const karte = lampen.length === 1 && renderer.capabilities.maxTextureSize >= 8192 ? 4096 : 2048;
    lichter = lampen.map((l) => {
      if (A.rundum) {
        const p = new PointLight(l.farbe ?? 0xffe2ab, 260, 0, 1.75);
        p.castShadow = true;
        p.shadow.mapSize.setScalar(lampen.length === 1 ? 2048 : 1024); // je Lampe sechs Seiten
        p.shadow.camera.near = 0.4; p.shadow.camera.far = 17;
        p.shadow.bias = -0.002; p.shadow.normalBias = 0.02; p.shadow.radius = 2;
        scene.add(p);
        return p;
      }
      const s = new SpotLight(l.farbe ?? 0xffe2ab, 260, 0, (A.winkel * Math.PI) / 180, 0.25, 1.75);
      s.castShadow = true;
      s.shadow.mapSize.set(karte, karte);
      s.shadow.camera.near = 0.4; s.shadow.camera.far = 17;
      s.shadow.bias = -0.0006; s.shadow.normalBias = 0.01; s.shadow.radius = 2;
      s.target.position.set(0, 2.5, 0);
      scene.add(s, s.target);
      return s;
    });
    stelleProbe(false);
    an = lampen.map(() => true); A.schalte?.(an); opts.onLampen([...an]);
    wende(); passeAn(); opts.onWerte({ ...w });
  };

  const stelleLampen = (neu: boolean[]) => { an = neu; A.schalte?.(an); wende(); opts.onLampen([...an]); };
  const schalte = (nr: number) => { if (schaltbar) stelleLampen(an.map((a, i) => (i === nr ? !a : a))); };
  /** Gelöst wird immer mit allen Lampen: Wer die Figur bewegt, schaltet sie wieder an */
  const alleAn = () => { if (!fertig && an.includes(false)) stelleLampen(an.map(() => true)); };
  const melde = () => { stelleProbe(false); alleAn(); if (!angefasst) { angefasst = true; opts.onGriffe(null); } wende(); opts.onWerte({ ...w }); };
  const setze = (key: string, wert: number) => {
    if (fertig) return;
    const g = griffe.find((x) => x.achsen.some((a) => a.key === key)), a = g?.achsen.find((x) => x.key === key);
    if (!g || !a) { w[key] = wert; melde(); return; }
    w[key] = g.art === "drehen" || g.art === "bahn" ? winkelDiff(wert) : grenze(wert, a.min, a.max);
    if (g.art === "flaeche" && A.ziehe) flaeche(g, (() => { const q = A.griff(g.id, w); return [q.x, q.z] as const; })());
    melde();
  };
  /** Griff auf dem Boden: Hindernisse beachten und im Feld bleiben */
  const flaeche = (g: Griff, [x, z]: readonly [number, number]) => {
    const neu = A.ziehe!(g.id, x, z, w);
    for (const a of g.achsen) neu[a.key] = grenze(neu[a.key]!, a.min, a.max);
    w = { ...w, ...neu };
  };

  // ---- Anfassen: Der nächste Griff folgt dem Finger, man muss ihn nicht genau treffen
  let zug: { zeiger: number; id: string; dx: number; dy: number; x: number } | null = null;
  const strahler = new Raycaster(), ebene = new Plane(new Vector3(0, 1, 0), 0), auge = new Vector2();
  const aufBoden = (x: number, y: number, h: number): Vector3 | null => { ebene.constant = -h; strahler.setFromCamera(auge.set((x / breite) * 2 - 1, 1 - (y / hoehe) * 2), camera); return strahler.ray.intersectPlane(ebene, new Vector3()); };
  const stelle = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const ab = (e: PointerEvent) => {
    if (zug || e.button !== 0) return;
    const q = stelle(e);
    if (schaltbar) {
      // Antippen schaltet die Lampe, wenn sie näher liegt als jeder Griff
      const weit = (v: Vector3) => { const o = imBild(v); return Math.hypot(o.x - q.x, o.y - q.y); };
      const nah = lichter.map((l, i) => ({ i, d: weit(l.position) })).sort((a, b) => a.d - b.d)[0];
      if (nah && nah.d < 48 && griffe.every((g) => weit(A.griff(g.id, w)) > nah.d)) { schalte(nah.i); return; }
    }
    if (fertig) return;
    const { g, o } = griffe.map((g) => ({ g, o: imBild(A.griff(g.id, w)) })).sort((a, b) => Math.hypot(a.o.x - q.x, a.o.y - q.y) - Math.hypot(b.o.x - q.x, b.o.y - q.y))[0]!;
    zug = { zeiger: e.pointerId, id: g.id, dx: o.x - q.x, dy: o.y - q.y, x: q.x };
    canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor = "grabbing";
  };
  const bewege = (e: PointerEvent) => {
    if (!zug || e.pointerId !== zug.zeiger || fertig) return;
    const q = stelle(e), g = griffe.find((x) => x.id === zug!.id)!, a = g.achsen[0]!;
    if (g.art === "drehen") {
      // vorne am Teller: ein Zug über drei Viertel der kürzeren Seite dreht einmal halb herum
      w[a.key] = winkelDiff(w[a.key]! + ((q.x - zug.x) * 240) / Math.min(breite, hoehe));
      zug.x = q.x;
      melde();
      return;
    }
    const zx = q.x + zug.dx, zy = q.y + zug.dy;
    if (g.art === "flaeche" || g.art === "bahn") {
      const b = aufBoden(zx, zy, A.griff(g.id, w).y);
      if (!b) return;
      if (g.art === "bahn") w = { ...w, ...A.ziehe!(g.id, b.x, b.z, w) }; else flaeche(g, [b.x, b.z]);
      melde();
      return;
    }
    const abstand = (v: number) => { const o = imBild(A.griff(g.id, { ...w, [a.key]: v })); return Math.hypot(o.x - zx, o.y - zy); };
    // nächster Punkt der Schiene: grob abtasten, dann verfeinern
    let bester = a.min, d = Infinity, schritt = (a.max - a.min) / 60;
    for (let v = a.min; v <= a.max + 1e-6; v += schritt) { const x = abstand(v); if (x < d) { d = x; bester = v; } }
    for (let i = 0; i < 7; i++) { schritt /= 2; for (const v of [bester - schritt, bester + schritt]) { const x = abstand(grenze(v, a.min, a.max)); if (x < d) { d = x; bester = grenze(v, a.min, a.max); } } }
    w[a.key] = bester;
    melde();
  };
  const auf = (e: PointerEvent) => { if (zug?.zeiger === e.pointerId) { zug = null; canvas.style.cursor = "grab"; } };
  canvas.style.cursor = "grab";
  canvas.addEventListener("pointerdown", ab);
  canvas.addEventListener("pointermove", bewege);
  canvas.addEventListener("pointerup", auf);
  canvas.addEventListener("pointercancel", auf);
  const verloren = (e: Event) => { e.preventDefault(); opts.onVerloren(); };
  canvas.addEventListener("webglcontextlost", verloren);

  /** nach dem Erfolg sanft in die genaue Lösung */
  const raste = (anteil: number) => {
    const ziel = etappen[stufe]!.loesung;
    for (const g of griffe) if (g.einrasten) for (const a of g.achsen) {
      // bei Winkeln der kürzeste Weg; symmetrische Lösungen (Dose um 180° gedreht, Halbmond links) bleiben, wo sie sind
      const d = g.art === "drehen" || g.art === "bahn" ? winkelDiff(ziel[a.key]! - w[a.key]!) : ziel[a.key]! - w[a.key]!;
      if ((g.art === "drehen" || g.art === "bahn") && Math.abs(d) > 20) continue;
      w[a.key]! += d * anteil;
    }
    wende();
  };

  const ruhig = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let bild = 0, zuletzt = performance.now(), t = 0;
  const male = (jetzt: number) => {
    bild = requestAnimationFrame(male);
    if (!A) return;
    const dt = Math.min(0.05, (jetzt - zuletzt) / 1000);
    zuletzt = jetzt;
    if (!ruhig) t += dt;
    const e = etappen[stufe];
    if (probe) { if (probeSeit < 0.5) { probeSeit += dt; beleuchte(); } }
    else if (e && !fertig && !vorhersage && !an.includes(false)) {
      // kurz warten, damit ein Darüberwischen nicht zählt
      passtSeit = passt(e, w) ? passtSeit + dt : 0;
      if (passtSeit > (zug ? 0.7 : 0.25)) {
        passtSeit = 0;
        if (stufe < etappen.length - 1) { stufe++; opts.onEtappe(stufe); } else { fertig = true; zug = null; canvas.style.cursor = "default"; }
      }
    } else if (fertig) {
      const vorher = fertigSeit;
      fertigSeit += dt;
      if (fertigSeit < 0.6) raste(Math.min(1, dt * 12));
      else if (vorher < 0.6) { raste(1); opts.onWerte({ ...w }); }
      else if (vorher < 1.4) beleuchte();
      if (vorher < 1.7 && fertigSeit >= 1.7) opts.onGeschafft();
    }
    strahlMat.opacity = A.strahlenImmer ? 0.5 : 0.5 * grenze((fertigSeit - 0.8) / 0.6, 0, 1);
    farbmat.forEach((m) => { m.opacity = 1.8 * strahlMat.opacity; });
    if (A.leben({ passung: etappen[stufe]?.passung(w) ?? {}, auf: licht(), t, stufe, w })) renderer.shadowMap.needsUpdate = true;
    renderer.setViewport(0, 0, breite, hoehe);
    renderer.clear();
    renderer.render(scene, camera);
    if (A.nebenbild) {
      const l = nebenbildLage(breite, hoehe), y = hoehe - l.oben - l.groesse;
      A.nebenbild.vorher();
      renderer.setScissorTest(true);
      renderer.setScissor(l.links, y, l.groesse, l.groesse);
      renderer.setViewport(l.links, y, l.groesse, l.groesse);
      renderer.clear();
      renderer.render(scene, A.nebenbild.kamera);
      renderer.setScissorTest(false);
      A.nebenbild.nachher();
    }
  };

  const beobachter = new ResizeObserver(passeAn);
  beobachter.observe(host);
  bild = requestAnimationFrame(male);
  return {
    ladeLevel(level) { angefasst = false; schaltbar = !!level.schalter; vorhersage = !!level.probe; lade(baueLevel(level), level.griffe, level.etappen, startWerte(level), `Bühne. ${level.etappen[0]!.auftrag}`); },
    ladeLabor(wahl) {
      schaltbar = vorhersage = false;
      const g = laborGriffe(wahl.lampen), start = startWerte({ griffe: g });
      const alt = etappen.length ? {} : Object.fromEntries(Object.entries(w).filter(([k]) => k === "dreh" || achsen({ griffe: g }).some((a) => a.key === k)));
      if (etappen.length) angefasst = false;
      lade(baueLabor(wahl), g, [], { dreh: 0, ...start, ...alt }, "Freies Schattenlabor");
    },
    setze,
    schalte,
    pruefe,
    dispose() {
      cancelAnimationFrame(bild);
      beobachter.disconnect();
      canvas.removeEventListener("webglcontextlost", verloren);
      aufraeumen.forEach((f) => f());
      entsorgeBaum(scene);
      strahlGeo.dispose(); strahlMat.dispose(); farbmat.forEach((m) => m.dispose());
      lichter.forEach((l) => l.shadow.map?.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
