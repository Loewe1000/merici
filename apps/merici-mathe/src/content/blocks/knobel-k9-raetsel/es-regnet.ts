// knobel-parabel-torbogen: Es regnet. Alle Kisten sollen trocken unter den Brückenbogen, keine obere Ecke darf herausragen.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { type BogenBrett, type BogenStand, halbeBreite, kisteText, type Platz } from "@schule/luecken/src/content/knobel/art-bogen";
import type { Level, Rng } from "../../types";
import { merke, reihenfolgen } from "../knobel-k5-raetsel/suche";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { ziffern } from "../knobel-k7-raetsel/gitterpunkte";
import { type Draft, fmt, pick, raetselBlock, shuffle } from "../util-knobel5";

/** Doppelte Bogenhöhe, Teiler, dann je Kiste Breite und Höhe in halben Metern. Stufe 3: danach die Stapelungen, je Kiste linke Kante + 8 m und Unterkante. */
const RAETSEL: Record<Level, string> = {
  1: `
    i44d4g5467, o34a4k595j, o3435k676f, o44k4m6d75, o4465m777g, i44g555e65, o44j666m78, o3464i5m77, o4474n5g6g, o34f4j4m56, g44b4e5358, o3474d4i6k, o44m56787h, o4485h6l78,
    o4465f5l7d, i4454c557e, o44m5d5j68, f444474b5d, o4565h767j, o44k4m5g68, o44j4m5b7b, o4465d6g6m, o343536i7f, o44b4l5c6j, o4485m6b6h, o44n565g7d, i4474a4d5g, o44l55787g,
    o44b4j6m77, i4464e4g5a, o44g4k5m76, o4474m5c7h, o44b4j6l78, i44a4e555g, i445464d7e, o45d5j5m66, o44m575g5j, i445474d7e, o44d4k5d5m, g4434e575b, o34j53637i, g443454a7c,
    o44b566j7h, o4486h6k76, o4455d5m7g, o4485h767k, o44h4l585i, o4565h687k, o44b4m5c6j, o4455l6b7f, o3464a5i6j, i44a4g555e, o4475g687j, o44b4j5b7k, o34i575k73, o3464d4k6i,
    i4474a4e5g, g4444c5d63, o34c4i5l63, o343576f6j`,
  2: `
    w4474j4k4r577s, u4474i4n4q4s68, w4474j4s535j7r, w443475g5j5s6r, w4434g4o4s4u5j, o543494e4j5h5n, w4434f4p4u5f5q, u4454c4l4p5h5r, w4474i4t5a5o5r, w44a4j4l535r6s,
    w4494l4s535u6j, s4434e4n4r636k, g8434c4e4f5965, w44a4g4l4p4s4u, k6434a4h555d5j, w4434n4u5s676f, w44l4n4t5a5s63, s4434f4h4n537m, w4434s5l5t636g, g8454c4e4f555a,
    u445484s5h5j5p, o5444l535e5f5m, o54f4h4m535l64, o544474d4f5l6j, w4494l4u535s6i, w4434r5g5o5t67, o5444h4m5e5l64, u4444h4n4r5c5p, w4434f4n5u6p73, w4434u5g5n5q73,
    g8434c4f585e63, k6434b4d4h636i, s443454h4n4q7f, w4434p4u5g5r77, k64d4h4i53555e, w44l4n4u5a5s63, w44a4j4l4q537r, w4434n5a5f5r5u, w44l4t53565r6j, w4474a4j4r5k6u,
    w44j4r53565l6u, w4434l4r576g6s, w4434a4l4r5g7r, w443474j4r6u7g, w44a4j4u535l6r, k6444d4e4h5i63, g843474c4e595f, w4434g535j5s7o, g8434a4e53586e, w4434n4t4u737f,
    o5494f4l4n545h, w4434l4q575f7s, w4474l4s5j636r, k643454d4h5b6h, w44s535j5l5u63, s4464h4k4q5o63, w4434g535j5p7s, u445484h4j5p6q, u4484j4q555j5s, w443474j4s6f7r`,
  3: `
    o347485b75848a 60i9dai4i0a0 60efi4bai0a0 m0ef94ea60e0 m0a9ea7460e0,
    o44647585a6b9b 409am080dbd0 40n0hbcbh080 o050abfb90f0 o0ja50j0dba0 7076hbcbb0h0 7770hbcbb0h0 l0l6abfbf060 l7l0abfbf060, g44345484c5465 60c9k0g0b5a0 m0g980c0g5g0,
    o4464a56696b9b 40a9n080ebe0 o0i940i0cb90, o347595a74757b 60h9cbh0h4a0 60h9cbh5h0a0 egj470j0c0c5 egj470j0cbc0 eg84k060d0d5 eg84k060dbd0 m0a9fb8084f0 m0a9fb8580f0,
    o34b4c5a5c6484 94i4d0da70i0 94i4dcd070i0 j4a4e0eaj060 j4a4ece0j060, o4586a7378838c 50i6i3bci0a0 63dc40j3j0b0 63j340ccj0b0 l373l0dc50d0 l3dcl06350d0 m08673ec60e0,
    o35659646c7479 74j460d9j0c0 k484k0d960d0, o3435a5c737697 50b9g79093g0 50h7c9a0a3h0 50b9g79690g0 50h7c9a6a0h0 m0a7f9f0f360 m0a7f9f6f060 n0g9b7g0g370 n0g9b7g6g070,
    o3494b4c646c84 i8ec80i4c0i0 i8e0ebi480i0 i8ece0i480i0 84eci460c0i0 k4eca4k0e060 a8e0eb84i060 a8ece084i060 a8eck084e060,
    o34c565c646984 80i8d9i4c0i0 80d4dac0i4i0 80dgd4c0i4i0 i474d960c0i0 a4k4e9k0e060 k0e4eae08460 k0ege4e08460 k098e984e060, o44c55637a939c j35340ccj0a0 93m3m0dc40d0,
    o3476774787994 60h8h4a0a8h0 60h8h4a9a0h0 60bca0a4h4h0 60bca8a0h4h0 m0fcf0f48460 m0fcf8f08460 m09884f0f860 m09884f9f060,
    o45c6975767895 70ddc0j5c5j0 70ddc8j5c0j0 i5cdb040b5i0 i5cdb840b0i0 95ede0l0e550 95ede8l0e050 k0ddd065d540 k0ddd865d040, i4485455637686 j3dc60j0c6b0 93dcl070d6d0,
    o3494c57636c95 c0c97360g5g0 ccc07360g5g0 g0g9k3k0a570 gcg0k3k0a570, o447545c6a939c 6450j3dcj0a0 m4m083dc40d0,
    o4585a6873839c 50j6dcj3j0a0 63dck340k0b0 63k3dc40k0b0 l373dcl040c0 l3dc63l040c0 m086dc6350d0, o44b586b737c95 ecj860j5c0j0 ec63i540b0i0 ecl385l0e050 ec88k065d040,
    o445535a5c949c 40h4cch7h080 40hgcch4h080 5340dci4i090 m3m0dc8440d0 o0a4fca760f0 o0agfca460f0,
    i4455556586469 60l0g0g6a0a4 60l0g8g0a0a4 60l0g0g6a9a0 60l0g8g0a9a0 m060b0b6g0g4 m060b0b6g9g0 m060b8b0g0g4 m060b8b0g9g0,
    f44344474a5457 g070k0g3b0b4 ga70k0g0b0b4 g070k0g3b7b0 ga70k0g0b7b0 c0l080c3g0g4 c0l080c3g7g0 cal080c0g0g4 cal080c0g7g0,
    o34447586b7a94 60gebba0g4g0 ge60bba0g4g0 hf60cah4a0h0 di60cah4a0h0 fim0fa94f060 bfm0fa94f060 cem0gbg09470 m0cegbg09470,
    g443474a535764 60e7a0j4e0j0 60k0a0e4e7e0 60k0a0ebe4e0 60g7c4l0g0a0 m080i0d4d7c0 m080i0dbd4c0 m0c7g460b0g0 m0e7i084d070,
    o44c68737a838c 83k350cck0c0 k36350cck0c0 83k3k0cc40c0 k363k0cc40c0, o357595c666984 86d0d970i4i0 86dcd070i4i0 j6e0e9j08460 j6ece0j08460,
    o3465468696b86 7460b0h6b8h0 7460bbh6b0h0 l4l0f096f870 l4l0fb96f070, o343484c5a696c 50aak090e0e9 50aak090ece0 n0ia80i0c0c9 n0ia80i0ccc0,
    o3586365667789 j550j0dgc9b0 85l070dgd9d0, o3464a56647a97 60dahbh7a0h0 60h7cebaa0h0 eh70k4k0c7b0 k670k0dhc7b0 86l070dhc7c0 ehl07460c7c0 m0b7fefaf060 m0faab97f060,
    o4445c6678849b ejj440cbj0a0 66j440cbj0a0 m684m0db50d0 ej84m0db50d0, o34a565c646b94 70cfh4b0b4h0 70cfh4bbb0h0 dc74c060h4h0 l0ffa4f0f460 l0ffa4fbf060 fck4f0k09460,
    o348555a6c7379 8570j3d9j0c0 83i9dcc050i0 i973dcc050i0 k5k083d960d0 a9k3ece0k070 k399ece0k070, o35c6365677983 i350c9ceb0i0 i350cgc9b0i0 93l0e9eee060 93l0ege9e060,
    o4586a737a8c93 63j340ccb0j0 l373l0dcd040, o344464a5a639c k3k770dck0b0 k9k370dck0b0 7074k3dck0b0 7670k3dck0b0 l0l483dc60c0 l6l083dc60c0 8387l0dc60c0 8983l0dc60c0,
    o44b5c6c789394 60h7b8a0h0h3 60h7b8a0h4h0 ecd0i46340i0 ecj4d06340j0 ec84d0j3j040 ece084j3j050 m0a7f8f06063 m0a7f8f06460,
    o44c5a6874838c 84dck350k0c0 84k3dc50k0c0 k473dck040c0 dac063hc40h0 k4dc63k040c0 faf0k38ck070, f4444855636573 70h3c8b0b3h0 70h3c8b5b0h0 l0b3f8f0f380 l0b3f8f5f080,
    o3434459797c94 50hdcch4a0h0 hd60cch4a0h0 6063cch4a0h0 6460cch4a0h0 m0m3fc84f060 m4m0fc84f060 bdm0fc84f060 m0bdfc84f060, o44c5c6c747993 84j3d950c0j0 k483d9k0d040,
    o4464c5c6a7c83 4080j3dcc0j0 40k380dcd0k0 ack3eae070k0 ic83dac0i040 o083j0dcc040 o0k083dcd050,
    o4566c75779498 40a7gc90g0g4 40a7gc90g8g0 40i4b8bdi090 40i4bfb8i090 n084e8ed50e0 n084efe850e0 n0g79cg07074 n0g79cg07870,
    o44c666a757c93 70i8cci3b0i0 j365dc50c0j0 93k5dck0d040 l088ec73e050, o45a647678839a 60k6k0cdcab0 j640j0cdbaa0 k3di40cak0b0 86m060dddad0 l06650cdcac0 73dil0ca40c0,
    o343444c6c7489 50cgg9a490g0 6063i4c9i0a0 6460i4c9i0a0 m0m3a4e970e0 m4m0a4e970e0 n0ggc9g4g080,
    o3434a5c758489 50h9c9h4h090 50h9c9a490h0 jc70j0cdb0b4 jc70j0cdb9b0 9cl080ddd0d4 9cl080ddd9d0 n0b9f9f4f070 n0b9f98470f0,
    o44c5c6c758393 70j3d8c3b0j0 83j3d5c040j0 k383d5d0k040 l083d8d3d040, o347586c757893 60cdh3a0a5h0 60cdh3a8a0h0 m0fd93f0f560 m0fd93f8f060,
    o34953686c7694 cc50gaa0g4g0 gcm0aag09470, o3566467687886 60c8i6ccb0i0 60cgi6c8b0i0 k4k060dec6c0 7460k0dec6c0 l0e886ece060 l0eg86e8e060,
    i4555763747884 60i4ccb0b4i0 60i4ccb8b0i0 60j3j0c4c8b0 60j3j0ccc4b0 l08370d4d8d0 l08370dcd4d0 l094ece0e460 l094ece8e060,
    o44c5a5c737c93 83c0ca50h3h0 83ccc050h3h0 83dcj350c0j0 k3dc83k0d040 k3f0fak08360 k3fcf0k08360, o44856585a6c7c 50acm0fc90f0 bc40m0fc90f0 hcn050cch0a0 n0hc50cch0a0,
    o44a5a5c738c93 73dcj340b0j0 l3dc83l0d040, o349565a64748c k4dg70k0ccc0 84dgk060ccc0, o347485458659b 60b8fga0fbf0 60efdbj5j0a0 m0efdb8570d0 m0h8cgh0bb80,
    o345555a5c6c93 dhc070c5h3h0 dhcc70c0h3h0 ehdc70i3c0i0 7560dci3c0i0 k5k0ec93e050 eheck093e050 fhf0k0f59360 fhfck0f09360,
    o34a5a636c737a 83j360daj0c0 k38370dak0d0 83dciac050i0 83j3j0da50c0 k383k0da60d0 k3ec8ae0k070,
    o34344595c7c93 50hfcch3a0h0 hf60cch3a0h0 6063cch3a0h0 6460cch3a0h0 l0l3ec93e050 l4l0ec93e050 afl0ec93e050 m0bffca3f060`,
};
type Kiste = [number, number];
const halbe = (s: string) => ziffern(s).map((n) => n / 2);
const paare = (z: number[]): Kiste[] => Array.from({ length: z.length / 2 }, (_, i) => [z[2 * i], z[2 * i + 1]]);

/** so weit darf eine obere Ecke in dieser Höhe von der Mitte weg sein, in halben Metern */
const reicht = (b: BogenBrett, h: number) => Math.floor(Math.sqrt((b.scheitel - h) * b.teiler) * 2 + 1e-9) / 2;
/** jede Reihenfolge auf dem Boden, die passt, dicht an dicht und möglichst mittig */
const reihen = merke((json: string): Platz[][] => {
  const b = JSON.parse(json) as BogenBrett;
  return reihenfolgen(b.kisten.map((_, i) => i)).flatMap((folge) => {
    let x = -Infinity;
    const links: number[] = [];
    for (const i of folge) { const [breite, h] = b.kisten[i], r = reicht(b, h); x = Math.max(x, -r); if (x + breite > r) return []; links.push(x); x += breite; }
    // von rechts her zusammenschieben, soweit jede Ecke trocken bleibt
    for (let k = folge.length - 2; k >= 0; k--) { const [breite, h] = b.kisten[folge[k]]; links[k] = Math.min(links[k + 1] - breite, reicht(b, h) - breite); }
    const lagen: Platz[] = b.kisten.map(() => null);
    folge.forEach((i, k) => { lagen[i] = [links[k], 0]; });
    return [lagen];
  });
});

function erzeuge(level: Level, rng: Rng): Draft {
  const [kopf, ...stapel] = pick(rng, RAETSEL[level].trim().split(/,\s+/)).split(" "), teiler = ziffern(kopf[1])[0], scheitel = halbe(kopf[0])[0], roh = paare(halbe(kopf.slice(2)));
  // Reihenfolge in der Leiste zufällig
  const ordnung = shuffle(rng, roh.map((_, i) => i)), kisten = ordnung.map((i) => roh[i]);
  const brett: BogenBrett = { art: "bogen", scheitel, teiler, kisten, ...(level === 3 ? { stapeln: true } : {}) };
  const alle: Platz[][] = level === 3 ? stapel.map((s) => { const p = paare(halbe(s)); return ordnung.map((i): Platz => [p[i][0] - 8, p[i][1]]); }) : reihen(JSON.stringify(brett));
  const eigen = alle[0], stand = (lagen: Platz[]): BogenStand => ({ art: "bogen", lagen }), breite = 2 * halbeBreite(brett), hoechste = kisten.reduce((a, k, i) => (k[1] > kisten[a][1] ? i : a), 0);
  const von = (l: Platz[], i: number) => `von ${fmt(l[i]![0])} bis ${fmt(l[i]![0] + kisten[i][0])}`, unter = (l: Platz[], i: number) => l.findIndex((q, j) => j !== i && q![1] + kisten[j][1] === l[i]![1] && q![0] <= l[i]![0] && q![0] + kisten[j][0] >= l[i]![0] + kisten[i][0]);
  // Stufe 3: die höchste Stelle, an der eine Kiste auf einer anderen steht
  const oben = (l: Platz[]) => l.reduce((a, p, i) => (p![1] > 0 && (a < 0 || p![1] + kisten[i][1] > l[a]![1] + kisten[a][1]) ? i : a), -1);
  const satz = (l: Platz[]) => (level === 3 ? `steht die Kiste ${kisteText(kisten[oben(l)])} auf der Kiste ${kisteText(kisten[unter(l, oben(l))])}` : `steht die Kiste ${kisteText(kisten[hoechste])} ${von(l, hoechste).replace("von ", "von x = ").replace("bis ", "bis x = ")}`);
  const drei = tippDrei(alle, eigen, stand, (l) => `Bei ${level === 3 ? "einer" : "jeder"} Lösung ${satz(l)}.`, (l) => `Bei einer Lösung ${satz(l)}.`);
  const reihe = kisten.map((_, i) => i).sort((i, j) => eigen[i]![1] && eigen[j]![1] ? eigen[i]![0] - eigen[j]![0] : eigen[i]![1] - eigen[j]![1] || eigen[i]![0] - eigen[j]![0]);
  const unten = reihe.filter((i) => !eigen[i]![1]);
  const hoehen = [...new Set(kisten.map((k) => k[1]))].sort((a, b) => b - a), summe = kisten.reduce((s, k) => s + k[0], 0), anteil = Math.round((kisten.reduce((s, k) => s + k[0] * k[1], 0) / ((2 / 3) * breite * scheitel)) * 100);
  return knobelAufgabe({
    frage: level === 3 ? "Schieb alle sechs Kisten trocken unter den Brückenbogen. Du darfst stapeln, aber keine Kiste darf überstehen."
      : `Schieb alle ${level === 1 ? "vier" : "sechs"} Kisten trocken unter den Brückenbogen. Keine Ecke darf herausragen.`,
    regelzeile: `Der Bogen hat die Form y = −1/${teiler}x² + ${fmt(scheitel)}. Auf jeder Kiste steht Breite\u00a0×\u00a0Höhe in Metern.`,
    brett, regeln: [{ r: "bogen.trocken" }], loesung: stand(eigen), formeln: true, ablauf: { dauer: 2.6 },
    tipps: [
      level === 3 ? "Nebeneinander sind die Kisten zusammen zu breit. Welche passen aufeinander?" : "Achte auf die oberen Ecken. Stört eine breite oder eine hohe Kiste mehr?",
      level === 3 ? "Zwei gestapelte Kisten zählen wie eine hohe. Setze die ganze Höhe für y ein: So weit darf die obere Ecke von der Mitte weg sein."
        : "Wie weit darf die obere Ecke einer Kiste von der Mitte weg sein? Setze die Höhe der Kiste für y ein.",
      drei.tipp,
    ],
    ...drei.mehr,
    weg: [
      { titel: "Die obere Ecke entscheidet", text: "Zu jeder Höhe h gibt es eine größte Entfernung x von der Mitte:", rechnung: [`1/${teiler}x² = ${fmt(scheitel)} − h`] },
      ...(level === 3 ? [] : [{ titel: "So weit darf die Ecke höchstens", text: "Auf Hundertstel abgerundet:", rechnung: hoehen.map((h) => `h = ${fmt(h)} → x ≤ ${fmt(Math.floor(Math.sqrt((scheitel - h) * teiler) * 100 + 1e-6) / 100)}`) }]),
      { titel: "So passt es", text: `${level === 3 ? "Auf dem Boden" : "Von links"} stehen ${level === 3 ? "von links " : ""}${unten.map((i) => kisteText(kisten[i])).join(", dann ")}.${reihe.filter((i) => eigen[i]![1]).map((i) => ` Auf ${kisteText(kisten[unter(eigen, i)])} steht ${kisteText(kisten[i])}.`).join("")}` },
    ],
    ueberraschung: level === 1 ? `Deine Kisten füllen rund ${anteil}\u00a0% der Fläche unter dem Bogen.`
      : level === 2 ? (alle.length === 2 ? "Von 720 Reihenfolgen passen nur zwei: eine und ihr Spiegelbild." : `Von 720 Reihenfolgen passen nur vier, je zwei davon sind spiegelbildlich.`)
        : `Nebeneinander brauchen die Kisten ${fmt(summe)}\u00a0m, unten ist der Bogen aber nur ${Number.isInteger(breite) ? breite : `etwa ${fmt(Math.round(breite * 10) / 10)}`}\u00a0m breit. Trotzdem passt alles.`,
  });
}

export const esRegnet = raetselBlock("knobel-parabel-torbogen", erzeuge);
