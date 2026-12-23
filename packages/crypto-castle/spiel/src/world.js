// Grundriss von Crypto-Castle (x = Osten, z = Süden, y = oben; 1 Einheit = 1 m)
// Bereiche:  Vorburg x−12…12 z−10…12 | Burghof x−46…−12 z−12…14 | Brunnenhof x−46…−26 z14…30
//            Gewölbe x−46…−14 z−26…−12 | Dezimalhof x−10…10 z−32…−10 | Binärplatz x10…28 z−32…−14
//            Runder Hexadezimalturm: Mitte (0, −42.5), Radius 10.5, Wendeltreppe auf Ebene +9
//            Gruft-Pfad x12…36 z−10…10 | Gruft (y −7, Treppe aus dem Mausoleum) x42…102
//            Brunnenschacht (y −5, Treppe unter dem Gitter) | Höhle x−112…−56 z22…74
import * as THREE from 'three';
import { TOWER } from './world/common.js';
import * as M_umgebung from './world/umgebung.js';
import * as M_vorburg from './world/vorburg.js';
import * as M_burghof from './world/burghof.js';
import * as M_gewoelbe from './world/gewoelbe.js';
import * as M_turm from './world/turm.js';
import * as M_gruft from './world/gruft.js';
import * as M_kraemerladen from './world/kraemerladen.js';
import * as M_hoehle from './world/hoehle.js';
import { raeumeErgaenzen } from './gfx/sicht.js';
export { TOWER };


const KK = n => `assets/kaykit/${n}.gltf`, KN = n => `assets/kenney/${n}.glb`, BL = n => `assets/blender/${n}.glb`;
export const MODEL_LIST = {
  
  kk_chest: KK('chest'), kk_chest_gold: KK('chest_gold'), kk_box: KK('box_large'), kk_barrel: KK('barrel_large'),
  kk_table: KK('table_medium'), kk_chair: KK('chair'), kk_pillar: KK('pillar'), kk_banner_red: KK('banner_patternA_red'), kk_banner_blue: KK('banner_shield_blue'),
  kk_sword_shield: KK('sword_shield'), kk_crates: KK('crates_stacked'), kk_keg: KK('keg_decorated'), kk_candles: KK('candle_triple'), kk_shelf: KK('shelf_small_candles'),
  kk_coins: KK('coin_stack_large'), kk_barrels: KK('barrel_small_stack'),
  kk_shelves: KK('shelves'), kk_bed: KK('bed_decorated'), kk_bedroll: KK('bed_floor'), kk_table_long: KK('table_long_decorated_A'), kk_table_small: KK('table_small_decorated_A'),
  kk_stool: KK('stool'), kk_trunk: KK('trunk_large_A'), kk_trunk_small: KK('trunk_small_A'), kk_bottle: KK('bottle_A_labeled_green'), kk_plates: KK('plate_stack'),
  kk_keyring: KK('keyring_hanging'), kk_column: KK('column'), kk_boxes: KK('box_stacked'), kk_candle: KK('candle_lit'), kk_candle_melted: KK('candle_melted'), kk_rubble: KK('rubble_large'),
  kk_banner_thin: KK('banner_thin_red'), kk_coins_small: KK('coin_stack_small'), kk_barrel_small: KK('barrel_small'),
  
  
  kn_tree_large: KN('tree-large'), kn_tree_small: KN('tree-small'), kn_catapult: KN('siege-catapult'), kn_ballista: KN('siege-ballista'), kn_stump: KN('tree-trunk'), kn_log: KN('tree-log'),
  kn_ram: KN('siege-ram-demolished'), kn_siege: KN('siege-tower-demolished'),
  bl_gate: BL('gate_iron'), bl_well: BL('well'), bl_lectern: BL('lectern'), bl_portal: BL('portal'), bl_altar: BL('altar'), bl_padlock: BL('padlock'),
  bl_cart: BL('cart'), bl_grave1: BL('grave_cross'), bl_grave2: BL('grave_round'), bl_roof: BL('roof_gable'), bl_ruin: BL('ruin_tower'), bl_sarco: BL('sarcophagus'), bl_brazier: BL('brazier'),
};

// Jede Weltdatei darf eigene Modelle mitbringen: export const MODELS = { bl_name: 'assets/blender/name.glb' }
const WELT = [M_umgebung, M_vorburg, M_burghof, M_gewoelbe, M_turm, M_kraemerladen, M_gruft, M_hoehle]; for (const m of WELT) Object.assign(MODEL_LIST, m.MODELS || {});

// Neue Räume: jede Weltdatei darf ANBAU mitbringen, hier liegt alles zusammen.
//   keller  [[x0, z0, x1, z1]]                 Räume unter der Erde: das Gelände darüber hebt niemanden heraus
//   treppen [[x0, z0, x1, z1, (x, z) => h]]    begehbare Schrägen (hier wird die Lauffläche angelegt, die Stufen baut die Weltdatei)
//   dunkel  [[x0, z0, x1, z1, yMax]]           Zone 'dark' unterhalb von yMax
//   sicht   [{ id, innen: [[x0, y0, z0, x1, y1, z1]], tore: [{ tuer: 'id' }], block: null | [x0, y0, z0, x1, y1, z1] }]   Räume für gfx/sicht.js; gleiche id ersetzt den alten. Zugleich Zone 'indoor'
//   wege    [{ id, punkte: [[x, y, z]], tuer?, flug? }]     ersetzt [ids]     siehe game/wege.js
//   plan    [{ id, name, form, ebene, schritte }]           Umrisse für den Burgplan
export const ANBAU = { keller: [], treppen: [], dunkel: [], sicht: [], wege: [], ersetzt: [], plan: [] };
for (const m of WELT) for (const [k, v] of Object.entries(m.ANBAU || {})) if (ANBAU[k]) ANBAU[k].push(...v); else console.warn('ANBAU: unbekanntes Feld', k);
const imFeld = (q, x, z) => x > Math.min(q[0], q[2]) && x < Math.max(q[0], q[2]) && z > Math.min(q[1], q[3]) && z < Math.max(q[1], q[3]);
const imRaum = (x, y, z) => ANBAU.sicht.some(r => (r.innen || []).some(q => x > q[0] && x < q[3] && y > q[1] - 0.5 && y < q[4] && z > q[2] && z < q[5]));

export const SPAWN = { x: 0, y: 0, z: 50, yaw: 0 };

// Zonen für Licht/Nebel
export function zoneAt(x, y, z) {
  if (ANBAU.dunkel.some(q => y < q[4] && imFeld(q, x, z))) return 'dark';
  if (y < -2 && ((x > 30 && Math.abs(z) < 11) || (x > -46 && x < -26 && z > 14 && z < 30))) return 'dark'; // nur Gruft und Brunnenstube, nicht der Meeresgrund
  if (x < -54 && x > -114 && z > 20 && z < 66) return 'cave';
  if (y > 5 || imRaum(x, y, z)) return y < -2 ? 'dark' : 'indoor';
  if ((x > -46 && x < -14 && z > -26 && z < -12) || Math.hypot(x - TOWER.x, z - TOWER.z) < TOWER.ro || (x > 29 && x < 36 && z > -4 && z < 4)) return 'indoor';
  return 'out';
}

// Spalten zwischen Möbel und Mauer, in die niemand passt (unter 0,7 m), schließen: sonst drückt ein Möbel die Figur in die Mauer und auf der anderen Seite hinaus
export function spaltenSchliessen(E) {
  const mauern = E.wallBoxes.map(m => m.userData.col).filter(Boolean), M = new Set(mauern), T = new Set(Object.values(E.doors).map(d => d.col)), neu = [];
  for (const c of [...E.colliders]) { if (M.has(c) || T.has(c) || c.ring || c.schaltbar || !c.on) continue; const b = c.circle ? { x0: c.cx - c.r, x1: c.cx + c.r, z0: c.cz - c.r, z1: c.cz + c.r } : c; if (b.x1 - b.x0 > 8 || b.z1 - b.z0 > 8) continue;
    for (const w of mauern) { if (w.y1 <= c.y0 + 0.3 || w.y0 >= c.y1 || w.y1 - w.y0 < 1) continue; const quer = w.x1 - w.x0 < w.z1 - w.z0, [a0, a1, l0, l1] = quer ? ['x0', 'x1', 'z0', 'z1'] : ['z0', 'z1', 'x0', 'x1'], m = (w[a0] + w[a1]) / 2, k = c.circle ? c.r * 0.35 : 0;
      if (b[l0] + k < w[l0] || b[l1] - k > w[l1]) continue; // nur, wo die Mauer ganz dahinter steht
      const g0 = b[a0] - w[a1], g1 = w[a0] - b[a1], seite = g0 > -(w[a1] - w[a0]) && g0 < 0.7 && b[a1] > w[a1] ? 0 : g1 > -(w[a1] - w[a0]) && g1 < 0.7 && b[a0] < w[a0] ? 1 : -1; if (seite < 0) continue;
      const q = { [l0]: b[l0] + k, [l1]: b[l1] - k, [a0]: seite ? (b[a0] + b[a1]) / 2 : m, [a1]: seite ? m : (b[a0] + b[a1]) / 2 }; if (c.noTop) c.y1 = Math.max(c.y1, c.y0 + 3); neu.push([q.x0, q.z0, q.x1, q.z1, c.y0, c.y1, c.noTop]); } }
  for (const [x0, z0, x1, z1, y0, y1, nt] of neu) { const c = E.collider(x0, z0, x1, z1, y0, y1); if (nt) c.noTop = true; }
  for (const c of E.colliders) if (c.noTop && c.y1 - c.y0 > 0.3 && c.y1 - c.y0 < 1.5) c.y1 = c.y0 + 1.5; // Möbel ohne begehbare Oberseite: nicht hineinspringen
  return neu.length;
}
// Auftrieb: wer beim Rennen oder Springen an Hängen und Treppen kurz unter den Boden gerät, wird wieder hinaufgehoben (sonst liefe er unter dem Gelände weiter). Erst nach dress(), die Bodenschatten fragen floorAt ebenfalls
const KELLER = [[32, -11, 106, 11], [-46, 14, -26, 30]], GRUFTTREPPE = [32, -1.05, 42, 1.05, x => -7 * Math.max(0, Math.min(1, (x - 32) / 10))], BRUNNENTREPPE = [-32.05, 16, -29.95, 24, (x, z) => -5 * Math.max(0, Math.min(1, (z - 16) / 8))];
export function auftrieb(E) {
  const heben = (h, lim, d) => (h > lim && h < lim + d ? lim - 0.01 : -Infinity), alt = E.dress;
  E.dress = function (...a) { const r = alt.apply(this, a); E.dress = alt;
    for (const [x0, z0, x1, z1, f] of [GRUFTTREPPE, BRUNNENTREPPE, ...ANBAU.treppen]) E.surface(x0, z0, x1, z1, (x, z, lim) => heben(f(x, z), lim, 1.6));
    E.surface(-131, -91, 105, 90, (x, z, lim) => ([...KELLER, ...ANBAU.keller].some(k => imFeld(k, x, z)) || E.holes.some(q => x > q[0] && x < q[2] && z > q[1] && z < q[3]) ? -Infinity : heben(E.terrain(x, z), lim, 4))); return r; };
}

export function buildWorld(E, api) {
  E.api = api; raeumeErgaenzen(ANBAU.sicht); for (const [x0, z0, x1, z1, f] of ANBAU.treppen) E.surface(x0, z0, x1, z1, f);
  M_umgebung.environment(E, api);
  M_vorburg.vorburg(E, api);
  M_burghof.burghof(E, api);
  M_gewoelbe.gewoelbe(E, api);
  M_turm.turm(E, api);
  M_kraemerladen.kraemerladen(E, api);
  M_gruft.gruft(E, api);
  M_hoehle.hoehle(E, api);
  // Wandplätze der Raumrätsel: hier kein Geröll und keine Wandvorlage (Prüfrad und Pult am Dezimalhof, Klappe der Botenbahn)
  for (const [x0, y0, z0, x1, y1, z1] of [[-9.8, 0, -23.6, -8.2, 2.1, -19.3], [27.4, -0.2, -3.9, 28.8, 1.9, -2.3]]) { E.obst.push(new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1))); E.pebbles = E.pebbles.filter(q => q[0] < x0 - q[3] || q[0] > x1 + q[3] || q[2] < z0 - q[3] || q[2] > z1 + q[3]); }
  E.spalten = spaltenSchliessen(E); auftrieb(E);
  E.finalize();
}
