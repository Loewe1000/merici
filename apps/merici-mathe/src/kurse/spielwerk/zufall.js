// Zufall mit Saatzahl: dieselbe Saat gibt immer dieselbe Lage (Level, Tests, Fehlersuche).
export const neueSaat = () => (Math.random() * 2 ** 31) | 0;
export function wuerfel(saat) {
  let a = (saat | 0) + 0x6d2b79f5;
  const w = {
    /** 0 bis unter 1 */
    zahl() {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    /** ganze Zahl von a bis b, beide eingeschlossen */
    ganz: (von, bis) => von + Math.floor(w.zahl() * (bis - von + 1)),
    wahl: (liste) => liste[Math.floor(w.zahl() * liste.length)],
    /** neue, gemischte Liste */
    mische(liste) {
      const l = [...liste];
      for (let i = l.length - 1; i > 0; i--) {
        const j = Math.floor(w.zahl() * (i + 1));
        [l[i], l[j]] = [l[j], l[i]];
      }
      return l;
    },
  };
  return w;
}
