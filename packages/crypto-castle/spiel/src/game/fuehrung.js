// Führung: Welcher Auftrag gilt gerade, welcher Teilschritt, welche Tipps sind frei?
// Einzige Quelle für die Auftragskarte, die Frage an der Station, Kolk und alles, was ein Ziel sein darf. Kein three.js, kein DOM.
//   const F = createFuehrung({ B, state, save, offen(id), geloest(id), gelesen(doc), haengt(doc), wo(), t, weg(von, nach), fehlt(schritt), vorweg() })
//     offen: gelöst oder heute frei · haengt: der Zettel hängt heute in der Burg · wo() → { x, y, z } der Figur · t: Sekunden bis Tipp 1 · weg: wege.js · fehlt: Zettel, den man für diesen Schritt noch nicht gefunden hat, oder null · vorweg: ein Schritt, der vor allen anderen gilt (game/einweisung.js), oder null
//   F.ziel(auchZettel)  { p, obj, name, fehlt } wohin es gerade geht. F.schimmer()  [{ p, obj }] die Dinge des aktuellen Teilschritts
//   F.zeige(n)          freie Tipps bis Stufe n gelten als gesagt und stehen auf der Karte     F.on('vormachen', fn(schritt, teil))   nach Tipp 3 und weiteren 1,6 t
//
// Felder eines Schritts (src/inhalt/<gebiet>.js, SCHRITTE_…):
//   name, ort, min, auftrag, ankunft, bereich: { x: [a, b], z: [a, b], y?: [a, b] }, danach, target: [x, y, z]
//   lern     Lernblatt; daraus wird im Modus „neu“ Teilschritt 0 „Erklärung lesen“, wenn das Blatt heute hängt
//   teile    [{ id, text, wenn, ziel, wohin?, nah?, holen?, schimmer: [], zaehler?, frage?, tipps?, leucht?, blatt? }], höchstens 4, mit lern höchstens 3
//   frage    { text, format } oder Funktion davon          tipps    genau drei Sätze          leucht   { an, ort, ry, rx, b, unter, text: [2], bild: [2] }
//   phasen   [{ id, name?, nurNeu?: true = entfällt beim Üben, lern?, auftrag, teile, frage, tipps, leucht }] statt teile: mehrere Aufträge nacheinander an einem Schloss. id 'weg': nur der Weg dorthin, zählt nicht als Stufe
//   wenn     'gelesen:<doc>' · 'melde:<name>' · 'geloest' · 'nah:<m>' · (z) => boolean, z = { werte, gelesen(doc), geloest(id), wo, B }
//   wohin    Name an der Zielmarke          ort: true  Zielmarke auch ohne Geisterlicht, weil es nur um einen Weg geht          still: true  die Station bietet den Zettel nicht an, man muss ihn finden          nah: true  Zielmarke auch unter 4 m          holen  bei 'gelesen:<doc>': false = ein Klick an der Station genügt, true = man muss den Zettel suchen. Ohne Angabe: Was in 7 m Umkreis hängt, geht mit einem Klick
//   blatt    Zettel, der an der Station bei diesem Teilschritt vorn liegt
//   ziel     null: keine Zielmarke · 'zettel:<doc>' · 'ding:<name>' · 'tuer:<id>' · [x, y, z]          schimmer: Liste davon, * am Ende erlaubt
// Ist ein späterer Teilschritt erfüllt, gelten die früheren als erfüllt. Fehlt teile, entsteht ein Teilschritt aus auftrag und target.
// Spielstand: state.fuehrung[schloss] = { teile (je erreicht), werte (gemeldet), phase, tipps: { liste: frei }, gesagt, uhr, haelt, sig, da, bot }
export const ALIAS = { vig: 'chest517' }; // Apparate, die zum Schloss eines anderen gehören
const VORAUS = 30, STUFEN = [1, 2, 3.2];
const wert = (x, ...a) => (typeof x === 'function' ? x(...a) : x);

export function createFuehrung({ B, state, save = () => {}, offen, geloest, gelesen = () => false, haengt = () => false, wo = () => null, t = 150, weg = null, fehlt = () => null, vorweg = () => null }) {
  const alle = (state.fuehrung ||= {}), hoerer = {}, dinge = {}, sage = (n, ...a) => (hoerer[n] || []).forEach(f => f(...a));
  const quest = new Map(Object.entries(B.quests).flatMap(([k, q]) => q.steps.map(s => [s, { k, q }]))), zu = s => quest.get(s) || { k: null, q: { title: s.ort, steps: [s] } }, schloss = s => s.done[0];
  const schrittZu = id => B.steps.find(s => s.done.includes(ALIAS[id] || id)) || null;
  let auf = false; // Lehrkraft hat alle Tore geöffnet: jeder Schritt ist dran
  const hat = s => s.done.every(offen), bereit = s => auf || s.nach.every(offen), dranSchritt = s => !hat(s) && bereit(s);
  const stand = s => { const z = (alle[schloss(s)] ||= {}); z.teile ||= []; z.werte ||= {}; z.tipps ||= {}; z.gesagt ||= {}; z.sig ||= []; z.uhr ||= 0; return z; };

  // ------------------------------------------------------------ Teilschritte
  const lernTeil = (s, lern) => (lern && s.kapitel !== 'finale' && B.neue.has(s.kapitel) && haengt(lern) ? [{ id: 'lern', text: 'Erklärung lesen', wenn: 'gelesen:' + lern, ziel: 'zettel:' + lern, schimmer: ['zettel:' + lern] }] : []);
  const cache = new Map(), unbekannt = new Set();
  function plan(s) { // [{ id, auftrag, teile, frage, tipps, leucht }], ohne phasen genau eine. Gemerkt, bis alle Zettel hängen (F.neu)
    if (cache.has(s)) return cache.get(s);
    // Zeichnungen eines Teilschritts ohne eigenen Platz stehen auf den Feldern seiner Station
    const eins = p => ({ id: p.id || '', name: p.name || s.name, auftrag: p.auftrag || s.auftrag, frage: p.frage || s.frage, tipps: p.tipps || s.tipps || [], leucht: p.leucht || s.leucht || null,
      teile: [...lernTeil(s, p.lern), ...(p.teile?.length ? p.teile.map(T => (T.leucht && !T.leucht.ort ? { ...T, leucht: { ...(p.leucht || s.leucht), ...T.leucht } } : T)) : [{ id: 'ziel', text: p.auftrag || s.auftrag, wenn: 'geloest', ziel: s.target, schimmer: [], allein: true }])] });
    const l = s.phasen?.length ? s.phasen.filter(p => !p.nurNeu || B.neue.has(s.kapitel)).map(eins) : [eins({ ...s, id: '' })]; cache.set(s, l); return l;
  }
  const wahr = (s, z, T) => {
    const w = T.wenn || 'geloest'; if (typeof w === 'function') { try { return !!w({ werte: z.werte, gelesen, geloest: offen, wo: wo(), B }); } catch (e) { console.error('Teilschritt', schloss(s), T.id, e); T.wenn = 'geloest'; return false; } }
    const [art, ...r] = w.split(':'), x = r.join(':');
    if (art === 'geloest') return x ? offen(x) : hat(s); if (art === 'gelesen') return gelesen(x);
    if (art === 'melde') { const v = z.werte[x]; return T.zaehler ? +v >= T.zaehler : !!v; }
    if (art === 'nah') { if (z.teile.includes(T.id)) return true; const p = finde(T.ziel, s)?.p || s.target, ich = wo(); return !!ich && Math.hypot(p[0] - ich.x, p[2] - ich.z) <= +x && Math.abs(p[1] - ich.y) < 3.5; }
    return false;
  };
  function lage(s) { // Stand eines Schritts: Phase, Teilschritte mit Zustand, aktueller Teilschritt
    const z = stand(s), P = plan(s), fertig = hat(s); let i = 0, E = null;
    for (i = 0; i < P.length; i++) { const l = P[i].teile.map(T => fertig || wahr(s, z, T)); let j = l.lastIndexOf(true); E = { phase: P[i], nr: i, jetzt: Math.min(j + 1, l.length - 1), voll: j === l.length - 1, stand: P[i].teile.map((_, n) => n <= j) }; if (!E.voll || i === P.length - 1) break; }
    return { ...E, von: P.length, teil: E.phase.teile[E.jetzt], z };
  }

  // ------------------------------------------------------------ Aktueller Schritt
  let station = null, jetzt = null, L = null, fertig = null, gemerkt = '';
  function waehle() {
    const v = vorweg(); if (v) return v;
    if (station && !hat(station) && bereit(station)) return station;
    const reihe = [...new Set([state.kapitel, ...Object.keys(B.quests)])].filter(k => B.quests[k]), erste = frei => { for (const k of reihe) { const s = B.quests[k].steps.find(s => !!s.frei === frei && dranSchritt(s)); if (s) return s; } return null; };
    return erste(false) || erste(true);
  }
  function neuBestimmen() {
    const s = waehle(); if (s !== jetzt) { const alt = jetzt; jetzt = s; if (s && zu(s).k) state.kapitel = zu(s).k; gemerkt = ''; sage('schritt', s, alt); } L = jetzt && lage(jetzt);
    if (!L) return; const z = L.z, neu = L.phase.teile.filter((T, i) => L.stand[i] && !z.teile.includes(L.phase.id + T.id)), nr = L.teil.nr ?? '', sig = L.nr + '/' + L.jetzt + L.stand.map(Number).join('') + '/' + nr;
    if (neu.length) { for (const T of neu) z.teile.push(L.phase.id + T.id); z.uhr = z.haelt = 0; z.bot = z.vorA = false; }
    if ((z.nr ?? '') !== nr) { z.nr = nr; z.uhr = z.haelt = 0; z.bot = z.vorA = false; } // nächster Durchgang desselben Teilschritts: eigene Tipps, neue Uhr
    if (z.phase !== L.nr) { z.phase = L.nr; z.uhr = 0; } if (sig !== gemerkt) { const erst = !gemerkt; gemerkt = sig; if (neu.length) save(); sage('teil', L.teil, { schritt: jetzt, neu: neu.map(T => T.id), erst }); }
  }

  // ------------------------------------------------------------ Tipps: 1 nach t, 2 nach 2t, 3 nach 3,2t ohne Fortschritt
  const liste = () => (L ? (L.teil.tipps?.length ? { key: L.phase.id + '.' + L.teil.id + (L.teil.nr ?? ''), tipps: L.teil.tipps } : { key: L.phase.id, tipps: L.phase.tipps }) : { key: '', tipps: [] });
  const F = {
    get schritt() { return jetzt; }, get phase() { return L ? L.phase : null; }, get teil() { return L ? L.teil : null; }, get lage() { return L; }, get t() { return t; }, set t(v) { t = v; }, dinge,
    on(n, f) { (hoerer[n] ||= []).push(f); return () => { hoerer[n] = hoerer[n].filter(x => x !== f); }; },
    schrittZu, bereit: id => { const s = schrittZu(id); return !s || bereit(s); },
    // Zustand eines Schlosses: 'geloest' · 'unbenutzt' (heute frei oder nicht gewählt) · 'aktiv' (dran) · 'wartet' (Voraussetzung offen)
    zustand(id) { id = ALIAS[id] || id; if (geloest(id)) return 'geloest'; const s = schrittZu(id); return !s ? 'unbenutzt' : bereit(s) ? 'aktiv' : 'wartet'; },
    // Ist das Schloss dran, und mit teil: ist dieser Teilschritt schon erreicht? '=teil' heißt: genau dieser. Teilschritte früherer Phasen gelten nicht mehr
    dran(id, teil) {
      const s = schrittZu(id); if (!s || !dranSchritt(s)) return false; if (!teil) return true;
      const name = teil.replace(/^=/, ''), k = schloss(s) + '/' + name; if (name !== 'lern' && !plan(s).some(p => p.teile.some(T => T.id === name)) && !(s.phasen || []).some(p => p.teile?.some(T => T.id === name))) { if (!unbekannt.has(k)) { unbekannt.add(k); console.error('Unbekannter Teilschritt', k); } return true; } // ein Tippfehler darf nie etwas versperren
      const E = lage(s), genau = teil[0] === '=', i = E.phase.teile.findIndex(T => T.id === (genau ? teil.slice(1) : teil)); return i >= 0 && (genau ? i === E.jetzt : i <= E.jetzt);
    },
    melde(id, name, w = true) { const s = schrittZu(id); if (!s || hat(s)) return; const z = stand(s); if (z.werte[name] === w) return; z.werte[name] = w; if (s === jetzt) neuBestimmen(); },
    vergiss(id) { const s = schrittZu(id); if (!s) return; delete alle[schloss(s)]; if (s === jetzt) neuBestimmen(); }, // der Apparat hat einen Stand aus einer anderen Fassung verworfen: seine Haken gelten nicht mehr
    // Geprüfte Eingabe. Wer probiert, wartet kürzer: Jede neue falsche stellt die Uhr 30 s vor, höchstens zweimal je Teilschritt
    versuch(id, sig) { const s = schrittZu(id); if (!s || sig == null) return; const z = stand(s); sig = String(sig); if (z.sig.includes(sig)) return; z.sig.push(sig); if (z.sig.length > 40) z.sig.shift(); if ((z.haelt || 0) < 2) { z.haelt = (z.haelt || 0) + 1; z.uhr += VORAUS; } },
    station(id) { const s = id ? schrittZu(id) : null; if (s === station) return; station = s; neuBestimmen(); }, // die Station, an der man gerade arbeitet, bestimmt die Karte
    bereich(k) { if (B.quests[k]?.steps.some(s => !s.frei && dranSchritt(s))) { state.kapitel = k; neuBestimmen(); } }, // wer einen Bereich mit offener Aufgabe betritt, bekommt diese
    // → { stufe, tipps (frei gewordene Sätze), alle, warte (Sekunden bis zum nächsten oder null), neu (ein freier wurde noch nicht gezeigt) }
    tipps() { if (!L) return { stufe: 0, gesagt: 0, tipps: [], alle: [], warte: null, neu: false }; const zg = L.z.gesagt[liste().key] || 0; const { key, tipps: l } = liste(), n = Math.min(l.length, L.z.tipps[key] || 0), warte = n < l.length ? Math.max(0, STUFEN[n] * t - L.z.uhr) : null; return { stufe: n, gesagt: zg, tipps: l.slice(0, n), alle: l, warte, neu: n > zg }; },
    warteAuf(stufe) { return L ? Math.max(0, STUFEN[stufe - 1] * t - L.z.uhr) : null; }, // Sekunden bis zu dieser Stufe
    zeige(n) { if (!L) return 0; const { key, tipps: l } = liste(), z = L.z, neu = Math.min(n, l.length, z.tipps[key] || 0); if (neu > (z.gesagt[key] || 0)) { z.gesagt[key] = neu; save(); } return z.gesagt[key] || 0; },
    tipp() { const { key, tipps: l } = liste(), n = L ? L.z.gesagt[key] || 0 : 0; return F.zeige(n + 1) > n ? { stufe: n + 1, text: l[n] } : null; }, // nächster freier, noch nicht gezeigter Tipp
    ziel(auchZettel = false) { if (!jetzt || L.teil.ziel === null) return null; const T = L.teil, d = auchZettel && L.phase.id !== 'weg' && !String(T.ziel).startsWith('zettel:') ? fehlt(jetzt) : null, name = d ? 'zettel:' + d : T.ziel, f = finde(name, jetzt); return f && !verstaut(f) ? { ...f, name, fehlt: d } : { p: jetzt.target, obj: null, name: jetzt.target, fehlt: null }; },
    // Wohin das gelbe Zeichen zeigt: nur zu Orten, nie zu Fundstücken. Also in der Einweisung, auf dem Weg zu einer Station (auch wenn man sich weit von ihr entfernt hat) und zur Erklärung. Alles andere zeigt erst das Geisterlicht (F.ziel)
    marke() {
      if (!jetzt || L.teil.ziel === null) return null; if (jetzt.einweisung || L.phase.id === 'weg' || L.teil.ort) return F.ziel(); const ich = wo(), T = jetzt.target; if (!ich || !T) return null;
      const da = drin(jetzt, ich); if (!da && (!L.z.da || Math.hypot(T[0] - ich.x, T[2] - ich.z) > 35)) return { p: T, obj: null, name: 'ort:' + schloss(jetzt), fehlt: null }; return L.teil.id === 'lern' ? F.ziel() : null;
    },
    schimmer() { if (!jetzt) return []; const T = L.teil, o = []; for (const n of T.schimmer || []) { if (typeof n === 'string' && n.startsWith('ding:')) for (const x of namen(n, jetzt)) for (const y of alleVon(lies(dinge[schloss(jetzt)][x]))) { const f = ortVon(y); if (f) o.push(f); } else { const f = finde(n, jetzt); if (f) o.push(f); } } return o; },
    hilfe() { if (!jetzt) return null; const T = L.teil, z = F.ziel(true); return { schritt: jetzt, teil: T, text: T.allein || L.phase.id === 'weg' ? L.phase.auftrag : T.text, ziel: z?.p, fehlt: z?.fehlt, warte: F.tipps().warte }; },
    frage(id) { const s = id ? schrittZu(id) : jetzt; if (!s) return null; const E = s === jetzt ? L : lage(s); return wert(E.teil.frage || E.phase.frage) || null; },
    nenne(id, name, obj) { (dinge[ALIAS[id] || id] ||= {})[name] = obj; },
    finde: (name, id) => finde(name, id ? schrittZu(id) : jetzt), namen: (muster, id) => namen(muster, id ? schrittZu(id) : jetzt),
    plan, // plan(schritt) → [{ id, auftrag, teile, frage, tipps, leucht }]
    erreichbar: (von, nach) => !weg || weg(von, nach) !== null,
    alleDran() { auf = true; neuBestimmen(); melden(true); },
    neu() { cache.clear(); neuBestimmen(); }, // nach dem Aufhängen aller Zettel
    // Alles für die Auftragskarte
    karte() {
      if (fertig) return { ort: fertig.ort, nr: fertig.nr, von: fertig.von, satz: 'Geschafft.', geschafft: true, teile: [] };
      if (!jetzt) return { ort: 'Crypto-Castle', satz: B.alles(offen) && B.w.f ? 'Alles gelöst. Schau dich in Ruhe um.' : 'Dieser Bereich ist geschafft. In der Pause⟦ (Esc)|⟧ geht es zurück zu Merici.', teile: [] };
      const { q } = zu(jetzt), p = q.steps.filter(s => !s.frei), T = L.phase.teile, vor = plan(jetzt)[0].id === 'weg' ? 1 : 0, ohne = x => !gelesen(x.wenn.slice(8));
      if (jetzt.einweisung) return { ort: jetzt.ort, einweisung: true, nr: L.jetzt + 1, von: T.length, haken: L.stand, satz: L.teil.text, bild: L.teil.bild, teile: [] };
      return { ort: jetzt.ort || q.title.split(' – ')[0], nr: jetzt.frei ? 0 : p.indexOf(jetzt) + 1, von: p.length, frei: !!jetzt.frei, satz: L.phase.auftrag, stufe: L.phase.id !== 'weg' && L.von - vor > 1 ? [L.nr + 1 - vor, L.von - vor] : null, tipps: F.tipps().tipps.slice(0, L.z.gesagt[liste().key] || 0),
        teile: T.length === 1 && (T[0].allein || L.phase.id === 'weg') ? [] : T.map((x, i) => ({ id: x.id, text: x.id === 'lern' && ohne(x) && L.stand[i] ? x.text + ' (übersprungen)' : x.text, zustand: L.stand[i] ? (x.id === 'lern' && ohne(x) ? 'aus' : 'fertig') : i === L.jetzt ? 'jetzt' : 'offen', zahl: x.zaehler && !L.stand[i] ? [Math.min(x.zaehler, +L.z.werte[x.wenn.split(':')[1]] || 0), x.zaehler] : null })) };
    },
    geloest(id) { const s = schrittZu(id); if (s && hat(s)) { const { q } = zu(s), p = q.steps.filter(x => !x.frei); fertig = { ort: s.ort || q.title.split(' – ')[0], nr: s.frei ? 0 : p.indexOf(s) + 1, von: p.length, rest: 2 }; } neuBestimmen(); melden(); },
    update(dt, { laeuft = true } = {}) {
      if (fertig && (fertig.rest -= dt) <= 0) fertig = null; neuBestimmen(); if (!L || !laeuft) return; const z = L.z, ich = wo();
      if (ich && !z.da && (jetzt.ankunft || jetzt.bereich) && drin(jetzt, ich)) { z.da = true; save(); sage('ankunft', jetzt); }
      z.uhr += dt; const { key, tipps: l } = liste(), n = STUFEN.filter(k => z.uhr >= k * t).length, vor = z.tipps[key] || 0; if (n > vor && vor < l.length) { z.tipps[key] = Math.min(n, l.length); save(); sage('tipp', z.tipps[key], jetzt); }
      if (jetzt.einweisung) return; if (!z.bot && z.uhr >= 2 * t) { z.bot = true; sage('angebot', jetzt); }
      if (!z.vorA && (z.gesagt[key] || 0) >= 3 && z.uhr >= (STUFEN[2] + 1.6) * t) { z.vorA = true; sage('vormachen', jetzt, L.teil); }
    },
  };
  const drin = (s, p) => { const b = s.bereich; if (!b) return Math.hypot(s.target[0] - p.x, s.target[2] - p.z) < 7 && Math.abs(s.target[1] - p.y) < 3.5; const in_ = (r, v) => !r || (v >= r[0] && v <= r[1]); return in_(b.x, p.x) && in_(b.z, p.z) && in_(b.y, p.y); };

  // ------------------------------------------------------------ Namen auflösen: 'ding:regal3' → { p: [x, y, z], obj }
  let zettelOrt = () => null, tuerOrt = () => null; F.orte = o => { ({ zettel: zettelOrt = zettelOrt, tuer: tuerOrt = tuerOrt } = o); };
  const verstaut = f => !!f.obj && jetzt.target && f.p[1] < jetzt.target[1] - 0.9; // Dinge, die noch nicht dran sind, liegen unter dem Boden bereit. Dann führt der Weg zur Station
  const alleVon = v => (Array.isArray(v) && typeof v[0] !== 'number' ? v : [v]), lies = o => (typeof o === 'function' ? o() : o), ortVon = o => { if (!o) return null; if (Array.isArray(o)) return { p: o, obj: null }; o.updateWorldMatrix?.(true, false); const e = o.matrixWorld?.elements; return e ? { p: [e[12], e[13], e[14]], obj: o } : null; };
  function finde(name, s) { if (Array.isArray(name)) return { p: name, obj: null }; if (!name) return null; const i = name.indexOf(':'), art = name.slice(0, i), x = name.slice(i + 1); return art === 'zettel' ? ortVon(zettelOrt(x)) : art === 'tuer' ? ortVon(tuerOrt(x)) : s ? ortVon(lies(namen(name, s).map(n => dinge[schloss(s)][n])[0])) : null; }
  function namen(muster, s) { const x = String(muster).replace(/^ding:/, ''), d = (s && dinge[schloss(s)]) || {}; return x.endsWith('*') ? Object.keys(d).filter(n => n.startsWith(x.slice(0, -1))) : x in d ? [x] : []; }

  // ------------------------------------------------------------ Wer wartet, wer ist offen? E.onDran und setWartet hängen hier
  const letzte = {}; function melden(sofort = false) { for (const s of B.steps) for (const id of s.done) { const w = F.zustand(id) === 'wartet'; if (letzte[id] !== w) { letzte[id] = w; sage('wartet', id, w, sofort); } } }
  F.start = () => { melden(true); neuBestimmen(); };
  return F;
}
