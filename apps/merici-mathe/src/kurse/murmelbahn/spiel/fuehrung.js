// Die Erklärkarte auf dem Brett: kurzer Text, Punkte für den Fortschritt, „Überspringen“. Ein Ring zeigt, was als Nächstes dran ist.
// Kennt weder Regeln noch Szene.
export function baueKarte(blatt) {
  const karte = document.createElement("div"),
    ring = document.createElement("i");
  karte.id = "karte";
  karte.hidden = true;
  ring.id = "ring";
  ring.hidden = true;
  karte.setAttribute("role", "dialog");
  karte.setAttribute("aria-label", "Erklärung");
  karte.innerHTML = `<p aria-live="polite"></p><footer><button id="skip">Überspringen</button><span class="schritte" aria-hidden="true"></span><button class="haupt" id="karte-weiter"></button></footer>`;
  blatt.append(karte, ring);
  let jetzt = null;

  /** z: { text, schritt, von (Punkte, fehlen beim Tipp), ort: () => [links, oben, Breite], ziel: () => Element oder null, weiter: Beschriftung, tu, skip } */
  function zeige(z) {
    jetzt = z;
    karte.hidden = false;
    karte.querySelector("p").innerHTML = z.text;
    karte.querySelector(".schritte").innerHTML = Array.from({ length: z.von ?? 0 }, (_, i) => `<i class="${i < z.schritt ? "da" : ""}"></i>`).join(
      "",
    );
    karte.querySelector(".schritte").hidden = !!z.weiter; // am Ende zählt nur noch der Knopf
    const w = karte.querySelector("#karte-weiter");
    w.hidden = !z.weiter;
    w.textContent = z.weiter ?? "";
    karte.querySelector("#skip").hidden = !!z.weiter;
    lage();
    if (z.weiter) w.focus({ preventScroll: true });
  }
  function weg() {
    jetzt = null;
    karte.hidden = ring.hidden = true;
  }
  function lage() {
    if (!jetzt) return;
    const [x, y, b, unten] = jetzt.ort();
    karte.classList.toggle("schmal", y === null || y === 4);
    Object.assign(karte.style, { left: x + "px", width: b + "px" });
    karte.style.top = (y ?? unten - karte.offsetHeight) + "px"; // hochkant auf dem Handy zwischen Brett und Formel
    const e = jetzt.ziel?.();
    ring.hidden = !e;
    if (!e) return;
    const r = e.getBoundingClientRect(),
      p = 5;
    Object.assign(ring.style, { left: r.left - p + "px", top: r.top - p + "px", width: r.width + 2 * p + "px", height: r.height + 2 * p + "px" });
  }
  karte.querySelector("#skip").addEventListener("click", () => jetzt?.skip?.());
  karte.querySelector("#karte-weiter").addEventListener("click", () => jetzt?.tu?.());
  return { zeige, weg, lage };
}
