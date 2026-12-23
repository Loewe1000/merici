// TEST, Variante B „Bausteine“: Die Einheit wird aus Vorsatz und Grundeinheit zusammengebaut. Ein Kasten „Größe“ (Zahl und
// Einheit), darunter am aktiven Feld ein Panel mit zwei Schritten. Logik ohne React in bausteine.ts.
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { UnitMath } from "../unitMath";
import { GroesseAnzeige } from "./anzeige";
import { druecke, einheitText, laden, type Modell } from "./varianteA-modell";
import { bauName, bausteinName, bausteinText, bauText, brauchtPunkt, GRUPPEN, LEER, textBau, VORSAETZE, type Bau, type Baustein, type Seite } from "./bausteine";
import { einheitFehlt, type EinheitVariante, type EinheitVarianteProps } from "./typen";
import { ZiffernBlock, zahlAnzeige, zahlAusAnzeige, zifferTaste, type ZiffernTaste } from "./ziffern";
import "./VarianteB.css";

type Schritt = "zahl" | "einheit";

/** Zeichen, die auf der Tastatur zur Einheit gehören */
const EINHEIT_ZEICHEN = /^[A-Za-zΩµμ°%/]$/;

/** ein Tabstopp je Tastengruppe, innerhalb der Gruppe mit den Pfeiltasten (sonst führt Tab durch über 40 Tasten) */
const GRUPPE = ".eh-ziffern, .eb-tasten";
const knoepfe = (g: Element) => [...g.querySelectorAll<HTMLButtonElement>("button:not(:disabled)")];

function pfeile(e: KeyboardEvent) {
  const schritt = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
  const gruppe = (e.target as Element).closest(GRUPPE);
  if (!schritt || !gruppe) return;
  const alle = knoepfe(gruppe);
  const neu = alle[(alle.indexOf(e.target as HTMLButtonElement) + schritt + alle.length) % alle.length];
  if (!neu) return;
  e.preventDefault();
  alle.forEach((k) => { k.tabIndex = k === neu ? 0 : -1; });
  neu.focus();
}

/** Fokus bleibt, wo er ist (im Zahlfeld), wenn mit Finger oder Maus getippt wird */
const halten = (e: { preventDefault: () => void }) => e.preventDefault();
const HALTEN = { onPointerDown: halten, onMouseDown: halten };

function View({ value, unit, onChange, onEnter, editable, label, name }: EinheitVarianteProps) {
  const wurzel = useRef<HTMLDivElement>(null);
  const zahl = useRef<HTMLInputElement>(null);
  const [offen, setOffen] = useState(false);
  const [schritt, setSchritt] = useState<Schritt>("zahl");
  const [vorsatz, setVorsatz] = useState("");
  const [aktiv, setAktiv] = useState<Seite>("oben");
  const [stand, setStand] = useState(() => ({ text: unit, bau: textBau(unit) }));
  // von außen geändert (andere Aufgabe, alte Eingabe, „Leeren“): neu zerlegen
  if (stand.text !== unit) setStand({ text: unit, bau: textBau(unit) });
  const bau = stand.text === unit ? stand.bau : textBau(unit);
  const seite: Seite = bau.bruch ? aktiv : "oben";
  const letzter = bau[seite].at(-1);

  const setze = (neu: Bau) => {
    const text = bauText(neu);
    setStand({ text, bau: neu });
    onChange({ value, unit: text });
  };

  const oeffne = (s: Schritt) => { setOffen(true); setSchritt(s); };
  const zu = () => { setOffen(false); setVorsatz(""); if (!unit) setStand({ text: "", bau: LEER }); };

  // Schließen erst beim fertigen Klick außerhalb (früher würde das Panel dem Knopf darunter unter dem Finger wegrücken) oder
  // wenn die Tabulatortaste aus dem Feld führt
  const zuRef = useRef(zu);
  useEffect(() => { zuRef.current = zu; });
  useEffect(() => {
    if (!offen) return;
    const draussen = (ziel: EventTarget | null) => ziel instanceof Node && ziel.isConnected && !wurzel.current?.contains(ziel);
    const klick = (e: Event) => { if (draussen(e.target)) zuRef.current(); };
    const taste = (e: globalThis.KeyboardEvent) => { if (e.key === "Tab" && draussen(document.activeElement)) zuRef.current(); };
    document.addEventListener("click", klick, true);
    document.addEventListener("keyup", taste);
    return () => { document.removeEventListener("click", klick, true); document.removeEventListener("keyup", taste); };
  }, [offen]);

  // beim Öffnen und Wechseln so weit rollen, dass das Panel zu sehen ist
  // (auch wenn das Feld durch den Bruch höher wird und das Panel nach unten schiebt)
  useLayoutEffect(() => {
    if (offen) wurzel.current?.scrollIntoView?.({ block: "nearest", behavior: "smooth" });
  }, [offen, schritt, bau.bruch]);

  // nach jedem Zeichnen: genau eine Taste je Gruppe ist mit Tab erreichbar
  const panel = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    panel.current?.querySelectorAll(GRUPPE).forEach((g) => {
      const alle = knoepfe(g);
      const da = alle.find((k) => k === document.activeElement) ?? alle.find((k) => k.tabIndex === 0) ?? alle[0];
      alle.forEach((k) => { k.tabIndex = k === da ? 0 : -1; });
    });
  });
  // Einheit mit der Tastatur tippen: dasselbe Lesen wie in Variante A (m, dann s = ms; „/“ = Bruch; „m2“ = Quadratmeter)
  const getippt = useRef<{ m: Modell; value: string; unit: string } | null>(null);

  if (!editable) return <GroesseAnzeige label={label} value={value} unit={unit} />;

  const taste = (t: ZiffernTaste) => onChange({ value: zifferTaste(value, t), unit });
  const zumBaustein = (s: Seite) => { setAktiv(s); oeffne("einheit"); };
  const nimm = (basis: string) => {
    setze({ ...bau, [seite]: [...bau[seite], { vorsatz, basis, hoch: 1 }] });
    setVorsatz("");
  };
  const tippe = (c: string) => {
    const alt = getippt.current;
    const m = alt && alt.value === value && alt.unit === unit ? alt.m : { ...laden(value, unit), ziel: "einheit" as const };
    const neu = druecke(m, c === "Backspace" ? { a: "weg" } : { a: "tippen", c });
    const next = { value: neu.value, unit: einheitText(neu) };
    getippt.current = { m: neu, ...next };
    setOffen(true);
    setSchritt("einheit");
    setVorsatz("");
    setAktiv(neu.zone);
    onChange(next);
  };
  const potenz = (hoch: 2 | 3) => {
    if (!letzter) return;
    setze({ ...bau, [seite]: [...bau[seite].slice(0, -1), { ...letzter, hoch: letzter.hoch === hoch ? 1 : hoch }] });
  };
  const bruchstrich = () => {
    if (bau.bruch) { setAktiv("oben"); setze({ oben: [...bau.oben, ...bau.unten], unten: [], bruch: false }); return; }
    setAktiv(bau.oben.length ? "unten" : "oben");
    setze({ ...bau, bruch: true });
  };
  const entferne = (s: Seite, i: number) => { setAktiv(s); setze({ ...bau, [s]: bau[s].filter((_, j) => j !== i) }); };
  // Löschtaste: erst den wartenden Vorsatz, dann den letzten Baustein der Seite, dann den Bruchstrich
  const loesche = () => {
    if (vorsatz) { setVorsatz(""); return; }
    if (bau[seite].length) { entferne(seite, bau[seite].length - 1); return; }
    if (bau.bruch) bruchstrich();
  };
  // erst nach dem Neuzeichnen: der freie Platz dieser Seite ist dann sicher da
  const fokusPlatz = (s: Seite) => requestAnimationFrame(() => wurzel.current?.querySelector<HTMLElement>(`[data-platz="${s}"]`)?.focus());

  const enter = (e: KeyboardEvent) => { if (e.key === "Enter") { e.preventDefault(); onEnter(); } };

  const baustein = (s: Seite, x: Baustein, i: number) => {
    // ein getippter Vorsatz ohne Einheit wartet auf sie
    const halb = x.basis.endsWith("?") ? `${x.basis.slice(0, -1)}…` : "";
    return (
      <span key={i} className="eb-glied">
        {brauchtPunkt(bau[s], i) && <span className="eb-punkt" aria-hidden="true">·</span>}
        <button
          type="button"
          className="eb-baustein"
          aria-label={`${halb ? `Vorsatz ${x.basis.slice(0, -1)}, Einheit fehlt` : bausteinName(x)}, Einheit bearbeiten`}
          {...HALTEN}
          onClick={() => zumBaustein(s)}
          onKeyDown={(e) => {
            if (e.key === "Enter") enter(e);
            if (e.key === "Delete") { e.preventDefault(); entferne(s, i); fokusPlatz(s); }
          }}
        >
          {halb || <UnitMath unit={bausteinText(x)} />}
        </button>
      </span>
    );
  };

  const platz = (s: Seite) => {
    const liste = bau[s];
    const markiert = offen && schritt === "einheit" && seite === s;
    const leer = !liste.length;
    const wo = bau.bruch ? (s === "oben" ? "Über dem Bruchstrich" : "Unter dem Bruchstrich") : "Einheit";
    // Eine gefüllte Seite braucht den freien Platz nur, solange an ihr gebaut wird (im Bruch auch die andere, zum Wechseln)
    const zeigen = leer || markiert || (bau.bruch && offen && schritt === "einheit");
    return (
      <span className={"eb-seite" + (markiert ? " eb-aktiv" : "")}>
        {liste.map((x, i) => baustein(s, x, i))}
        {zeigen && <button
          type="button"
          data-platz={s}
          className={"eb-platz" + (leer && !bau.bruch ? " eb-platz-breit" : "")}
          aria-label={`${wo}: ${leer ? "noch leer" : "weiteren Baustein setzen"}`}
          aria-pressed={markiert}
          {...HALTEN}
          onClick={() => zumBaustein(s)}
          onKeyDown={(e) => { if (e.key === "Enter") enter(e); }}
        >
          {markiert && vorsatz
            ? <span className="eb-wartet">{vorsatz}…</span>
            : leer && bau.bruch && s === "oben" && bau.unten.length && !markiert ? <span className="eb-still">1</span>
              : leer && !bau.bruch ? "Einheit" : <span aria-hidden="true">+</span>}
        </button>}
      </span>
    );
  };

  return (
    <div
      ref={wurzel}
      className={"eb" + (offen ? " eb-breit" : "")}
      onKeyDown={(e) => {
        // der Aufgaben-Rahmen soll die Tasten aus diesem Feld nicht sehen
        e.stopPropagation();
        if (e.key === "Escape" && offen) { e.preventDefault(); zu(); return; }
        if (e.metaKey || (e.ctrlKey && !e.altKey)) return;
        const imFeld = e.target === zahl.current;
        // im Zahlfeld bleiben Ziffern und Malpunkt bei der Zahl („·10^5“), außer die Einheit ist gerade dran („s2“, „kg·K“)
        const anEinheit = !imFeld || (schritt === "einheit" && !!unit);
        const zurEinheit = EINHEIT_ZEICHEN.test(e.key) || /^[()]$/.test(e.key) || (anEinheit && /^[23^²³·*]$/.test(e.key)) || (!imFeld && e.key === "Backspace");
        if (zurEinheit) { e.preventDefault(); tippe(e.key); return; }
        if (imFeld && e.key === " ") e.preventDefault();
      }}
    >
      <div className="eb-zeile">
        {label && <span className="eb-label">{label}</span>}
        <div className={"eb-kasten" + (offen ? " eb-offen" : "")} role="group" aria-label={`${name}: Größe`}>
          <input
            ref={zahl}
            className={"eb-zahl" + (offen && schritt === "zahl" ? " eb-aktiv" : "")}
            type="text"
            inputMode="none"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            maxLength={24}
            placeholder="Zahl"
            aria-label={`${name}: Maßzahl`}
            size={Math.max(4, value.length)}
            value={zahlAnzeige(value)}
            onFocus={() => oeffne("zahl")}
            onClick={() => oeffne("zahl")}
            onChange={(e) => onChange({ value: zahlAusAnzeige(e.target.value), unit })}
            onKeyDown={enter}
          />
          <div className={"eb-einheit" + (bau.bruch ? " eb-bruch" : "")} onClick={(e) => { if (e.target === e.currentTarget) zumBaustein(seite); }}>
            {platz("oben")}
            {bau.bruch && <span className="eb-strich" aria-hidden="true" />}
            {bau.bruch && platz("unten")}
          </div>
        </div>
      </div>
      <span className="eb-ansage" role="status">{offen ? `Einheit: ${bauName(bau)}` : ""}</span>

      {offen && schritt === "zahl" && (
        <div ref={panel} className="eb-panel eb-panel-zahl" onKeyDown={pfeile}>
          <ZiffernBlock onTaste={taste} className="eb-ziffern" />
          <button type="button" className="eb-taste eb-weiter" {...HALTEN} onClick={() => { zahl.current?.blur(); setSchritt("einheit"); }} onKeyDown={(e) => { if (e.key === "Enter") e.stopPropagation(); }}>
            Weiter zur Einheit
          </button>
        </div>
      )}

      {offen && schritt === "einheit" && (
        <div ref={panel} className="eb-panel" role="group" aria-label="Einheit zusammenbauen" onKeyDown={pfeile}>
                      <div className="eb-gruppe eb-vorsaetze" role="group" aria-label="Vorsatz">
              <span className="eb-titel" aria-hidden="true">Vorsatz</span>
              <div className="eb-tasten">
                {VORSAETZE.map((v) => (
                  <button key={v.z} type="button" className={"eb-taste eb-vorsatz" + (vorsatz === v.z ? " eb-an" : "")} aria-label={`Vorsatz ${v.name}`} aria-pressed={vorsatz === v.z} {...HALTEN} onClick={() => setVorsatz(vorsatz === v.z ? "" : v.z)}>{v.z}</button>
                ))}
              </div>
            </div>
          <div className="eb-gruppen">
            {GRUPPEN.map((g) => (
              <div key={g.titel} className="eb-gruppe" role="group" aria-label={g.titel}>
                <div className="eb-tasten">
                  {g.basen.map((x) => (
                    // Einheiten ohne Vorsatz (Minute, Grad …) sind gesperrt, solange ein Vorsatz wartet
                    <button key={x.z} type="button" className="eb-taste" aria-label={bausteinName({ vorsatz: x.vorsatz ? vorsatz : "", basis: x.z, hoch: 1 })} disabled={!!vorsatz && !x.vorsatz} {...HALTEN} onClick={() => nimm(x.z)}>
                      <UnitMath unit={x.z} />
                    </button>
                  ))}
                </div>
              </div>
            ))}
            <div className="eb-gruppe eb-zeichen" role="group" aria-label="Hochzahl und Bruch">
              <div className="eb-tasten">
                {([2, 3] as const).map((h) => (
                  <button key={h} type="button" className="eb-taste" aria-label={h === 2 ? "hoch zwei" : "hoch drei"} aria-pressed={letzter?.hoch === h} disabled={!letzter} {...HALTEN} onClick={() => potenz(h)}>
                    <span aria-hidden="true">□{h === 2 ? "²" : "³"}</span>
                  </button>
                ))}
                <button type="button" className="eb-taste eb-loeschen" aria-label="Löschen" disabled={!vorsatz && !bau[seite].length && !bau.bruch} {...HALTEN} onClick={loesche}>⌫</button>
                <button type="button" className="eb-taste eb-strichtaste" {...HALTEN} onClick={bruchstrich}>{bau.bruch ? "Bruch weg" : "Bruchstrich"}</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export const VARIANTE_B: EinheitVariante = {
  id: "B",
  erinnerung: einheitFehlt,
  name: "Bausteine",
  idee: "Die Einheit wird aus Vorsatz und Grundeinheit selbst zusammengebaut, bei Brüchen mit Platz oben und unten.",
  View,
};
