// Kleine Helfer für HTML: Elemente bauen, Terme auszeichnen.

export function baue(tag, klasse, inhalt, eigenschaften = {}) {
  const el = document.createElement(tag);
  if (klasse) el.className = klasse;
  if (inhalt !== undefined) el.innerHTML = inhalt;
  for (const [k, v] of Object.entries(eigenschaften)) {
    if (k in el && k !== "list") el[k] = v; else el.setAttribute(k, v);
  }
  return el;
}

/** Text mit x: Die Variable ist überall kursiv und violett, wie auf der Kiste. */
export function mathe(text) {
  const sicher = String(text).replace(/[&<>]/g, (z) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[z]);
  // „(x + 3)“ bricht nie mitten in der Klammer um, „2 · x + 4“ auch nicht vor dem Rechenzeichen.
  return sicher.replace(/(?<=[\dx)]) ([+−·:]) (?=[\dx(])/g, "\u00a0$1\u00a0").replace(/\([^()]*\)/g, (k) => (/x/.test(k) ? k.replace(/ /g, "\u00a0") : k)).replace(/(^|[^\p{L}])x(?![\p{L}])/gu, '$1<i class="x">x</i>');
}
