// TEST, Variante D: welche Einheiten zur Wahl stehen und wie sie vorgelesen werden. Alles hängt nur von der Liste der
// Aufgabe als MENGE ab (nicht von ihrer Reihenfolge, nicht von der Lösung), damit nichts auf die richtige Einheit deutet.
import { parseUnit, relDiff, sameDim } from "../../../content/si";

/** verwandte Einheiten, der Größe nach: zuerst werden die Nachbarn angeboten */
const FAMILIEN: readonly (readonly string[])[] = [
  "nm µm mm cm m km", "mm² cm² m²", "mL L m³",
  "ns µs ms s min h d a", "mg g kg t",
  "µA mA A kA", "µV mV V kV MV", "Ω kΩ MΩ", "pC nC µC mC C", "pF nF µF mF F", "µH mH H", "µT mT T", "µWb mWb Wb",
  "µJ mJ J kJ MJ", "eV keV MeV", "Wh kWh MWh", "mW W kW MW GW", "fN pN nN µN mN N kN",
  "Pa hPa kPa MPa bar", "Hz kHz MHz", "1/min 1/s", "Bq kBq MBq", "µSv mSv Sv", "µGy mGy Gy",
  "cm/s m/s km/h km/s Mm/s", "cm/s² m/s² km/s²",
  "V/cm V/m kV/m MV/m", "N/C kN/C", "N/m N/cm kN/m", "N/g N/kg", "°C K", "° rad",
  "J/kg kJ/kg", "J/K kJ/K", "J/(kg·K) kJ/(kg·K)", "W/m² kW/m²", "g/m kg/m", "K/min K/s",
  "A/mT mA/mT", "mT/mA mT/A", "mN/A N/A", "Pa/K kPa/K", "lx klx",
].map((f) => f.split(" "));

const norm = (u: string) => u.replace(/[*⋅]/g, "·");

function hash(text: string): number {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return (h ^ (h >>> 13)) >>> 0;
}

/** dieselbe Einheit, nur anders geschrieben („N/C“ und „V/m“)? */
function gleich(a: string, b: string): boolean {
  if (norm(a) === norm(b)) return true;
  const x = parseUnit(a), y = parseUnit(b);
  return !!x && !!y && sameDim(x.d, y.d) && relDiff(x.f, y.f) < 1e-9;
}

const gleicheGroesse = (a: string, b: string) => {
  const x = parseUnit(a), y = parseUnit(b);
  return !!x && !!y && sameDim(x.d, y.d);
};

/**
 * Alle Einheiten der Aufgabe und Verwandte dazu, fest gemischt. Zuerst bekommt JEDE Größe, die nur mit einer Einheit vertreten
 * ist, einen Verwandten (bis acht Knöpfe): dann reicht es nicht, nur die Größe zu kennen. Das gilt für alle Größen gleich und
 * verrät deshalb nichts. Danach wird bis sechs Knöpfe aufgefüllt, höchstens zwei Verwandte.
 */
export function einheitenAngebot(units: readonly string[]): string[] {
  const eigene = [...new Set(units)].sort();
  const key = eigene.join("|");
  const nach = (liste: readonly string[], salz: string) => [...liste].sort((a, b) => hash(`${salz}|${key}|${a}`) - hash(`${salz}|${key}|${b}`));
  const alle = [...eigene];
  const verwandter = (u: string): boolean => {
    const familie = FAMILIEN.find((f) => f.includes(norm(u)));
    if (!familie) return false;
    const platz = familie.indexOf(norm(u));
    const abstand = (v: string) => Math.abs(familie.indexOf(v) - platz);
    const neu = nach(familie, "wahl").filter((v) => !alle.some((w) => gleich(v, w))).sort((a, b) => abstand(a) - abstand(b))[0];
    if (neu) alle.push(neu);
    return !!neu;
  };
  const reihum = nach(eigene, "reihe");
  for (const u of reihum) {
    if (alle.length >= 8) break;
    if (alle.filter((w) => gleicheGroesse(u, w)).length === 1) verwandter(u);
  }
  for (let runde = 0; runde < 2; runde++) {
    for (const u of reihum) {
      if (alle.length >= 6 || alle.length - eigene.length >= 2) break;
      verwandter(u);
    }
  }
  return nach(alle, "misch");
}
