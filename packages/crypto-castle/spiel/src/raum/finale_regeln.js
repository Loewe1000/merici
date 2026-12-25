// Regeln des Finales als reine Funktionen (ohne three.js, in node prüfbar): Prüfziffern, Kahnfahrt, Ketten, Kassetten am Mondportal.

// ---------------------------------------------------------------- Prüfziffern
export const GEWICHTE = [i => (i % 2 ? 3 : 1), i => (i % 2 ? 1 : 3), i => i + 1], RAD = [10, 11];
// Zwei Fassungen: im Turm die alten Nummern, an der Schatzkiste neue. d: Ziffern, # = das Zeichen unter dem Klecks.
export const PRUEF = {
  pruefrad: { titel: 'Prüfrad', loesung: '4X7', nummern: [{ n: 'EAN', t: '400613380009▪', d: '400613380009#' }, { n: 'ISBN', t: '3-446-19309-▪', d: '344619309#' }, { n: 'EAN', t: '978300▪005124', d: '978300#005124' }] },
  treasure: { titel: 'Prüfrad der Schatzkiste', loesung: '893', nummern: [{ n: 'EAN', t: '426012345678▪', d: '426012345678#' }, { n: 'ISBN', t: '3-86012-345-▪', d: '386012345#' }, { n: 'EAN', t: '978▪161484100', d: '978#161484100' }] },
};
export const gueltig = (art, ziffern) => { const z = [...ziffern].map(c => (c === 'X' ? 10 : +c)); if (art === 'EAN') return z.length === 13 && z.reduce((s, v, i) => s + v * GEWICHTE[0](i), 0) % 10 === 0; return z.length === 10 && z.slice(0, 9).reduce((s, v, i) => s + v * (i + 1), 0) % 11 === z[9]; };
// alle Zeichen, die an die Stelle des Kleckses passen (genau eins, sonst wäre das Rätsel nicht eindeutig)
export const passende = ({ n, d }) => [...'0123456789X'].filter(c => (c !== 'X' || (n === 'ISBN' && d.endsWith('#'))) && gueltig(n, d.replace('#', c)));

// ---------------------------------------------------------------- Emils Prahlerei (Fundstück fund6): Summe der wahren Sätze je Wappen. Es zählen die Kapitel der Auswahl, auch geschenkte
export const PRAHL = [{ k: 'cod', art: 'tribar', name: 'Turm', bei: 'beim Turm', fuer: 'den Turm', summe: 5 }, { k: 'sym', art: 'eule', name: 'Eule', bei: 'bei der Eule', fuer: 'die Eule', summe: 6 }, { k: 'asy', art: 'mond', name: 'Mond', bei: 'beim Mond', fuer: 'den Mond', summe: 4 }];
export const prahlTeile = w => PRAHL.filter(p => w[p.k].length), reihe = l => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' und ' + l.at(-1));
export const prahlFrage = w => { const T = prahlTeile(w), eins = T.length === 1; return { text: `Welche Summe haben die wahren Sätze ${eins ? T[0].bei : 'bei ' + reihe(T.map(p => p.name))}?`, format: `${eins ? 'Stelle eine Ziffer' : 'Stelle je Wappen eine Ziffer'} ein und klick auf Prüfen.` }; };
export const prahlFehler = (w, e) => { const p = prahlTeile(w).find((x, i) => +e[i] !== x.summe); return p ? `Die Zahl für ${p.fuer} stimmt nicht. Genau zwei der vier Sätze sind wahr.` : null; };

// ---------------------------------------------------------------- Kahn: Was geschieht unterwegs?
// ladung = { truhe (steht im Kahn), schloss: null | Kennzahl des zugeschnappten Schlosses, brief, meins, schluessel: null | 'truhe' | 'boot', siegel, a3 }
export const MEIN = 207, BERTS = 582, EMILS = 614;
export const BERT_SAGT = {
  offen: 'Der Brief kam offen an. Den kennt jetzt jeder am Ufer. Noch einmal, bitte.', meinSchloss: `Hier hängt Schloss ${MEIN}. Das ist deins, den Schlüssel dafür hast nur du. Ich komme nicht hinein.`,
  siegel: 'Kein Siegel. Das könnte jeder geschrieben haben.', getauscht: `Deine Kennzahl ist ${MEIN}, hier liegt ${EMILS}. Damit verschließe ich nichts.`, worin: 'Gern. Aber worin soll ich dir antworten, ohne dass Emil mitliest?', gut: `Schloss ${MEIN}, das ist deins. Ich lege die Antwort hinein und drücke es zu.` };
export function kahnFahrt({ truhe = false, schloss = null, brief = null, meins = null, schluessel = null, siegel = false, a3 = false }) {
  if (!truhe && !brief && !meins && !schluessel) return { fehler: 'Der Kahn ist leer.' };
  if (schluessel && (schluessel === 'boot' || truhe)) return { fehler: 'Kolk hält den Kahn fest.', kolk: 'Dein Schlüssel? Der bleibt hier. Immer.' };
  if (!(brief === 'boot' || (brief === 'truhe' && truhe))) return { fehler: 'Ohne Brief weiß Bert nicht, was du von ihm willst.' };
  const zu = truhe && schloss !== null, da = o => o === 'boot' || (o === 'truhe' && truhe), sieht = o => o === 'boot' || (o === 'truhe' && truhe && !zu);
  const liest = sieht(brief), tauscht = sieht(meins), L = [{ wer: 'lore', tut: 'gleitet', nach: 'emil' }];
  if (truhe && !zu) L.push({ wer: 'truhe', tut: 'auf', truhe: 'truhe' });
  if (liest) L.push({ wer: 'emil', tut: 'liest', dauer: 1.6, satz: 'Kein Schloss davor? Dann lese ich eben mit.' });
  if (tauscht) L.push({ wer: 'emil', tut: 'tauscht', satz: `Ein offenes Schloss, ganz ohne Aufsicht. Nimm doch meins, die ${EMILS}.` });
  if (zu) L.push({ wer: 'emil', tut: 'zuckt', satz: liest || tauscht ? `Und die Truhe? Schloss ${schloss}. Da komme ich nicht hinein.` : `Schloss ${schloss}. Da komme ich nicht hinein.` });
  else if (!liest && !tauscht) L.push({ wer: 'emil', tut: 'wartet', dauer: 1, satz: 'Nichts dabei, was sich lohnt.' });
  if (truhe && !zu) L.push({ wer: 'truhe', tut: 'zu', truhe: 'truhe' });
  L.push({ wer: 'emil', tut: 'wartet', dauer: 0.2 }, { wer: 'lore', tut: 'gleitet', nach: 'bert' });
  const grund = liest ? 'offen' : schloss === MEIN ? 'meinSchloss' : a3 && !siegel ? 'siegel' : tauscht ? 'getauscht' : !da(meins) ? 'worin' : 'gut', ok = grund === 'gut';
  if (truhe && schloss !== MEIN) L.push({ wer: 'truhe', tut: 'bertOeffnet' });
  L.push({ wer: 'Bert', tut: 'pause', dauer: 1, satz: BERT_SAGT[grund] }); if (ok) L.push({ wer: 'truhe', tut: 'antwort' }); else if (truhe && schloss !== MEIN) L.push({ wer: 'truhe', tut: 'zu', truhe: 'truhe' });
  L.push({ wer: 'lore', tut: 'gleitet', nach: ok ? 'emilR' : 'start' }); if (ok) L.push({ wer: 'emil', tut: 'zuckt', satz: `Schloss ${MEIN}. Offen hatte ich es fast in der Hand.` }, { wer: 'emil', tut: 'wartet', dauer: 0.1 }, { wer: 'lore', tut: 'gleitet', nach: 'start' });
  return { ok, grund, liest, tauscht, liste: L };
}
export const KAHN_TIPP = { offen: 'Emil hat den Brief gelesen. Welches Schloss kann Bert öffnen und Emil nicht?', meinSchloss: 'Zugeschlossen war es gut, nur nicht für Bert.', siegel: 'Bert will sehen, dass der Brief von dir ist.', getauscht: 'Dein offenes Schloss ist nicht geheim. Es darf nur niemand austauschen.', worin: 'Bert braucht etwas, das er zudrücken kann und das nur du wieder aufbekommst.' };

// ---------------------------------------------------------------- Ketten der Schatzkiste. Welche Werkzeuge fachlich gehen, steht in chapters.js (TAFELN.passt).
export const KETTEN_GRUND = {
  caesar: { bund: 'Nur 25 Schlüssel. Die probiert man einfach alle durch.', zaehlbrett: 'Der häufigste Buchstabe verrät die Verschiebung. Durchprobieren ginge hier auch.' },
  subst: 'Ausprobieren dauert ewig. Aber das E bleibt der häufigste Buchstabe, egal wie sein Zeichen aussieht.', schild: 'Ein Namensschild kann jeder schreiben. Ohne Zertifikat hängt daran auch ein fremdes Schloss.', hash: 'Einen Hashwert rechnet jeder neu aus. Erst eine Signatur zeigt, von wem er stammt.',
  skytale: 'Der Schlüssel war nur der Stabumfang. Ein paar Stäbe genügen.', riegel: 'Das Schloss war gut. Der Schlüssel fuhr offen mit, also hat ihn jetzt noch jemand.', zeichen: { zeichentafel: 'Geheim war nur das Verfahren. Eine abgeschriebene Tafel, und alle Briefe sind offen.', zaehlbrett: 'Auch fremde Zeichen kann man zählen. Eine Tafel für alle Briefe hält das nicht aus.' }, zera: 'Ein Zertifikat ist nur so viel wert wie die Prüfung davor.' };
const NEIN = { bund: { subst: '25 Schlüssel gegen 4 · 10²⁶ Tafeln. Damit wirst du nicht fertig.', skytale: 'Hier wurde kein Buchstabe verschoben. Die Schlüssel drehen ins Leere.', zeichen: 'Verschoben ist hier nichts. Es sind ganz andere Zeichen.', riegel: 'Gegen ein starkes Riegelschloss helfen 25 Caesar-Schlüssel nicht.' },
  zaehlbrett: { skytale: 'Die Buchstaben sind alle noch da, nur woanders. Zählen verrät die Reihenfolge nicht.', schild: 'Hier gibt es keinen Geheimtext zu zählen. Frag, wem das Schloss gehört.', hash: 'Der Brief ist gar nicht verschlüsselt. Zu zählen gibt es nichts.' },
  schild: { zera: 'Ein Schild allein reicht nicht, Zera siegelt es ja. Wie kommt man an ihr Siegel?', riegel: 'Das Schloss war echt. Die Schwäche lag beim Schlüssel.' }, muehle: { schild: 'Einen Hashwert will hier niemand sehen. Man glaubt einfach dem Schild.', zera: 'Zeras Siegel lässt sich nicht nachmahlen. Aber sie glaubt jedem.' },
  staebe: { caesar: 'Hier steht jeder Buchstabe noch an seinem Platz. Stäbe ordnen nur um.', subst: 'Die Reihenfolge stimmt schon. Ersetzt wurden die Buchstaben.' }, wachs: { schild: 'Einen Schlüssel zum Abdrücken gibt es hier nicht. Es fuhr nur ein offenes Schloss.' }, zeichentafel: { subst: 'Das ist die Tafel eines anderen Schreibers. Hier gibt es rund 4 · 10²⁶ davon.' }, ausweis: { schild: 'Nach einem Ausweis hat hier niemand gefragt. Es ging viel einfacher.' },
  brecheisen: Object.fromEntries(Object.keys(KETTEN_GRUND).map(t => [t, 'Mit Gewalt gibt die Kette nicht nach. Such die Schwäche, die auf der Tafel steht.'])) };
export const KETTEN_NEIN = 'Das Werkzeug fasst nicht. Frag bei der Tafel: Was war hier eigentlich geheim?';
export function kettenPruefe(tafel, werkzeug) { const ok = tafel.passt.includes(werkzeug), g = KETTEN_GRUND[tafel.id]; return { ok, satz: ok ? (typeof g === 'string' ? g : g[werkzeug]) : NEIN[werkzeug]?.[tafel.id] || KETTEN_NEIN }; }
export const FAZIT = 'Gehalten hätten: ein starkes, offen bekanntes Verfahren, ein langer zufälliger Schlüssel und ein geprüfter Weg, ihn auszutauschen.';

// ---------------------------------------------------------------- Mondportal ohne Siegelmodul: drei Kassetten, geöffnet wird mit dem eigenen privaten Schlüssel
export const KASSETTEN = [{ zahl: BERTS, nein: 'Dein Schlüssel dreht sich nicht. Schloss 582 öffnet nur, wer den Schlüssel 582 besitzt, und das ist Bert.' }, { zahl: EMILS, nein: 'Dein Schlüssel dreht sich nicht. Die Kennzahlen von Schloss und Schlüssel müssen gleich sein.' }, { zahl: MEIN, inhalt: '2409' }];
export const kassette = (i, schluessel = MEIN) => (KASSETTEN[i].zahl === schluessel ? { ok: true, inhalt: KASSETTEN[i].inhalt } : { ok: false, msg: KASSETTEN[i].nein });

// Kolks letzter Satz. Im Vorspann behauptet er, nie einen Brief gelesen zu haben.
export const LETZTER = w => 'Ich gebe es zu: Ich habe jeden Brief gelesen, den ich je getragen habe. ' + (w.asy.length || w.sym.length ? 'Nur deine nicht. Die waren gut verschlossen.' : w.cod.includes(5) ? 'Die Tippfehler sind mir nie aufgefallen. Dir schon.' : 'Verstanden hat sie erst jemand wie du.');
