// knobel-bin-verdaechtig: Gegen den Wind. Eine Grille springt über Steine, der Wind trägt sie nach rechts oder links. Bei Gegenwind schaden viele kleine
// Versuche, bei Rückenwind helfen sie; weil der Wind an jedem Stein anders weht, beißen sich beide Gedanken.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { aussicht, steine, weitenAn, type WindsprungBrett } from "@schule/luecken/src/content/knobel/art-windsprung";
import { alsZahl, bruchLesen, bruchText, bruch, EINS, minus, vergleiche } from "@schule/luecken/src/content/knobel/bruch";
import { knapp } from "@schule/luecken/src/content/knobel/knapp";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { eintraege } from "../knobel-k9-raetsel/fassungen";

// Platz des Ufers, Startstein, Wind je Stein (r öfter nach rechts, l öfter nach links, - Wasser), Windstärke, Ziel in Prozent, in Stufe 3 Sprünge in Zehnteln.
// Überall Weite 1 und überall so weit wie möglich scheitern immer, ab Stufe 2 auch „Gegenwind weit, Rückenwind kurz“.
const LISTEN = [
  eintraege(`72lrlllr035 72lrlrrl265 72lrlrrr268 72lrrlll134 72lrrlrl048 72rlllrl124 72rlrlll130 72rlrllr036 72rlrrll037 72rrlllr132 72rrllrl241 73lllrrr040
  73lrllll136 73lrllll227 73lrlllr141 73lrllrr043 73lrlrll263 73lrlrrl060 73lrlrrl153 73rlllrl035 73rlllrr139 73rlrlrr279 73rlrrll154 73rrllll036
  73rrllll235 73rrrlrl163 74llllrr238 74lllrrr166 74lllrrr278 74llrlrl276 74llrlrr278 74lrllll148 74lrlllr052 74lrlllr251 74lrllrl255 74lrllrr056
  74lrlrrl078 74lrlrrr083 74lrlrrr174 74lrrlll057 74lrrlll259 74lrrllr160 74lrrllr272 74lrrlrl166 74rllllr231 74rlrlll157 74rlrrll282 74rrllrl156
  74rrlrlr172 74rrrlll065 75lllrll073 75lllrlr174 75lllrrl177 75lllrrl286 75lllrrr182 75lrllrr177 75rlllrr282 75rllrll076 75rllrlr079 75rrlllr167
  75rrlrlr292 75rrrlrl091 82lrlrlrr141 82rlllrll122 82rlrrlll033 82rrlllrr033 82rrllrll132 82rrlrlrr141 82rrlrrll050 83lllrrll037 83lrllllr029
  83lrllllr225 83lrlrrll149 83rllrrlr139 83rlrlrll060 83rrrlrll157 84llrlllr052 84lrlrlrl290 84lrlrrrr172 84lrrlllr150 84rlllrll046 84rlllrrr242
  84rllrlrr162 84rlrllrr271 84rlrlrlr282 84rlrlrrr283 85lllrrlr172 85llrllll157 85llrlrrl081 85lrlrrll083 85rlrllrr276 85rrllllr051 85rrlllrl061
  85rrllrrl285 85rrrlllr068 86lrlrrrl187 86lrrllrr182 86rlllrlr283 86rrlllrr180 86rrrllll070`),
  eintraege(`82llllrrl118 82lllrrrr125 82llrllrr126 82lrlllrl130 82lrlllrr237 82lrlrrll050 82lrlrrrl141 82lrlrrrr268 82lrrlllr242 82lrrrlrl267 82rrrlrlr063
  83lllrllr138 83lllrllr232 83llrlrrr062 83llrrlrr271 83lrlllll025 83lrllllr029 83lrlllrl138 83lrllrlr244 83lrlrrrl062 83lrrrlrl158 83lrrrlrl284
  83rllrlrr139 83rlrllll141 83rlrlrlr278 83rrlllrl138 83rrrllll051 83rrrrlrl293 84llrllll246 84llrllrl062 84lrrrlrl080 84rlllrll046 84rllrlrr069
  84rlrllll246 84rlrlrrr165 84rrrllll055 84rrrrlll076 85llrllrl070 85llrllrr166 85llrrlrr285 85lrllrll078 85lrllrll172 85lrlrlrl084 85lrlrlrr084
  85lrrrlrl291 85rlllrrr170 85rlrllrr276 85rlrlrlr086 85rlrrlll166 85rrlllrr259 85rrllrll078 85rrrlllr068 86lllrrlr287 86llrllll168 86llrllrl087
  86llrlrll176 86llrlrrl184 86lrllllr168 86lrllrrl183 86lrlrrrr191 86rlrrllr080 86rrllrll081 92lrllrlrr130 92lrllrrlr034 92rlrlllll123 92rlrrllrl033
  92rlrll-ll019 92rrrlr-lr059 93lrllllrr129 93rlllrrlr133 93rrrllllr257 93lllrl-rr035 93rlrlr-lr147 94lrrrlrlr289 94rrllrlll149 94rrlrllrl160
  95llrlrrrr176 95lrlrlrrl171 95lrlrlrrl290 95lrlrrrrr181 95rlllrrrr074 95rlrlllrr157 95rrllrlll282 95rrlrllrl284 95rrrlrllr173 95ll-rllrr275 95lr-lllrl148 95rl-rrlrl076 95lrlrl-rl158 96lrlllrrr081 96rlllrlll279 96rrrlllrr073 96rrrrrlll088 96lr-lrrll281 97lrrlllrr183 97rlrlllll065 97ll-llrll260
  97ll-rllll071 97lrlrl-ll065 97rllrl-rl083`),
  eintraege(`82lrllrrl23755 82lrrlrll22635 82lrrrrrr05445 82rlllrll20945 82rlllrlr01440 82rlrllll21135 82rlrlllr21345 82rlrrlrl22045 82rlrrrll12845 82rrllrrl22735
  83lllrrrr13945 83llrllll13930 83llrlrrr27030 83lrlllrl02750 83lrlrrrl26040 83rlllrrr22545 83rlrlrlr14945 83rlrrrrl15560 83rlrrrrr27330 83rrlllrl22125
  83rrlllrr13545 83rrllrrl02720 83rrlrlrl26035 83rrrlllr23835 83rrrrllr05925 83rrrrrlr05925 84llrllrr14935 84lrllrll14735 84lrrrrll07640 84lrrrrlr16955
  84rlllrll23435 84rlrrrlr27735 84rrllrrl23735 84rrrlrlr16245 84rrrrrrl08245 85llllrrr16735 85llrllrl27535 85llrllrr15425 85llrrlrl07435 85llrrlrr16930
  85llrrlrr28040 85llrrrlr28830 85rllllrl23945 85rlrlrll27925 85rlrlrrl17125 85rlrrrlr17335 85rrlrrrl29120 85rrlrrrr08850 85rrrllll05855 85rrrlllr05440
  85rrrlllr16045 85rrrrlll07055 85rrrrrll08730 86llrllll16735 86llrlrlr28340 86lrrrrll28930 86rllrrrr18745 86rlrrrlr18355 86rrllrrr17925 86rrrlllr17250
  86rrrlllr17255 86rrrlrlr18445 92rrrllllr23955 92rrrrlrrl05145 92rrrlr-rr04650 93lrlrlrrl05045 93lrrlrrrr14945 93rlllrlrl02940 93rlllrlrl13240
  93rlrrrrlr27860 93rrrlrrlr28050 94lrrlllrl13520 94rlllrlrl04350 94rrrrrllr28435 94ll-rlrlr15425 94lrrll-rr13950 94rrrlr-rl03225 95llrllllr14425
  95llrlrrrr17350 95lrlllrll14930 95lrlrrlll07150 95rrrrrrrl07825 95lrlrr-rl17050 95lrrrr-lr28635 95rrrrl-rl28255 96lllrlrrr28320 96lllrrrlr07825
  96llrrlrrr18045 96lrlrrrrr09250 96rrlrrlrl08240 96rrlrrrrl09250 96rrrlrrll17925 96rrrrllll06755 96rl-lrrlr07550 97lrrrrrrl19030 97rr-lrrlr28635 97rr-rrrlr08740 97rrrrl-lr17230 97rrrrr-ll18235 97rrrrr-lr29230`),
];
const WIND = [["1/3", "2/3"], ["2/5", "3/5"], ["1/4", "3/4"]];

/** Chance und Dauer eines Plans, in Kommazahlen (nur zum Suchen; geprüft wird genau) */
function grob(p: number[], laenge: number, start: number, w: Map<number, number>): [number, number] {
  const da = [...w.keys()], n = da.length, m = da.map((i, k) => { const z = Array.from({ length: n + 2 }, (_, j) => (j === k || j === n + 1 ? 1 : 0)); for (const [ziel, g] of [[i + w.get(i)!, p[i]], [i - w.get(i)!, 1 - p[i]]]) { if (ziel === laenge) z[n] += g; else if (ziel > 0) z[da.indexOf(ziel)] -= g; } return z; });
  for (let c = 0; c < n; c++) for (let r = 0; r < n; r++) if (r !== c && m[r][c]) { const f = m[r][c] / m[c][c]; for (let j = c; j < n + 2; j++) m[r][j] -= f * m[c][j]; }
  const k = da.indexOf(start);
  return [m[k][n] / m[k][k], m[k][n + 1] / m[k][k]];
}
/** alle Pläne für die erreichten Steine */
function plaene(b: WindsprungBrett): Map<number, number>[] {
  const out: Map<number, number>[] = [], geh = (w: Map<number, number>, offen: number[]): void => { const o = offen.filter((i) => i > 0 && i < b.laenge && !w.has(i)); if (!o.length) { out.push(w); return; } for (const d of weitenAn(b, o[0])) geh(new Map([...w, [o[0], d]]), [...o.slice(1), o[0] - d, o[0] + d]); };
  geh(new Map(), [b.start]);
  return out;
}

function erzeuge(level: Level, rng: Rng): Draft {
  const eintrag = pick(rng, LISTEN[level - 1]), laenge = Number(eintrag[0]), start = Number(eintrag[1]), muster = [...eintrag.slice(2, laenge + 1)], wind = WIND[Number(eintrag[laenge + 1])], ziel = Number(eintrag.slice(laenge + 2, laenge + 4)), hoechstens = level === 3 ? Number(eintrag.slice(laenge + 4)) / 10 : null;
  const fehlend = muster.flatMap((z, i) => (z === "-" ? [i + 1] : [])), rechts = ["", ...muster.map((z) => (z === "-" ? "" : wind[z === "r" ? 1 : 0])), ""], brett: WindsprungBrett = { art: "windsprung", laenge, start, rechts, ...(fehlend.length ? { fehlend } : {}), ...(level === 3 ? { dauer: true as const } : {}) };
  const p = rechts.map((q) => (q ? alsZahl(bruchLesen(q)!) : 0)), alle = plaene(brett).map((w) => ({ w, z: grob(p, laenge, start, w) })), gut = alle.filter(({ z }) => 100 * z[0] >= ziel - 1e-9 && (hoechstens === null || z[1] <= hoechstens + 1e-9)).sort((a, b) => b.z[0] - a.z[0]);
  const eigen = gut[0].w, stand = (w: Map<number, number>) => ({ art: "windsprung" as const, weiten: rechts.map((q, i) => (q ? w.get(i) ?? weitenAn(brett, i)[0] : 0)) }), loesung = stand(eigen), { chance, dauer } = aussicht(brett, loesung.weiten);
  // Tipp 3: ein Stein, an dem die Lösung von „Gegenwind weit, Rückenwind kurz“ abweicht
  const auffaellig = (w: Map<number, number>): number => { const o = [...w.keys()].sort((a, b) => a - b).filter((i) => weitenAn(brett, i).length > 1); return o.find((i) => { const m = weitenAn(brett, i); return w.get(i) !== (p[i] < 0.5 ? m.at(-1) : m[0]); }) ?? o[0]; };
  const sprung = (w: Map<number, number>) => { const i = auffaellig(w), d = w.get(i)!; return `springt die Grille auf Stein ${i} genau ${d} ${d === 1 ? "Stein" : "Steine"} weit.`; };
  const drei = tippDrei(gut.map((g) => g.w), eigen, stand, (w) => `${gut.length > 1 ? "Bei jeder Lösung" : "Bei der Lösung"} ${sprung(w)}`, (w) => `Bei einer Lösung ${sprung(w)}`);
  const prozent = (x: number) => `${knapp(100 * x, NaN, 1)} %`, wert = (i: number) => (i === 0 ? 0 : i === laenge ? 1 : alsZahl(chance.get(i)!)), i3 = auffaellig(eigen), kennt = (i: number) => i === 0 || i === laenge || chance.has(i);
  const zeile = (d: number) => { const q = bruchLesen(rechts[i3])!, summe = alsZahl(q) * wert(i3 + d) + (1 - alsZahl(q)) * wert(i3 - d), genau = [wert(i3 + d), wert(i3 - d), summe].every((x) => Math.abs(x * 1000 - Math.round(x * 1000)) < 1e-7); return `${bruchText(q)} · ${prozent(wert(i3 + d))} + ${bruchText(minus(EINS, q))} · ${prozent(wert(i3 - d))} ${genau ? "=" : "≈"} ${prozent(summe)}`; };
  const d0 = eigen.get(i3)!, sonst = weitenAn(brett, i3).find((d) => d !== d0 && kennt(i3 + d) && kennt(i3 - d)), geduld = alle.reduce((a, b) => (b.z[0] - a.z[0] > 1e-9 || (b.z[0] > a.z[0] - 1e-9 && b.z[1] < a.z[1]) ? b : a)), ruhig = bruch(start, laenge);
  return knobelAufgabe({
    frage: `Die Grille auf Stein ${start} will ans Ufer${hoechstens === null ? ", links lauert der Frosch" : ""}. Stelle ${hoechstens === null ? `je Stein die Sprungweite ein, sodass sie mit mindestens ${ziel}\u00a0% ans Ufer kommt.` : `die Weiten so ein, dass sie mit mindestens ${ziel}\u00a0% ankommt und im Mittel höchstens ${knapp(hoechstens)} Sprünge braucht.`}`,
    regelzeile: "Am Stein steht die Chance für einen Sprung nach rechts, sonst geht er gleich weit nach links.",
    brett, regeln: [{ r: "windsprung.chance", ziel }, ...(hoechstens === null ? [] : [{ r: "windsprung.dauer", hoechstens }])], loesung, formeln: true, ablauf: { dauer: 4 },
    tipps: [
      level === 3 ? "Weite Sprünge sparen Zeit, kosten aber manchmal Chance. An welchen Steinen kosten sie am wenigsten?" : "Sieh dir die Steine einzeln an: Wo hilft der Wind, wo schadet er? Muss die Weite überall gleich sein?",
      "Bei Gegenwind helfen wenige weite Sprünge, bei Rückenwind viele kurze. Vergleiche je Stein die Chancen der Landesteine.",
      drei.tipp,
    ], ...drei.mehr,
    weg: [
      { titel: "Chance je Stein", text: "Die Chance auf einem Stein ist das Mittel aus den Chancen der beiden Landeplätze, gewichtet mit dem Wind. Der Frosch zählt 0, das Ufer 1." },
      { titel: "Stein für Stein verbessern", text: `Auf Stein ${i3} mit Weite ${d0}${sonst === undefined ? "" : `, darunter zum Vergleich mit Weite ${sonst}`}:`, rechnung: [zeile(d0), ...(sonst === undefined ? [] : [zeile(sonst)])] },
      { titel: "Ein Plan", text: `Von Stein ${start} aus kommt die Grille damit zu ${prozent(wert(start))} ans Ufer${hoechstens === null ? "" : `, im Mittel nach ${knapp(alsZahl(dauer.get(start)!), NaN, 1)} Sprüngen`}:`, rechnung: steine(brett).filter((i) => chance.has(i)).map((i) => `Stein ${i}: Weite ${eigen.get(i)}, Chance ${prozent(wert(i))}`) },
    ],
    ueberraschung: hoechstens === null ? `Bei Windstille, also mit 1/2 nach jeder Seite, wäre jeder Plan gleich gut: genau ${vergleiche(ruhig, [1, 2]) === 0 ? "die Hälfte" : bruchText(ruhig)}.` : `Mit Geduld geht es bis ${prozent(geduld.z[0])}, dann dauert es im Mittel ${knapp(geduld.z[1], NaN, 1)} Sprünge.`,
  });
}
export const gegenDenWind = raetselBlock("knobel-bin-verdaechtig", erzeuge);
