// Kleine Rechnungen auswerten: „3 + 4 · 2“, „(a + b) · 2“, „2l + b“. Punkt vor Strich, Klammern, natürliche Zahlen und Kommazahlen.

type Zeichen = string;

/** Zerlegt eine Rechnung; null = unlesbar */
function zerlege(text: string): Zeichen[] | null {
  const out: Zeichen[] = [];
  const teile = text.replace(/\s+/g, " ").match(/\d+(?:,\d+)?|[A-Za-z]|[+−\-·*:/()]|\S/g) ?? [];
  for (const teil of teile) {
    if (!/^(?:\d+(?:,\d+)?|[A-Za-z]|[+−\-·*:/()])$/.test(teil)) return null;
    const davor = out[out.length - 1];
    // „2l“, „3(a + b)“, „ab“: Malpunkt ergänzen (zwei Zahlen nebeneinander sind keine Rechnung)
    if (davor && /[\dA-Za-z)]$/.test(davor) && /^[A-Za-z(]/.test(teil)) out.push("·");
    else if (davor && /[A-Za-z)]$/.test(davor) && /^\d/.test(teil)) return null;
    out.push(teil === "-" ? "−" : teil === "*" ? "·" : teil === "/" ? ":" : teil);
  }
  return out;
}

/** Wert der Rechnung; null = unvollständig, unlesbar oder durch 0 geteilt */
export function rechne(text: string, werte: Readonly<Record<string, number | null>> = {}): number | null {
  const z = zerlege(text);
  if (!z?.length) return null;
  let i = 0;
  const faktor = (): number | null => {
    const teil = z[i++];
    if (teil === undefined) return null;
    if (teil === "(") { const innen = summe(); return z[i++] === ")" ? innen : null; }
    if (/^\d/.test(teil)) return Number(teil.replace(",", "."));
    if (/^[A-Za-z]$/.test(teil)) return werte[teil] ?? null;
    return null;
  };
  const produkt = (): number | null => {
    let links = faktor();
    while (z[i] === "·" || z[i] === ":") {
      const op = z[i++], rechts = faktor();
      if (links === null || rechts === null || (op === ":" && rechts === 0)) return null;
      links = op === "·" ? links * rechts : links / rechts;
    }
    return links;
  };
  const summe = (): number | null => {
    let links = produkt();
    while (z[i] === "+" || z[i] === "−") {
      const op = z[i++], rechts = produkt();
      if (links === null || rechts === null) return null;
      links = op === "+" ? links + rechts : links - rechts;
    }
    return links;
  };
  const wert = summe();
  if (wert === null || i !== z.length) return null;
  return Math.round(wert * 1e9) / 1e9;
}

/** „7“, „0,5“, „1 200“ → Zahl; sonst null */
export function zahlAus(text: string): number | null {
  const t = text.replace(/[\s\u202f\u00a0]/g, "");
  return /^\d+(?:,\d+)?$/.test(t) ? Number(t.replace(",", ".")) : null;
}
