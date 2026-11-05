import type { ReactNode } from "react";
import type { Aufgabe } from "../../../content/kodier/aufgaben";
import { liesCodebuch, nummerVon } from "../../../content/kodier/unbekannteHilfen";
import "./codebuch.css";

interface Reihe {
  /** Code-Zeichen oder Zahlen, Stelle für Stelle in der Reihenfolge des Codes */
  codes: string[];
  /** der gezeigte (bei „Fehler finden“ falsche) Klartext je Stelle */
  gezeigt?: string[];
  /** der richtige Klartext je Stelle */
  klar: string[];
  fehlerIndex?: number;
}

const textVon = (a: { art: string; text?: string } | undefined) => (a?.art === "text" ? (a.text ?? "") : "");

/**
 * „So geht es“ für die Aufgaben zu Unbekannten Kodierungen: Der Code wird Zeichen für Zeichen decodiert, jede Stelle
 * steht als Spalte da. Bei „Fehler finden“ ist die falsche Stelle markiert. Für andere Aufgaben `null`.
 */
export function codeLoesung(aufgabe: Aufgabe): ReactNode | null {
  const ck1 = aufgabe.id.startsWith("ck1-");
  const ck2 = aufgabe.id.startsWith("ck2-");
  if ((!ck1 && !ck2) || aufgabe.format === "P") return null;
  const zweistellig = ck2 && (aufgabe.regel?.schritte ?? []).join(" ").includes("zwei Stellen");
  // Die Zahl je Buchstabe im Wort, in der Reihenfolge des Wortes
  const zahlen = (klar: string) => [...klar].map((b) => (zweistellig ? String(nummerVon(b)).padStart(2, "0") : String(nummerVon(b))));
  const aus = (klar: string, codeCk1?: string): Reihe => {
    const buchstaben = [...klar];
    const codes = ck1 ? [...(codeCk1 ?? "")] : zahlen(klar);
    return { codes, klar: buchstaben };
  };

  let reihen: Reihe[] = [];
  let ergebnis = "";
  switch (aufgabe.format) {
    case "T": {
      ergebnis = aufgabe.erwartet[0] ?? "";
      // Codieren statt decodieren: Das Wort steht im Auftrag, gesucht ist der Code
      const wort = ck1 ? liesCodebuch(textVon(aufgabe.reiz[0]))?.wort : ck2 ? /^Wort: (\S+)$/.exec(textVon(aufgabe.reiz[0]))?.[1] : undefined;
      if (wort) {
        reihen = [{ codes: ck1 ? [...ergebnis] : zahlen(wort), klar: [...wort] }];
        break;
      }
      const code = liesCodebuch(textVon(aufgabe.reiz[0]))?.code;
      reihen = [aus(ergebnis, code)];
      break;
    }
    case "S": {
      ergebnis = aufgabe.optionen.find((o) => o.id === aufgabe.richtig)?.text ?? "";
      reihen = [aus(ergebnis, liesCodebuch(textVon(aufgabe.reiz))?.code)];
      break;
    }
    case "F": {
      const oben = aufgabe.oben;
      if (!oben || !aufgabe.richtig || !aufgabe.tokens) return null;
      ergebnis = aufgabe.richtig.join("");
      reihen = [{ codes: [...oben], gezeigt: [...aufgabe.tokens], klar: [...aufgabe.richtig], fehlerIndex: aufgabe.fehlerIndex }];
      break;
    }
    case "Z": {
      reihen = aufgabe.links.map((k) => {
        const ziel = aufgabe.rechts.find((r) => r.id === aufgabe.loesung[k.id]);
        return { codes: [...textVon(k.anzeige)], klar: [...textVon(ziel?.anzeige)] };
      });
      break;
    }
    default:
      return null;
  }
  if (!reihen.length) return null;

  const zeileCode = ck1 ? "Code" : "Zahl";
  const zeileKlar = ck1 ? "Klartext" : "Buchstabe";
  return (
    <div className="kd-codeweg">
      {reihen.map((r, k) => (
        <div key={k} className="kd-codeweg__scroll">
          <table className="kd-codeweg__tabelle">
            <tbody>
              <tr>
                <th scope="row">{zeileCode}</th>
                {r.codes.map((c, i) => (
                  <td key={i} className="kd-num" data-fehler={r.fehlerIndex === i ? "ja" : undefined}>{c}</td>
                ))}
              </tr>
              {r.gezeigt && (
                <tr>
                  <th scope="row">Gezeigt</th>
                  {r.gezeigt.map((c, i) => (
                    <td key={i} className="kd-num" data-fehler={r.fehlerIndex === i ? "ja" : undefined}>
                      {r.fehlerIndex === i ? <s>{c}</s> : c}
                    </td>
                  ))}
                </tr>
              )}
              <tr>
                <th scope="row">{r.gezeigt ? "Richtig" : zeileKlar}</th>
                {r.klar.map((c, i) => (
                  <td key={i} className="kd-num" data-fehler={r.fehlerIndex === i ? "ja" : undefined}>{c}</td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      ))}
      {aufgabe.format !== "Z" && ergebnis && (
        <p className="kd-loesung__fazit">
          {aufgabe.format === "F" ? "Richtige Folge" : "Ergebnis"}: <strong>{ergebnis}</strong>
        </p>
      )}
    </div>
  );
}
