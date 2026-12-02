import { useState } from "react";
import { Check } from "lucide-react";
import type { Karte } from "../../../content/kodier/aufgaben";
import AnzeigeBild from "./Anzeige";
import { anzeigeText } from "../../../content/kodier/zusammenfassung";
import "./kodier.css";

/** Buchstaben A, B, C … als Paar-Marken: Die Zuordnung steht als Marke, nicht nur als Farbe. */
const MARKE = "ABCDEFGHIJKLMNOP";

/**
 * Zwei Spalten mit Karten. Links eine Karte antippen, rechts die passende: Beide tragen dieselbe Marke (A, B, …).
 * Eine verbundene Karte antippen löst die Zuordnung. Nach dem Lösen zeigt `geloest` jedes Paar mit Häkchen; vorher
 * bekommt das Kind keine Rückmeldung zu einzelnen Paaren, nur die Zahl der richtigen (siehe `pruefeZ`).
 */
export default function Zuordnung({
  links,
  rechts,
  paare,
  onChange,
  gesperrt,
  geloest,
  koepfe,
}: {
  links: readonly Karte[];
  rechts: readonly Karte[];
  /** Zuordnung links-ID → rechts-ID */
  paare: Readonly<Record<string, string>>;
  onChange: (paare: Record<string, string>) => void;
  gesperrt?: boolean;
  /** Aufgabe gelöst: alle Paare stimmen und werden mit Häkchen gezeigt */
  geloest?: boolean;
  /** Überschriften der beiden Spalten (nur Darstellung) */
  koepfe?: readonly [string, string];
}) {
  const [offen, setOffen] = useState<string | null>(null);
  const [ansage, setAnsage] = useState("");
  const markeVon = (linksId: string) => MARKE[links.findIndex((k) => k.id === linksId)];
  const rechtsGehoertZu = (rechtsId: string) => Object.keys(paare).find((l) => paare[l] === rechtsId);
  const nummer = (id: string) => links.findIndex((k) => k.id === id) + 1;
  /** Lesbare Beschreibung einer Karte für Screenreader (Morse als „kurz, lang“ je Buchstabe). */
  const lesen = (k: Karte): string => {
    const a = k.anzeige;
    if (a.art === "morse")
      return a.code
        .split(" ")
        .map((b, i) => `Buchstabe ${i + 1}: ${b.split("").map((z) => (z === "." ? "kurz" : "lang")).join(" ")}`)
        .join(", ");
    // Nullen und Einsen werden Ziffer für Ziffer gelesen, nicht als große Zahl („100000“)
    if (a.art === "text") return /^[01]{3,}$/.test(a.text.trim()) ? `Bitreihe ${[...a.text.trim()].join(" ")}` : a.text;
    if (a.art === "bits") return `Bitreihe ${a.bits.join(" ")}`;
    if (a.art === "farbe") return a.name ? `${a.name}, Rot ${a.rgb[0]}, Grün ${a.rgb[1]}, Blau ${a.rgb[2]}` : `Rot ${a.rgb[0]}, Grün ${a.rgb[1]}, Blau ${a.rgb[2]}`;
    if (a.art === "braille") return "Braille-Zeichen";
    if (a.art === "code" || a.art === "struktogramm" || a.art === "tabelle" || a.art === "graph" || a.art === "diagramm" || a.art === "programm" || a.art === "freimaurer" || a.art === "freimaurer-tafel") return anzeigeText(a);
    return "Winkerzeichen";
  };
  const kartenName = (rechtsId: string) => {
    const k = rechts.find((x) => x.id === rechtsId);
    return k ? lesen(k) : "Karte";
  };

  const klickLinks = (id: string) => {
    if (gesperrt) return;
    if (paare[id]) {
      const neu = { ...paare };
      delete neu[id];
      onChange(neu);
      setOffen(id);
      setAnsage(`Zuordnung von Karte ${nummer(id)} gelöst. Wähle jetzt rechts die passende Karte.`);
      return;
    }
    const neuOffen = offen === id ? null : id;
    setOffen(neuOffen);
    setAnsage(neuOffen ? `Karte ${nummer(id)} gewählt. Wähle jetzt rechts die passende Karte.` : "Auswahl aufgehoben.");
  };
  const klickRechts = (id: string) => {
    if (gesperrt) return;
    const besitzer = rechtsGehoertZu(id);
    if (besitzer && offen) {
      // Eine Karte ist gewählt und das Ziel gehört schon einem anderen Paar: Das Paar wird umgehängt, die Wahl bleibt gültig.
      const neu = { ...paare, [offen]: id };
      delete neu[besitzer];
      onChange(neu);
      setAnsage(`Karte ${nummer(offen)} ist jetzt mit ${kartenName(id)} verbunden. Karte ${nummer(besitzer)} ist wieder frei.`);
      setOffen(null);
      return;
    }
    if (besitzer) {
      const neu = { ...paare };
      delete neu[besitzer];
      onChange(neu);
      setOffen(besitzer);
      setAnsage(`Zuordnung gelöst. Karte ${nummer(besitzer)} ist wieder gewählt.`);
      return;
    }
    if (!offen) return;
    onChange({ ...paare, [offen]: id });
    setAnsage(`Karte ${nummer(offen)} ist mit ${kartenName(id)} verbunden, Marke ${markeVon(offen)}.`);
    setOffen(null);
  };

  const hatFarbe = [...links, ...rechts].some((k) => k.anzeige.art === "farbe");
  return (
    <div className={`kd-comp kd-zuordnung${hatFarbe ? " kd-zuordnung--farbe" : ""}`}>
      <p className="kd-klein kd-zuordnung__hilfe" id="kd-zuordnung-hilfe">
        <span className="kd-zuordnung__hilfe-breit">Tippe links eine Karte an, dann rechts die passende.</span>
        <span className="kd-zuordnung__hilfe-schmal">Tippe oben eine Karte an, dann unten die passende.</span> Tippe eine verbundene
        Karte noch einmal an, um die Zuordnung zu lösen.
      </p>
      <p className="kd-visually-hidden" role="status" aria-live="polite">
        {ansage}
      </p>
      <div className="kd-zuordnung__spalten" aria-describedby="kd-zuordnung-hilfe">
        {koepfe && <p className="kd-zuordnung__kopf" aria-hidden="true">{koepfe[0]}</p>}
        {koepfe && <p className="kd-zuordnung__kopf" aria-hidden="true">{koepfe[1]}</p>}
        <ul className="kd-zuordnung__spalte" aria-label="Linke Karten">
          {links.map((k) => {
            const verbunden = paare[k.id];
            return (
              <li key={k.id}>
                <button
                  type="button"
                  className="kd-karte"
                  data-offen={offen === k.id ? "ja" : undefined}
                  data-verbunden={verbunden ? "ja" : undefined}
                  data-stand={geloest ? "richtig" : undefined}
                  aria-pressed={offen === k.id}
                  aria-label={`Linke Karte ${nummer(k.id)}: ${lesen(k)}${verbunden ? `, verbunden mit ${kartenName(verbunden)}, Marke ${markeVon(k.id)}` : offen === k.id ? ", gewählt" : ""}`}
                  disabled={gesperrt}
                  onClick={() => klickLinks(k.id)}
                >
                  <span className="kd-karte__marke" aria-hidden="true">
                    {verbunden ? markeVon(k.id) : ""}
                  </span>
                  <AnzeigeBild anzeige={k.anzeige} klein />
                  {geloest && <Check size={18} className="kd-karte__haken" aria-hidden="true" />}
                </button>
              </li>
            );
          })}
        </ul>
        <ul className="kd-zuordnung__spalte" aria-label="Rechte Karten">
          {rechts.map((k) => {
            const besitzer = rechtsGehoertZu(k.id);
            const wartet = !offen && !besitzer;
            return (
              <li key={k.id}>
                <button
                  type="button"
                  className="kd-karte"
                  data-verbunden={besitzer ? "ja" : undefined}
                  data-wartet={wartet && !gesperrt ? "ja" : undefined}
                  data-stand={geloest ? "richtig" : undefined}
                  aria-label={`${kartenName(k.id)}${besitzer ? `, verbunden, Marke ${markeVon(besitzer)}` : ""}`}
                  aria-disabled={wartet || undefined}
                  disabled={gesperrt}
                  onClick={() => (wartet ? setAnsage("Wähle zuerst links eine Karte.") : klickRechts(k.id))}
                >
                  <span className="kd-karte__marke" aria-hidden="true">
                    {besitzer ? markeVon(besitzer) : ""}
                  </span>
                  <AnzeigeBild anzeige={k.anzeige} klein />
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
