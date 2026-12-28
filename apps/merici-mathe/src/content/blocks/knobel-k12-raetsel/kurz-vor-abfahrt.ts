// knobel-sigma-rueckwaerts: Kurz vor Abfahrt. Straßennetz mit normalverteilten Fahrzeiten. Der im Mittel schnellste Weg ist zu unsicher; in Stufe 2 ist man
// schon zu spät dran, dann hilft gerade die breite Glocke. Unsicherheiten addieren sich über ihre Quadrate.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { alleWege, dauerVon, ortName, prozentText, rechtzeitig, type Strecke, strecke, type WegenetzBrett, zielOrt } from "@schule/luecken/src/content/knobel/art-wegenetz";
import type { Level, Rng } from "../../types";
import { coin, type Draft, pick, raetselBlock } from "../util-knobel5";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { eintraege } from "../knobel-k9-raetsel/fassungen";

// Zeit bis zur Abfahrt (zwei Ziffern), dann je Strecke Mittelwert (zur Basis 16) und Standardabweichung; Strecken nach ihren Enden geordnet: AB, AE, BC, BF …
// Jedes Netz darf um 180° gedreht werden (der Weg läuft dann rückwärts), das quadratische auch an der Diagonale gespiegelt.
const LISTEN = [
  eintraege(`42d09060904091a4c4845182b041b0725051 5594a0b293d051c091d08193a4d1a5d0b180 42b042414140737294b162c1506083d38180 46a2c0414170c542d17370a063c3b55050a1
  4042b1a5d5c570a1714050d062425090d261 4892908450d484c060a0c472814273b1a1a1 51d2408040606071c0b0738184d594d0c172 495280d4a0d54250a1805062c5d18342d0a1
  51c571b27142914260c5a4739360845081d0 4442d193c570d3d252d15250736173517063 47b181d4708141907373a560504070739091 5061c582b1c4b583426350c0d0d2b2707272
  42424040d0c150a540d34172c4b1a294d4d0 52a5d1b052a060404071d0b0728391938373 415260845184835292d2d07281626092c042 49d18481c1c56240a1426190914261b541a5
  48a0b4827060d1a083525162c2d280638293 517091b4c1a550b5a1b18040c59080d2a1d1 436152c0d14191c4c4d05051d08351739140 55b5d2d5d5409180c272c1b341417151d290
  58d0d28393a0617073c170b5d4d0a57272b1 5371927370b2a560a0c2d2845083b541a0b0 4271d0604262a1b19281a5a362716070a062 54a184d15091426084c4a2738092c2c493c5
  405171b0d060917283419041526160938450 51d0d4c0a1a1d14193a54262b54040b3c0c0 6092d182c0b2a2a1d1736281c2c0c5d2b0d1 46c241a38150b2c083a3a5c14252a1a15182
  45b0b5706162b261425283b0505071c37162 48508161d3a0a5907281c2614081c561a290`),
  eintraege(`29d542b2b29283c3d3b16392c472a1a04040 32c27392a1d65090b5c59472c242d0c67380 295273c282828242b0c6d5a182a482525284 36c394b1b2a16372d284b0b371d46142d593
  30b561b542927180b39162a591d2b5705283 308152b252c2d3a3d56160c6c6c3d6d05260 346152c1d6a2c2a3d1d161a2c1a5d2b05051 3042915294b0a142c142c363c2c2d473c671
  336152b3d1b1a450c66252a4d69263d2c194 33a1c461c64261a07373c39491b18242c242 29429493c0c47373a2a5a5d0b54052b394b0 33635240a5c0b5d551d1a084d352a551c2c1
  31a1d16351a5527284a3d4a04270d652a280 319152828284b06281c6b2a142d4a46363a4 26c24242d394a593b08452d1d1519142b562 35637151d1a0c173b542629481c6d292c6b5
  327094d5b05052c26371a5d261d19452c262 33a2d6b251c4d4b4d071c650639073c5c160 34b5b294d0c1c6b492a2a3d451d2629151b5 31d2c3a59284b2d6b5636342d19484c64160
  2782c05241c69042848491d271c052728152 354084a3a5b1a184b5c6b0b3d3c2c161c652 2852a49351b5a290a4b581d6b1a063616363 2670c041d2c3c6c452715280c25272824142
  37a092d66050a36283b2c38051849284c6b1 38d1624261736291b5d68493d3b2b1b0c191 31a55252a1a5a592d2a15084b16194a26072 2680b44284d252a4a1836363616371417284
  4173a4a2d4c58163c1b0d452d1a1c4d1d2b1 299352409183d290415261b550d2d2b45294`),
  eintraege(`615251c2b2626273d573c5e2c2d6c6c271d15242b594d191e0 74b5c1b4a3a09292b093b1c3e2e094a1b3b191e4c194d6b5b2 5842a1e1d5a1e1e291636394c1c292c6d252c0b59384736251
  63c69052b452e5d0b1a2d3829283d17363d67342926384b1a0 66a1e1b1a5a1d584a0a2949473b252b4b2d1836352a5428472 61d242a4619263a5a4b341b082d6d2a2408392c072a1e1b293
  4752e6636390525284b1634272519284c66142a5a14293e273 6891c1d0c3d1c28491a494a242a284b1e2e4b2b1b0e4c4a471 49b0a1525293e5a2527342636084d162e282b584e541737383
  65c1a363e294c69273a2a2737291d640c2e1c2a5d06383b362 59b59042e0c2505042a1c1a463a5c5b192a1e673d490527392 52e252c69273a5e2908491b361d171c1d6b4c54042c0425242
  5163c163a073826360529184a042738442b5429041814152d1 565273a573d063d252e1c3a1937391b4e24242a59282e2c0a2 60d5d27342a273e2609163915273e5a2e5e1a2c1e152c352a1
  59e1b5a1c563d173b4a1a572e14242738373d1529471a47383 506373a172838163e64273a5904242909342c5946361816384 64d1528484d16393c6739142d2c0c0a173c3b1e3d541e242d6
  6073a5d291d1e1c1b2514084d5a15263c173639483b052b5c2 53814273b183636390e463e183918481a36352949063e14273 5673529094a542a5e0a141e0e5e163e4e273817242529473d5
  668451c15290d0c1b0c1b3c083a5736373c1d373b5e384e273 6683b1e2b4a4b39491c27391c1845271a163e5d5a2e48072c0 6292c6b1d290d0a280e272847342c0e584c083a4e373b48342
  76e0b5b363b2b584b0b5d2e1b2d1b19272d5c0b2a0a381e1d1`),
];

function erzeuge(level: Level, rng: Rng): Draft {
  const eintrag = pick(rng, LISTEN[level - 1]), zeit = Number(eintrag.slice(0, 2)), breite = 4, hoehe = level === 3 ? 4 : 3, n = breite * hoehe, enden = Array.from({ length: n }, (_, k) => [...(k % breite < breite - 1 ? [[k, k + 1]] : []), ...(k + breite < n ? [[k, k + breite]] : [])]).flat();
  const dreh = coin(rng), spiegel = level === 3 && coin(rng), neu = (k: number) => { const q = spiegel ? (k % breite) * breite + Math.floor(k / breite) : k; return dreh ? n - 1 - q : q; };
  const strecken = enden.map(([a, b], i): Strecke => { const [x, y] = [neu(a), neu(b)].sort((p, q) => p - q); return [x, y, parseInt(eintrag[2 + 2 * i], 16), Number(eintrag[3 + 2 * i])]; }).sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  const brett: WegenetzBrett = { art: "wegenetz", breite, hoehe, strecken, zeit, ...(level === 2 ? { erwischt: true as const } : {}) }, ziel = ortName(zielOrt(brett)), wege = alleWege(brett).map((weg) => ({ weg, ...dauerVon(brett, weg) }));
  const passt = (w: { mittel: number; varianz: number }) => (level === 2 ? rechtzeitig(zeit, w.mittel, w.varianz) >= 0.15 : zeit >= w.mittel && 4 * w.varianz <= (zeit - w.mittel) ** 2), guete = (w: { mittel: number; varianz: number }) => (zeit - w.mittel) / Math.sqrt(w.varianz || 1e-6);
  const gut = wege.filter(passt).sort((a, b) => guete(b) - guete(a)), { weg, mittel, varianz } = gut[0], schnell = wege.reduce((a, b) => (b.mittel < a.mittel ? b : a)), sigma = Math.sqrt(varianz), je = weg.slice(1).map((k, i) => strecke(brett, weg[i], k)!);
  // Tipp 3: eine Strecke der Lösung, die möglichst wenige andere Wege benutzen
  const hat = (w: number[], [a, b]: Strecke) => w.some((k, i) => i > 0 && ((k === a && w[i - 1] === b) || (k === b && w[i - 1] === a)));
  const selten = (w: number[]) => { const s = w.slice(1).map((k, i) => strecke(brett, w[i], k)!).slice(1, -1).map((x) => ({ x, z: wege.filter((q) => hat(q.weg, x)).length })).sort((p, q) => p.z - q.z)[0].x; return `die Strecke zwischen ${ortName(s[0])} und ${ortName(s[1])}.`; };
  const drei = tippDrei(gut.map((g) => g.weg), weg, (w) => ({ art: "wegenetz", weg: w }), (w) => `${gut.length > 1 ? "Jeder passende Weg" : "Der passende Weg"} benutzt ${selten(w)}`, (w) => `Einer der passenden Wege benutzt ${selten(w)}`);
  const s1 = Math.round(10 * sigma) / 10, komma = (x: number) => x.toFixed(1).replace(/\.0$/, "").replace(".", "{,}"), p = rechtzeitig(zeit, mittel, varianz), schnellP = rechtzeitig(zeit, schnell.mittel, schnell.varianz);
  return knobelAufgabe({
    frage: level === 2 ? `In ${zeit} Minuten fährt dein Zug, jeder Weg von A nach ${ziel} dauert im Mittel länger. Finde einen, auf dem du ihn trotzdem mit mindestens 15\u00a0% Wahrscheinlichkeit erwischst.`
      : `In ${zeit} Minuten fährt dein Zug. Finde einen Weg von A zum Bahnhof ${ziel}, auf dem du ihn mit höchstens 2,3\u00a0% Wahrscheinlichkeit verpasst.`,
    regelzeile: "8 ± 3: Mittelwert 8, Standardabweichung 3 Minuten. Alles ist normalverteilt und unabhängig.",
    brett, regeln: [level === 2 ? { r: "wegenetz.doch", prozent: 15 } : { r: "wegenetz.puenktlich" }], loesung: { art: "wegenetz", weg }, formeln: true, ablauf: { dauer: 4 },
    tipps: [
      ["Der im Mittel schnellste Weg ist nicht automatisch der sicherste. Was brauchst du außer der mittleren Dauer noch?", "Der im Mittel schnellste Weg hilft dir hier nicht. Was muss passieren, damit du es noch schaffst?", "Rechne nicht für jede Strecke einen eigenen Puffer. Verspätungen treffen selten alle zugleich ein."][level - 1],
      ["Zwischen Mittelwert und Abfahrt müssen zwei Standardabweichungen passen. Mehrere fasst du über ihre Quadrate zusammen.", "15\u00a0% heißt: Der Mittelwert liegt höchstens etwa eine Standardabweichung über der Zeit. Eine breite Glocke ist hier gut.", "Standardabweichungen addierst du über ihre Quadrate. Viele kleine fallen kaum ins Gewicht, eine große bestimmt fast alles."][level - 1],
      drei.tipp,
    ], ...drei.mehr,
    weg: [
      { titel: "Mittlere Dauer", text: `Mittelwerte addieren sich. Auf dem Weg ${weg.map(ortName).join(" ")} sind es:`, rechnung: [`$${je.map((x) => x[2]).join(" + ")} = ${mittel}$`] },
      { titel: "Unsicherheit", text: "Quadrate der Standardabweichungen addieren sich:", rechnung: [`$\\sqrt{${je.map((x) => `${x[3]}^2`).join(" + ")}} ${Math.abs(s1 * s1 - varianz) < 1e-9 ? "=" : "\\approx"} ${komma(s1)}$`] },
      level === 2 ? { titel: "Vergleich", text: `Eine Standardabweichung unter dem Mittelwert liegt schon nicht mehr über ${zeit} Minuten. Den Zug erwischst du mit ${prozentText(p)}:`, rechnung: [`$${mittel} - ${komma(s1)} = ${komma(mittel - s1)}$`] }
        : { titel: "Vergleich", text: `Zwei Standardabweichungen über dem Mittelwert liegen noch nicht über ${zeit} Minuten. Zu spät kommst du nur mit ${prozentText(1 - p)}:`, rechnung: [`$${mittel} + 2 \\cdot ${komma(s1)} = ${komma(mittel + 2 * s1)}$`] },
    ],
    ueberraschung: level === 2 ? `Bist du spät dran, hilft Unsicherheit: Der schnellste Weg braucht im Mittel nur ${schnell.mittel} Minuten, erwischt den Zug aber nur mit ${prozentText(schnellP)}.`
      : level === 1 ? `Der im Mittel schnellste Weg braucht nur ${schnell.mittel} Minuten, verpasst den Zug aber mit ${prozentText(1 - schnellP)}.`
      : `Hätte jede Strecke ihren eigenen Puffer von zwei Standardabweichungen, bräuchte der Weg ${weg.map(ortName).join(" ")} ${mittel + 2 * je.reduce((a, x) => a + x[3], 0)} Minuten. Zusammen reichen ${zeit}.`,
  });
}
export const kurzVorAbfahrt = raetselBlock("knobel-sigma-rueckwaerts", erzeuge);
