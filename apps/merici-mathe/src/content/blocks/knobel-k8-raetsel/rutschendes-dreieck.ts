// knobel-fl-spitze: Das rutschende Dreieck. Jede Ecke rutscht nur parallel zur Seite gegenüber, bis das Dreieck auf dem Umriss liegt.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { inhaltVon, rutschWeg, type Rutsch, type SchienenBrett } from "@schule/luecken/src/content/knobel/art-schienen";
import type { Level, Rng } from "../../types";
import { type Draft, fmt, pick, raetselBlock } from "../util-knobel5";
import { ort, type P, punkte, ziffern } from "../knobel-k7-raetsel/gitterpunkte";
import { gespiegelt } from "./spiegeln";

/** Start, Umriss (Stufe 2: vier Umrisse und die Nummer des erreichbaren), Stufe 3 dazu zwölf Steine; am Ende je Zug Nummer der Ecke und neuer Ort */
const RAETSEL: Record<Level, string> = {
  1: `526594025264102264 508183505280252180 103260328290282090 5685a767a5a70671a5 428492244256124256 637185668285182066 256164234561023245 255274143652014236 254376255385285153
    356394336366266033 4755875595a72950a7 536671537797297177 445660446480164280 324561404560040260 729296667286266186 103350235063163023 517095707690076290 5260a44496a4096144
    365784558184081155 75a4a67577a52771a5 477376467693046193 232757032745003245 435176457376173045 106264151764017115 5195a4648295282064 8287a287a1a62a60a1 4170a2414473244173
    345061414461141044 020453055355155005 043153225380180022`,
  2: `0115341350520432356796a25471931104235032 5272964374a20106240537554662663266046162 21437100062031717315757753a1a331a30532a1 6086943247536181a677a2a512307012810611a6
    7583a71627424043715355a58791a330872a3191 0104424093a12026461053613586941020126246 7191960732443656614042a10123521236156061 02354245479415325535708285a2a71155015232
    4350833640551320605176940410261120260013 0427342267760224635584961012600167276022 6494a10131346280a22556645361960201131034 3457646782934777941423573160831177047294
    53a4a60224421473755557a750809420571552a7 0524667797a24362851022721621361185062243 1521373476945080931331373254713132271054 7477a376a1a45355a533708223316502a40a1176
    6164905584a70627330122604552731106033227 0444575562970320611317433064712217013143 1432734184924674961724532035421246196074 5073a38287a62467863135515360903060290153
    6682940113316491a30442633774852042204163 2032724056648397a24755770114200040264156 5765a61042616293a11564760516513016105251 42808357a5a72574864073a207133622a2140073
    7292a72130835192a50411404752673247167052 6472a41422360213604372a45467871102013260 6792a301334184a2a76466950612250001141233 0120535583950625575390a13134643234164031
    4273a11416537492a52040644370913270043191 4156620224300623354774774154732177274047`,
  3: `548083255786010711123640606270859596151086157225 253247052141010306102440465563678596261105221041 3272854587a50406112333445152546175840452671a5287
    70a1a37281a50004071644667376809094a20721702a5181 0533373161650721344352667486929497a1293065261131 414565556175012233476064717795a0a2a3061141275155
    06275403333601043040444660759091a3a5212133203036 0320264366830607122125516167738490a5005183043266 153550557075051214212740445265668390170055175270
    424581030646111317303335376071768296106245003246 2134610204631415222637446280858692a5003163004202 04636502465405101724253655628492a1a3002121246154
    3253800535422237405471748193a0a1a6a7005232135242 2426551523531011323540415162646675a2253042115023 85a0a56281860511162223717582939497a7086181062286
    4374761214420422273031325264727790a11a7212114042 1330602263710227344142436475818387a3033263022171 5265725383850417222433353747567587a6285154083153
    0426640742450001051720273662708297a7242107245042 6367834352870306142326273761646686a61872a7043252 2045650015350406112325617475778182a7100235115000
    40648286a0a600152021324365747592a4a71a62600862a0 3537871532540001031331334350557295a3015254032115 66729323365301071524274347869195a1a3136253123036
    5593a53361831415202123354154739697a4183277061233 8184a06265830217202243556370737576a2165284062283 7177924256862324465765727480919495a0156062286042
    030623052644151650566163677082919596226023105044 5273a023537015333540435760768496a4a5070153023270 255567053537021517627475767784909195237007135005`,
};

function erzeuge(level: Level, rng: Rng): Draft {
  const eintrag = pick(rng, RAETSEL[level].split(/\s+/)), um = gespiegelt(rng), dreieck = (ab: number) => punkte(eintrag.slice(ab, ab + 6)).map(um), start = dreieck(0), umrisse = level === 2 ? [6, 12, 18, 24].map(dreieck) : [dreieck(6)], richtig = level === 2 ? Number(eintrag[30]) : 0;
  const steine = level === 3 ? punkte(eintrag.slice(12, 36)).map(um) : undefined, z = ziffern(eintrag.slice([12, 31, 36][level - 1])), zuege = Array.from({ length: z.length / 3 }, (_, i) => [z[3 * i], ...um(z.slice(3 * i + 1, 3 * i + 3))] as Rutsch);
  const brett: SchienenBrett = { art: "schienen", xMax: 10, yMax: 7, start, umrisse, zuege: [3, 4, 6][level - 1], ...(steine ? { steine } : {}) }, stationen = rutschWeg(brett, zuege) as P[][], flaeche = inhaltVon(start), name = "ABCD"[richtig];
  const schritte = zuege.map(([i, x, y], k) => { const d = stationen[k]; return { titel: `Zug ${k + 1}`, text: `${ort(d[i])} rutscht nach ${ort([x, y])}, parallel zur Seite von ${ort(d[(i + 1) % 3])} nach ${ort(d[(i + 2) % 3])}.` }; }), [erster] = zuege;
  return knobelAufgabe({
    frage: ["Lass die Ecken rutschen, bis das Dreieck genau auf dem Umriss liegt. Du hast 3 Züge.", "Vier Umrisse, aber nur auf einen kann dein Dreieck je rutschen. Bring es in höchstens 4 Zügen dorthin.", "Bring das Dreieck in höchstens 6 Zügen auf den Umriss. Keine Ecke darf auf oder über einen Stein rutschen."][level - 1],
    regelzeile: "Jede Ecke rutscht nur parallel zur Seite gegenüber.", brett, loesung: { art: "schienen", zuege }, regeln: [{ r: "schienen.amZiel" }], formeln: true, ablauf: { dauer: 0.75 * brett.zuege > 4 ? 4 : 0.75 * brett.zuege, wann: "geloest" },
    tipps: [
      ["Tippe jede Ecke einmal an. Welche Schiene führt über eine Ecke des Umrisses?", "Das Dreieck ändert seine Form. Was ändert sich beim Rutschen nicht?", "Tippe die Ecken des Umrisses an. Wo versperren Steine die Schiene?"][level - 1],
      ["Denke rückwärts: Tippe die Ecken des Umrisses an. Von wo könnte die letzte Ecke gekommen sein?", "Beim Rutschen bleiben Grundseite und Höhe gleich. Vergleiche die Flächeninhalte der Umrisse mit deinem Dreieck.", "Plane von hinten: Von welchem Dreieck aus ist der letzte Zug frei? Suche dann den Weg dorthin."][level - 1],
      level === 2 ? `Nur der Umriss ${name} ist genauso groß wie dein Dreieck.` : `Lass zuerst die Ecke ${ort(start[erster[0]])} nach ${ort([erster[1], erster[2]])} rutschen.`,
    ],
    weg: [
      level === 1 ? { titel: "Vom Umriss her denken", text: "An jeder Ecke des Umrisses zeigt die Schiene, woher sie im letzten Zug gekommen sein kann. Eine dieser Stellen erreicht man vom Start aus in einem Zug." }
        : level === 2 ? { titel: "Flächeninhalte vergleichen", text: `Grundseite und Höhe bleiben bei jedem Zug gleich, also auch der Flächeninhalt. Dein Dreieck hat ${fmt(flaeche)} Kästchen, die Umrisse haben ${umrisse.map((d, i) => `${"ABCD"[i]} ${fmt(inhaltVon(d))}`).join(", ")}. Nur ${name} passt.` }
          : { titel: "Von beiden Seiten planen", text: "Vom Umriss aus rückwärts zwei Züge weit denken, vom Start aus vorwärts. Wo sich beides trifft, ist der Weg." },
      ...schritte,
    ],
    ueberraschung: [`Dein Dreieck sah nach jedem Zug anders aus. Sein Flächeninhalt war immer ${fmt(flaeche)} Kästchen.`, "Die anderen drei Umrisse erreichst du nie, auch nicht mit hundert Zügen.", "Ohne die Steine hätten drei Züge gereicht."][level - 1],
  });
}

export const rutschendesDreieck = raetselBlock("knobel-fl-spitze", erzeuge);
