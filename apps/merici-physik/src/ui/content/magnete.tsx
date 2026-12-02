// Magnete (t: "magnete", Klasse 5): Stabmagnete in einer Reihe, Bruchstücke eines Magneten oder Elementarmagnete im Eisennagel.
// Nordpol rot, Südpol grün (wie die Magnete der Sammlung). Bedienung nur durch Antippen (iPad): Magnet umdrehen, Pol beschriften
// (? → N → S → ?) oder je Paar „ziehen sich an“ / „stoßen sich ab“ wählen. Geprüft wird nie hier (content/physik/magnete.ts).
import type { GapInput, MagnetGap, MagnetStab, MagneteContent } from "../../content";
import { magnetLeer, magnetSolution, nordLinksNach, polAn, ziehenAn, type Pol } from "../../content/physik/magnete";
import { Lock } from "lucide-react";
import { ErrorFlag, markClass, okFlag, useGap } from "@schule/luecken/src/ui/content/gaps";
import "./kleinformate.css";
import "./magnetszene.css";

type MagnetInput = Extract<GapInput, { kind: "magnete" }>;
const NO_GAP: MagnetGap = { gap: "magnete", modus: "wirkung", magnete: [] };
const POL_WORT: Record<Pol, string> = { N: "Nordpol", S: "Südpol" };

/** größte Breite eines Polfelds je Zahl der Magnete in der Reihe (Pixel): wenige Magnete groß, viele kleiner, damit die Reihe auf das iPad passt */
const POL_MAX = [96, 96, 84, 68, 54, 46];
/** Breite eines Polfelds: höchstens POL_MAX, sonst so, dass alle Magnete mit den Abständen in eine Zeile passen (Abstand wie in kleinformate.css) */
function polBreite(n: number, bruch: boolean): string {
  const max = POL_MAX[Math.min(n, POL_MAX.length - 1)]!;
  const luecke = bruch ? "10px" : "clamp(44px, 12vw, 96px)";
  return `min(${max}px, calc((min(100vw - 64px, 760px) - ${Math.max(0, n - 1)} * ${luecke}) / ${2 * n}))`;
}
/** Beschriftung unter den Polfeldern des einen Magneten: polNamen, für den Nagel „Kopf“ und „Spitze“ */
const polNamenVon = (gap: MagnetGap): [string, string] | null => gap.polNamen ?? (gap.name === "Nagel" && gap.magnete.length === 1 ? ["Kopf", "Spitze"] : null);

/** eine Polhälfte: farbig mit Buchstabe, grau (unbekannt) oder als Taste */
function PolFeld({ pol, zeigen, taste, fehler, onTap, label }: { pol: Pol | null; zeigen: boolean; taste?: boolean; fehler?: boolean; onTap?: () => void; label?: string }) {
  const cls = "mg-pol" + (zeigen && pol ? (pol === "N" ? " n" : " s") : " grau") + (taste ? " taste" : "") + (fehler ? " is-error" : "");
  const text = zeigen && pol ? pol : taste ? "?" : "";
  if (taste) return <button type="button" className={cls} onClick={onTap} aria-label={label}>{text}</button>;
  return <span className={cls} aria-hidden="true">{text}</span>;
}

/** Wirkung zwischen zwei Magneten: Pfeile aufeinander zu (anziehen) oder voneinander weg (abstoßen) */
function Wirkung({ an }: { an: boolean }) {
  return (
    <span className={"mg-wirkung" + (an ? " an" : " ab")} role="img" aria-label={an ? "ziehen sich an" : "stoßen sich ab"}>
      <span className="mg-pfeile" aria-hidden="true">{an ? "→ ←" : "← →"}</span>
      <small>{an ? "ziehen sich an" : "stoßen sich ab"}</small>
    </span>
  );
}

export function MagneteView({ node }: { node: MagneteContent }) {
  const gap = node.draw ?? NO_GAP;
  const view = useGap(gap, magnetLeer(gap) as MagnetInput);
  if (!node.draw) return <MagnetReihe magnete={node.magnete ?? []} form={node.form ?? "reihe"} ohnePole={node.ohnePole} caption={node.caption} />;
  const editierbar = view.editable;
  const loesung = view.mode === "solution" && !view.ownCorrect;
  const input: MagnetInput = loesung ? magnetSolution(gap) : view.input.dreh?.length === gap.magnete.length ? view.input : magnetLeer(gap);
  const fehler = view.mark === "error" && view.mode === "edit";
  const form = gap.form ?? "reihe";
  const m = gap.magnete;
  const gesucht = gap.gesucht ?? [];

  const set = (next: Partial<MagnetInput>) => { if (!editierbar) return; view.activate(); view.set({ ...input, ...next }); };
  const drehe = (i: number) => { if (m[i]!.fest) return; const dreh = [...input.dreh]; dreh[i] = !dreh[i]; set({ dreh }); };
  const beschrifte = (g: number) => { const pole = [...input.pole]; pole[g] = ((pole[g]! + 1) % 3) as 0 | 1 | 2; set({ pole }); };
  const waehle = (i: number, w: 1 | 2) => { const wirkung = [...input.wirkung]; wirkung[i] = wirkung[i] === w ? 0 : w; set({ wirkung }); };

  const polFeld = (k: number) => {
    const g = gesucht.indexOf(k);
    if (gap.modus === "pole" && g >= 0) {
      const v = input.pole[g] ?? 0;
      const pol: Pol | null = v === 1 ? "N" : v === 2 ? "S" : null;
      const falsch = fehler && pol !== null && pol !== polAn(m, k);
      return <PolFeld key={k} pol={pol} zeigen={pol !== null} taste={editierbar} fehler={falsch} onTap={() => beschrifte(g)}
        label={`${k % 2 === 0 ? "linker" : "rechter"} Pol von ${form === "bruch" ? "Stück" : "Magnet"} ${Math.floor(k / 2) + 1}: ${pol ? POL_WORT[pol] : "noch leer"}. Antippen wechselt N, S, leer.`} />;
    }
    return <PolFeld key={k} pol={polAn(m, k, input.dreh)} zeigen />;
  };

  // erstes Paar, das noch nicht tut, was das Ziel verlangt: im Bild markiert (die Rückmeldung nennt dasselbe Paar)
  const falschesPaar = fehler && gap.modus === "drehen" && gap.ziel !== "gleich"
    ? m.slice(1).findIndex((_, k) => ziehenAn(m, k, input.dreh) !== (gap.ziel !== "abstossen"))
    : -1;
  const stab = (i: number) => {
    const inhalt = [polFeld(2 * i), polFeld(2 * i + 1)];
    const paarFehler = falschesPaar >= 0 && (i === falschesPaar || i === falschesPaar + 1) ? " paar-falsch" : "";
    const lage = nordLinksNach(m[i]!, input.dreh[i]) ? "Nordpol links" : "Nordpol rechts";
    if (gap.modus === "drehen") {
      return (
        <button key={`${i}-${input.dreh[i] ? 1 : 0}`} type="button" className={"mg-stab" + (form === "elementar" ? " klein" : "") + (m[i]!.fest ? " fest" : "") + (input.dreh[i] ? " gedreht" : "") + paarFehler}
          disabled={!editierbar || m[i]!.fest} onClick={() => drehe(i)}
          aria-label={`${form === "elementar" ? "Elementarmagnet" : "Magnet"} ${i + 1}, ${lage}${m[i]!.fest ? ", festgeklebt" : ". Antippen dreht ihn um."}`}>
          {inhalt}{m[i]!.fest && <span className="mg-nagel mg-schloss" aria-hidden="true"><Lock size={18} strokeWidth={2.6} /></span>}
        </button>
      );
    }
    return <span key={i} className={"mg-stab" + (form === "elementar" ? " klein" : "")} role="group" aria-label={`${form === "bruch" ? "Stück" : "Magnet"} ${i + 1}`}>{inhalt}</span>;
  };

  const namen = polNamenVon(gap);
  const reihe = form === "elementar"
    ? <div className="mg-nagel-form" role="group" aria-label="Eisennagel mit Elementarmagneten"><div className="mg-elementar" style={{ ["--cols" as string]: Math.ceil(m.length / 2) }}>{m.map((_, i) => stab(i))}</div></div>
    : (
      <div className={"mg-reihe" + (form === "bruch" ? " bruch" : "")}>
        {m.map((_, i) => (
          <span key={i} className="mg-platz">
            {i > 0 && (form === "bruch"
              ? <span className="mg-kante" aria-hidden="true" />
              : <span className="mg-abstand">{gap.modus === "pole" && gap.wirkungZeigen ? <Wirkung an={ziehenAn(m, i - 1)} /> : (view.mode === "done" || loesung) && gap.modus === "drehen" ? <Wirkung an={ziehenAn(m, i - 1, input.dreh)} /> : null}</span>)}
            <span className="mg-einheit">
              {stab(i)}
              {m.length > 1 && <span className="mg-nr" aria-hidden="true">{form === "bruch" ? "Stück" : "Magnet"} {i + 1}</span>}
              {m.length === 1 && namen && <span className="mg-polnamen" aria-hidden="true"><span>{namen[0]}</span><span>{namen[1]}</span></span>}
            </span>
          </span>
        ))}
      </div>
    );

  const hinweis = gap.modus === "drehen"
    ? (form === "elementar" ? "Tippe Elementarmagnete an, um sie umzudrehen." : `Tippe einen Magneten an, um ihn umzudrehen.${m.some((x) => x.fest) ? " Der Magnet mit dem Schloss ist festgeklebt." : ""}`)
    : gap.modus === "pole" ? "Tippe auf die Pole mit dem Fragezeichen: einmal für N, zweimal für S." : "Wähle für jedes Paar, was passiert.";

  return (
    <div className={"ct-magnete" + (form === "elementar" ? "" : " mg-gross") + markClass(view)} data-gap={view.index >= 0 ? view.index : undefined}
      style={form === "elementar" ? undefined : ({ ["--mg-pol" as string]: polBreite(m.length, form === "bruch") })}>
      {editierbar && (!!node.draw || !node.caption) && <p className="pb-caption">{hinweis}</p>}
      {node.caption && <p className="pb-caption">{node.caption}</p>}
      {reihe}
      {gap.modus === "wirkung" && (
        <div className="mg-wahl" role="group" aria-label="Wirkung je Paar">
          {m.slice(1).map((_, i) => {
            const w = input.wirkung[i] ?? 0;
            const falsch = fehler && w !== 0 && (w === 1) !== ziehenAn(m, i);
            return (
              <div key={i} className={"mg-wahl-zeile" + (falsch ? " is-error" : "")}>
                <span className="mg-wahl-name">{form === "bruch" ? `Stück ${i + 1} und ${i + 2}` : `Magnet ${i + 1} und ${i + 2}`}</span>
                {([1, 2] as const).map((k) => (
                  <button key={k} type="button" className={"mg-wahl-taste" + (w === k ? " gewaehlt" : "")} aria-pressed={w === k} disabled={!editierbar} onClick={() => waehle(i, k)}>
                    {k === 1 ? "ziehen sich an" : "stoßen sich ab"}
                  </button>
                ))}
              </div>
            );
          })}
        </div>
      )}
      <ErrorFlag show={fehler} ok={okFlag(view)} className="corner" />
    </div>
  );
}

/** nur Anzeige: Magnete mit beschrifteten Polen (oder grau) */
function MagnetReihe({ magnete, form, ohnePole, caption }: { magnete: MagnetStab[]; form: NonNullable<MagneteContent["form"]>; ohnePole?: boolean; caption?: string }) {
  const stab = (i: number) => (
    <span key={i} className={"mg-stab" + (form === "elementar" ? " klein" : "")} role="img" aria-label={ohnePole ? `Magnet ${i + 1}` : `Magnet ${i + 1}, ${magnete[i]!.nordLinks ? "Nordpol links" : "Nordpol rechts"}`}>
      <PolFeld pol={polAn(magnete, 2 * i)} zeigen={!ohnePole} /><PolFeld pol={polAn(magnete, 2 * i + 1)} zeigen={!ohnePole} />
    </span>
  );
  return (
    <div className="ct-magnete">
      {caption && <p className="pb-caption">{caption}</p>}
      {form === "elementar"
        ? <div className="mg-nagel-form"><div className="mg-elementar" style={{ ["--cols" as string]: Math.ceil(magnete.length / 2) }}>{magnete.map((_, i) => stab(i))}</div></div>
        : <div className={"mg-reihe" + (form === "bruch" ? " bruch" : "")}>{magnete.map((_, i) => <span key={i} className="mg-platz">{i > 0 && (form === "bruch" ? <span className="mg-kante" aria-hidden="true" /> : <span className="mg-abstand" />)}{stab(i)}</span>)}</div>}
    </div>
  );
}
