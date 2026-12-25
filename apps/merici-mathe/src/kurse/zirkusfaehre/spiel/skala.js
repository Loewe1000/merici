// Skala im Bedienfeld: Zeiger für den Unterschied, grünes Feld für das, was nach dem nächsten Einsteigen erlaubt ist.
// Gelb ist, was nur jetzt noch geht, weil die Grenze mit dem nächsten Tier sinkt. Links schwerer heißt Zeiger links.
import { LUECKE, zahl } from "./text.js";

const NS = "http://www.w3.org/2000/svg";
export function baueSkala(ort) {
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("aria-hidden", "true");
  ort.append(svg);
  let d = { grenze: 400, jetzt: 400, einheit: "kg", zahlen: true, wert: 0, ende: 500 }, // wert: links negativ
    breite = 0,
    hoehe = 0;
  const xVon = (v) => breite / 2 + (Math.max(-d.ende * 1.02, Math.min(d.ende * 1.02, v)) / d.ende) * (breite / 2 - rand());
  const schrift = () => Math.max(14, Math.min(22, hoehe * 0.21)),
    rand = () => schrift() * 1.5;
  svg.innerHTML = `<g class="feld"></g><g class="zeiger"><path/></g><text class="wert"></text>`;
  const [feld, zeiger, wert] = svg.children;
  /** Neu gemalt wird nur das Feld. Zeiger und Text bleiben dieselben Elemente und gleiten weiter. */
  function male() {
    if (!breite || !hoehe) return;
    const f = schrift(),
      y0 = f * 1.55, // Oberkante der Leiste
      h = hoehe - y0 - f * 1.35,
      T = [];
    const kasten = (a, b, klasse) => T.push(`<rect class="${klasse}" x="${xVon(a)}" y="${y0}" width="${xVon(b) - xVon(a)}" height="${h}"/>`);
    T.push(`<rect class="grund" x="${xVon(-d.ende) - 6}" y="${y0}" width="${xVon(d.ende) - xVon(-d.ende) + 12}" height="${h}" rx="6"/>`);
    if (d.jetzt > d.grenze) kasten(-d.jetzt, d.jetzt, "nochEben");
    kasten(-d.grenze, d.grenze, "gut");
    for (const s of [-1, 1]) T.push(`<path class="kante" d="M${xVon(s * d.grenze)} ${y0}v${h}"/>`);
    const eng = breite < 520;
    for (let v = -d.ende; v <= d.ende; v += 50) {
      const gross = v % 100 === 0;
      T.push(`<path class="strich" d="M${xVon(v)} ${y0 + h}v${-h * (gross ? 0.42 : 0.24)}"/>`);
      const text = d.zahlen ? gross && (!eng || v % 200 === 0) && Math.abs(v) < d.ende : v === 0 || Math.abs(v) === d.ende;
      if (text)
        T.push(
          `<text class="z" x="${xVon(v)}" y="${hoehe - f * 0.25}" font-size="${f}">${Math.abs(v)}${!d.zahlen && v ? LUECKE + d.einheit : ""}</text>`,
        );
    }
    svg.setAttribute("viewBox", `0 0 ${breite} ${hoehe}`);
    feld.innerHTML = T.join("");
    zeiger.firstChild.setAttribute("d", `M0 ${y0 + h * 0.62}l${-f * 0.42} ${-h * 0.62 - f * 0.1}h${f * 0.84}z`);
    wert.setAttribute("y", f);
    wert.setAttribute("font-size", f * 1.12);
    zeige();
  }
  function zeige() {
    if (!breite) return;
    const x = xVon(d.wert);
    zeiger.style.transform = `translateX(${x}px)`;
    svg.classList.toggle("drueber", Math.abs(d.wert) > Math.max(d.grenze, d.jetzt));
    wert.textContent = !d.zahlen
      ? ""
      : d.wert
        ? `${d.wert < 0 ? "links" : "rechts"} ${zahl(Math.abs(d.wert))}${LUECKE}${d.einheit} mehr`
        : "gleich schwer";
    const halb = wert.getComputedTextLength() / 2 + 4;
    wert.style.transform = `translateX(${Math.max(halb, Math.min(breite - halb, x))}px)`;
  }
  return {
    /** neue Werte, nur die geänderten */
    setze(neu) {
      const alt = d;
      d = { ...d, ...neu };
      if (["grenze", "jetzt", "einheit", "zahlen", "ende"].some((k) => alt[k] !== d[k])) male();
      else zeige();
    },
    miss() {
      const q = ort.getBoundingClientRect();
      if (Math.abs(q.width - breite) < 1 && Math.abs(q.height - hoehe) < 1) return;
      breite = q.width;
      hoehe = q.height;
      svg.classList.add("sofort"); // neue Größe: nichts gleitet
      male();
      requestAnimationFrame(() => svg.classList.remove("sofort"));
    },
  };
}
