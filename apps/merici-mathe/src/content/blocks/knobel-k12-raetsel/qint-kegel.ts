// knobel-qint-kegel: Auf der Drehbank. Eine Blechplatte in zwei Stücke zersägen, die beim Drehen gleich viel Rauminhalt ergeben (Volumen als Summe von Ringen).
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { ACHSWORT, type DrehbankBrett, type DrehbankStand, type Drehachse, istBlech, ortVon, rauminhalt } from "@schule/luecken/src/content/knobel/art-drehbank";
import type { Level, Rng } from "../../types";
import { coin, type Draft, pick, raetselBlock } from "../util-knobel5";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";

/** Spalten und Reihen (u = Achse unten, sonst links; nur Stufe 1) . Platte . alle Lösungen (rotes Stück), als Zahlen zur Basis 36: Bit 0 = Kästchen oben links, dann zeilenweise */
const RAETSEL: Record<Level, string> = {
  1: `55.9zf20.9nt9c.9i76o.4iei0 54u.mh0v.mg3s.m3s1.ma3l.mae9.mdk1.mdqg 55.83tha.2myym.52pq.2mvwe 55.6ui93.6iqg3.6inaf.1alt3 55.j9wj5.8ypcx.3ywv5.8t3a9.8yj8h 55.jwd4e.9l012.9fdri.4fl9q
    55.9idwv.9i59j.9fajz.9dw1b.9f90v.9i6xt.9i27b.9gnon 54u.lrst.lr35.lr8h.lrfl.lrm8 55u.4ok58.4oew0.4oi6o.4of34.4of8g.4oiz4.4o0kg.4o3ts.4ogls 55.jcpko.j6jq8.isokg.1e7aw.3taig 55.jsuej.1zpbf.4esiz.1wzcb
    54.mgvy.lxia.lucm.29ku.4zjy 55.jcd0s.iv84k.ivba8.isi5g 54.mfhr.lvtz.aqgf.lvxf.lsrr.akbz.2bcf 55u.j9uyi.j9eg2.j9krm.j9l4g 54u.mapr.ma03.lxnl.mae0.m7fl.m7g0.m9w0
    55.jygoo.9n088.jmokg.jh2hs.4hofs.jh8m8.25ko8.9euaw 55.jnl65.20df1.4fgml.jhp41.jew2p.rgtp.4e3n1.jez4x.oqul.1wagd 54u.mh33.mgo0.mgv4.mgyo.mh0g.mh1c 54.mepr.lv53.50cf.at43
    55u.jqr8u.jqlmw.jqfky.jqg3s.jp7vk.jq4iq 54u.b8j3.b7tt.b7vl.b869.b8co.b59c.b6w0.b7pc 54.5m9r.58vj.5lk3.4zgf.26f3.597l.4y5r 54.b8hr.arzj.52kf.29j3.4zi7.avc3.alv3 55u.jyb5d.jy5g0.jve3l.jvehc.jmp7l
    55.jmj8r.jg92b.jj3oj.jgdnn 55.99lof.99277.98z1j.8s48v.8y02p.98z4z 54.mfi6.atm6.lvxi.514u.atwi.2ei6.akfi 55u.j96un.j94eg.j92rs.j8nkx.j8x29.j8nmp.j3e1s 55.jcd06.iv83q.ivb5y.isi4m`,
  2: `54.m4fy.lyzq 54.mh2j.m23n.m6ub 54.lolr.lb9f 54.kd0f.jzur 54.m96n.m59j 54.mglb.m5b7 54.aj91.afdt 54.aigu.a5b6 54.iynz.ilgj 54.mfv3.lwlf 54.lecf.l7er 54.a6lr.a5ur 54.mg63.m62r 54.94n3.93xf.8rkx
    54.arxa.ar7q 54.kato.jr9g 44.1eda.1cmq 54.70n3.702r 54.lkdb.l7b7 54.8rnh.8rc1 54.mfcf.m59f 54.5kof.5jxf 54.mfhi.lyzm 54.aj4e.a5vm 54.lf3r.lb8j 54.lxj3.lso3 54.mgh3.lu8x 54.l2h4.jk8 44.na7.n69
    54.23jz.234x`,
  3: `55.4zpir.4y2ar 55.hghof.h4w2p 55.jz1mi.jsw2q 55.jnx7i.jhrk2 55.i2cj3.hw6xv 55.8p8n0.jks 55.9oc1i.9nvj6 55.jygnu.jpepu 55.9vdkf.9uu01 55.jxrql.jlzxd 55.4y9dr.4xw4h 55.i3rcr.hxter 55.jcg33.j0uap
    55.9aaqy.99mqq 55.76gh9.76335 55.8qn3i.blse 55.9vzlr.9vg81 55.jmj0f.jlwrn 55.9ypru.9y99e 55.hxfxh.hlu01.hwt41 55.j0dxb.ixb37 55.iynjb.ixzj7 55.2ss7i.2soci 55.2hszg.d5o 55.9d3a4.99nlw 55.4o5hb.4nyxt
    55.9o06g.a6g 55.hsien.hruhv 55.99l2m.98yci 55.jc9up.j3ndt`,
};
interface Vorlage { platte: string[]; achse: Drehachse; loesungen: number[][] }
/** Zeilen (von oben) gespiegelt oder an der Diagonalen durch die Ecke unten links gekippt: dabei tauschen die Achsen */
const kippe = <T>(z: T[][]): T[][] => Array.from({ length: z[0].length }, (_, y) => Array.from({ length: z.length }, (_, x) => z[z.length - 1 - x][z[0].length - 1 - y]));

function lies(text: string): Vorlage {
  const [mass, blech, ...rot] = text.split("."), n = Number(mass[0]), m = Number(mass[1]), an = (wort: string, i: number) => (parseInt(wort, 36) >> i) & 1, felder = Array.from({ length: n * m }, (_, i) => i);
  return { platte: Array.from({ length: m }, (_, y) => felder.slice(0, n).map((x) => (an(blech, y * n + x) ? "#" : ".")).join("")), achse: mass[2] === "u" ? "unten" : "links", loesungen: rot.map((w) => felder.map((i) => (an(blech, i) ? 2 - an(w, i) : 0))) };
}

function erzeuge(level: Level, rng: Rng): Draft {
  let { platte, achse, loesungen } = lies(pick(rng, RAETSEL[level].split(/\s+/)));
  const wandle = (um: <T>(z: T[][]) => T[][]) => {
    const n = platte[0].length;
    loesungen = loesungen.map((f) => um(platte.map((_, y) => f.slice(y * n, y * n + n))).flat());
    platte = um(platte.map((z) => [...z])).map((z) => z.join(""));
  };
  // andere Fassungen: Achsen vertauscht, in Stufe 1 auch entlang der Achse gespiegelt und mit vertauschten Farben
  if (coin(rng)) { wandle(kippe); achse = achse === "unten" ? "links" : "unten"; }
  if (level === 1 && coin(rng)) wandle((z) => (achse === "links" ? [...z].reverse() : z.map((r) => [...r].reverse())));
  if (level === 1 && coin(rng)) loesungen = loesungen.map((f) => f.map((q) => (q ? 3 - q : 0)));
  const zahl = (f: number[], q: number) => f.filter((x) => x === q).length, achsen: Drehachse[] = level === 1 ? [achse] : ["unten", "links"], anzahl: [number, number] = [zahl(loesungen[0], 1), zahl(loesungen[0], 2)];
  const brett: DrehbankBrett = { art: "drehbank", platte, achsen, ...(level === 1 ? { anzahl } : {}) }, stand = (farben: number[]): DrehbankStand => ({ art: "drehbank", farben });
  // ab Stufe 2 zählt dieselbe Zerlegung auch mit vertauschten Farben
  const eigen = pick(rng, loesungen), alle = level === 1 ? loesungen : loesungen.flatMap((f) => [f, f.map((q) => (q ? 3 - q : 0))]), blech = eigen.flatMap((_, i) => (istBlech(brett, i) ? [i] : []));
  const viel = anzahl[0] > anzahl[1] ? 1 : 2, name = ["", "Rot", "Blau"], wo = (i: number) => { const { spalte, reihe } = ortVon(brett, i); return `Spalte ${spalte}, Reihe ${reihe}`; }, fern = (i: number) => { const { spalte, reihe } = ortVon(brett, i); return achse === "links" ? spalte : reihe; };
  // Stufe 1: ein Kästchen des großen Stücks weit weg von der Achse; sonst aus jedem Stück zwei Kästchen, die weit auseinanderliegen
  const aussen = (f: number[]) => blech.filter((i) => f[i] === viel).sort((a, b) => fern(b) - fern(a) || a - b)[0];
  const weit = (f: number[], q: number) => { let best = [0, 0, -1]; for (const a of blech) for (const b of blech) if (a < b && f[a] === q && f[b] === q) { const p = ortVon(brett, a), q = ortVon(brett, b), d = Math.abs(p.spalte - q.spalte) + Math.abs(p.reihe - q.reihe); if (d > best[2]) best = [a, b, d]; } return best; };
  const teil = (f: number[]) => (level === 1 ? `ist ${wo(aussen(f))} ${name[viel].toLowerCase()}.` : [f[blech[0]], 3 - f[blech[0]]].map((q) => weit(f, q).slice(0, 2).map(wo).join(" und ")).join("\n"));
  const { tipp, mehr } = tippDrei(alle, eigen, stand, (f) => (level === 1 ? `Bei jeder Lösung ${teil(f)}` : `In jedes Stück gehört eines dieser Paare:\n${teil(f)}`), (f) => (level === 1 ? `Bei einer Lösung ${teil(f)}` : `Bei einer Lösung gehört in jedes Stück eines dieser Paare:\n${teil(f)}`));
  const ganz = (a: Drehachse) => rauminhalt(brett, eigen, 1, a) * 2, laengste = Math.max(platte.length, platte[0].length), nr = Array.from({ length: level === 1 ? (achse === "links" ? platte[0].length : platte.length) : laengste }, (_, i) => i + 1), linie = level > 1 ? "Reihe oder Spalte" : achse === "links" ? "Spalte" : "Reihe";
  return knobelAufgabe({
    frage: level === 1 ? `Säge die Platte in zwei Stücke. Um die ${ACHSWORT[achse]} Achse gedreht sollen beide gleich viel Rauminhalt ergeben, obwohl Rot ${anzahl[0]} Kästchen hat und Blau ${anzahl[1]}.` : "Säge die Platte in ein rotes und ein blaues Stück. Um die untere Achse gedreht sollen beide gleich viel Rauminhalt ergeben, um die linke auch.",
    regelzeile: "Jedes Stück muss zusammenhängen. Ein Kästchen ist 1 cm breit.",
    brett, loesung: stand(eigen), formeln: true, ablauf: { dauer: level === 1 ? 2.4 : 3.8 },
    regeln: [...(level === 1 ? [{ r: "drehbank.anzahl" }] : []), { r: "drehbank.zusammen" }, { r: "drehbank.gleich" }],
    tipps: [
      level === 1 ? "Was ergibt beim Drehen mehr, ein Kästchen nah an der Achse oder eines weit weg?" : "Ein Stück nah an einer Achse ergibt dort zu wenig. Wie muss die Trennlinie laufen, damit beide Stücke nahe und ferne Kästchen haben?",
      level === 1 ? `Berechne für jede ${linie}, wie viel ein Kästchen darin beim Drehen ergibt. Jedes Stück braucht die Hälfte von allem.` : "Berechne zuerst, wie viel die ganze Platte um jede Achse ergibt. Jedes Stück braucht zweimal genau die Hälfte.",
      tipp,
    ], ...mehr,
    weg: [
      { titel: "Ringe", text: `Ein Kästchen wird beim Drehen zu einem Ring. In ${linie} ${nr.join(", ")} von der Achse aus hat er in cm³ den Rauminhalt:`, rechnung: [nr.map((i) => `${2 * i - 1}π`).join(", ")] },
      { titel: "Die Hälfte", text: `Die ganze Platte ergibt ${achsen.map((a) => `um die ${ACHSWORT[a]} Achse ${ganz(a)}π cm³`).join(" und ")}. Jedes Stück braucht also ${achsen.map((a) => `${ganz(a) / 2}π cm³`).join(" und ")}.` },
      { titel: "Trennlinie", text: level === 1 ? `${name[3 - viel]} muss mit wenigen Kästchen weit außen liegen. ${name[viel]} nimmt alles andere und gleicht den Rest aus, wie auf dem Brett.` : "Ein Stück aus lauter inneren Kästchen ist zu klein. Die Stücke müssen ineinandergreifen, wie auf dem Brett." },
    ],
    ...(level === 1 ? { ueberraschung: `${name[3 - viel]} hat weniger Kästchen, aber beim Drehen den längeren Weg. Das gleicht sich genau aus.` }
      : level === 2 ? { ueberraschung: "Der Rauminhalt ist Fläche mal Weg des Schwerpunkts um die Achse. Das nennt man die Regel von Guldin." }
        : { ueberraschungen: [{ text: "Gleich viel Rauminhalt, aber verschieden groß: Die Stücke haben {1} und {2} Kästchen.", wenn: [{ r: "drehbank.verschiedenviel" }], werte: [{ m: "drehbank.kaestchen", farbe: 1 }, { m: "drehbank.kaestchen", farbe: 2 }] }, { text: "Beide Stücke haben gleich viele Kästchen und gleich viel Rauminhalt, um beide Achsen. Ihre Schwerpunkte sind also von jeder Achse gleich weit weg." }] }),
  });
}

export const qintKegel = raetselBlock("knobel-qint-kegel", erzeuge);
