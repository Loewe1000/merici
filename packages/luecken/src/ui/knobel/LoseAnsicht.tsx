// Ansicht der Brettart „lose“: oben die Lose mit Augenzahlen und Preis (antippen oder − und +), unten je Augenzahl eine Säule für den Gewinn. Die Säulen
// stehen erst nach „Prüfen“ da: Der Würfel läuft durch 1 bis 6, erst geht der Einsatz ab, dann kommen die Auszahlungen dazu.
import type { KeyboardEvent } from "react";
import { einsatz, gewinne, losName, type LoseBrett, type LoseStand } from "../../content/knobel/art-lose";
import { teil, useAblauf, useLage } from "./lage";
import { masse, type BrettProps } from "./typen";
import "./lose.css";

const W = 366, KOPF = 24, PLATZ = 16, FUSS = 32;
const AUGEN = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
/** Höhe des Säulenbilds: neben fünf Zeilen mit Knöpfen bleibt am Handy weniger Platz */
const plot = (b: LoseBrett) => (b.bis === 1 && b.von === 0 ? 88 : 60);
/** Höhe des Bretts in Handypixeln */
const hoehe = (b: LoseBrett) => (b.bis === 1 && b.von === 0 ? Math.ceil(b.lose.length / 2) * 52 : b.lose.length * 48) + 4 + KOPF + 2 * PLATZ + plot(b) + FUSS;

/** Würfelseite, Mitte bei x, y */
export const Wuerfelseite = ({ x, y, g, zahl, klasse = "" }: { x: number; y: number; g: number; zahl: number; klasse?: string }) => (
  <g className={`lo-wuerfel ${klasse}`} transform={`translate(${x} ${y}) scale(${g / 24})`} aria-hidden="true">
    <rect x={-12} y={-12} width={24} height={24} rx={5} />
    {AUGEN[zahl].map((k) => <circle key={k} cx={((k % 3) - 1) * 6.4} cy={(Math.floor(k / 3) - 1) * 6.4} r={2.5} />)}
  </g>
);
const euro = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${Math.abs(n)} €`;

export default function LoseAnsicht({ brett, stand, onStand }: BrettProps<LoseBrett>) {
  const { lose, von, bis } = brett, { zahl } = stand, tippen = bis === 1 && von === 0, H = hoehe(brett), PLOT = plot(brett), BILD = KOPF + 2 * PLATZ + PLOT + FUSS, OBEN = H - BILD, t = useAblauf(), { geprueft } = useLage();
  const setze = (i: number, n: number) => { if (n >= von && n <= bis) onStand?.({ art: "lose", zahl: zahl.map((x, j) => (j === i ? n : x)) } satisfies LoseStand); };
  const knopf = (name: string, tun: () => void, an?: boolean) => ({
    role: "button", "aria-label": name, "aria-pressed": an, tabIndex: onStand ? 0 : undefined, onClick: tun,
    onKeyDown: (e: KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); tun(); } },
  });

  // ---- Gewinne: laufend im Film, danach fest, nach einer Änderung blass der zuletzt geprüfte Einkauf ----
  const alt = t === null && geprueft?.art === "lose" ? geprueft.zahl : null, gezeigt = t === null ? alt : zahl, g = gezeigt ? gewinne(brett, gezeigt) : null, kosten = gezeigt ? einsatz(brett, gezeigt) : 0;
  const oben = Math.max(6, ...(g ?? []), -kosten), unten = Math.max(6, ...(g ?? []).map((x) => -x), kosten), je = PLOT / (oben + unten), NULL_Y = OBEN + KOPF + PLATZ + oben * je;
  const lauf = t === null || t >= 1 ? 6 : t * 6, jetzt = t !== null && t < 1 ? Math.min(6, Math.floor(lauf) + 1) : 0, D = W / 6;
  const preis = einsatz(brett, zahl), geld = preis < 0 ? `Du bekommst ${-preis} €` : `Du bezahlst ${preis} €`;
  const seiten = (l: LoseBrett["lose"][number], x: number, y: number, dabei: boolean) => l.zahlen.map((z, k) => <Wuerfelseite key={z} x={x + k * 27} y={y} g={24} zahl={z} klasse={jetzt === z && dabei ? "jetzt" : ""} />);

  return (
    <div className="knb knb-lose" style={masse(W / 40, H / 40)}>
      <svg className="knb-svg" viewBox={`0 0 ${W} ${H}`} role="group" aria-label={`Lose und Gewinn je Augenzahl. ${geld}.${g && t !== null && t >= 1 ? ` Gewinn bei 1 bis 6: ${g.map(euro).join(", ")}.` : ""}`}>
        {lose.map((l, i) => {
          const n = zahl[i], name = `Los ${losName(l)} für ${l.preis} €`;
          if (tippen) {
            const x = (i % 2) * 185, y = Math.floor(i / 2) * 52;
            return (
              <g key={i} className={"lo-karte tippbar" + (n ? " da" : "")} {...knopf(name, () => setze(i, n ? 0 : 1), n > 0)}>
                <rect x={x + 1.5} y={y + 1.5} width={178} height={46} rx={11} />
                {seiten(l, x + 22, y + 24.5, n > 0)}
                <text className="preis" x={x + 144} y={y + 25}>{l.preis} €</text>
                {n > 0 && <g className="haken" transform={`translate(${x + 167} ${y + 13})`}><circle r={8.5} /><path d="M-4,.4L-1.2,3.4L4.2,-3" /></g>}
              </g>
            );
          }
          const y = i * 48, m = y + 23;
          return (
            <g key={i} className={"lo-karte" + (n ? " da" : "") + (n < 0 ? " verkauft" : "")}>
              <rect x={1.5} y={y + 1} width={W - 3} height={44} rx={11} />
              {seiten(l, 21, m, n !== 0)}
              <text className="preis" x={145} y={m}>{l.preis} €</text>
              {([[-1, 190], [1, 317]] as const).map(([d, x]) => {
                const geht = n + d >= von && n + d <= bis, was = von < 0 ? (d > 0 ? "eins mehr kaufen" : "eins mehr verkaufen") : d > 0 ? "eins mehr" : "eins weniger";
                return (
                  <g key={d} className={"lo-knopf" + (geht ? "" : " aus") + (onStand ? "" : " weg")} {...knopf(`${name}, ${was}`, () => setze(i, n + d))} aria-disabled={!geht}>
                    <rect x={x} y={y + 1} width={47} height={44} rx={11} /><path d={`M${x + 16},${m}h15${d > 0 ? `M${x + 23.5},${m - 7.5}v15` : ""}`} />
                  </g>
                );
              })}
              {von < 0 && n !== 0 ? <><text className="anzahl" x={277} y={m - 7}>{Math.abs(n)}</text><text className="wort" x={277} y={m + 12}>{n < 0 ? "verkauft" : "gekauft"}</text></> : <text className="anzahl" x={277} y={m + 0.5}>{n}</text>}
            </g>
          );
        })}

        <rect className="lo-grund" x={1} y={OBEN + 1} width={W - 2} height={BILD - 2} rx={13} />
        <text className="lo-titel" x={12} y={OBEN + 15}>Gewinn je Zahl</text><text className="lo-geld" x={W - 12} y={OBEN + 15}>{geld}</text>
        {jetzt > 0 && <rect className="lo-jetzt" x={(jetzt - 1) * D + 4} y={OBEN + KOPF} width={D - 8} height={BILD - KOPF - 4} rx={9} />}
        <g className={alt ? "lo-alt" : ""}>
          {g ? g.map((ganz, a) => {
            const u = Math.max(0, Math.min(1, lauf - a));
            if (u <= 0) return null;
            const h = u < 1 ? -kosten * teil(u, 0, 0.35) + (ganz + kosten) * teil(u, 0.45, 0.85) : ganz, x = a * D + D / 2, runter = h < 0;
            return (
              <g key={a} className={h > 0 ? "plus" : h < 0 ? "minus" : "null"}>
                <rect x={x - 15} y={runter ? NULL_Y : NULL_Y - Math.max(h * je, 1.6)} width={30} height={Math.max(Math.abs(h) * je, 1.6)} rx={2.5} />
                {u >= 0.85 && <text x={x} y={runter ? NULL_Y - h * je + 9 : NULL_Y - h * je - 8.5}>{euro(ganz)}</text>}
              </g>
            );
          }) : [0, 1, 2, 3, 4, 5].map((a) => <text key={a} className="lo-offen" x={a * D + D / 2} y={NULL_Y - 15}>?</text>)}
        </g>
        <path className="lo-null" d={`M10,${NULL_Y}H${W - 10}`} />
        {[1, 2, 3, 4, 5, 6].map((z) => <Wuerfelseite key={z} x={(z - 0.5) * D} y={H - 17} g={jetzt === z ? 28 : 24} zahl={z} klasse={jetzt === z ? "jetzt" : ""} />)}
      </svg>
    </div>
  );
}
