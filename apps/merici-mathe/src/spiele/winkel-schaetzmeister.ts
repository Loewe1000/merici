// Winkel-Schätzmeister (Klasse 6, Kapitel 3 Kreis und Winkel): Das Kind dreht den zweiten Schenkel nach Gefühl auf die
// genannte Größe, danach misst die App und zeigt die Abweichung. Stufe 1: spitze und stumpfe Winkel mit Hilfslinie bei 90°
// und 180°. Stufe 2: ohne Hilfslinie, gedrehte Lage, auch rechter und gestreckter Winkel. Stufe 3: überstumpfe Winkel,
// genannt über Ergänzungswinkel, Uhr und Vollwinkel.
import { ganzZwischen, mische, waehle, zahlText, type Zufall, type ZielRunde } from "./zielschuss";


const grad = (w: number) => `${zahlText(w)}°`;

/** Fixpunkte für den Denkanstoß: Winkel und Name */
const MERKWINKEL: { w: number; name: string }[] = [
  { w: 0, name: "" },
  { w: 30, name: "" },
  { w: 45, name: "" },
  { w: 60, name: "" },
  { w: 90, name: "ein rechter Winkel" },
  { w: 120, name: "" },
  { w: 135, name: "" },
  { w: 150, name: "" },
  { w: 180, name: "ein gestreckter Winkel" },
  { w: 210, name: "" },
  { w: 225, name: "" },
  { w: 240, name: "" },
  { w: 270, name: "drei Viertel vom Vollwinkel" },
  { w: 300, name: "" },
  { w: 315, name: "" },
  { w: 330, name: "" },
  { w: 360, name: "ein Vollwinkel" },
];

/** „65° liegt zwischen 60° und 90°. Er ist kleiner als ein rechter Winkel.“ */
export function winkelTipp(w: number): string {
  const benannt = MERKWINKEL.find((m) => m.w === w && m.name);
  if (benannt) return `${grad(w)} ist ${benannt.name}.`;
  const hi = MERKWINKEL.find((m) => m.w > w) as { w: number };
  const lo = [...MERKWINKEL].reverse().find((m) => m.w < w) as { w: number };
  const art = w < 90 ? "Er ist kleiner als ein rechter Winkel."
    : w < 180 ? "Er ist größer als ein rechter und kleiner als ein gestreckter Winkel."
    : "Er ist größer als ein gestreckter Winkel.";
  return `${grad(w)} liegt zwischen ${grad(lo.w)} und ${grad(hi.w)}. ${art}`;
}

function artText(w: number): string {
  if (w < 90) return "einen spitzen Winkel";
  if (w === 90) return "einen rechten Winkel";
  if (w < 180) return "einen stumpfen Winkel";
  if (w === 180) return "einen gestreckten Winkel";
  return "einen überstumpfen Winkel";
}

interface Ziel { w: number; aufgabe: string; extra?: string; uhr?: true }

function ziele(stufe: 1 | 2 | 3, rnd: Zufall): Ziel[] {
  const verschieden = (xs: number[], x: number) => xs.every((y) => Math.abs(y - x) >= 10);
  const zieheWinkel = (von: number, bis: number, schon: number[]): number => {
    let w = 0;
    do { w = ganzZwischen(rnd, von / 5, bis / 5) * 5; } while (w === 90 || w === 180 || !verschieden(schon, w));
    return w;
  };
  const ws: number[] = [];
  if (stufe === 1) {
    for (const [von, bis] of [[15, 80], [15, 80], [100, 170], [100, 170], [20, 160]]) ws.push(zieheWinkel(von, bis, ws));
    return mische(rnd, ws).map((w) => ({ w, aufgabe: `Stelle einen Winkel von ${grad(w)} ein.` }));
  }
  if (stufe === 2) {
    for (const [von, bis] of [[15, 80], [100, 170], [15, 170], [15, 170]]) ws.push(zieheWinkel(von, bis, ws));
    ws.push(waehle(rnd, [90, 180]));
    return mische(rnd, ws).map((w) => ({
      w,
      aufgabe: w === 90 || w === 180 ? `Stelle ${artText(w)} ein.` : `Stelle ${artText(w)} von ${grad(w)} ein.`,
    }));
  }
  // Stufe 3: überstumpfe Winkel, auf vier Arten genannt
  const arten = mische(rnd, ["direkt", "ergaenzung", "uhr", "vollwinkel", "direkt"]);
  const out: Ziel[] = [];
  for (const art of arten) {
    let z: Ziel;
    let w = 0;
    do {
      if (art === "direkt") {
        w = ganzZwischen(rnd, 190 / 5, 350 / 5) * 5;
        z = { w, aufgabe: `Stelle einen überstumpfen Winkel von ${grad(w)} ein.` };
      } else if (art === "ergaenzung") {
        const kl = ganzZwischen(rnd, 20 / 5, 160 / 5) * 5;
        w = 360 - kl;
        z = { w, aufgabe: `Ein Winkel misst ${grad(kl)}. Stelle seinen Ergänzungswinkel zu 360° ein.`, extra: `Rechne 360° minus ${grad(kl)}.` };
      } else if (art === "uhr") {
        const min = ganzZwischen(rnd, 31, 59);
        w = min * 6;
        z = { w, uhr: true, aufgabe: `Der Minutenzeiger läuft ${min} Minuten. Stelle den überstrichenen Winkel ein.`, extra: `Ein Minutenzeiger überstreicht 6° in jeder Minute. Rechne ${min} mal 6°.` };
      } else {
        const n = waehle(rnd, [5, 8, 9, 10, 12]);
        const k = ganzZwischen(rnd, Math.floor(n / 2) + 1, n - 1);
        w = (360 / n) * k;
        z = { w, aufgabe: `Teile den Vollwinkel in ${n} gleiche Teile. Stelle ${k} Teile ein.`, extra: `Rechne 360° : ${n}. Nimm das Ergebnis mal ${k}.` };
      }
    } while (w <= 185 || w >= 355 || !verschieden(out.map((o) => o.w), w));
    out.push(z);
  }
  return out;
}

export function winkelRunden(stufe: 1 | 2 | 3, rnd: Zufall = Math.random): ZielRunde[] {
  return ziele(stufe, rnd).map((z): ZielRunde => {
    let basis = 0;
    if (stufe > 1) do { basis = ganzZwischen(rnd, 0, 23) * 15; } while (basis % 90 === 0);
    let drehsinn: 1 | -1 = stufe === 1 ? 1 : rnd() < 0.5 ? 1 : -1;
    if (z.uhr) drehsinn = -1; // ein Zeiger läuft im Uhrzeigersinn
    const tipp = z.extra ? `${z.extra} ${winkelTipp(z.w)}` : winkelTipp(z.w);
    return {
      art: "winkel",
      aufgabe: z.aufgabe,
      ziel: z.w,
      zielText: grad(z.w),
      von: 0,
      bis: 360,
      marken: [],
      striche: [],
      schritt: [1, 5],
      toleranz: stufe === 1 ? [5, 10, 20] : stufe === 2 ? [4, 8, 15] : [6, 12, 25],
      stellen: 0,
      einheit: "°",
      tipp,
      basis,
      drehsinn,
      spiegel: z.w <= 180,
      hilfslinien: stufe === 1 ? [{ wert: 90, text: "90°" }, { wert: 180, text: "180°" }] : [],
    };
  });
}
