// knobel-kong-karte: Die zerteilte Schatzkarte. Eine Karte in deckungsgleiche Stücke mit je einem Schatz zerteilen.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import type { StueckeBrett } from "@schule/luecken/src/content/knobel/art-stuecke";
import type { Zelle } from "@schule/luecken/src/content/knobel";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";

/** Karte zeilenweise: a bis d = Stücke einer Lösung, groß = Schatz, Punkt = gehört nicht zur Karte; m = mehrere Lösungen */
const KARTEN: Record<Level, string> = {
  1: "aaa.b/aABbb/.a.bb .a..B/aaaAb/abbbb/a..b. Aaaa/Bbaa/bbbb:m .aaa./.Aaaa/bbb../bBbb. .aa../aaaa./aAbb./.bbbb/.Bb.. aaab/abab/ABbb:m .a.../aaa../.aAb./..Bbb/..bb. .a.../bAaa./Bbbaa/..bb. Aaaa/.aaa/Bbbb/bbb. ...aa/bb.aa/bbAaa/bbB.. .aaa./aAaaa/Bbbbb/.bbb.:m aaAB/aabb/abbb:m .aa./..aa/bbaA/.bB./.bb. aaaa/Abab/Bbbb:m aaaa/bbaA/bbbB:m aaaA/aabB/bbbb:m abbb/abab/aaAB:m aaaa/.Aa./bbBb/.bb.:m .a../.aaa/.Ab./.ab./bbBb aab../aabb./.aabb/..AbB:m ...a./aaaaA/bbbbB/.b... aa.../.a.bb/.aabb/.aAb./..Bb. aa../aaA./.aBb/.bbb/..b. .a.b./.aabb/aABb./.a.b. ABbb/aabb/aaab:m aaa../baaaa/bbbbA/..bbB:m ..aa/bBA./.ba./.baa/bb.. .aaaa/aaA../bbB../.bbbb .a../aA.b/aaBb/a.bb/..b.",
  2: "...bb/...bb/aaaab/ccAaB/cccC. aaa./.Aa./BbCc/bbcc/.bc. .aabb/aabbb/aABCc/...cc/..cc. aa../aAab/CcBb/ccbb/c... ..a./b.aa/bBAa/bbCc/.ccc aa.../aaAC./bbBcc/.bbcc ...b./.aabb/aaABb/..Ccc/..cc. ..abb/..abb/..aab/ccaAB/cccC. ...bb/...bb/aaaab/ccaAB/cccC. .aabb/aABbb/aabCc/...cc/..cc. .aa../.Aaa./bBCcc/bbbcc aa../aabb/ABbb/Cc../ccc. ...bb/...bb/aaaAB/aacCb/cccc. ab.../abbc./aABC./.abcc/....c ..aa/..aa/b.cA/bbcc/bBcC .aa../.aac./bbAcc/bbBCc .aaa./.aab./.cAbb/cCBbb/ccc.. ..a../.aAb./aaBbc/.bbcc/..Cc. ...bb/...bb/aaaAb/aaccB/ccCc.:m .aabb/aaAbb/..CB./..cc./..cc. aaa../aABbb/.Ccbb/ccc.. .aa../.Aaa./cCbB./ccbbb/c.... .aaa./.aab./.CABb/ccbbb/ccc.. .aa../.aaA./bbBCc/bbccc aaA../aaBbb/.cCbb/ccc.. aaa../.aAcc/.bbcC/.bBbc aa../aabb/.Abb/ccCB/cc.. aaa../aABbb/.cCbb/ccc.. .aaa/bbaA/bBCc/bccc .aaA./aabB./bbbCc/.ccc.",
  3: "aaBbbb/aaAabb/cCDddd/ccccdd:m baaaa/bbbad/bc.Ad/BcDdd/ccCcd:m abbbbb/aaaaAB/ccccCd/cdddDd:m baAaa/bbBaD/bC.ad/bcddd/ccccd:m aaabbb/ccAbdd/caabBd/ccCDdd:m aaaaab/ABbbbb/cCcccd/cDdddd:m aaabbb/caabbd/cCABdd/cccDdd:m abbbbb/aaaaAB/ccccCD/cddddd bAaaa/bbBaD/bC.ad/bcddd/ccccd:m abbbBb/aaaaAb/ccccCD/cddddd:m aABCDd/aabcdd/abbccd/abbccd:m aaabbb/caaBbd/cCAbdd/cccDdd:m aaaabb/aABbbb/ccDddd/ccCcdd:m aaaabb/aABbbb/ccDddd/cCccdd aaaaab/ABbbbb/cDdddd/Cccccd aaaBbb/aACDbb/accddb/cccddd:m aaaaab/ABbbbb/CDdddd/cccccd baaaa/baddd/bA.Cd/bbBcD/ccccd:m aaaaab/ABbbbb/CdDddd/cccccd aabbbb/aaaABb/ccdDdd/cccCdd:m aaABbb/cCaDdb/caadbb/cccddd:m baaaad/bbaAdd/bBcCdD/bccccd aaaabb/aABbbb/cCDddd/ccccdd aaabb/Acaab/cC.Bb/cDdbd/ccddd aaabbb/caabbd/ccABDd/ccCddd:m aaabbb/ccabdd/caABbd/ccCDdd:m aaaab/ccCab/cd.Ab/cdbBb/cddDd:m aaaaab/ABbbbb/Cccccd/cDdddd aABcDd/aabCdd/abbccd/abbccd:m aaAbBb/acCDdb/aacdbb/cccddd:m",
};

const ZAHLWORT = { 2: "zwei", 3: "drei", 4: "vier" };
function erzeuge(level: Level, rng: Rng): Draft {
  const [bild, mehrere] = pick(rng, KARTEN[level].split(" ")).split(":"), reihen = bild.split("/"), spalten = reihen[0].length, zeilen = reihen.length, text = reihen.join("");
  const wo = (passt: (z: string) => boolean): Zelle[] => [...text].flatMap((z, i): Zelle[] => (passt(z) ? [[i % spalten, Math.floor(i / spalten)]] : []));
  const stuecke = (level + 1) as 2 | 3 | 4, brett: StueckeBrett = { art: "stuecke", spalten, zeilen, frei: wo((z) => z === "."), stuecke, schaetze: wo((z) => z >= "A" && z <= "D") };
  const farben = [...text.toLowerCase()].map((z) => (z === "." ? 0 : z.charCodeAt(0) - 96)), anzahl = farben.filter(Boolean).length;
  // längster Streifen eines Stücks in einer Reihe (sonst Spalte), am liebsten einer, an den in der Karte noch ein Kästchen grenzt
  const streifen = [true, false].flatMap((quer) => {
    const lang = quer ? spalten : zeilen, bei = (r: number, k: number) => (k < 0 || k >= lang ? 0 : quer ? farben[r * spalten + k] : farben[k * spalten + r]);
    return Array.from({ length: quer ? zeilen : spalten }, (_, r) => r).flatMap((r) => Array.from({ length: lang }, (_, k) => k).flatMap((k) => {
      const f = bei(r, k);
      if (!f || bei(r, k - 1) === f) return [];
      let bis = k;
      while (bei(r, bis + 1) === f) bis++;
      const danach = bei(r, bis + 1) ? bis + 1 : bei(r, k - 1) ? k - 1 : -1;
      return bis > k ? [{ quer, r, k, bis, danach, wert: (danach < 0 ? 0 : 100) + (quer ? 10 : 0) + bis - k }] : [];
    }));
  }).sort((p, q) => q.wert - p.wert)[0];
  const { quer, r, k, bis, danach } = streifen, reihe = quer ? `Reihe ${r + 1} von oben` : `Spalte ${r + 1} von links`, wort = quer ? "Spalte" : "Reihe";
  const rest = `die ${wort}n ${k + 1} ${bis - k === 1 ? "und" : "bis"} ${bis + 1} zum selben Stück${danach < 0 ? "" : `, ${wort} ${danach + 1} nicht mehr`}.`;
  return knobelAufgabe({
    frage: `Zerteile die Karte in ${ZAHLWORT[stuecke]} Stücke, die genau aufeinanderpassen. In jedem Stück soll genau ein Schatz liegen.`,
    regelzeile: "Drehen und Umklappen ist erlaubt.",
    brett, formeln: true, ablauf: { dauer: stuecke === 2 ? 2.4 : 3.6 }, loesung: { art: "stuecke", farben },
    regeln: [{ r: "stuecke.gleichGross" }, { r: "stuecke.ganz" }, { r: "stuecke.schatz" }, { r: "stuecke.deckungsgleich" }],
    anzeige: [{ name: "Kästchen je Stück", wert: { m: "stuecke.groessen" } }],
    tipps: [
      level === 1 ? "Wie viele Kästchen bekommt jedes Stück?" : level === 2 ? "Wo ist die Karte so schmal, dass nur ein Stück hineinpasst?" : "Alle vier Schätze liegen dicht zusammen. Trotzdem braucht jeder sein eigenes Stück.",
      level === 1 ? "Suche zwei Schätze, die nah beieinander liegen. Zwischen ihnen verläuft der Schnitt." : level === 2 ? "Zeichne an der schmalen Stelle ein Stück fertig. Suche dieselbe Form gedreht oder umgeklappt im Rest." : "Jedes Stück hat 6 Kästchen. Führe von den Schätzen aus schmale Arme in die Ecken.",
      mehrere ? `Bei einer Lösung gehören in ${reihe} ${rest}` : `In ${reihe} gehören ${rest}`,
    ],
    weg: [
      { titel: "Kästchen zählen", text: "So viele Kästchen bekommt jedes Stück:", rechnung: [`${anzahl} : ${stuecke} = ${anzahl / stuecke}`] },
      ...(level === 2 ? [
        { titel: "Schmale Stelle", text: "An einer Ecke oder schmalen Stelle hat ein Stück wenig Auswahl. Lege dort eine Form fest." },
        { titel: "Noch zweimal", text: "Passt dieselbe Form gedreht oder umgeklappt noch zweimal in den Rest? Sonst ändere sie." },
      ] : [
        { titel: "Schätze trennen", text: "Liegen zwei Schätze nebeneinander, verläuft dazwischen ein Schnitt." },
        { titel: "Gleich wachsen lassen", text: level === 1 ? "Was das eine Stück bekommt, braucht das andere gedreht oder umgeklappt auch. Lass beide von den Ecken der Karte aus gleich wachsen." : "Überlege von jeder Ecke der Karte aus, welcher Schatz sie noch erreicht. Gesucht ist eine Form, die viermal gedreht oder umgeklappt hineinpasst." },
      ]),
    ],
    ueberraschung: ["Auch gedreht oder umgeklappt bleibt ein Stück deckungsgleich.", "Legst du die drei Stücke passend übereinander, siehst du nur noch eins.", "Jedes Stück ist genau ein Viertel der Karte, auch wenn man es ihm nicht ansieht."][level - 1],
  });
}

export const schatzkarteZerteilen = raetselBlock("knobel-kong-karte", erzeuge);
