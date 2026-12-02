import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Anzeige } from "../../../content/kodier/aufgaben";
import { diagrammText } from "../../../content/kodier/anzeigen";
import "./kodier.css";
import "./bausteine.css";
import "./diagramm.css";

type Props = Omit<Extract<Anzeige, { art: "diagramm" }>, "art">;

/** Breiteste Darstellung (px). Darunter folgt das Diagramm der verfügbaren Breite. */
const B_MAX = 640;
/** Schmalste Darstellung (px), damit Achsen und Rubriken auch auf dem Handy lesbar bleiben */
const B_MIN = 260;
/** Schriftgrößen in Pixeln: Das Diagramm wird 1:1 gezeichnet (die Zeichenfläche ist so breit wie der Bildschirmplatz), die Schrift bleibt also so groß wie der Fließtext. */
const FS = { zahl: 15, achse: 15, rubrik: 16, wert: 16 } as const;
/** Mittlere Zeichenbreite der Schrift im Verhältnis zur Schriftgröße (für Platzberechnung und Umbruch von Rubriken) */
const ZEICHEN = 0.56;

const useLayoutEffektSicher = typeof window !== "undefined" ? useLayoutEffect : useEffect;

/** Ein schöner Achsenschritt (1, 2, 5, 10, 20, 50 …), sodass es höchstens `maxLinien` Linien gibt */
function achsenSchritt(spanne: number, maxLinien: number): number {
  for (const s of [1, 2, 5, 10, 20, 25, 50, 100, 200, 500, 1000]) if (spanne / s <= maxLinien) return s;
  return 1000;
}

const zahl = (w: number) => String(w).replace(".", ",");
const textBreite = (t: string, fs: number) => Math.ceil(t.length * fs * ZEICHEN);

/** Bricht eine Rubrik an Leerzeichen in Zeilen, die höchstens `maxZeichen` lang sind (ein langes Wort bleibt ganz) */
function umbrechen(text: string, maxZeichen: number): string[] {
  const zeilen: string[] = [];
  let zeile = "";
  for (const wort of text.split(" ")) {
    if (zeile && (zeile + " " + wort).length > maxZeichen) {
      zeilen.push(zeile);
      zeile = wort;
    } else zeile = zeile ? zeile + " " + wort : wort;
  }
  if (zeile) zeilen.push(zeile);
  return zeilen;
}

/**
 * Diagramm aus Daten: Säulen, Linie oder Kreis. Die Zeichenfläche misst die verfügbare Breite (bis 640 px) und zeichnet 1:1,
 * damit Achsenwerte, Rubriken und Werte nie kleiner werden als der Fließtext (iPad, Beamer). Werte stehen auch im Text für
 * Screenreader (diagrammText).
 */
export default function DiagrammAnzeige({ typ, daten, einheit, achse, min = 0, max, schritt, werteZeigen, unterschrift }: Props) {
  const beschreibung = diagrammText({ typ, daten, einheit, min, unterschrift });
  const einheitText = einheit ? ` ${einheit}` : "";
  const rahmen = useRef<HTMLElement>(null);
  const [breite, setBreite] = useState(B_MAX);
  useLayoutEffektSicher(() => {
    const el = rahmen.current;
    if (!el) return;
    const messen = () => {
      const w = Math.floor(el.getBoundingClientRect().width);
      // innerhalb eines gezoomten Elternelements (Beamer) misst getBoundingClientRect die gezoomte Breite; clientWidth nicht
      const innen = el.clientWidth || w;
      if (innen > 0) setBreite(Math.max(B_MIN, Math.min(B_MAX, innen)));
    };
    messen();
    if (typeof ResizeObserver === "undefined") return;
    const beobachter = new ResizeObserver(messen);
    beobachter.observe(el);
    return () => beobachter.disconnect();
  }, []);
  const B = breite;
  const bild =
    typ === "kreis" ? kreis(B, daten, einheitText) : achsenDiagramm(B, typ, daten, min, max, schritt, achse ?? einheit, !!werteZeigen);
  return (
    <figure className="kd-comp kd-dg" ref={rahmen}>
      <svg className="kd-dg__bild" viewBox={`0 0 ${B} ${bild.hoehe}`} width={B} height={bild.hoehe} role="img" aria-label={beschreibung}>
        {bild.inhalt}
      </svg>
      {unterschrift && <figcaption className="kd-dg__unter">{unterschrift}</figcaption>}
    </figure>
  );
}

function achsenDiagramm(B: number, typ: "saeulen" | "linie", daten: Props["daten"], min: number, max: number | undefined, schritt: number | undefined, achse: string | undefined, werte: boolean) {
  const H = Math.max(300, Math.min(400, Math.round(B * 0.64)));
  const groesst = Math.max(...daten.map((d) => d.wert));
  // so viele Linien, dass zwischen zwei Linien mindestens 24 px Platz sind (Schrift 15 px)
  const grobHoehe = H - 34 - 60;
  const s = schritt ?? achsenSchritt(Math.max(1, (max ?? groesst) - min), Math.max(4, Math.floor(grobHoehe / 24)));
  const oben = max ?? Math.ceil(groesst / s) * s;
  const ticks: number[] = [];
  for (let t = min; t <= oben + 1e-9; t += s) ticks.push(Math.round(t * 1e6) / 1e6);
  const breitesterTick = Math.max(...ticks.map((t) => zahl(t).length));
  const links = 16 + Math.ceil(breitesterTick * FS.zahl * 0.6) + 8;
  const rechts = 16;
  const breite = B - links - rechts;
  const band = breite / daten.length;
  // Rubriken: so viel Platz je Säule, Umbruch an Leerzeichen; ein langes Wort verkleinert die Schrift ein wenig (nie unter 13 px)
  const laengstesWort = Math.max(...daten.flatMap((d) => d.rubrik.split(" ").map((w) => w.length)));
  const fsRubrik = Math.max(13, Math.min(FS.rubrik, Math.floor((band - 4) / (Math.max(1, laengstesWort) * ZEICHEN))));
  const maxZeichen = Math.max(laengstesWort, Math.floor((band - 4) / (fsRubrik * ZEICHEN)));
  // Passt auch das längste Wort nicht in eine Säulenbreite, stehen die Rubriken schräg (45 Grad), statt sich zu überlappen
  const schraeg = laengstesWort * fsRubrik * ZEICHEN > band - 4;
  const rubriken = daten.map((d) => (schraeg ? [d.rubrik] : umbrechen(d.rubrik, maxZeichen)));
  const zeilenMax = Math.max(...rubriken.map((r) => r.length));
  const zeilenHoehe = Math.round(fsRubrik * 1.2);
  const kopfHoehe = achse ? 36 : 22;
  const laengsteRubrik = Math.max(...daten.map((d) => d.rubrik.length));
  const unten = schraeg ? 14 + Math.ceil(laengsteRubrik * fsRubrik * ZEICHEN * 0.72) + 8 : 14 + zeilenMax * zeilenHoehe + 6;
  const hoehe = H - kopfHoehe - unten;
  const y = (w: number) => kopfHoehe + hoehe * (1 - (w - min) / (oben - min));
  const x = (i: number) => links + band * (i + 0.5);
  const saeulenBreite = Math.min(band * 0.6, 90);
  const inhalt = (
    <>
      {achse && (
        <text x={6} y={18} textAnchor="start" className="kd-dg__achse">
          {achse}
        </text>
      )}
      {ticks.map((t) => (
        <g key={t}>
          <line x1={links} x2={B - rechts} y1={y(t)} y2={y(t)} className={t === min ? "kd-dg__basis" : "kd-dg__gitter"} />
          <text x={links - 8} y={y(t) + 5} textAnchor="end" className="kd-dg__zahl">
            {zahl(t)}
          </text>
        </g>
      ))}
      {typ === "saeulen" &&
        daten.map((d, i) => (
          <g key={i}>
            <rect x={x(i) - saeulenBreite / 2} y={y(d.wert)} width={saeulenBreite} height={Math.max(0, y(min) - y(d.wert))} className="kd-dg__saeule" />
            {werte && (
              <text x={x(i)} y={y(d.wert) - 7} textAnchor="middle" className="kd-dg__wert">
                {zahl(d.wert)}
              </text>
            )}
          </g>
        ))}
      {typ === "linie" && (
        <>
          <polyline points={daten.map((d, i) => `${x(i)},${y(d.wert)}`).join(" ")} className="kd-dg__linie" fill="none" />
          {daten.map((d, i) => (
            <g key={i}>
              <circle cx={x(i)} cy={y(d.wert)} r={6} className="kd-dg__punkt" />
              {werte && (
                <text x={x(i)} y={y(d.wert) - 12} textAnchor="middle" className="kd-dg__wert">
                  {zahl(d.wert)}
                </text>
              )}
            </g>
          ))}
        </>
      )}
      {rubriken.map((zeilen, i) => (
        <text
          key={i}
          x={schraeg ? x(i) + 4 : x(i)}
          y={y(min) + 20}
          textAnchor={schraeg ? "end" : "middle"}
          transform={schraeg ? `rotate(-45 ${x(i) + 4} ${y(min) + 20})` : undefined}
          className="kd-dg__rubrik"
          style={{ fontSize: fsRubrik }}
        >
          {zeilen.map((z, k) => (
            <tspan key={k} x={x(i)} dy={k === 0 ? 0 : zeilenHoehe}>
              {z}
            </tspan>
          ))}
        </text>
      ))}
    </>
  );
  return { inhalt, hoehe: H };
}

function kreis(B: number, daten: Props["daten"], einheit: string) {
  const summe = daten.reduce((a, d) => a + d.wert, 0);
  // Je Stück zwei Zeilen neben dem Stück: Name, darunter Wert mit Einheit
  const zeilen = daten.map((d) => ({ name: d.rubrik, wert: `${zahl(d.wert)}${einheit}` }));
  const labelBreite = Math.max(...zeilen.flatMap((z) => [textBreite(z.name, FS.rubrik), textBreite(z.wert, FS.wert) + 6]));
  const hSeite = Math.max(300, Math.min(420, Math.round(B * 0.66)));
  const rSeite = Math.min(150, (B - 2 * labelBreite - 40) / 2, (hSeite - 120) / 2);
  // Zu schmal für Beschriftungen neben dem Kreis: ein größerer Kreis mit einer Legende darunter (Farbfeld, Name und Wert)
  const legende = rSeite < 85;
  const r = legende ? Math.min(130, (B - 40) / 2) : rSeite;
  const zeile = 28;
  const H = legende ? Math.round(2 * r + 36 + daten.length * zeile + 10) : hSeite;
  const cx = B / 2;
  const cy = legende ? r + 18 : H / 2;
  let winkel = -Math.PI / 2;
  const inhalt = (
    <>
      {daten.map((d, i) => {
        const bogen = (d.wert / summe) * Math.PI * 2;
        const a0 = winkel;
        const a1 = winkel + bogen;
        winkel = a1;
        const mitte = (a0 + a1) / 2;
        const p = (a: number, rr: number) => `${cx + Math.cos(a) * rr} ${cy + Math.sin(a) * rr}`;
        const lx = cx + Math.cos(mitte) * (r + 12);
        const ly = cy + Math.sin(mitte) * (r + 12);
        const c = Math.cos(mitte);
        const anker = c > 0.3 ? "start" : c < -0.3 ? "end" : "middle";
        // Zweizeiliger Block: bei Stücken oben liegt er über dem Rand, bei Stücken unten darunter, sonst mittig neben dem Rand
        const oben = ly - 20 + Math.sin(mitte) * 20;
        const pfad = daten.length === 1 ? undefined : `M ${cx} ${cy} L ${p(a0, r)} A ${r} ${r} 0 ${bogen > Math.PI ? 1 : 0} 1 ${p(a1, r)} Z`;
        const ly2 = 2 * r + 36 + i * zeile;
        return (
          <g key={i}>
            {pfad ? <path d={pfad} className="kd-dg__stueck" data-farbe={i % 6} /> : <circle cx={cx} cy={cy} r={r} className="kd-dg__stueck" data-farbe={0} />}
            {legende ? (
              <>
                <rect x={20} y={ly2 - 15} width={18} height={18} rx={3} className="kd-dg__stueck" data-farbe={i % 6} />
                <text x={48} y={ly2} className="kd-dg__rubrik">
                  {zeilen[i].name}:{" "}
                  <tspan className="kd-dg__wert">{zeilen[i].wert}</tspan>
                </text>
              </>
            ) : (
              <>
                <text x={lx} y={oben + 15} textAnchor={anker} className="kd-dg__rubrik">
                  {zeilen[i].name}
                </text>
                <text x={lx} y={oben + 35} textAnchor={anker} className="kd-dg__wert">
                  {zeilen[i].wert}
                </text>
              </>
            )}
          </g>
        );
      })}
    </>
  );
  return { inhalt, hoehe: H };
}
