// Kennung für „Mein Notizbuch“: welche Auswahl, welche Zettel gelesen. Kein DOM, kein three.js; das Spiel und notizbuch.html benutzen dieselbe Datei.
// Aufbau (base64url, 6 Bit je Zeichen): 1 Zeichen Fassung | 18 Bit Auswahl (6 c, 4 s, 3 a, 2 Finale, 3 geschenkt) | 1 Bit je Zettel | 12 Bit Prüfwert
// ZETTEL_NR: alle Zettel aus DOCS. Neue kommen hinten dran, nie umsortieren oder löschen, dann bleiben alte Codes gültig. Namen, die es nicht mehr gibt (etwa sem_1, notenblatt), halten nur ihren Platz. dev/notiz_test.mjs meldet, was fehlt.
export const ZETTEL_NR = 'intro sem_alpha sem_1 sem_2 sem_3 gate_hint caesar_sign caesar_info shaft_scroll g1_riddle pig_g1 pig_g2 pig_g3 pig_g4 chest1_scroll pig_info chest2_scroll vig_cipher vig_square freq_info perm_info subst_sign subst_partial owl_frag dez_info deep_book d2b_info iron_hint b2d_info bin_key hex_info d2h_info stairs_sign height_sign tz_door_sign bh_info delta_note delta_val nabla_val rgb_info color_table chest_colors tribar_frag gruft_story keys_info box_info task_v board_v task_m board_m mitm_info task_z board_z cert_info task_s board_s sig_info integ1 integ2 integ3 hash_info moon_frag cave_sign binary_board pixel_hint ascii_table bottle ean_info isbn_info blot_doc treasure_msg signalrolle kugeln_tafel schach_regel ringe_regel anna_huffman notenblatt emil_hex riemen_brief skytale_info gw_truhe gw_spalten gw_fragen vig_brief botenbahn bahn_notiz mitm_auftrag mitm_notiz fracht_auftrag hybrid_info cert_auftrag sig_auftrag lern_dual lern_lauf lern_ascii lern_hex lern_rgb lern_paritaet lern_strich lern_hamming lern_caesar lern_strukt lern_raum lern_haeuf lern_vig lern_symm lern_asym lern_mitm lern_zert lern_hash lern_sig fund1 fund2 fund3 fund4 fund5 fund6 gw_wort vig_wort bert_stern pig_karte caesar_stein'.split(' ');
const Z = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', FASSUNG = 1, MOD = [['c', 6], ['s', 4], ['a', 3]];
const pruef = s => { let p = 7; for (const c of s) p = (p * 33 + Z.indexOf(c) + 1) % 4093; return Z[p >> 6] + Z[p & 63]; };
// wahl: 'c123-s12-a1-f2', g: 'cs' geschenkte Wappen, gelesen: Liste der Zettel
export function macheNotizCode(wahl, gelesen, g = '') {
  const t = Object.fromEntries(wahl.split('-').map(x => [x[0], x.slice(1)])), b = [];
  for (const [k, n] of MOD) for (let i = 1; i <= n; i++) b.push((t[k] || '').includes(i) ? 1 : 0); const f = +(t.f || 0); b.push(f >> 1, f & 1); for (const [k] of MOD) b.push(g.includes(k) ? 1 : 0);
  const da = new Set(gelesen); for (const id of ZETTEL_NR) b.push(da.has(id) ? 1 : 0); while (b.length % 6) b.push(0);
  let s = Z[FASSUNG]; for (let i = 0; i < b.length; i += 6) s += Z[parseInt(b.slice(i, i + 6).join(''), 2)]; return s + pruef(s);
}
// → { wahl, g, ids } oder { fehler: 'leer' | 'fassung' | 'kaputt' }
export function leseNotizCode(txt) {
  const s = String(txt || '').replace(/^#/, '').trim(); if (!s) return { fehler: 'leer' }; if (/[^\w-]/.test(s) || s.length < 6) return { fehler: 'kaputt' };
  if (pruef(s.slice(0, -2)) !== s.slice(-2)) return { fehler: 'kaputt' }; if (Z.indexOf(s[0]) !== FASSUNG) return { fehler: 'fassung' };
  const b = [...s.slice(1, -2)].flatMap(c => [...Z.indexOf(c).toString(2).padStart(6, '0')].map(Number)); let i = 0; const teile = []; for (const [k, n] of MOD) { let m = ''; for (let j = 1; j <= n; j++) if (b[i++]) m += j; if (m) teile.push(k + m); }
  const f = b[i] * 2 + b[i + 1]; i += 2; if (f) teile.push('f' + f); const g = MOD.map(([k]) => k).filter((_, j) => b[i + j]).join(''); i += 3; const ids = ZETTEL_NR.filter((_, j) => b[i + j]);
  return { wahl: teile.join('-'), g, ids };
}
