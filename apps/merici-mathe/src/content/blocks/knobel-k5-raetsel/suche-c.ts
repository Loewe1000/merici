// Suchhelfer der Rätsel aus 5.6 und 5.7: Reihenfolgen mit früher Prüfung, Gruppen von Zahlen, Aufzählungen im Satz.

/** Alle Reihenfolgen von k der Dinge. passt prüft jeden Anfang, damit aussichtslose früh wegfallen. */
export function reihenfolgen<T>(dinge: readonly T[], k: number, passt: (anfang: readonly T[]) => boolean = () => true): T[][] {
  const out: T[][] = [], liegt: T[] = [], benutzt = dinge.map(() => false);
  const lege = () => {
    if (liegt.length === k) { out.push([...liegt]); return; }
    dinge.forEach((ding, i) => {
      if (benutzt[i]) return;
      benutzt[i] = true; liegt.push(ding);
      if (passt(liegt)) lege();
      liegt.pop(); benutzt[i] = false;
    });
  };
  lege();
  return out;
}

/** Alle Gruppen aus k der Zahlen 1 bis n, der Größe nach */
export function gruppen(n: number, k: number, ab = 1): number[][] {
  if (k === 0) return [[]];
  const out: number[][] = [];
  for (let i = ab; i <= n - k + 1; i++) for (const rest of gruppen(n, k - 1, i + 1)) out.push([i, ...rest]);
  return out;
}

/** „2, 4 und 6“; Kommazahlen trennt ein Strichpunkt: „0,1; 0,4 und 0,8“ */
export const aufzaehlung = (teile: readonly (string | number)[]): string => {
  const texte = teile.map(String), trenner = texte.some((t) => /\d,\d/.test(t)) ? "; " : ", ";
  return texte.length < 2 ? texte.join("") : `${texte.slice(0, -1).join(trenner)} und ${texte[texte.length - 1]}`;
};

const WORT = ["null", "eins", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun", "zehn", "elf", "zwölf"];
export const zahlwort = (n: number): string => WORT[n] ?? String(n);
export const gross = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
/** Zehntel als Kommazahl: 9 → „0,9“, 10 → „1“ */
export const zehntel = (n: number): string => `${Math.floor(n / 10)}${n % 10 ? `,${n % 10}` : ""}`;
