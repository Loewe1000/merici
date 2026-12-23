/**
 * 3D-Küche. Die Szene gleicht sich bei jedem Aufruf von `zeige` an den Stand der Welt zur angezeigten Minute an: Was läuft, steht auf Herd oder im
 * Ofen, Fertiges auf der Ablage, Serviertes auf dem Tisch. Bewegungen laufen nebenher und halten den Lauf nie auf.
 */
import * as THREE from "three";
import { schlangeVon, type KuecheBalken, type KuecheSetup, type KuecheState, type KuecheZeile } from "../../../course/universes/kueche";
import { FARBE, klemme, leuchtMaterial, Regie, schein, schild, stimmung, textur, verlauf, weg, weltMaterial, type V3 } from "../welt";
import { createStage } from "./stage3d";
import { Dampf } from "./kuecheDampf";
import { Koch, SEITE, type Tun } from "./kuecheFigur";
import { anrichteX, GANG_Z, glocke, grundriss, lampe, ofen, plattenNummern, PLATTE_Y, raum, tisch, TISCH_Y, TRITT_Y, WAND, wanduhr, zeiger, zeile } from "./kuecheRaum";
import { deckelGeometrie, gerichtGeometrie, handgriff, leererTeller, mitDeckel, stueckGeometrie } from "./kuecheSpeisen";

export type Lage = "ruhe" | "laeuft" | "geschafft" | "fehler";
/** Freizuhaltende Ränder der Bühne in px */
export interface Rand { oben: number; unten: number }
export interface KuecheSzene {
  zeige(welt: KuecheState, zeit: number, lage: Lage): void;
  tempo(faktor: number): void;
  /** Ausschnitt an die freie Fläche anpassen */
  richte(breite: number, hoehe: number, rand: Rand): void;
  dispose(): void;
}

// ------------------------------------------------------------------ Ring mit Restzeit

const RING_FARBE = { herd: "#e2702a", ofen: "#c9432b", frisch: "#d99a22", gut: "#2f8f4e", schlecht: "#c9432b" };
type RingArt = keyof typeof RING_FARBE;
/** Runde Anzeige über einem Gerät: außen der Fortschritt, innen die Restminuten. Bleibt auf dem Schirm immer gleich groß. */
class Ring {
  readonly sprite: THREE.Sprite;
  private g: CanvasRenderingContext2D;
  private bild: THREE.CanvasTexture;
  private stand = "";
  constructor(scene: THREE.Scene, ort: V3) {
    const c = document.createElement("canvas");
    c.width = c.height = 144;
    this.g = c.getContext("2d")!;
    this.bild = textur(c);
    this.sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.bild, depthTest: false, transparent: true, toneMapped: false, fog: false, sizeAttenuation: false }));
    this.sprite.position.set(...ort);
    this.sprite.renderOrder = 6;
    this.sprite.visible = false;
    scene.add(this.sprite);
  }
  zeige(art: RingArt, anteil: number, text: string): void {
    this.sprite.visible = true;
    const stufe = Math.round(klemme(anteil) * 60);
    const stand = `${art}${stufe}${text}`;
    if (stand === this.stand) return;
    this.stand = stand;
    const { g } = this;
    const voll = art === "gut" || art === "schlecht";
    g.clearRect(0, 0, 144, 144);
    const kreis = (r: number, von = 0, bis = Math.PI * 2) => { g.beginPath(); g.arc(72, 72, r, von, bis); };
    kreis(66); g.fillStyle = voll ? RING_FARBE[art] : "#fffaf0"; g.fill(); g.lineWidth = 4; g.strokeStyle = voll ? "#ffffff" : "#8a6a45"; g.stroke();
    if (!voll) {
      g.lineWidth = 15; g.lineCap = "round"; g.strokeStyle = "#ecd9b2"; kreis(53); g.stroke();
      if (stufe) { g.strokeStyle = RING_FARBE[art]; kreis(53, -Math.PI / 2, -Math.PI / 2 + (stufe / 60) * Math.PI * 2); g.stroke(); }
    }
    g.fillStyle = voll ? "#ffffff" : "#3d2b1b";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = `800 ${text.length > 2 ? 46 : voll ? 84 : 62}px "DM Sans Variable", system-ui, sans-serif`;
    g.fillText(text, 72, 77);
    this.bild.needsUpdate = true;
  }
  aus(): void { this.sprite.visible = false; }
}

// ------------------------------------------------------------------ Szene

interface Stueck { netz: THREE.Mesh; platz: number; zahl: number; marke: THREE.Sprite | null; ring: Ring; /** Abgestellt? Vorher zeigt der Ring nichts. */ da: boolean; ab: number }
interface Geraet { zeile: KuecheZeile; ort: V3; ring: Ring; balken: number; netz: THREE.Mesh | null; /** Steht das Netz schon auf dem Gerät? */ da: boolean; deckel: THREE.Mesh | null; glut: THREE.MeshStandardMaterial }

export function baueKueche(element: HTMLElement, setup: KuecheSetup): KuecheSzene | null {
  const stage = createStage(element, { background: FARBE.cremeDunkel, randlos: true, rotate: "limited", view: new THREE.Vector3(0, 0.4, 1) });
  if (!stage) return null;
  const { scene } = stage;
  // Senkrechtes Wischen scrollt weiter die Seite (Handy)
  stage.renderer.domElement.style.touchAction = "pan-y";
  const mat = weltMaterial();
  const welk = weltMaterial({ color: "#8f8f66" });
  const g = grundriss(setup);
  const regie = new Regie(stage, { teilchen: 110 });
  const { ruhig } = regie;
  const wolken = new Dampf(scene);
  let faktor = 1;
  const ms = (n: number) => n / Math.max(0.25, faktor);

  // Raum und Möbel
  scene.add(raum(g).netz(mat), zeile(g).netz(mat), ...plattenNummern(g));
  const himmel = new THREE.Mesh(new THREE.PlaneGeometry(16, 9), new THREE.MeshBasicMaterial({ color: "#bfe6f0", fog: false, toneMapped: false }));
  himmel.position.set(g.hand[0], 2.5, WAND - 7);
  scene.add(himmel);
  // Dämmerung hinter der Scheibe, nur am Abend
  const daemmerung = new THREE.Mesh(new THREE.PlaneGeometry(3, 2.4), new THREE.MeshBasicMaterial({ color: "#1d2b5e", transparent: true, opacity: 0.62, fog: false, toneMapped: false }));
  daemmerung.position.set(g.hand[0] - 0.1, 2, WAND - 0.18);
  scene.add(daemmerung);
  const uhr = wanduhr().netz(mat);
  uhr.position.set(anrichteX(g) - 0.4, 1.86, WAND + 0.05);
  const uhrzeiger = zeiger().netz(mat);
  uhrzeiger.position.set(0, 0, 0.055);
  uhr.add(uhrzeiger);
  scene.add(uhr);
  const lampen = [-1, 1].map((s) => {
    const l = lampe().netz(mat);
    l.position.set(s * (g.rechts - 0.75), 2.72, -0.1);
    l.castShadow = false;
    const licht = schein(FARBE.lampe, 0.95, 0.55);
    licht.position.set(0, -0.02, 0.1);
    l.add(licht);
    scene.add(l);
    return licht;
  });
  const lampenlicht = new THREE.PointLight("#ffc27a", 0, 9, 1.4);
  lampenlicht.position.set(0, 2.5, 0.7);
  scene.add(lampenlicht);
  const klingel = glocke().netz(mat);
  klingel.position.set(...g.glocke);
  scene.add(klingel);

  // Geräte
  const geraete = new Map<KuecheZeile, Geraet>();
  g.platten.forEach((ort, i) => {
    const glut = leuchtMaterial("#ff7a2e", 0);
    glut.color.set("#3a3f45");
    const platte = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.012, 32), glut);
    platte.position.set(ort[0], ort[1] - 0.004, ort[2]);
    platte.receiveShadow = true;
    scene.add(platte);
    const z = `platte${i + 1}` as KuecheZeile;
    geraete.set(z, { zeile: z, ort, ring: new Ring(scene, [ort[0] + (g.platten.length === 1 ? 0.1 : Math.sign(ort[0] - g.herd!.x) * 0.3), PLATTE_Y + 0.66, ort[2]]), balken: -1, netz: null, da: false, deckel: null, glut });
  });
  const backofen = g.ofen ? ofen(mat) : null;
  const ofenschein = schein("#ff9a3c", 0.9, 0);
  if (backofen && g.ofen) {
    backofen.gruppe.position.set(...g.ofen);
    ofenschein.position.set(g.ofen[0], g.ofen[1] + 0.25, g.ofen[2] + 0.34);
    scene.add(backofen.gruppe, ofenschein);
    geraete.set("ofen", { zeile: "ofen", ort: g.ofen, ring: new Ring(scene, [g.ofen[0] + 0.36, g.ofen[1] + 0.72, g.ofen[2] + 0.34]), balken: -1, netz: null, da: false, deckel: null, glut: backofen.glut });
  }

  // Tisch: davor (hohe Fläche) oder daneben (breite Fläche)
  let vorTisch = true;
  let tischNetz: THREE.Mesh | null = null;
  const gaeste = Math.max(1, setup.mengeUnbekannt ? 6 : schlangeVon(setup).length);
  const tischOrt = new THREE.Vector3();
  const teller = new THREE.InstancedMesh(leererTeller(), mat, gaeste);
  teller.castShadow = teller.receiveShadow = true;
  teller.frustumCulled = false;
  scene.add(teller);
  const tischmass = () => (vorTisch ? { breite: klemme(spaltenVorn * 0.72 + 0.7, 1.7, Math.min(3.4, g.rechts - g.links - 0.5)), tiefe: gaeste > 5 ? 1.12 : 0.74 } : { breite: 1.95, tiefe: 1.3 });
  const spaltenVorn = gaeste > 5 ? Math.ceil(gaeste / 2) : gaeste;
  const gedeck = (i: number): { ort: V3; gross: number } => {
    const { breite, tiefe } = tischmass();
    const spalten = vorTisch ? spaltenVorn : Math.min(gaeste, gaeste > 6 ? 4 : gaeste > 2 ? Math.ceil(gaeste / 2) : gaeste);
    const reihen = Math.ceil(gaeste / spalten);
    const [dx, dz] = [Math.min(0.78, (breite - 0.45) / spalten), Math.min(0.62, (tiefe - 0.06) / reihen)];
    const r = Math.floor(i / spalten);
    const inReihe = Math.min(spalten, gaeste - r * spalten);
    return { ort: [tischOrt.x + ((i % spalten) - (inReihe - 1) / 2) * dx, TISCH_Y, tischOrt.z + (r - (reihen - 1) / 2) * dz], gross: Math.min(1.12, dx / 0.62, dz / 0.6) };
  };
  const deckeTisch = () => {
    if (tischNetz) { tischNetz.removeFromParent(); tischNetz.geometry.dispose(); }
    const { breite, tiefe } = tischmass();
    tischOrt.set(vorTisch ? 0 : g.rechts + 1.22, 0, vorTisch ? 1.12 + tiefe / 2 : 0.12);
    tischNetz = tisch(breite, tiefe).netz(mat);
    tischNetz.position.copy(tischOrt);
    scene.add(tischNetz);
    stelleTeller();
    gerichte.forEach((n, i) => { const p = gedeck(i); n.position.set(...p.ort); n.scale.setScalar(p.gross); });
  };
  const M = new THREE.Matrix4();
  const stelleTeller = () => {
    for (let i = 0; i < gaeste; i++) {
      const { ort, gross } = gedeck(i);
      // Der leere Teller bleibt liegen, bis das Gericht gelandet ist.
      const s = setup.mengeUnbekannt || (gerichte[i] && !gerichte[i].userData.unterwegs) ? 0 : gross;
      teller.setMatrixAt(i, M.makeScale(s, s, s).setPosition(...ort));
    }
    teller.instanceMatrix.needsUpdate = true;
  };

  // Figur
  const koch = new Koch(mat, () => { if (ruhig) stage.render(); });
  koch.gruppe.position.set(g.hand[0], TRITT_Y, GANG_Z);
  scene.add(koch.gruppe);
  const ausruf = schild("!", { hinter: "#ffd75e", farbe: "#8a2d1a", rand: FARBE.rot });
  ausruf.scale.multiplyScalar(0.42);
  ausruf.visible = false;
  scene.add(ausruf);

  // ---------------------------------------------------------------- Modelle und Flüge
  const formen = new Map<string, THREE.BufferGeometry>();
  const form = (art: "stueck" | "gericht" | "deckel", name: string) => {
    const k = `${art}:${name}`;
    let geo = formen.get(k);
    if (!geo) formen.set(k, (geo = art === "stueck" ? stueckGeometrie(name, setup) : art === "gericht" ? gerichtGeometrie(name, setup) : deckelGeometrie()));
    return geo;
  };
  const netz = (geo: THREE.BufferGeometry, ort: V3 | THREE.Vector3) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = m.receiveShadow = true;
    if (Array.isArray(ort)) m.position.set(...ort); else m.position.copy(ort);
    scene.add(m);
    return m;
  };
  /** Bogenflug von der jetzigen Stelle, hinter den Töpfen entlang; ein neuer Flug desselben Netzes ersetzt den alten */
  const flieg = (m: THREE.Mesh, nach: V3, { dauer = 330, hoch = 0.22, nachher, klein = false }: { dauer?: number; hoch?: number; nachher?: () => void; klein?: boolean } = {}) => {
    const von = m.position.clone();
    const ziel = new THREE.Vector3(...nach);
    const gross = m.scale.x;
    void regie.fahre(ms(dauer), (t) => {
      m.position.lerpVectors(von, ziel, t);
      m.position.y += Math.sin(Math.PI * t) * hoch;
      m.position.z -= Math.sin(Math.PI * t) * 0.3;
      if (klein) m.scale.setScalar(Math.max(0.01, gross * (1 - t * 0.75)));
      if (t >= 1) nachher?.();
    }, { name: `flug${m.id}` });
  };
  /** Stelle vor dem Bauch, an der die Figur etwas trägt */
  const haende = () => new THREE.Vector3(koch.gruppe.position.x, 0.93, -0.3);
  /** Handgriff: Das Netz kommt in die Hände, geht `tragen` ms mit der Figur mit und wird dann in flachem Bogen abgestellt. */
  const trage = (m: THREE.Mesh, nach: V3, { warten = 0, holen = 100, tragen = 0, ablegen = 220, hoch = 0.1, nachher }: { warten?: number; holen?: number; tragen?: number; ablegen?: number; hoch?: number; nachher?: () => void } = {}) => {
    const von = m.position.clone();
    const ziel = new THREE.Vector3(...nach);
    const ganz = holen + tragen + ablegen;
    let los: THREE.Vector3 | null = null;
    m.userData.getragen = true;
    void regie.fahre(ms(ganz), (t) => {
      const zeit = t * ganz;
      if (zeit < holen) m.position.lerpVectors(von, haende(), verlauf.weich(zeit / holen));
      else if (zeit < holen + tragen) m.position.copy(haende());
      else {
        los ??= tragen ? haende() : m.position.clone();
        const u = verlauf.weich((zeit - holen - tragen) / ablegen);
        m.position.lerpVectors(los, ziel, u);
        m.position.y += Math.sin(Math.PI * u) * hoch;
      }
      if (t >= 1) { m.userData.getragen = false; nachher?.(); }
    }, { name: `flug${m.id}`, nach: ms(warten), kurve: verlauf.gleich });
  };
  const setzAuf = (m: THREE.Object3D, gross = 1) => regie.fahre(ms(240), (t) => m.scale.set(gross * (1.12 - 0.12 * t), gross * (0.78 + 0.22 * t), gross * (1.12 - 0.12 * t)), { kurve: verlauf.feder, name: `setz${m.id}` });
  const laeute = () => { void regie.fahre(ms(420), (t) => { klingel.rotation.z = Math.sin(t * 26) * 0.16 * (1 - t); klingel.position.y = PLATTE_Y + Math.sin(Math.PI * Math.min(1, t * 2.5)) * 0.05; }, { name: "klingel", kurve: verlauf.gleich }); };
  const klappe = (auf: boolean, nach = 0) => {
    if (!backofen) return;
    const von = backofen.tuer.rotation.x;
    void regie.fahre(ms(auf ? 140 : 200), (t) => { backofen.tuer.rotation.x = von + ((auf ? 1.25 : 0) - von) * t; }, { name: "klappe", nach: ms(nach) }).then(() => { if (auf && !tot) klappe(false, 160); });
  };
  let tot = false;
  // Eine neue Bühnenhöhe meldet sich mehrfach (Rahmen, Rand, Kamera). Gezeichnet wird einmal, wenn alles steht, noch vor dem nächsten Bild.
  const male = stage.renderer.render;
  let bestellt = false;
  stage.renderer.render = (was, womit) => {
    if (bestellt) return;
    bestellt = true;
    queueMicrotask(() => { bestellt = false; if (!tot) male.call(stage.renderer, was, womit); });
  };

  // ---------------------------------------------------------------- Stand
  const lager = new Map<string, Stueck>();
  const gerichte: THREE.Mesh[] = [];
  let arbeit: { netz: THREE.Mesh; balken: number } | null = null;
  let gesehen = 0;
  /** Bis dahin ist der letzte Teller auf dem Tisch */
  let serviertBis = 0;
  let letzteZeit = 0;
  let letzteLage: Lage = "ruhe";
  let ringPx = 0.1;
  let gerichtet = "";
  /** Woher die Kamera gerade schaut; so fährt sie bei einer neuen Höhe weich weiter, statt zu springen. */
  let schaut: { ziel: THREE.Vector3; weg: THREE.Vector3; breite: number; hoehe: number; mitte: number } | null = null;
  let kameraAnsZiel = () => {};
  let kamerafahrt = 0;

  const freierPlatz = () => { const belegt = new Set([...lager.values()].map((s) => s.platz)); let i = 0; while (belegt.has(i)) i++; return i; };
  const ablage = (i: number): V3 => g.ablage[i] ?? [g.ablage[i % g.ablage.length][0], PLATTE_Y + 0.3, g.ablage[i % g.ablage.length][2]];
  const wirfWeg = (m: THREE.Object3D | null) => { m?.removeFromParent(); };
  const raeume = () => {
    regie.halt();
    kameraAnsZiel();
    for (const s of lager.values()) { wirfWeg(s.netz); if (s.marke) weg(s.marke); ringWeg(s.ring); }
    lager.clear();
    gerichte.forEach(wirfWeg);
    gerichte.length = 0;
    wirfWeg(arbeit?.netz ?? null);
    arbeit = null;
    for (const q of geraete.values()) leere(q);
    for (const m of lose) wirfWeg(m);
    lose.clear();
    klingel.rotation.z = 0;
    klingel.position.y = PLATTE_Y;
    if (backofen) backofen.tuer.rotation.x = 0;
    gesehen = 0;
    serviertBis = 0;
    letzteZeit = 0;
    stelleTeller();
  };
  /** Netze, die nur noch zu ihrem Ziel fliegen */
  const lose = new Set<THREE.Mesh>();
  const ringWeg = (r: Ring) => weg(r.sprite);
  const leere = (q: Geraet) => { wirfWeg(q.netz); wirfWeg(q.deckel); q.netz = q.deckel = null; q.da = false; q.balken = -1; q.ring.aus(); };
  const marke = (s: Stueck) => {
    if (s.marke) { weg(s.marke); s.marke = null; }
    if (s.zahl < 2) return;
    s.marke = schild(`×${s.zahl}`, { hinter: "#fff7e2" });
    s.marke.scale.multiplyScalar(0.27);
    const [x, y, z] = ablage(s.platz);
    s.marke.position.set(x + 0.2, y + 0.42, z + 0.1);
    scene.add(s.marke);
  };

  // ---------------------------------------------------------------- Figur führen
  let tunBis = 0;
  let danach: Tun = "ruhe";
  const gehzeit = (x: number) => { const weit = Math.abs(x - koch.gruppe.position.x); return weit < 0.03 ? 0 : klemme(weit * 190, 150, 430); };
  /** `bis`: so lange (ms nach der Ankunft) hält die Tätigkeit an */
  const geh = (x: number, tun: Tun, blick = 0, bis = 0) => {
    const von = koch.gruppe.position.x;
    const dauer = gehzeit(x);
    danach = tun;
    tunBis = bis ? performance.now() + ms(dauer + bis) : 0;
    if (!dauer) { koch.tun = tun; koch.blick = blick; return; }
    if (!ruhig) { koch.tun = "gehen"; koch.blick = Math.sign(x - von) * SEITE; }
    void regie.fahre(ms(dauer), (t) => {
      koch.gruppe.position.x = von + (x - von) * t;
      if (t >= 1) { koch.tun = danach; koch.blick = blick; }
    }, { name: "gehen" });
  };
  const standort = (z: KuecheZeile): [number, number] => {
    if (z === "nutrotto") return [g.hand[0], 0];
    if (z === "ofen") return [g.ofen![0] - 0.82, 0.75];
    const x = geraete.get(z)!.ort[0];
    // Zwischen zwei Platten verdeckt die Figur keinen Topf und keinen Ring
    return g.platten.length === 1 ? [x - 0.62, 0.35] : [x + (x < g.herd!.x + 0.01 ? 0.39 : -0.39), 0];
  };

  // ---------------------------------------------------------------- Angleichen
  const beginne = (b: KuecheBalken, i: number, schnell: boolean) => {
    if (b.zeile === "nutrotto") {
      wirfWeg(arbeit?.netz ?? null);
      arbeit = { netz: netz(form("stueck", b.schritt), [g.hand[0], g.hand[1] + 0.05, g.hand[2]]), balken: i };
      arbeit.netz.scale.setScalar(0.35);
      if (!schnell) geh(g.hand[0], handgriff(b.schritt));
      return;
    }
    const q = geraete.get(b.zeile);
    if (!q) return;
    leere(q);
    q.balken = i;
    const ort: V3 = b.zeile === "ofen" ? [q.ort[0], q.ort[1] + 0.02, q.ort[2]] : [q.ort[0], q.ort[1] + 0.012, q.ort[2]];
    q.netz = netz(form("stueck", b.schritt), ort);
    const gross = b.zeile === "ofen" ? 1.05 : 1;
    q.netz.scale.setScalar(gross);
    q.da = schnell;
    if (mitDeckel(b.schritt, setup)) {
      q.deckel = new THREE.Mesh(form("deckel", ""), mat);
      q.deckel.castShadow = true;
      q.deckel.position.set(0.02, 0.325, 0);
      q.netz.add(q.deckel);
    }
    if (schnell) return;
    const [x, blick] = standort(b.zeile);
    // Nutrotto holt es unter der Platte hervor und trägt es hin; bei kurzen Schritten steht es trotzdem früh genug da.
    const m = q.netz;
    const tragen = klemme(gehzeit(x) - 100, 0, Math.max(0, (b.bis - b.von) * 110 - 380));
    geh(x, "stellen", blick, 260);
    m.position.copy(haende()).setY(0.45);
    if (b.zeile === "ofen") klappe(true, tragen);
    trage(m, ort, { tragen, nachher: () => { q.da = true; void setzAuf(m, gross); } });
  };
  /** Wohin ein verbrauchtes Stück wandert */
  const verbraucher = (name: string, neu: KuecheBalken[], servierNeu: string[]): V3 | null => {
    const b = neu.find((n) => setup.schritte[n.schritt].braucht?.includes(name));
    if (b) return b.zeile === "nutrotto" ? [g.hand[0], g.hand[1] + 0.15, g.hand[2]] : [standort(b.zeile)[0], 1.05, -0.3];
    const i = servierNeu.findIndex((s) => setup.gerichte[s]?.includes(name));
    return i < 0 ? null : gedeck(gerichte.length - servierNeu.length + i).ort;
  };
  const gleicheAn = (welt: KuecheState, zeit: number, schnell: boolean) => {
    const neu: KuecheBalken[] = [];
    // Zuletzt gestartete Geräte und Handarbeit; was beim Anzeigen schon wieder fertig ist, überspringt den Aufbau
    for (; gesehen < welt.balken.length && welt.balken[gesehen].von <= zeit; gesehen++) {
      const b = welt.balken[gesehen];
      neu.push(b);
      if (b.bis > zeit) beginne(b, gesehen, schnell);
      else if (!schnell) geh(standort(b.zeile)[0], b.zeile === "nutrotto" ? handgriff(b.schritt) : "stellen", standort(b.zeile)[1], 380);
    }
    // Serviertes
    const serviert = welt.serviert.filter((s) => s.minute <= zeit);
    const servierNeu: string[] = [];
    const servierNetze: THREE.Mesh[] = [];
    while (gerichte.length < serviert.length) {
      const { gericht } = serviert[gerichte.length];
      const { ort, gross } = gedeck(Math.min(gerichte.length, gaeste - 1));
      const m = netz(form("gericht", gericht), ort);
      m.scale.setScalar(gross);
      gerichte.push(m);
      servierNeu.push(gericht);
      servierNetze.push(m);
    }
    const zurAblage = g.ablage[0][0] - 0.12;
    // Fertiges auf der Ablage
    const bereit = new Map<string, number[]>();
    for (const [name, zeiten] of Object.entries(welt.vorrat)) { const da = zeiten.filter((t) => t <= zeit); if (da.length) bereit.set(name, da); }
    for (const [name, s] of lager) {
      const soll = bereit.get(name)?.length ?? 0;
      if (s.zahl <= soll) continue;
      const ziel = verbraucher(name, neu, servierNeu);
      s.zahl = soll;
      // Ein serviertes Stück wird zum Gericht und fliegt auf den Tisch, alles andere wandert in den nächsten Schritt.
      const i = servierNeu.findIndex((x) => setup.gerichte[x]?.includes(name));
      if (!schnell && i >= 0 && ziel) {
        const m = servierNetze[i];
        if (m.userData.unterwegs) { /* ein anderer Teil trägt den Teller schon */ }
        else {
          m.userData.unterwegs = true;
          const gross = m.scale.x;
          m.position.copy(s.netz.position);
          m.position.y += 0.02;
          // Steht es noch nicht auf der Ablage, hat Nutrotto es schon in den Händen; sonst geht er erst hin.
          const weg = gehzeit(zurAblage);
          const inHand = !!s.netz.userData.getragen;
          serviertBis = performance.now() + ms(weg + 480);
          trage(m, gedeck(gerichte.indexOf(m)).ort, { warten: inHand ? 0 : weg, tragen: inHand ? weg : 0, holen: 120, ablegen: 360, hoch: 0.3, nachher: () => { m.userData.unterwegs = false; stelleTeller(); void setzAuf(m, gross); regie.teilchen.wirf("funken", m.position.clone().setY(m.position.y + 0.15), { zahl: 9, mass: 0.55 }); } });
        }
      } else if (!schnell && ziel) {
        const m = soll ? netz(s.netz.geometry, s.netz.position) : s.netz;
        lose.add(m);
        flieg(m, ziel, { klein: true, dauer: 260, nachher: () => { lose.delete(m); wirfWeg(m); } });
      }
      if (soll) marke(s);
      else { if (!lose.has(s.netz)) wirfWeg(s.netz); if (s.marke) weg(s.marke); ringWeg(s.ring); lager.delete(name); }
    }
    if (servierNeu.length) stelleTeller();
    // Hat Nutrotto die Hände frei, trägt er Fertiges selbst zur Ablage; sonst rutscht es hinter den Töpfen hinüber.
    const frei = !schnell && !neu.length && !servierNeu.length && !(arbeit && welt.balken[arbeit.balken].bis > zeit);
    const bringe = (m: THREE.Mesh, platz: number, nachher: () => void) => {
      const [x, y, z] = ablage(platz);
      if (!frei) { flieg(m, [x, y + 0.02, z], { dauer: 360, nachher }); return; }
      const hin = x < g.hand[0] ? g.hand[0] - 0.4 : x - 0.12;
      const tragen = gehzeit(hin);
      geh(hin, "stellen", 0, 320);
      trage(m, [x, y + 0.02, z], { tragen, nachher });
    };
    for (const [name, zeiten] of bereit) {
      let s = lager.get(name);
      const war = s?.zahl ?? 0;
      if (war === zeiten.length) { if (s) s.ab = zeiten[0]; continue; }
      const letzter = [...welt.balken].reverse().find((b) => b.schritt === name && b.bis <= zeit);
      const q = letzter && letzter.zeile !== "nutrotto" ? geraete.get(letzter.zeile) : undefined;
      const von: V3 = q ? [q.ort[0], q.ort[1], q.ort[2] + (q.zeile === "ofen" ? 0.4 : 0)] : [g.hand[0], g.hand[1] + 0.05, g.hand[2]];
      if (!s) {
        const platz = freierPlatz();
        const [x, y, z] = ablage(platz);
        s = { netz: netz(form("stueck", name), schnell ? [x, y + 0.02, z] : von), platz, zahl: zeiten.length, marke: null, ring: new Ring(scene, [x, y + (z < 0 ? 1.02 : 0.6), z]), da: schnell, ab: zeiten[0] };
        s.netz.rotation.y = -0.2 + platz * 0.13;
        s.netz.scale.setScalar(0.92);
        lager.set(name, s);
        const m = s.netz;
        const stueck = s;
        if (!schnell) bringe(m, platz, () => { stueck.da = true; haltbar(name, stueck, letzteZeit); if (stueck.marke) stueck.marke.visible = true; void setzAuf(m, 0.92); regie.teilchen.wirf("staub", m.position, { zahl: 6, mass: 0.5 }); });
      } else {
        s.zahl = zeiten.length;
        s.ab = zeiten[0];
        if (!schnell) { const m = netz(s.netz.geometry, von); lose.add(m); bringe(m, s.platz, () => { lose.delete(m); wirfWeg(m); }); }
      }
      marke(s);
      // Die Anzahl erscheint erst, wenn das Stück dort steht.
      if (!war && !schnell && s.marke) s.marke.visible = false;
    }
    // Geräte, die fertig sind
    for (const q of geraete.values()) {
      const b = q.balken >= 0 ? welt.balken[q.balken] : undefined;
      if (!b || b.bis > zeit) continue;
      leere(q);
      if (schnell) continue;
      laeute();
      if (q.zeile === "ofen") klappe(true);
      q.ring.zeige("gut", 1, "✓");
      void regie.fahre(ms(520), (t) => {
        // Läuft inzwischen der nächste Schritt, gehört der Ring ihm.
        if (q.balken >= 0) return;
        q.ring.sprite.scale.setScalar(ringPx * 0.72 * (1 + Math.sin(Math.PI * Math.min(1, t * 2)) * 0.28));
        if (t >= 1) q.ring.aus();
      }, { name: `ring-${q.zeile}`, kurve: verlauf.gleich });
    }
    if (arbeit && welt.balken[arbeit.balken].bis <= zeit) { wirfWeg(arbeit.netz); arbeit = null; }
    if (servierNeu.length && !schnell) { laeute(); geh(zurAblage, "stellen", vorTisch ? 0 : 0.5, 420); }
    return neu.length > 0 || servierNeu.length > 0;
  };

  /** Wie lange Frisches noch hält; hintere Stücke tragen ihren Ring höher, damit sich die Ringe nicht berühren. */
  const haltbar = (name: string, s: Stueck, zeit: number) => {
    const { frisch } = setup.schritte[name];
    if (frisch === undefined) return;
    const rest = s.ab + frisch - zeit;
    const hin = rest < 0;
    if (hin && s.netz.material !== welk) regie.teilchen.wirf("rauch", s.netz.position.clone().setY(s.netz.position.y + 0.3), { zahl: 12, mass: 0.9, farbe: "#8f8f66" });
    s.netz.material = hin ? welk : mat;
    if (!s.da) return;
    if (hin) s.ring.zeige("schlecht", 1, "✗");
    else s.ring.zeige("frisch", frisch ? rest / frisch : 0, String(Math.max(0, Math.ceil(rest - 1e-6))));
  };
  const anzeige = (welt: KuecheState, zeit: number) => {
    uhrzeiger.rotation.z = -(zeit / 60) * Math.PI * 2;
    if (arbeit) {
      const b = welt.balken[arbeit.balken];
      const t = klemme((zeit - b.von) / (b.bis - b.von));
      arbeit.netz.scale.setScalar(0.35 + 0.57 * verlauf.aus(t));
    }
    for (const q of geraete.values()) {
      const b = q.balken >= 0 ? welt.balken[q.balken] : undefined;
      const an = !!b;
      if (b) q.ring.zeige(q.zeile === "ofen" ? "ofen" : "herd", (zeit - b.von) / (b.bis - b.von), String(Math.ceil(b.bis - zeit - 1e-6)));
      q.glut.emissiveIntensity = an ? (q.zeile === "ofen" ? 0.85 : 1.1) : 0;
    }
    ofenschein.material.opacity = geraete.get("ofen")?.netz ? 0.42 : 0;
    for (const [name, s] of lager) haltbar(name, s, zeit);
    for (const q of geraete.values()) if (q.balken >= 0) q.ring.sprite.scale.setScalar(ringPx);
    for (const s of lager.values()) s.ring.sprite.scale.setScalar(ringPx * 0.8);
  };

  const zeigeLage = (lage: Lage) => {
    if (lage === letzteLage) return;
    const { figur } = koch;
    figur.clear();
    ausruf.visible = lage === "fehler";
    letzteLage = lage;
    // Erst kommt der letzte Teller auf den Tisch, dann jubeln alle.
    if (lage === "geschafft") void regie.fahre(1, () => {
      if (letzteLage !== "geschafft") return;
      geh(koch.gruppe.position.x, "ruhe");
      figur.play("jubel");
      regie.teilchen.wirf("konfetti", [tischOrt.x, TISCH_Y + (vorTisch ? 0.8 : 0.35), tischOrt.z], { zahl: 60, mass: vorTisch ? 0.95 : 0.7 });
      gerichte.forEach((m, i) => { const y = gedeck(i).ort[1]; void regie.fahre(ms(360), (t) => { m.position.y = y + Math.sin(Math.PI * t) * 0.16; }, { name: `huepf${m.id}`, nach: ms(200 + 80 * i) }); });
    }, { name: "feier", nach: Math.max(0, serviertBis - performance.now()) });
    else if (lage === "fehler") figur.play("schief");
  };

  // ---------------------------------------------------------------- Leises Leben
  let dampf = 0;
  regie.immer((t, dt) => {
    if (tunBis && performance.now() > tunBis && koch.tun === danach) {
      tunBis = 0;
      koch.tun = danach = arbeit ? danach : [...geraete.values()].some((q) => q.netz) ? "warten" : "ruhe";
    }
    koch.bild(t, dt);
    if (ausruf.visible) ausruf.position.set(koch.gruppe.position.x + 0.36, 2.12 + Math.abs(Math.sin(t * 4)) * 0.06, GANG_Z);
    wolken.bild(dt);
    dampf += dt;
    const pufft = dampf > 0.13;
    if (pufft) dampf = 0;
    for (const q of geraete.values()) {
      if (!q.netz) continue;
      if (q.zeile === "ofen") { q.glut.emissiveIntensity = 0.85 + Math.sin(t * 7) * 0.05 + Math.sin(t * 11.3) * 0.04; continue; }
      q.glut.emissiveIntensity = 1.1 + Math.sin(t * 9 + q.ort[0]) * 0.12;
      if (q.deckel) { const k = Math.max(0, Math.sin(t * 5.3 + q.ort[0] * 3)) * Math.abs(Math.sin(t * 23)); q.deckel.position.y = 0.325 + k * 0.035; q.deckel.rotation.z = Math.sin(t * 19) * 0.05 * (0.4 + k); }
      if (pufft && q.da) wolken.puff([q.ort[0] + (Math.random() - 0.5) * 0.34, q.ort[1] + (q.deckel ? 0.4 : 0.2), q.ort[2] + 0.05]);
    }
  });

  const abStimmung = stimmung(stage, {
    innen: true,
    bei: (abend) => {
      himmel.material.color.set(abend ? "#4d5f8c" : "#bfe6f0");
      lampen.forEach((l) => { l.visible = !!abend; });
      daemmerung.visible = !!abend;
      lampenlicht.intensity = abend ? 9 : 0;
    },
  });
  deckeTisch();
  koch.bild(0, 1, true);

  /** Fährt vom bisherigen Blick zum eben eingepassten; `mitte` = Mitte der freien Fläche in px. */
  const fahreKamera = (breite: number, hoehe: number, mitte: number) => {
    const { controls } = stage;
    const kamera = stage.camera as THREE.PerspectiveCamera;
    const [ziel, abstand] = [controls.target.clone(), kamera.position.clone().sub(controls.target)];
    const vorher = schaut;
    const stelle = (z: THREE.Vector3, a: THREE.Vector3) => {
      controls.target.copy(z);
      kamera.position.copy(z).add(a);
      kamera.lookAt(z);
      schaut = { ziel: z, weg: a, breite, hoehe, mitte };
    };
    stelle(ziel, abstand);
    kameraAnsZiel = () => {};
    const nr = ++kamerafahrt;
    if (!vorher || vorher.breite !== breite || ruhig) return;
    // Der alte Blick auf der neuen Fläche: gleich groß und an derselben Stelle wie eben
    const wegAlt = vorher.weg.clone().multiplyScalar(hoehe / vorher.hoehe);
    const richtung = wegAlt.clone().normalize();
    const hoch = new THREE.Vector3(0, 1, 0).addScaledVector(richtung, -richtung.y).normalize();
    const jePx = (2 * wegAlt.length() * Math.tan(THREE.MathUtils.degToRad(kamera.fov) / 2)) / hoehe;
    const zielAlt = vorher.ziel.clone().addScaledVector(hoch, (vorher.mitte - mitte) * jePx);
    kameraAnsZiel = () => { stelle(ziel, abstand); controls.update(); kameraAnsZiel = () => {}; };
    stelle(zielAlt, wegAlt);
    void regie.fahre(420, (t) => { if (nr !== kamerafahrt) return; if (t >= 1) kameraAnsZiel(); else stelle(zielAlt.clone().lerp(ziel, t), wegAlt.clone().lerp(abstand, t)); }, { name: "kamera" });
  };

  return {
    zeige(welt, zeit, lage) {
      if (tot) return;
      const zurueck = welt.balken.length < gesehen || zeit < letzteZeit || welt.serviert.length < gerichte.length;
      if (zurueck) { raeume(); koch.gruppe.position.x = g.hand[0]; koch.tun = "ruhe"; koch.blick = 0; tunBis = 0; }
      const sprung = ruhig || (zurueck && welt.balken.length > 0);
      const neues = gleicheAn(welt, zeit, sprung);
      if (sprung) {
        // Ohne Bewegung: Figur steht gleich an ihrer Station
        const l = welt.balken[welt.balken.length - 1];
        if (l && neues) { const [x, blick] = standort(l.zeile); koch.gruppe.position.x = x; koch.tun = l.bis > zeit && l.zeile === "nutrotto" ? handgriff(l.schritt) : "ruhe"; koch.blick = blick; }
      } else if (!neues && zeit > letzteZeit && !arbeit) {
        // Die Uhr läuft, Nutrotto wartet beim nächsten fertigen Gerät
        const naechstes = [...geraete.values()].filter((q) => q.netz).sort((a, b) => welt.balken[a.balken].bis - welt.balken[b.balken].bis)[0];
        if (naechstes && koch.tun !== "gehen" && !tunBis) { const [x, blick] = standort(naechstes.zeile); geh(x, "warten", blick); }
      }
      if (!arbeit && koch.tun === danach && !tunBis && !["ruhe", "warten", "gehen"].includes(koch.tun)) tunBis = performance.now() + ms(260);
      letzteZeit = zeit;
      anzeige(welt, zeit);
      zeigeLage(lage);
      if (ruhig) { koch.bild(0, 1, true); if (ausruf.visible) ausruf.position.set(koch.gruppe.position.x + 0.36, 2.12, GANG_Z); stage.render(); }
      else regie.wecke();
    },
    tempo(f) { faktor = f; },
    richte(breite, hoehe, rand) {
      const neu = [breite, hoehe, rand.oben, rand.unten].join();
      if (neu === gerichtet) return;
      gerichtet = neu;
      const frei = Math.max(40, hoehe - rand.oben - rand.unten);
      const lang = g.rechts - g.links;
      // Sehr niedrig auf dem Handy: näher heran, von der Tischplatte bis zur Mütze
      const niedrig = breite < 480 && frei < 170;
      const tief = gaeste > 5 ? 1.12 : 0.74;
      const [hochEinheit, breitEinheit] = [Math.min(breite / (lang + 0.5), frei / (2.8 + tief * 0.45)), Math.min(breite / (lang + 3), frei / (niedrig ? 1.8 : 2.3))];
      // Der Tisch bleibt auf seiner Seite, solange die andere nicht deutlich mehr brächte: Beim Start wird die Bühne oft etwas niedriger.
      // Darum steht er auf breiten Bühnen nur bei klarem Gewinn vor der Zeile, mit Eingaben (viel niedriger) nie.
      const neueBreite = schaut?.breite !== breite;
      const vor = !niedrig && !(setup.inputs && breite >= 500) && hochEinheit > breitEinheit * (neueBreite ? (breite >= 500 ? 1.2 : 1.1) : vorTisch ? 0.75 : 1.25);
      if (vor !== vorTisch) { vorTisch = vor; deckeTisch(); }
      // Flache, breite Bühne: unten nur so viel weglassen, dass die Zeile die Breite füllt (höchstens bis knapp unter die Arbeitsplatte)
      const fuss = klemme(2.3 - (frei * (lang + 3)) / breite, 0, 0.38);
      const kasten = vor
        ? new THREE.Box3(new THREE.Vector3(g.links - 0.15, 0.02, -0.6), new THREE.Vector3(g.rechts + 0.15, 2.1, 1.2 + tief))
        : new THREE.Box3(new THREE.Vector3(g.links - 0.1, niedrig ? 0.62 : 0.2 + fuss, -0.6), new THREE.Vector3(g.rechts + (niedrig ? 2.25 : 2.62 - fuss * 0.6), niedrig ? 2.18 : 2.1 - fuss * 0.3, 0.5));
      // Die Bühne hält höchstens zwei Drittel frei; ist die Lücke kleiner, wird der Kasten entsprechend höher.
      const eng = 0.35 / Math.max(0.05, frei / hoehe);
      if (eng > 1) { const mehr = (kasten.max.y - kasten.min.y + (kasten.max.z - kasten.min.z) * (vor ? 0.46 : 0.36)) * (eng - 1) * 0.5; kasten.max.y += mehr; kasten.min.y -= mehr; }
      stage.fit(kasten, new THREE.Vector3(0.0, vor ? 0.46 : 0.36, 1), 0.02);
      fahreKamera(breite, hoehe, rand.oben + frei / 2);
      const px = klemme(Math.max(hochEinheit, breitEinheit) * 0.5, niedrig ? 30 : 38, 84);
      ringPx = (px * 2 * Math.tan(THREE.MathUtils.degToRad((stage.camera as THREE.PerspectiveCamera).fov) / 2)) / hoehe;
      wolken.mass((stage.renderer.domElement.height / 2) * stage.camera.projectionMatrix.elements[5]);
      for (const q of geraete.values()) q.ring.sprite.scale.setScalar(ringPx);
      for (const s of lager.values()) s.ring.sprite.scale.setScalar(ringPx * 0.8);
      if (ruhig) stage.render(); else regie.wecke();
    },
    dispose() {
      tot = true;
      abStimmung();
      regie.dispose();
      koch.dispose();
      formen.forEach((f) => f.dispose());
      welk.dispose();
      stage.dispose();
    },
  };
}
