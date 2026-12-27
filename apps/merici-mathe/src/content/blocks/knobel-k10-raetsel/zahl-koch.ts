// knobel-zahl-koch: Der Stempel. Ein kleines Muster färben, das sich in sich selbst stempelt: Teile, Löcher und Rand entstehen an den Nähten.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import type { StempelBrett, StempelStand } from "@schule/luecken/src/content/knobel/art-stempel";
import { flecken, gestempelt, loecher } from "@schule/luecken/src/content/knobel/art-stempel";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import type { Level, Rng } from "../../types";
import { type Draft, fmt, pick, raetselBlock } from "../util-knobel5";
import { drehung, reihung } from "./fassungen";

/** gesperrte Kästchen (je zwei Ziffern Spalte und Zeile ab 0) : in Stufe 3 der kürzeste erlaubte Rand : alle Muster als Hexzahl, das niedrigste Bit ist das Kästchen oben links */
const RAETSEL: Record<Level, string> = {
  1: `:157-15d-175-1d5 :077-0dd-11f-15b-176-1b5-1dc-1f1 :05e-0f4-133-199 :15f-177-1dd-1f5 :147-14d-165-1c5 :14f-167-1cd-1e5 :065-0c5-10d-143-146-14c-161-185
    :055-0aa-115-145-151-154 :0ad-0e3-16a-18e :07e-0de-0f6-0fc-13b-19b-1b3-1b9 :03f-0db-1b6-1f8 :076-0dc-11b-1b1 :0bd-0f3-16d-17a-19e-1c7 12:055-115-145-151-154 02:0aa-115
    02:03f-1b6 11:02b-02e-08b-0a6-0ca-0e8-1a2-1a8 01:073-0b5-0e6-0f1-172-1a3 10:04d-069-125-12c-149-164-1c1-1c4 01:033-036-0b4-0f0-132-1b0 10:065-0c5-10d-14c-161-185
    12:14f-167 12:065-10d-143-146-14c-161 20:11b-1b1 21:047-04d-087-107-149-1c1-1c2-1c4 21:01b-01e-05a-099-0d8-198 02:0ad-18e 00:05e-0f4 12:02f-03d-07a-07c-139-13a-178
    01:0f6-1b3`,
  2: `1333:57fb-5dfe-5f7e-5ff9 0232:72fd-74fd-e2fb-e4fb-f2af-f2be-f45f-f4d7 3223:35df-35fb-35fd-36bf-36df-379f-37af-37db
    2012:99f9-f1f1-f1f2-f1f8-f4f1-f4f2-f4f8-f8f1-f8f2-f8f8-f999 1133:3f1f-3f4f-3f8f-55df-57dd-5dd7-5fd5-6f1f-6f4f-6f8f-75dd-7dd5 0333:2f3f-2f6f-2fcf-4f3f-4f6f-4fcf
    0103:2bef-2feb-6f2f-6f4f-6f8f-8bef-8feb-ae6f-aecf-af6e-afce-cf2f-cf4f-cf8f-e6eb-eceb 0102:2eef-4eef-66ef-8eef-ccef-fe66-fecc-fee2-fee4-fee8 3011:ffc6-ffd1-ffd4
    3011:5f17-5f47-d717-d747-d7d1-d7d4-f5d1-f5d4 3013:55d7-55f5-57d5-5d57-5d75-5f55-d557-d575-d755 3103:277f-2f77-477f-4f77-667f-6f73-6f76-af5d-cf76-ef33-ef66-ef72-ef74
    1222:39ff-71ff-c9ff-e8ff 3002:beb7-bed7-fab7 0212:f46f-f4cf-f8cf-fc4f-fc8f 3122:f97e-fa7e-fb57 0020:bdfa-d7fa-fdba 3132:377f-677f-f773-f776 3132:f35f-f53f-f56f-f65f
    2113:579f-57af-5f97-5fa7-cbaf 1222:99bf-99df-99fb-99fd-f13f-f8cf 3013:5f97-5fa7-d7d3-d7d6 0222:727d-72f5-baf1-baf2-baf8-e2eb-e2fa-e8eb-e8fa-f275-f2ea-f8ea-fab1-fab2-fab8
    3233:57cf-71fd-72fd-74fd 1001:bfec-dfec-f7ec-ff6c 0222:7abf-7afb-eadf-fa7e 0113:5feb-d7e7-dfc7 3011:7fc6-7fd1-7fd4-efc6-efd4-fec6-ff13-ff46-ff51-ff54-ff91
    1001:bfac-dbec-dfac-f5ec-f9ec-fb6c-fbac-fd6c 2122:13bf-23bf-33be-633f-eb33-f336-fb31-fb32 3132:117f-133f-227f-233f-266f-447f-466f-f331-f332-f662-f664-f711-f722-f744
    0010:f3f4-f3f8-f6f4-f6f8-fcf4-fcf8`,
  3: `2012:234:75eb-79fa-7dba-e5f9-f5e3 02:236:3e5f-7afa-7cbe-aebd-fa7c 223211:158:135f-13d7-235f-23d7-631f 0021:236:5dbe-7cbe-7d3e-7dba
    1101:196:3e4f-3e8f-5f4e-5f8e-af47-c74f-d7c6 221011:164:ebc4-ebc8-fac4-fac8 221102:164:c8d7-fac4-fac8 3112:234:7d3e-7d5e-bd75-bd7c-e57d 1220:236:7dba-f5e3
    211223:194:39be-8dbe 3202:196:36be-72fa-74fa-c6d7-e2f5-e4f5-f27c-f2e3-f47c-f4e3 1102:196:2e5f-3e4f-3e8f-4e5f-8e5f-c6d7 011322:202:caeb-cbea
    223201:164:13af-13eb-23af-23eb-62eb-f2e2-f2e4-f2e8 30:236:abd7-afa7-bd75-e3d7-e5f5-ebc7-ebd5-f5e3 23:236:3e5f-abd7-aebd-afa7-bd75 1320:236:57db-dbea
    32:236:57db-c7af-e3d7-e5f5-f5e3 1322:202:caeb-caf5-cafa-cbea 3110:236:bd75-fa7c 310022:196:f17c-f27c-fa72-fa74 3201:236:c7af-f5e3 1233:236:5dbe-7cbe-7d3e-7dba
    223200:196:71fa-72fa-f17c-f27c 1323:202:17af-1fa7-8e5f-8f5e 2112:194:39be-4dbe-6caf-6cbe-71be-7d36-7d8e-7d9c-7db1-7db2-8dbe-f536 213233:202:17af-27af-36be-47af
    2110:196:5fac-aeb9-aebc-afac-beac-eab9 321202:130:445f-447d-44d7-44f5-64f2-64f4-c4f4-c4f8-f462-f464-f4c4-f4c8 001211:158:75d4-7d4c-7d54-7d8c-f4c6-f554-f5c4-f5c8-f8c6
    221102:158:c8d7-f8c6-fac4-fac8 112213:158:135f-13d7-19d7-c8d7`,
};

function erzeuge(level: Level, rng: Rng): Draft {
  const teile = pick(rng, RAETSEL[level].split(/\s+/)).split(":"), n = level === 1 ? 3 : 4, wo = drehung(rng, n);
  const sperre = (teile[0].match(/../g) ?? []).map((p) => wo(Number(p[1]) * n + Number(p[0]))).sort((a, b) => a - b), rand = level === 3 ? Number(teile[1]) : 0;
  const alle = teile.at(-1)!.split("-").map((h): StempelStand => { const farben: number[] = Array(n * n).fill(0), bits = parseInt(h, 16); farben.forEach((_, i) => { if ((bits >> i) & 1) farben[wo(i)] = 1; }); return { art: "stempel", farben }; });
  const eigen = alle[0], soll = eigen.farben.filter(Boolean).length, brett: StempelBrett = { art: "stempel", n, sperre, soll }, figur = gestempelt(n, eigen.farben);
  const stuecke = flecken(n * n, figur, 1).anzahl, luecken = loecher(n * n, figur).anzahl, einzeln = flecken(n, eigen.farben, 1).anzahl;
  // eine Zeile des Musters, die weder leer noch voll ist
  const zeile = (s: StempelStand) => {
    const zeilen = Array.from({ length: n }, (_, y) => s.farben.slice(y * n, (y + 1) * n).flatMap((f, x) => (f ? [x + 1] : []))), y = zeilen.findIndex((z) => z.length && z.length < n);
    if (y < 0) return `${zeilen[0].length ? "ist Zeile 1 ganz gefärbt" : "bleibt Zeile 1 ganz frei"}.`;
    return `${zeilen[y].length === 1 ? "ist" : "sind"} in Zeile ${y + 1} ${zeilen[y].length === 1 ? "nur" : "genau die"} Kästchen ${reihung(zeilen[y])} gefärbt.`;
  };
  const { tipp, mehr } = tippDrei(alle, eigen, (s) => s, (s) => `Bei jeder Lösung ${zeile(s)}`, (s) => `Bei einer Lösung ${zeile(s)}`);
  const anteil = (soll / (n * n)) ** 10 * 100, prozent = fmt(Number(anteil.toPrecision(2))), stempeln = "Beim Stempeln wird jedes davon durch das ganze Muster ersetzt.";
  return knobelAufgabe({
    frage: `Färbe ${soll} Kästchen. ${stempeln} Danach soll ${[`die Figur aus genau ${stuecke} Teilen bestehen.`, `die Figur aus einem Stück sein und genau ${luecken === 1 ? "ein Loch" : `${luecken} Löcher`} haben.`, `alles ein Stück ohne Loch sein, mit mindestens ${rand} Kästchenseiten Rand.`][level - 1]}`,
    regelzeile: level === 1 ? "Kästchen, die sich nur an einer Ecke berühren, hängen nicht zusammen." : "Kästchen hängen nur über Seiten zusammen. Ein Loch ist ringsum zu, auch an den Ecken.",
    brett, loesung: eigen, formeln: true, ablauf: { dauer: 2.8 },
    anzeige: [{ name: "Teile", wert: { m: "stempel.teile" }, erst: "geprueft" }, ...(level > 1 ? [{ name: "Löcher", wert: { m: "stempel.loecher" }, erst: "geprueft" as const }] : []), ...(level === 3 ? [{ name: "Rand", wert: { m: "stempel.rand" }, erst: "geprueft" as const }] : [])],
    regeln: [{ r: "stempel.teile", soll: level === 1 ? stuecke : 1 }, ...(level > 1 ? [{ r: "stempel.loecher", soll: level === 2 ? luecken : 0 }] : []), ...(level === 3 ? [{ r: "stempel.rand", soll: rand }] : [])],
    tipps: [
      ["Schau auf die Nähte. Wo stößt ein Muster an das nächste?", "Löcher entstehen nicht nur im Muster, sondern auch zwischen den Mustern.", "Jede Berührung von zwei Kästchen macht den Rand um 2 kürzer."][level - 1],
      ["Zwei Muster nebeneinander hängen zusammen, wenn in derselben Zeile links und rechts außen ein Kästchen gefärbt ist.", "Sorge zuerst dafür, dass alles zusammenhängt. Dafür müssen sich gegenüberliegende Ränder in einer Zeile und in einer Spalte treffen.", "Halte die Figur dünn. An jeder Naht genügt eine einzige Berührung."][level - 1],
      tipp,
    ], ...mehr,
    weg: level === 1 ? [
      { titel: "Eigene Teile", text: `Das Muster auf dem Brett besteht aus ${einzeln === 1 ? "einem Teil" : `${einzeln} Teilen`}. ${soll}-mal gestempelt wären das ${soll * einzeln}.` },
      { titel: "Nähte", text: stuecke < soll * einzeln ? `Wo sich zwei Muster an der Naht berühren, wachsen Teile zusammen. Hier bleiben ${stuecke} übrig.` : "An den Nähten berührt sich hier nichts. Kein Teil wächst mit einem anderen zusammen." },
    ] : level === 2 ? [
      { titel: "Zusammenhang", text: "Linker und rechter Rand brauchen eine gemeinsame Zeile, oberer und unterer Rand eine gemeinsame Spalte." },
      { titel: "Löcher", text: `Ein Loch im Muster entsteht bei jedem der ${soll} Stempel, dazu kommen die Löcher an den Nähten. Mit dem Muster auf dem Brett ${luecken === 1 ? "ist es genau eins" : `sind es ${luecken}`}.` },
    ] : [
      { titel: "Dünn bleiben", text: "Wenige Berührungen im Muster geben einen langen Rand." },
      { titel: "Nähte", text: "Eine gemeinsame Zeile und eine gemeinsame Spalte am Rand halten alles zusammen. Mehr Berührungen kosten nur Rand." },
    ],
    ueberraschungen: [
      [{ text: "Stempelst du noch einmal, sind es {1} Teile.", werte: [{ m: "stempel.teile", stufe: 3 }] }],
      [{ text: `Stempelst du immer weiter, ist auf der zehnten Stufe nur noch ${prozent} % der Fläche gefärbt.` }],
      [{ text: `Auf der zehnten Stufe ist nur noch ${prozent} % der Fläche gefärbt, aber der Rand ist etwa {1}-mal so lang wie der des ganzen Quadrats.`, werte: [{ m: "stempel.randweit" }] }],
    ][level - 1],
  });
}

export const zahlKoch = raetselBlock("knobel-zahl-koch", erzeuge);
