import { useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { Check, X } from "lucide-react";
import { zuordnungsMarke } from "../zuordnen";
import "@schule/kern/src/ui/zuordnen.css";

/** Eine Karte: `inhalt` ist, was das Kind sieht; `beschreibung` liest der Bildschirmleser (nie die Lösung verraten) */
export interface ZuordnenKarte {
  id: string;
  inhalt: ReactNode;
  beschreibung: string;
}

export interface ZuordnenProps {
  links: readonly ZuordnenKarte[];
  rechts: readonly ZuordnenKarte[];
  /** Zuordnung linke id → rechte id */
  paare: Readonly<Record<string, string>>;
  onChange: (paare: Record<string, string>) => void;
  gesperrt?: boolean;
  /**
   * Stand nach dem Prüfen je linker Karte: „richtig“ (grün mit Häkchen) oder „falsch“ (rot mit Kreuz).
   * Ohne Eintrag bleibt die Karte neutral.
   */
  stand?: Readonly<Record<string, "richtig" | "falsch">>;
  /** Hinweis je falscher linker Karte, steht mit der Marke unter den Karten */
  hinweise?: Readonly<Record<string, string>>;
  /** Überschriften der beiden Spalten */
  koepfe?: readonly [string, string];
  /** Kennung für Beschriftungen (mehrere Zuordnungen auf einer Seite) */
  idPrefix?: string;
}

/**
 * Zuordnen: Links eine Karte antippen, dann rechts die passende; beide tragen dieselbe Marke (A, B, …). Eine verbundene Karte
 * antippen löst das Paar. Die Karten sind mindestens 56 px hoch und mit Tastatur bedienbar (Tab, Enter oder Leertaste;
 * Pfeil hoch und runter springen in der Spalte). Geprüft wird außerhalb (`pruefeZuordnung` in zuordnen.ts).
 */
export default function Zuordnen({ links, rechts, paare, onChange, gesperrt, stand, hinweise, koepfe, idPrefix = "zu" }: ZuordnenProps) {
  const [offen, setOffen] = useState<string | null>(null);
  const [ansage, setAnsage] = useState("");
  const wurzel = useRef<HTMLDivElement>(null);
  const markeVon = (linksId: string) => zuordnungsMarke(links.findIndex((k) => k.id === linksId));
  const besitzerVon = (rechtsId: string) => Object.keys(paare).find((l) => paare[l] === rechtsId);
  const nummer = (id: string) => links.findIndex((k) => k.id === id) + 1;
  const rechtsName = (id: string) => rechts.find((k) => k.id === id)?.beschreibung ?? "Karte";

  const fokus = (seite: "links" | "rechts", bedingung: (id: string) => boolean) => {
    // nach dem Rendern: erste Karte der Spalte, die zur Bedingung passt
    requestAnimationFrame(() => {
      const knoepfe = wurzel.current?.querySelectorAll<HTMLButtonElement>(`[data-seite="${seite}"]`);
      if (!knoepfe) return;
      for (const k of knoepfe) if (bedingung(k.dataset.kartenId ?? "")) { k.focus(); return; }
    });
  };

  const klickLinks = (id: string) => {
    if (gesperrt) return;
    if (paare[id]) {
      const neu = { ...paare };
      delete neu[id];
      onChange(neu);
      setOffen(id);
      setAnsage(`Paar von Karte ${nummer(id)} gelöst. Wähle jetzt rechts die passende Karte.`);
      fokus("rechts", (r) => !besitzerVon(r) || r === paare[id]);
      return;
    }
    const neu = offen === id ? null : id;
    setOffen(neu);
    setAnsage(neu ? `Karte ${nummer(id)} gewählt. Wähle jetzt rechts die passende Karte.` : "Auswahl aufgehoben.");
    if (neu) fokus("rechts", (r) => !besitzerVon(r));
  };

  const klickRechts = (id: string) => {
    if (gesperrt) return;
    const besitzer = besitzerVon(id);
    if (besitzer && offen) {
      // Das Ziel gehört schon einer anderen Karte: Das Paar wird umgehängt
      const neu = { ...paare, [offen]: id };
      delete neu[besitzer];
      onChange(neu);
      setAnsage(`Karte ${nummer(offen)} ist jetzt mit ${rechtsName(id)} verbunden. Karte ${nummer(besitzer)} ist wieder frei.`);
      setOffen(null);
      return;
    }
    if (besitzer) {
      const neu = { ...paare };
      delete neu[besitzer];
      onChange(neu);
      setOffen(besitzer);
      setAnsage(`Paar gelöst. Karte ${nummer(besitzer)} ist wieder gewählt.`);
      return;
    }
    if (!offen) {
      setAnsage("Wähle zuerst links eine Karte.");
      return;
    }
    const neu = { ...paare, [offen]: id };
    onChange(neu);
    setAnsage(`Karte ${nummer(offen)} ist mit ${rechtsName(id)} verbunden, Marke ${markeVon(offen)}.`);
    setOffen(null);
    fokus("links", (l) => !neu[l]);
  };

  const pfeil = (e: KeyboardEvent<HTMLUListElement>) => {
    const schritt = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    if (!schritt) return;
    const knoepfe = [...e.currentTarget.querySelectorAll<HTMLButtonElement>("button")];
    const i = knoepfe.indexOf(document.activeElement as HTMLButtonElement);
    if (i < 0) return;
    e.preventDefault();
    knoepfe[(i + schritt + knoepfe.length) % knoepfe.length]?.focus();
  };

  const falsche = links.filter((k) => stand?.[k.id] === "falsch" && hinweise?.[k.id]);
  return (
    <div className="zu" ref={wurzel}>
      <p className="zu__hilfe" id={`${idPrefix}-hilfe`}>
        <span className="zu__hilfe-breit">Tippe links eine Karte an, dann rechts die passende.</span>
        <span className="zu__hilfe-schmal">Tippe oben eine Karte an, dann unten die passende.</span> Tippe eine verbundene Karte noch
        einmal an, um das Paar zu lösen.
      </p>
      <p className="zu__nur-leser" role="status" aria-live="polite">{ansage}</p>
      <div
        className="zu__spalten"
        aria-describedby={`${idPrefix}-hilfe`}
        style={{ "--zu-zeilen": Math.max(links.length, rechts.length) + (koepfe ? 1 : 0), "--zu-spalte": Math.max(links.length, rechts.length) } as CSSProperties}
      >
        <div className="zu__block">
          {koepfe && <p className="zu__kopf" aria-hidden="true">{koepfe[0]}</p>}
          <ul className="zu__spalte" aria-label="Linke Karten" onKeyDown={pfeil}>
            {links.map((k) => {
              const verbunden = paare[k.id];
              const st = stand?.[k.id];
              return (
                <li key={k.id}>
                  <button
                    type="button"
                    className="zu__karte"
                    data-seite="links"
                    data-karten-id={k.id}
                    data-offen={offen === k.id ? "ja" : undefined}
                    data-verbunden={verbunden ? "ja" : undefined}
                    data-stand={st}
                    aria-pressed={offen === k.id}
                    aria-label={`Linke Karte ${nummer(k.id)}: ${k.beschreibung}${verbunden ? `, verbunden mit ${rechtsName(verbunden)}, Marke ${markeVon(k.id)}` : offen === k.id ? ", gewählt" : ""}${st === "richtig" ? ", richtig" : st === "falsch" ? ", falsch" : ""}`}
                    disabled={gesperrt}
                    onClick={() => klickLinks(k.id)}
                  >
                    <span className="zu__marke" aria-hidden="true">{verbunden ? markeVon(k.id) : ""}</span>
                    <span className="zu__inhalt">{k.inhalt}</span>
                    {st && <span className="zu__zeichen" aria-hidden="true">{st === "richtig" ? <Check size={20} /> : <X size={20} />}</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
        <div className="zu__block">
          {koepfe && <p className="zu__kopf" aria-hidden="true">{koepfe[1]}</p>}
          <ul className="zu__spalte" aria-label="Rechte Karten" onKeyDown={pfeil}>
            {rechts.map((k) => {
              const besitzer = besitzerVon(k.id);
              const wartet = !offen && !besitzer;
              const st = besitzer ? stand?.[besitzer] : undefined;
              return (
                <li key={k.id}>
                  <button
                    type="button"
                    className="zu__karte"
                    data-seite="rechts"
                    data-karten-id={k.id}
                    data-verbunden={besitzer ? "ja" : undefined}
                    data-stand={st}
                    aria-label={`${k.beschreibung}${besitzer ? `, verbunden, Marke ${markeVon(besitzer)}` : ""}`}
                    aria-disabled={(wartet && !gesperrt) || undefined}
                    disabled={gesperrt}
                    onClick={() => klickRechts(k.id)}
                  >
                    <span className="zu__marke" aria-hidden="true">{besitzer ? markeVon(besitzer) : ""}</span>
                    <span className="zu__inhalt">{k.inhalt}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      {falsche.length > 0 && (
        <ul className="zu__hinweise" aria-label="Hinweise zu den falschen Paaren">
          {falsche.map((k) => (
            <li key={k.id}>
              <b>{markeVon(k.id)}</b>
              <span>{hinweise?.[k.id]}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
