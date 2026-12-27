// Postfach: oben die Mails mit ihren Wörtern (Spam mit Ausrufezeichen, gute mit Umschlag), darunter die Vierfeldertafel und die Wörter zum
// Antippen. Gewählte Wörter leuchten in den Mails. Nach „Prüfen“ fliegt eine Mail nach der anderen in den Papierkorb, und die Tafel zählt mit;
// die blasse Mail bleibt stehen, damit man sieht, welches Wort sie getroffen hat.
import { useLayoutEffect, useRef, useState } from "react";
import { Mail, TriangleAlert, Trash2 } from "lucide-react";
import { fliegt, type PostfachBrett, schalteWort } from "../../content/knobel/art-postfach";
import { teil, useAblauf } from "./lage";
import { masse, type BrettProps } from "./typen";
import { useTasten } from "./useZiehen";
import "./postfach.css";

export default function PostfachAnsicht({ brett, stand, onStand }: BrettProps<PostfachBrett>) {
  const spielt = !!onStand, t = useAblauf(), { an } = stand, schalte = (w: number) => onStand?.(schalteWort(stand, w));
  useTasten(spielt, (taste) => { const w = Number(taste) - 1; if (!/^[1-9]$/.test(taste) || w >= brett.woerter.length) return false; schalte(w); return true; });
  const treffer = brett.mails.map((m) => fliegt(m, an)), folge = brett.mails.map((_, i) => i).filter((i) => treffer[i]), n = folge.length;
  // jede Mail fliegt 0,3 des Ablaufs lang, die Starts verteilen sich
  const flug = (i: number) => { const nr = folge.indexOf(i); return t === null || nr < 0 ? 0 : teil(t, (nr / Math.max(1, n)) * 0.68, (nr / Math.max(1, n)) * 0.68 + 0.3); };
  const zahl = (spam: boolean, raus: boolean) => (t === null ? null : raus ? folge.filter((i) => brett.mails[i].spam === spam && flug(i) >= 1).length : brett.mails.filter((m, i) => m.spam === spam && flug(i) < 1).length);
  const feld = useRef<HTMLDivElement>(null), korb = useRef<HTMLSpanElement>(null), [ziele, setZiele] = useState<{ x: number; y: number }[]>([]), laeuft = t !== null && t < 1;
  useLayoutEffect(() => {
    if (!laeuft || !feld.current || !korb.current) return;
    const z = korb.current.getBoundingClientRect();
    setZiele([...feld.current.querySelectorAll<HTMLElement>(".pf-mail")].map((m) => { const r = m.getBoundingClientRect(); return { x: z.left + z.width / 2 - r.left - r.width / 2, y: z.top + z.height / 2 - r.top - r.height / 2 }; }));
  }, [laeuft]);
  const inhalt = (m: PostfachBrett["mails"][number]) => <>{m.spam ? <TriangleAlert aria-hidden="true" /> : <Mail aria-hidden="true" />}<span>{m.woerter.map((w) => <i key={w} className={an.includes(w) ? "an" : undefined}>{brett.woerter[w]}</i>)}</span></>;
  return (
    <div className="knb knb-postfach" style={masse(6, 6)}>
      <div className="pf-mails" ref={feld} role="list" aria-label="Mails">
        {brett.mails.map((m, i) => {
          const f = flug(i), weg = ziele[i];
          return (
            <div key={i} role="listitem" className={"pf-mail" + (m.spam ? " spam" : "") + (f > 0 ? " raus" : "")} aria-label={`${m.spam ? "Spam" : "gute Mail"}: ${m.woerter.map((w) => brett.woerter[w]).join(", ")}${t === 1 ? (treffer[i] ? ", im Papierkorb" : ", behalten") : ""}`}>
              {inhalt(m)}
              {f > 0 && f < 1 && weg && <div className={"pf-mail pf-flieger" + (m.spam ? " spam" : "")} aria-hidden="true" style={{ transform: `translate(${weg.x * f}px, ${weg.y * f - Math.sin(f * Math.PI) * 26}px) scale(${1 - f * 0.75}) rotate(${f * (i % 2 ? 14 : -14)}deg)` }}>{inhalt(m)}</div>}
            </div>
          );
        })}
      </div>
      <table className="pf-tafel" aria-label="Vierfeldertafel">
        <thead><tr><td /><th scope="col"><TriangleAlert aria-hidden="true" />Spam</th><th scope="col"><Mail aria-hidden="true" />gut</th><th scope="col">zusammen</th></tr></thead>
        <tbody>{[true, false].map((raus) => { const [s, g] = [zahl(true, raus), zahl(false, raus)]; return <tr key={String(raus)}><th scope="row"><span ref={raus ? korb : undefined}>{raus && <Trash2 aria-hidden="true" />}{raus ? "Papierkorb" : "behalten"}</span></th><td>{s}</td><td>{g}</td><td>{s === null ? "" : s + g!}</td></tr>; })}</tbody>
      </table>
      <div className="pf-woerter" role="group" aria-label="Wörter im Filter">
        {brett.woerter.map((wort, w) => (spielt
          ? <button key={w} type="button" className={"knb-wahl pf-wort" + (an.includes(w) ? " an" : "")} data-keep-enter aria-pressed={an.includes(w)} onClick={() => schalte(w)}>{wort}</button>
          : <span key={w} className={"knb-wahl pf-wort" + (an.includes(w) ? " an" : "")}>{wort}</span>))}
      </div>
    </div>
  );
}
