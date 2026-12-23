// Was geschieht mit einer Sendung? Reine Funktionen ohne three.js, in node prüfbar.
// Jede liefert { liste, … }: liste ist der Ablauf für ctx.bahn (bahn.js), der Rest sagt der Station, was danach gilt.
//   Schritte: { wer, tut, satz?, … }. Eigene Taten der Stationen: sagt (nur Text) · klappe { haus, auf } · schloss { auf } (Schloss an der Truhe) · gibt (Bert legt sein Schloss auf die Lore)
//   Was Emil tut: ruettelt · wachs (drückt den Schlüssel ab) · nachschluessel · reibt (die Hände) · weg (dreht sich weg) · tauscht · nimmt, legt (Brief aus der Truhe und zurück)
export const ANNA = 118, BERT = 582, EMIL = 614, RIEGEL = 739;
const fahr = (nach, tempo) => ({ wer: 'lore', tut: 'faehrt', nach, ...(tempo && { tempo }) }), sagt = (wer, satz) => ({ wer, tut: 'sagt', satz }), tut = (wer, was, satz, mehr) => ({ wer, tut: was, ...(satz && { satz }), ...mehr });
const deckel = (auf, truhe = 'truhe') => ({ wer: 'truhe', tut: auf ? 'auf' : 'zu', truhe }), klappe = (haus, auf) => ({ wer: 'lore', tut: 'klappe', haus, auf }), schloss = (auf, truhe = 'truhe') => ({ wer: 'truhe', tut: 'schloss', auf, truhe });

// ---------------------------------------------------------------- 1 · Botenbahn
export const LOSUNGEN = ['Der Efeu schläft nie', 'Der Mond trägt Schuhe', 'Die Eule zahlt bar', 'Drei Raben, kein Käse'];
export const MERKE = {
  s1: 'Merke: Was offen verschickt wird, kann unterwegs jeder lesen.', s2: 'Merke: Symmetrisch heißt, beide brauchen denselben Schlüssel. Wie er sicher ankommt, ist das Schlüsseltauschproblem.',
  mitm: 'Mann in der Mitte (Man-in-the-Middle): Kein Schloss wurde geknackt. Anna wusste nur nicht, wem der öffentliche Schlüssel wirklich gehört.' };
// st: { brief, schloss: null | 118 | 582 | 614, bord: null | 'k118' | 'bitteSchloss' | 'bitteSchluessel', kopie (Emil hat Annas Schlüssel nachgemacht), gegeben (Berts Schloss ist schon da), losung, tausch, urkunde (freie Fahrt) }
// → { liste, ok, kopie, gelesen, gibt: null | 582 | 614 (Zahl am Schloss, das ankommt), zaehlt: ['s1fahrt', …], msg (Kolk, wenn die Lore wieder steht) }
export function ivyFahrt(st) {
  const { brief, schloss: s, bord: b, losung = LOSUNGEN[0] } = st, mit = b === 'k118', L = [fahr('emil')], wachs = satz => tut('emil', 'wachs', satz);
  let kopie = !!st.kopie, gelesen = false, ok = false, msg = null, gibt = null, zaehlt = [];
  const lesen = satz => { gelesen = true; L.push(deckel(true), tut('emil', 'nimmt'), tut('emil', 'liest', satz, { dauer: 2 }), tut('emil', 'legt'), deckel(false)); }, zuBert = () => L.push(tut('emil', 'wartet', null, { dauer: 0.2 }), klappe('bert', true), fahr('ende'), klappe('bert', false));
  // Emil. Mit Tausch hängt vor der Truhe sein eigenes Schloss 614, das kann er öffnen
  if (brief) {
    if (!s) { lesen(`„${losung}“ Danke fürs Vorlesen.`); if (mit) { kopie = true; L.push(wachs('Und einen Schlüssel dazu. Einmal in Wachs drücken, fertig.')); } }
    else if (s === EMIL) { L.push(tut('emil', 'nachschluessel', 'Mein Schloss. Und mein Schlüssel passt.'), schloss(true)); lesen(`„${losung}“ Sehr freundlich.`); L.push(tut('emil', 'tauscht', 'Jetzt noch Berts Schloss davor. Fertig.', { zahl: BERT })); }
    else if (s === ANNA && (mit || kopie)) { L.push(mit ? wachs('Das Schloss und gleich der Schlüssel dazu. Wie aufmerksam.') : tut('emil', 'nachschluessel', 'Den kenne ich doch.'), schloss(true)); lesen(`„${losung}“ Danke fürs Vorlesen.`); L.push(schloss(false)); kopie = true; }
    else L.push(tut('emil', 'ruettelt', s === BERT ? 'Berts Schloss. Das bekommt nur Bert auf.' : 'Zu. Ohne den Schlüssel komme ich nicht hinein.'), tut('emil', 'weg'));
  } else if (mit) { L.push(wachs('Ein Schlüssel? Einmal in Wachs drücken, fertig.')); kopie = true; }
  else if (b === 'bitteSchloss') L.push(tut('emil', 'liest', 'Berts offenes Schloss? Kein Geheimnis.')); else if (b === 'bitteSchluessel') L.push(tut('emil', 'reibt', 'Berts Schlüssel? Oh ja, bitte hier entlang!'));
  zuBert();
  // Bert, hinter seiner Klappe
  if (brief) {
    if (s === ANNA && !kopie) { L.push(tut('Bert', 'ruckt', 'Annas Schloss. Dazu habe ich keinen Schlüssel.')); zaehlt = ['s2schloss']; msg = 'Emil kam nicht hinein. Bert aber auch nicht. Was fehlt ihm?'; }
    else if (s === ANNA) { L.push(schloss(true), tut('Bert', 'klick', 'Ich bekomme sie auf. Emil war aber vor mir drin.')); zaehlt = mit && !st.kopie ? ['s2schluessel'] : ['s2schloss', 's2schluessel']; msg = 'Bert bekommt sie auf. Aber er war nicht der Erste. Wie kann das sein?'; }
    else if (!s) { L.push(sagt('Bert', 'Die Losung kennt jetzt auch Emil. So öffne ich nicht.')); zaehlt = ['s1fahrt']; msg = 'Anna schreibt eine neue Losung.'; }
    else if (s === EMIL) { L.push(schloss(true), tut('Bert', 'klick', `„${losung}“ Alles heil angekommen, denke ich.`)); msg = 'Keiner merkt etwas. Schau auf die Zahl am Schloss.'; }
    else { L.push(schloss(true), tut('Bert', 'klick', `„${losung}“ Mein Schloss war noch zu. Gelauscht hat keiner. Ich ziehe den Riegel!`)); ok = true; }
  } else if (mit) { L.push(sagt('Bert', 'Danke. Den hat jetzt nur leider auch Emil.')); msg = 'Ein Schlüssel, der offen reist, bleibt nicht geheim.'; }
  else if (b === 'bitteSchluessel') { L.push(sagt('Bert', 'Mein Schlüssel bleibt bei mir. Zum Zuschließen brauchst du ihn nicht.')); msg = 'Bert schickt nichts zurück. Worum könnte Anna ihn stattdessen bitten?'; }
  else if (b === 'bitteSchloss') { if (st.gegeben) { L.push(sagt('Bert', 'Mein offenes Schloss hast du schon. Benutze es ruhig.')); msg = 'Berts Schloss liegt schon auf dem Tisch.'; } else { gibt = st.tausch ? EMIL : BERT; zaehlt = ['s3bitte']; L.push(tut('Bert', 'gibt', 'Gern. Mein offenes Schloss darf jeder haben.')); } }
  if (!ok) { L.push(klappe('bert', true)); if (gibt) L.push(fahr('emil'), gibt === EMIL ? tut('emil', 'tauscht', 'Berts Schloss behalte ich. Anna bekommt meins, mit seinem Schild.', { zahl: EMIL }) : tut('emil', 'ruettelt', 'Zudrücken könnte ich es. Aufbekommen nicht mehr.')); L.push(fahr('start'), klappe('bert', false)); }
  if (gibt) msg = gibt === EMIL ? (st.urkunde ? 'Ertappt. Auf Zeras Urkunde steht 582, am Schloss steht 614.' : 'Ein Schloss mit Berts Schild ist da. Schick damit die Losung.') : st.urkunde ? 'Auf Zeras Urkunde steht 582, am Schloss auch. Es ist wirklich Berts Schloss.' : 'Da ist es. Dieses Schloss kann jeder zudrücken.';
  return { liste: L, ok, kopie, gelesen, gibt, zaehlt, msg };
}

// ---------------------------------------------------------------- 2 · Umladetisch: Man ist Emil
export const BRIEF = ['Halte die Osttür\nverschlossen.\nAnna', 'Halte die Osttür\noffen.\nAnna'];
// Phasen: 'bitte' (fährt von selbst) → 'schloss' (Berts offenes Schloss liegt auf der Lore) → 'truhe' (Annas Truhe ist da) → 'fertig'
//   st: { schloss: null | 582 | 614, geaendert }      → { liste, phase, mit?, ok?, msg? }
export function mitmFahrt(ph, st = {}) {
  const hin = (h, satz) => [klappe(h, true), fahr(h === 'anna' ? 'start' : 'ende'), klappe(h, false), sagt(h === 'anna' ? 'Anna' : 'Bert', satz)], her = h => [klappe(h, true), fahr('tisch'), klappe(h, false)], packe = (was, mit) => ({ wer: 'lore', tut: 'packe', was, ...(mit && { mit }) });
  if (ph === 'bitte') return { phase: 'schloss', liste: [sagt('Anna', '„Bert, schick mir dein offenes Schloss. Anna“'), ...hin('bert', 'Anna möchte mein offenes Schloss? Hier. Mein Name steht dran.'), packe('schloss'), ...her('bert')] };
  const s = st.schloss;
  if (ph === 'schloss') return { phase: 'truhe', mit: s, liste: [...hin('anna', 'Berts Schloss, sein Name steht dran. Dann kann ich ja schreiben.'), packe('truhe', s), ...her('anna'), sagt('Kolk', s === EMIL ? 'Annas Truhe. Davor hängt die Nummer 614.' : 'Annas Truhe. Davor hängt die Nummer 582.')] };
  const zurueck = (satz, msg) => ({ phase: 'truhe', ok: false, msg, liste: [...hin('bert', satz), packe('truhe', EMIL), ...her('bert')] });
  if (!s) return zurueck('Kein Schloss davor? Da war jemand dran.', 'Bert glaubt nur einer verschlossenen Truhe.');
  if (s === EMIL) return zurueck('Mein Schlüssel passt nicht. Hier stimmt etwas nicht.', 'Vor der Truhe hing die Nummer 614. Welches Schloss erwartet Bert?');
  if (!st.geaendert) return zurueck('„Osttür verschlossen halten.“ Wird gemacht.', 'Gelesen hast du ihn. Er tut aber noch, was Anna will.');
  return { phase: 'fertig', ok: true, liste: [...hin('bert', '„Osttür offen halten.“ In ihrer Schrift, in meinem Schloss. Wird gemacht.')] };
}

// ---------------------------------------------------------------- 3 · Schwere Fracht
// st: { schlitten: null | 739 | 582, lose: null | 'schluessel' | 'buch', kasten: null | 'schluessel' | 'buch', kastenZu (Berts Schloss hängt davor), zahl (Nummer auf dem gefrästen Satz) }
export function frachtFahrt(st) {
  const { schlitten: r, lose, kasten: i, kastenZu: z } = st, haube = auf => ({ wer: 'lore', tut: 'haube', auf }), offenDabei = r === RIEGEL && (lose === 'schluessel' || (i === 'schluessel' && !z)), emil = !r || offenDabei, L = [fahr('emil', 1.7)]; let ok = false, msg;
  if (!r) L.push(haube(true), tut('emil', 'liest', 'Vierzig Bücher, kein Schloss davor. Ich setze mich kurz.', { dauer: 2.2 }), haube(false));
  else if (offenDabei) L.push(...(lose === 'schluessel' ? [] : [deckel(true, 'kaestchen')]), tut('emil', 'wachs', 'Schloss und Schlüssel in einer Lieferung. Einmal in Wachs drücken, fertig.', { woher: lose === 'schluessel' ? 'lose' : 'kasten' }), ...(lose === 'schluessel' ? [] : [deckel(false, 'kaestchen')]), haube(true), tut('emil', 'liest', 'Vierzig Bücher, und ich komme überall hinein. Danke!', { dauer: 2 }), haube(false));
  else L.push(tut('emil', 'ruettelt', r === BERT ? 'Berts Schloss, an einem Bindfaden. Den schneide ich durch.' : i === 'schluessel' ? 'Am Schlitten ein Riegel, am Kästchen Berts Schloss. Ich komme nirgends hinein.' : 'Ein gutes Riegelschloss. Ohne den Schlüssel wird das nichts.'), ...(r === BERT ? [haube(true), tut('emil', 'liest', 'Vierzig Bücher. Danke!', { dauer: 2 }), haube(false)] : []));
  L.push(tut('emil', 'wartet', null, { dauer: 0.2 }), fahr('ende', 2.4));
  if (r === BERT) { L.push(sagt('Bert', 'Mein Schloss gehört ans Kästchen. Am Schlitten hält es nicht.')); msg = 'Berts Schloss ist für den Schlitten viel zu klein.'; }
  else if (emil) { L.push(sagt('Bert', r ? 'Der Schlüssel lag offen dabei? Dann hat Emil längst einen gleichen.' : 'Offen, und die Seiten sind noch warm. Emil war schneller.')); msg = r ? 'Den Schlüssel hat jetzt auch Emil. Du bekommst einen neuen Satz.' : 'Emil hat die Bücher gelesen.'; }
  else if (i !== 'schluessel') { L.push(sagt('Bert', i === 'buch' || lose === 'buch' ? 'Ein einziges Buch. Die anderen neununddreißig bekomme ich nicht auf.' : 'Gut verschlossen. Leider auch für mich.')); msg = `Bert hat keinen Schlüssel für das Riegelschloss ${st.zahl || RIEGEL}.`; }
  else { ok = true; L.push(schloss(true, 'kaestchen'), tut('Bert', 'auf', 'Mein Kästchen, mein Schloss. Und darin liegt ein Schlüssel.', { truhe: 'kaestchen' }), { wer: 'lore', tut: 'riegel', auf: true }, haube(true), sagt('Bert', 'Vierzig Bücher, und keines hat Emil gesehen!')); }
  if (!ok) L.push(fahr('start', 3.6)); return { liste: L, ok, msg, emil };
}
