// knobel-kommaverschiebung: Die Kommaflöhe. Weggehüpfte Kommas so zurücksetzen, dass die Rechnung wieder stimmt.
import { bruchrechnen, knobelAufgabe, kommaText, type Stand } from "@schule/luecken/src/content/knobel";
import { mitKomma, seiten, type KommaBrett } from "@schule/luecken/src/content/knobel/art-komma";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";
import { merke } from "../knobel-k5-raetsel/suche";

const liste = (text: string) => text.split("|").map((s) => s.trim());
const KLEIN = liste(`76·3+543=5658 | 208·3−389=5851 | 193·4=599−5218 | 98·3=927−8976 | 299·8=122+227 | 48·3=405−3906 | 72·9=746−6812 | 139·3+306=4476 | 191·3=682−6247
  | 111·2=561+1659 | 31·8=238+2242 | 182·3=621+4839 | 279·3=879+7491 | 342·7−175=644 | 362·2=459+6781 | 91·9=163+8027 | 224·2=345+4135 | 58·6+533=5678
  | 261·4−734=9706 | 56·9+864=5904 | 393·3=745−6271 | 202·9=745−5632 | 23·4+408=9608 | 251·3+581=8111 | 47·8=936+2824 | 231·9=765−5571 | 249·3=651−5763
  | 284·6=568−3976 | 304·3−518=8602 | 125·2+266=2766 | 274·7+433=6248 | 391·6+697=9316 | 297·2=536+5404 | 199·6=168−486 | 66·2−116=1204 | 255·3+378=8028
  | 361·4=936−7916 | 62·6+356=4076 | 286·2−442=5278 | 142·7−848=9092 | 282·2=742+4898 | 128·3+806=119 | 68·8=758+4682 | 171·6−613=9647 | 247·3−348=7062`);
const GROSS = liste(`132·15=823−8032 | 65·18+563=5747 | 235·14+458=4909 | 144·15+443=4646 | 155·16+871=8958 | 234·15+445=4801 | 115·18=753−7323 | 146·15+581=6029
  | 138·25+758=7925 | 112·25=648−6452 | 145·16+347=3702 | 145·22=857−8251 | 212·15=567−5352 | 205·16+856=8888 | 185·12+804=8262 | 124·15=291−2724
  | 255·14+151=1867 | 154·15=334−3109 | 108·15=966−9498 | 216·15=648−6156 | 135·12=543−5268 | 234·15+84=8751 | 135·16=182−1604 | 44·15+133=1396
  | 152·15+733=7558 | 165·12=293−2732 | 95·18+455=4721 | 35·12=158−1538 | 186·15=653−6251 | 95·22=582−5611`);
const FUENF = liste(`45·12+541=926+4538 | 275·4+292=381+3639 | 132·3+713=262+4906 | 101·7+326=409−3057 | 29·25+264=851+6663 | 192·9+223=518−3229 | 164·3+978=397+6302
  | 58·11−215=384+5781 | 201·6−552=696+4548 | 337·4−892=203+4357 | 208·6+151=735−5951 | 163·3+324=254+3475 | 88·11−934=907+7839 | 75·15+308=293+114
  | 63·12+711=939+6927 | 327·7+794=484+5389 | 374·4+886=863−6248 | 172·4+804=156−6872 | 119·15+25=885−6815 | 299·3+131=718−6152 | 74·12+126=779−6776
  | 201·8−865=592+9295 | 152·6+379=942−8129 | 69·15+787=928+1857 | 132·4−495=811+3974 | 48·11+897=32−1775 | 355·4−408=572+8072 | 203·3+814=518−3757
  | 76·25−797=138+4403 | 102·9−821=377+7982 | 132·7+881=793+1804 | 313·6+203=997+9013 | 98·12−38=878+7082 | 203·6−963=875+1675 | 51·11+75=209+7852
  | 299·3−217=296+8457 | 313·3−533=134+8723 | 299·7+994=701+5023 | 259·9+825=425−1094 | 18·12+589=61−5295 | 13·12+922=571−4632 | 87·12+379=749+4085
  | 168·4−649=441+6611 | 53·12−433=49+1027 | 31·15+828=699−1512`);

const brettAus = (text: string): KommaBrett => ({ art: "komma", zahlen: text.match(/\d+/g)!, zeichen: text.match(/[^\d]/g)! });
/** Alle Setzungen, bei denen beide Seiten gleich und nicht negativ sind; die mit den wenigsten Kommas zuerst */
const loesungenVon = merke((text: string): number[][] => {
  const brett = brettAus(text), out: number[][] = [];
  const setze = (vor: number[]) => {
    if (vor.length < brett.zahlen.length) { for (let k = 0; k < brett.zahlen[vor.length].length; k++) setze([...vor, k]); return; }
    const [l, r] = seiten(brett, vor);
    if (l[0] >= 0 && bruchrechnen.gleich(l, r)) out.push(vor);
  };
  setze([]);
  return out.sort((a, b) => a.filter(Boolean).length - b.filter(Boolean).length);
});
const ANZAHL = ["", "Ein Floh", "Zwei Flöhe", "Drei Flöhe", "Vier Flöhe", "Fünf Flöhe"];

function erzeuge(level: Level, rng: Rng): Draft {
  const text = pick(rng, level === 1 ? KLEIN : level === 2 ? GROSS : FUENF), brett = brettAus(text), loesungen = loesungenVon(text), muster = loesungen[0], n = brett.zahlen.length, ist = brett.zeichen.indexOf("=");
  const stand = (vor: number[]): Stand => ({ art: "komma", vor }), zahl = (vor: readonly number[], i: number) => mitKomma(brett.zahlen[i], vor[i]);
  const verrat = (vor: number[]) => `Bei einer Lösung heißt die letzte Zahl ${zahl(vor, n - 1)}${vor[n - 1] ? "" : ", ganz ohne Komma"}.`;
  const [a, b] = brett.zahlen.map(Number), [links, rechts] = seiten(brett, muster), seite = (von: number, bis: number) => muster.slice(von, bis).map((_, k) => `${k ? `${brett.zeichen[von + k - 1]} ` : ""}${zahl(muster, von + k)}`).join(" ");
  const [fa, fb] = [0, 1].map((i) => (muster[i] ? brett.zahlen[i].length - muster[i] : 0)), produkt = kommaText(bruchrechnen.bruch(a * b, 10 ** (fa + fb)));
  return knobelAufgabe({
    frage: "Aus dieser Rechnung sind Kommas gehüpft. Wie viele, weiß niemand. Setze sie so, dass die Rechnung stimmt.",
    brett, loesung: stand(muster), formeln: true,
    regeln: [{ r: "komma.gleich" }],
    regelzeile: "In jede Zahl passt höchstens ein Komma. Manche Zahlen hatten keins.",
    ablauf: { dauer: 1.3 },
    tipps: [
      "Rechne das Malnehmen einmal ohne Komma. Diese Ziffern bleiben.",
      level === 1 ? "Schau auf die letzten Ziffern. Welche Zahlen brauchen gleich viele Stellen nach dem Komma?" : level === 2 ? "Überschlage: Wie groß können beide Seiten nur sein?" : "Überschlage beide Seiten. Auch die letzten Ziffern müssen zusammenpassen.",
      verrat(muster),
    ],
    tippJeLoesung: loesungen.map((l) => ({ loesung: stand(l), tipp: verrat(l) })),
    weg: [
      { titel: "Einmal malnehmen", text: "Ohne Kommas gerechnet. Die Ziffern bleiben, egal wo die Kommas sitzen.", rechnung: [`${a} · ${b} = ${a * b}`] },
      { titel: "Größe und letzte Ziffern", text: `Beide Seiten müssen ungefähr gleich groß sein, und die letzten Ziffern müssen passen. Das geht mit dem Produkt ${produkt}.`, rechnung: [`${zahl(muster, 0)} · ${zahl(muster, 1)} = ${produkt}`] },
      { titel: "Beide Seiten nachrechnen", text: "Links und rechts kommt dasselbe heraus.", rechnung: [`${seite(0, ist + 1)} = ${kommaText(links)}`, ...(ist + 2 < n ? [`${seite(ist + 1, n)} = ${kommaText(rechts)}`] : [])] },
    ],
    ueberraschung: "Alle Kommas sitzen, und die Rechnung stimmt wieder.",
    ueberraschungen: [...new Set(loesungen.map((l) => l.filter(Boolean).length))].map((k) => ({ text: `${ANZAHL[k]} an der richtigen Stelle, und die Rechnung stimmt wieder.`, wenn: [{ r: "komma.genau", anzahl: k }] })),
  });
}

export const kommafloehe = raetselBlock("knobel-kommaverschiebung", erzeuge);
