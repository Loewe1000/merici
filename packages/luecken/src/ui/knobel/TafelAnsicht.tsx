// Ansicht der Brettart „tafel“: Zahlentafel in Rechtecke zerlegen. Aufziehen oder zwei Ecken antippen legt eins hin, Antippen nimmt es weg, Ziehen
// verschiebt es. Die zwei Eckprodukte rechnen sofort mit, auch beim Ziehen. Nach „Prüfen“ zeichnet jedes Rechteck seine zwei schrägen Paare.
import { useMemo, useState } from "react";
import type { Punkt } from "../../content/knobel";
import { ueberEck, type Rechteck } from "../../content/knobel/art-rechtecke";
import { eckUnterschied, eckzahlen, liegtIn, tafelHindernis, zahlIn, type TafelBrett } from "../../content/knobel/art-tafel";
import { FUSS, MitFuss, useHinweis } from "./EbenenTeile";
import { Ebene } from "./Ebene";
import { teil, useAblauf, useLage } from "./lage";
import type { BrettProps } from "./typen";
import "./tafel.css";

export default function TafelAnsicht({ brett, stand, onStand, stellen }: BrettProps<TafelBrett>) {
  const { spalten, zeilen, schilder = [], soll, grau = [] } = brett, flaeche = { xMin: 0, xMax: spalten, yMin: 0, yMax: zeilen, rand: 0.12 }, liste = stand.rechtecke, stelle = JSON.stringify(liste);
  // die Ebene zählt nach oben, die Tafel nach unten
  const mitten = useMemo(() => Array.from({ length: spalten * zeilen }, (_, i): Punkt => [(i % spalten) + 0.5, Math.floor(i / spalten) + 0.5]), [spalten, zeilen]);
  const feld = (p: Punkt): [number, number] => [Math.floor(p[0]), zeilen - 1 - Math.floor(p[1])], [hinweis, sag] = useHinweis(stelle);
  const [anfang, setAnfang] = useState<{ bei: [number, number]; zu: string } | null>(null), hier = anfang?.zu === stelle ? anfang.bei : null;
  const [entwurf, setEntwurf] = useState<{ r: Rechteck; alt: number } | null>(null), [zuletzt, setZuletzt] = useState("");
  const t = useAblauf(), { ablauf } = useLage(), laeuft = t !== null && t < 1;

  const nummer = (z: [number, number]) => liste.findIndex((r) => liegtIn(r, z));
  const lege = (r: Rechteck, alt: number) => {
    setAnfang(null);
    const grund = tafelHindernis(brett, liste, r, alt);
    if (grund) { sag(grund); return; }
    setZuletzt(String(r));
    onStand?.({ art: "tafel", rechtecke: alt < 0 ? [...liste, r] : liste.map((q, i) => (i === alt ? r : q)) });
  };
  const tippe = (p: Punkt) => {
    const z = feld(p), i = nummer(z);
    if (hier) { if (hier[0] === z[0] && hier[1] === z[1]) setAnfang(null); else lege(ueberEck(hier, z), -1); return; }
    if (i >= 0) { onStand?.({ art: "tafel", rechtecke: liste.filter((_, k) => k !== i) }); return; }
    if (grau.some((g) => g[0] === z[0] && g[1] === z[1])) { sag("Die grauen Felder bleiben frei."); return; }
    setAnfang({ bei: z, zu: stelle });
  };
  const ziehe = (von: Punkt, nach: Punkt, fertig: boolean) => {
    const a = feld(von), b = feld(nach), alt = nummer(a);
    if (fertig) setEntwurf(null);
    if (a[0] === b[0] && a[1] === b[1]) { if (fertig) tippe(nach); else setEntwurf(null); return; }
    const q = liste[alt], r: Rechteck = alt < 0 ? ueberEck(a, b) : [Math.max(0, Math.min(spalten - q[2], q[0] + b[0] - a[0])), Math.max(0, Math.min(zeilen - q[3], q[1] + b[1] - a[1])), q[2], q[3]];
    if (fertig) lege(r, alt); else setEntwurf({ r, alt });
  };
  const markiert = (r: Rechteck) => !!stellen?.some((s) => s.join() === r.join());
  const gezeigt = entwurf ? entwurf.r : liste.find((r) => String(r) === zuletzt) ?? liste.at(-1), gueltig = gezeigt && gezeigt[2] > 1 && gezeigt[3] > 1;
  const rechnung = (r: Rechteck) => { const [ol, or, ul, ur] = eckzahlen(brett, r); return <>{or} · {ul} = {or * ul}<i> und </i>{ol} · {ur} = {ol * ur}</>; };
  // verlangte Unterschiede neben der Tafel: vergebene sind abgehakt
  const offen = liste.map((r) => eckUnterschied(brett, r)), oben = soll && (
    <ul className="schildreihe" aria-label="Verlangte Unterschiede">{soll.map((w, i) => { const k = offen.indexOf(w), da = k >= 0; if (da) offen.splice(k, 1); return <li key={i} className={da ? "da" : ""} aria-label={`${w}${da ? ", kommt vor" : ""}`}>{w}{da && <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6.5L5 9.5L10 3" /></svg>}</li>; })}</ul>
  );
  const plakette = (r: Rechteck, px: number, klasse = "") => {
    // immer auf einer Kreuzung im Inneren: dort verdeckt sie keine Zahl
    const x = r[0] + Math.floor(r[2] / 2), y = r[1] + Math.floor(r[3] / 2) - zeilen, k = Math.max(1, px / 62), text = String(eckUnterschied(brett, r)), b = 14 + 9.6 * text.length;
    return <g className={`plakette ${klasse}`} transform={`translate(${x} ${y}) scale(${k / px})`}><rect x={-b / 2} y={-12} width={b} height={24} rx={12} strokeWidth={1.6} /><text fontSize={17}>{text}</text></g>;
  };
  return (
    <MitFuss
      klasse={"knb-tafel" + (soll ? " mit-reihe" : "")} spielt={!!onStand} hinweis={entwurf ? null : hinweis} oben={oben}
      mehr={<p className="knb-noch">{hier ? "Jetzt die Ecke schräg gegenüber antippen." : gezeigt && gueltig ? <span className="rechnung">{rechnung(gezeigt)}</span> : entwurf ? "Mindestens 2 breit und 2 hoch." : "Von Ecke zu Ecke ziehen."}</p>}
      feld={
        <Ebene
          klasse="knb-zahlentafel" flaeche={flaeche} erlaubt={mitten} spielt={!!onStand} fuss={FUSS + (soll ? 46 : 0)} sag={(p) => { const z = feld(p), i = nummer(z); return `${zahlIn(brett, ...z)}${i >= 0 ? `, im Rechteck mit Unterschied ${eckUnterschied(brett, liste[i])}` : ""}`; }}
          name={`Tafel mit den Zahlen 1 bis ${spalten * zeilen}, ${spalten} in jeder Zeile. ${liste.length ? `Rechtecke: ${liste.map((r) => `ab ${zahlIn(brett, r[0], r[1])}, ${r[2]} breit, ${r[3]} hoch, Unterschied ${eckUnterschied(brett, r)}`).join("; ")}.` : "Noch kein Rechteck."}`}
          onTipp={tippe} onAufziehen={ziehe}
        >
          {({ px }) => {
            const n = Math.max(1, liste.length), ecke = (x: number, y: number) => liste.some((r) => (x === r[0] || x === r[0] + r[2] - 1) && (y === r[1] || y === r[1] + r[3] - 1));
            return (
              <>
                {mitten.map((_, i) => {
                  const x = i % spalten, y = Math.floor(i / spalten), zu = grau.some((g) => g[0] === x && g[1] === y), schild = schilder.find((s) => s[0] === x && s[1] === y);
                  return (
                    <g key={i} className={"feld" + (zu ? " grau" : "") + (schild ? " schild" : "")} transform={`translate(${x} ${y - zeilen})`}>
                      <rect className="kasten" width={1} height={1} strokeWidth={1.2 / px} />
                      {schild && <><rect className="tafelschild" x={0.09} y={0.3} width={0.82} height={0.6} rx={0.1} strokeWidth={1.6 / px} /><text className="wert" x={0.5} y={0.615} fontSize={schild[2] > 99 ? 0.38 : 0.42}>{schild[2]}</text></>}
                    </g>
                  );
                })}
                {liste.map((r, i) => {
                  const m = markiert(r);
                  return <rect key={String(r)} className={`stueck f${i % 6}` + (m ? " markiert" : "") + (entwurf?.alt === i ? " blass" : "") + (ablauf?.status === "ok" && t === 1 ? " gut" : "")} x={r[0] + 0.045} y={r[1] - zeilen + 0.045} width={r[2] - 0.09} height={r[3] - 0.09} rx={0.12} strokeWidth={(m ? 4 : 2.4) / px} strokeDasharray={m ? `${9 / px} ${5 / px}` : undefined} />;
                })}
                {mitten.map((_, i) => {
                  const x = i % spalten, y = Math.floor(i / spalten), schild = schilder.some((s) => s[0] === x && s[1] === y);
                  if (grau.some((g) => g[0] === x && g[1] === y)) return null;
                  return <text key={i} className={"zahl" + (ecke(x, y) ? " eck" : "")} x={x + 0.5} y={y - zeilen + (schild ? 0.17 : 0.52)} fontSize={schild ? Math.max(0.24, 11.5 / px) : 0.36}>{zahlIn(brett, x, y)}</text>;
                })}
                {liste.map((r, i) => {
                  const ab = (0.72 * i) / n, w1 = t === null ? 0 : teil(t, ab, ab + 0.5 / n + 0.06), w2 = t === null ? 0 : teil(t, ab + 0.2 / n, ab + 0.7 / n + 0.12), [x, y, b, h] = r, l = Math.hypot(b - 1, h - 1), kx = (0.34 * (b - 1)) / l, ky = (0.34 * (h - 1)) / l, a: Punkt = [x + 0.5 + kx, y - zeilen + 0.5 + ky], c: Punkt = [x + b - 0.5 - kx, y - zeilen + h - 0.5 - ky];
                  return (
                    <g key={String(r)} style={{ opacity: entwurf?.alt === i ? 0.3 : 1 }}>
                      {w1 > 0 && <line className="paar p1" x1={c[0]} y1={a[1]} x2={a[0]} y2={c[1]} strokeWidth={3 / px} strokeDasharray={`${l * w1} ${l * 2}`} />}
                      {w2 > 0 && <line className="paar p2" x1={a[0]} y1={a[1]} x2={a[0] + (c[0] - a[0]) * w2} y2={a[1] + (c[1] - a[1]) * w2} strokeWidth={3 / px} strokeDasharray={`${3 / px} ${7 / px}`} />}
                      {plakette(r, px, laeuft && w2 < 1 && w1 > 0 ? "rechnet" : "")}
                    </g>
                  );
                })}
                {hier && <rect className="anfang" x={hier[0] + 0.06} y={hier[1] - zeilen + 0.06} width={0.88} height={0.88} rx={0.1} strokeWidth={3 / px} />}
                {entwurf && <><rect className={"entwurf" + (tafelHindernis(brett, liste, entwurf.r, entwurf.alt) ? " nein" : "")} x={entwurf.r[0] + 0.05} y={entwurf.r[1] - zeilen + 0.05} width={entwurf.r[2] - 0.1} height={entwurf.r[3] - 0.1} rx={0.12} strokeWidth={3 / px} />{gueltig && plakette(entwurf.r, px)}</>}
              </>
            );
          }}
        </Ebene>
      }
    />
  );
}
