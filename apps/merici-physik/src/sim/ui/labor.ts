// Laborumgebung für die 3D-Szenen: Labortisch, unscharfer Raum im Hintergrund, Licht mit weichem Schatten, Umgebungsspiegelung.
// `labor(B, …)` ersetzt umgebung(), hemisphaerenlicht(), die DirectionalLight der Szene, Grundplatte im Nichts und (in der Realansicht) die Hintergrundfarbe.
// Im Schema (heller Grund, klares Lehrbild) verschwinden Raum, Tisch und Schatten. Alle Bilder werden zur Laufzeit gemalt (keine Dateien).
import {
  BufferGeometry, CanvasTexture, DirectionalLight, EquirectangularReflectionMapping, Group, Mesh, MeshStandardMaterial, SRGBColorSpace, type Texture,
} from "three";
import { bausatzVon, kontaktschatten, rundQuader, verbinde, type Bausatz } from "./bausatz";
import type { Buehne } from "./buehne";
import { hemisphaerenlicht, koernung, materialSatz, umgebung, zufall } from "./material";

/** hell: Tageslicht (Mechanik, Elektrik). gedimmt: Jalousien zu (Röhren, Leuchtspuren). dunkel: Optik, nur schwaches Raumlicht */
export type Raumlicht = "hell" | "gedimmt" | "dunkel";
/** holz: Buche. laminat: hellgraue Laborplatte. stein: dunkle Laborkeramik. optik: Lochrasterplatte (Gewinde alle 25 mm) */
export type Tischart = "holz" | "laminat" | "stein" | "optik";

export interface LaborOpt {
  licht?: Raumlicht;
  tisch?: {
    art?: Tischart;
    breite: number;
    tiefe: number;
    /** Dicke der Platte in m (Standard 0,028) */
    dicke?: number;
    /** Höhe der Oberseite (Standard 0): Geräte stehen darauf */
    y?: number;
    x?: number;
    z?: number;
  };
  /** Halbe Kantenlänge des Bereichs mit Schatten in m, um `mitte` (Standard: halbe Tischbreite, höchstens 1) */
  radius?: number;
  mitte?: readonly [number, number, number];
  /** Richtung, aus der das Licht kommt (Standard links oben vorn) */
  sonne?: readonly [number, number, number];
  /** Faktor auf alles Licht (Standard 1) */
  helligkeit?: number;
}
export interface Labor {
  setSchema(schema: boolean): void;
  /** Hängt am Tisch, verschwindet im Schema: hier hinein gehört reine Dekoration */
  kulisse: Group;
  sonne: DirectionalLight;
}

const LICHT: Record<Raumlicht, { umgebung: number; himmel: number; sonne: number; raum: number }> = {
  hell: { umgebung: 0.62, himmel: 0.55, sonne: 2.1, raum: 0.62 },
  gedimmt: { umgebung: 0.42, himmel: 0.32, sonne: 1.25, raum: 0.2 },
  dunkel: { umgebung: 0.3, himmel: 0.22, sonne: 0.8, raum: 0.07 },
};

/** Unscharfer Laborraum als Rundumbild: Wand, Fensterband mit Jalousie, Schrankzeile, Regal, Boden. Mitteldunkel, damit weiße Schilder lesbar bleiben */
function raumBild(): HTMLCanvasElement {
  const w = 1024, h = 512, roh = document.createElement("canvas");
  roh.width = w; roh.height = h;
  const g = roh.getContext("2d")!, z = zufall(41);
  const v = g.createLinearGradient(0, 0, 0, h);
  v.addColorStop(0, "#8d95a0"); v.addColorStop(0.3, "#77808d"); v.addColorStop(0.5, "#626b78"); v.addColorStop(0.56, "#474e59"); v.addColorStop(1, "#2b3038");
  g.fillStyle = v; g.fillRect(0, 0, w, h);
  // Deckenleuchten
  for (const x of [90, 350, 610, 870]) { g.fillStyle = "#e9eef5"; g.fillRect(x, 62, 110, 12); }
  // Fensterband mit Lamellen
  for (const x of [120, 236, 352]) {
    const f = g.createLinearGradient(0, 150, 0, 236); f.addColorStop(0, "#b9c9dc"); f.addColorStop(1, "#93a5ba");
    g.fillStyle = f; g.fillRect(x, 150, 100, 86);
    g.fillStyle = "rgba(60,72,88,0.35)"; for (let y = 154; y < 236; y += 8) g.fillRect(x, y, 100, 3);
  }
  // Schrankzeile und Regale mit Geräten
  for (let x = 480; x < 1010; x += 66) { g.fillStyle = z() < 0.5 ? "#5a6470" : "#525b67"; g.fillRect(x, 236, 62, 54); g.fillStyle = "#3d454f"; g.fillRect(x, 232, 66, 5); }
  for (const y of [168, 200]) {
    g.fillStyle = "#4d5560"; g.fillRect(500, y, 420, 4);
    for (let x = 508; x < 905;) { const b = 9 + z() * 24, hoch = 8 + z() * 17; g.fillStyle = ["#6b4b3e", "#3f5e73", "#7d7657", "#49545f", "#80868f", "#4c6b5a"][Math.floor(z() * 6)]!; g.fillRect(x, y - hoch, b, hoch); x += b + 4 + z() * 12; }
  }
  g.fillStyle = "#4a525e"; g.fillRect(0, 262, 480, 26); // Tischreihe vor dem Fenster
  // Unschärfe durch Verkleinern und Vergrößern (Safari kennt keinen Canvas-Filter)
  let q: HTMLCanvasElement = roh;
  for (const [bw, bh] of [[256, 128], [96, 48], [256, 128], [w, h]] as const) {
    const c = document.createElement("canvas"); c.width = bw; c.height = bh;
    const k = c.getContext("2d")!; k.imageSmoothingEnabled = true; k.imageSmoothingQuality = "high";
    k.drawImage(q, 0, 0, bw, bh); q = c;
  }
  return q;
}

function tischTextur(bs: Bausatz, art: Tischart): { map: Texture; kachel: number } {
  const kachel = art === "holz" ? 0.6 : art === "optik" ? 0.025 : 0.4;
  const map = bs.textur(`tisch:${art}`, () => {
    const n = art === "optik" ? 128 : 1024, c = document.createElement("canvas");
    c.width = c.height = n;
    const g = c.getContext("2d")!, z = zufall(17);
    if (art === "holz") {
      // Leimholz aus Lamellen: jede mit eigenem Ton, feinen Fasern und Poren
      const lam = 8, lh = n / lam;
      for (let i = 0; i < lam; i++) {
        const y0 = i * lh, t = z();
        g.save(); g.beginPath(); g.rect(0, y0, n, lh); g.clip();
        g.fillStyle = `rgb(${Math.round(168 + t * 20)},${Math.round(134 + t * 18)},${Math.round(100 + t * 16)})`; g.fillRect(0, y0, n, lh);
        const ph = z() * 6;
        for (let k = 0; k < 26; k++) {
          const y = y0 + z() * lh, a = 1 + z() * 4;
          g.strokeStyle = `rgba(${z() < 0.7 ? "92,58,30" : "222,184,134"},${0.05 + z() * 0.13})`; g.lineWidth = 0.6 + z() * 2.2;
          g.beginPath();
          // volle Perioden über die Kachel, damit sie nahtlos bleibt
          for (let x = 0; x <= n; x += 32) { const yy = y + a * Math.sin((2 * Math.PI * x) / n + ph) + 0.5 * a * Math.sin((4 * Math.PI * x) / n + k); if (x) g.lineTo(x, yy); else g.moveTo(x, yy); }
          g.stroke();
        }
        g.fillStyle = "rgba(70,42,20,0.22)";
        for (let k = 0; k < 190; k++) g.fillRect(z() * n, y0 + z() * lh, 4 + z() * 12, 1);
        g.restore();
        g.fillStyle = "rgba(60,36,18,0.3)"; g.fillRect(0, y0, n, 1.2);
      }
    } else if (art === "optik") {
      g.fillStyle = "#3b3f46"; g.fillRect(0, 0, n, n);
      const m = n / 2, v = g.createRadialGradient(m, m, 9, m, m, 18);
      v.addColorStop(0, "#0b0c0e"); v.addColorStop(0.62, "#141518"); v.addColorStop(0.72, "#7a808a"); v.addColorStop(1, "rgba(59,63,70,0)");
      g.fillStyle = v; g.beginPath(); g.arc(m, m, 18, 0, 7); g.fill();
    } else {
      g.fillStyle = art === "laminat" ? "#a9adb1" : "#3a3e44"; g.fillRect(0, 0, n, n);
      for (let k = 0; k < 9000; k++) { const hell = z() < 0.5; g.fillStyle = hell ? `rgba(255,255,255,${z() * 0.13})` : `rgba(0,0,0,${z() * 0.13})`; const s = 1 + z() * 2.2; g.fillRect(z() * n, z() * n, s, s); }
    }
    return materialSatz(bs).canvasTextur(c, { farbe: true, wiederholen: true });
  });
  map.anisotropy = 8;
  return { map, kachel };
}

const RAUM = new WeakMap<Bausatz, Texture>();

/**
 * Labor aufbauen. Beispiel:
 * `const lab = labor(B, { licht: "hell", tisch: { art: "holz", breite: 1.2, tiefe: 0.7 } }); … lab.setSchema(modus === "schema");`
 * Schatten werfen und empfangen alle undurchsichtigen Standard-Materialien von selbst; Ausnahme je Mesh: `mesh.userData.ohneSchatten = true`.
 */
export function labor(B: Buehne, opt: LaborOpt = {}): Labor {
  const bs = bausatzVon(B), k = LICHT[opt.licht ?? "hell"], f = opt.helligkeit ?? 1;
  const umg = umgebung(B, { staerke: k.umgebung * f, schemaStaerke: 0.4 });
  const himmel = hemisphaerenlicht({ himmel: 0xe6edf7, boden: 0x4a4138, staerke: k.himmel * f });
  const radius = opt.radius ?? Math.min(1, opt.tisch ? opt.tisch.breite / 2 : 0.5);
  const [mx, my, mz] = opt.mitte ?? [opt.tisch?.x ?? 0, opt.tisch?.y ?? 0, opt.tisch?.z ?? 0];
  const [sx, sy, sz] = opt.sonne ?? [-0.55, 1.15, 0.7];
  const sonne = new DirectionalLight(0xfff4e6, k.sonne * f);
  const l = Math.hypot(sx, sy, sz), weit = radius * 3;
  sonne.position.set(mx + (sx / l) * weit, my + (sy / l) * weit, mz + (sz / l) * weit);
  sonne.target.position.set(mx, my, mz);
  const kam = sonne.shadow.camera;
  kam.left = kam.bottom = -radius * 1.25; kam.right = kam.top = radius * 1.25; kam.near = radius * 0.5; kam.far = radius * 6;
  sonne.shadow.mapSize.set(1536, 1536);
  sonne.shadow.bias = -0.0004;
  sonne.shadow.normalBias = radius * 0.0022;
  sonne.shadow.radius = 5;
  sonne.shadow.intensity = 0.82;
  sonne.castShadow = true;
  B.scene.add(himmel, sonne, sonne.target);

  const kulisse = new Group();
  if (opt.tisch) {
    const t = opt.tisch, art = t.art ?? "holz", dicke = t.dicke ?? 0.028;
    const { map, kachel } = tischTextur(bs, art);
    const mat = bs.material(`tisch:${art}`, () => koernung(new MeshStandardMaterial({
      map, metalness: art === "optik" ? 0.55 : 0, roughness: art === "holz" ? 0.52 : art === "optik" ? 0.48 : 0.42,
    }), { groesse: 0.03, rau: 0.16 }));
    const platte = new Mesh(bs.geometrie(`tisch:${art}:${t.breite}:${t.tiefe}:${dicke}`, () => {
      const g = rundQuader(t.breite, dicke, t.tiefe, Math.min(0.006, dicke / 3), 3), uv = g.getAttribute("uv")!;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / kachel, uv.getY(i) / kachel);
      return g;
    }), mat);
    platte.position.set(t.x ?? 0, (t.y ?? 0) - dicke / 2, t.z ?? 0);
    kulisse.add(platte);
    // Zarge unter der Platte, damit der Tisch von schräg unten nicht als Brett in der Luft schwebt
    const zarge = new Mesh(bs.geometrie(`zarge:${t.breite}:${t.tiefe}`, () => {
      const teile: BufferGeometry[] = [];
      for (const s of [-1, 1]) {
        teile.push(rundQuader(t.breite - 0.05, 0.05, 0.02, 0.002, 1).translate(0, 0, s * (t.tiefe / 2 - 0.035)) as BufferGeometry);
        teile.push(rundQuader(0.02, 0.05, t.tiefe - 0.09, 0.002, 1).translate(s * (t.breite / 2 - 0.035), 0, 0) as BufferGeometry);
      }
      return verbinde(teile);
    }), materialSatz(bs).blech(0x4b525c));
    zarge.position.set(t.x ?? 0, (t.y ?? 0) - dicke - 0.025, t.z ?? 0);
    kulisse.add(zarge);
  }
  B.scene.add(kulisse);

  let raum = RAUM.get(bs);
  if (!raum) {
    raum = bs.textur("raum", () => {
      const t = new CanvasTexture(raumBild());
      t.mapping = EquirectangularReflectionMapping; t.colorSpace = SRGBColorSpace;
      return t;
    });
    RAUM.set(bs, raum);
  }
  const setSchema = (schema: boolean) => {
    umg.setSchema(schema);
    kulisse.visible = !schema;
    himmel.intensity = schema ? 0.9 : k.himmel * f;
    sonne.intensity = schema ? 1.1 : k.sonne * f;
    B.setRaum(schema ? null : raum!, k.raum);
    B.setSchatten(!schema);
  };
  setSchema(false);
  return { setSchema, kulisse, sonne };
}

/** Weicher Kontaktschatten unter einem Gerät auf dem Tisch (zusätzlich zum geworfenen Schatten, macht den Stand glaubhaft) */
export function standschatten(bs: Bausatz, breite: number, tiefe: number, y = 0, staerke = 0.42): Mesh {
  const m = kontaktschatten(bs, breite, tiefe, staerke);
  m.position.y = y + 0.0005;
  return m;
}
