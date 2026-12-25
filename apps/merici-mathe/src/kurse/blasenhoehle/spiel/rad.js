// Stellrad: eine Walze mit Zahlen, die man zieht oder antippt. Am Anfang steht sie auf dem leeren Kästchen.
/**
 * r: Rahmen. { werte: Liste, quer (dreht waagerecht), name (für Vorlesegeräte), start (Wert am Anfang), bei(wert oder null) }
 * → { el, wert(), ruht(), stelle(wert), ruettle() }
 */
export function baueRad(r, { werte, quer = false, name, start = null, bei }) {
  const el = document.createElement("div"),
    band = document.createElement("div"),
    liste = [null, ...werte];
  el.className = "rad" + (quer ? " quer" : "") + (quer && werte.length > 12 ? " schmal" : "");
  el.tabIndex = 0;
  el.setAttribute("role", "spinbutton");
  el.setAttribute("aria-label", name);
  band.className = "band";
  const zellen = liste.map((w) => {
    const z = document.createElement("span");
    if (w === null) z.innerHTML = '<i class="leer"></i>';
    else z.textContent = w;
    band.append(z);
    return z;
  });
  el.append(band);
  let lage = Math.max(0, liste.indexOf(start)),
    ziel = lage,
    tempo = 0,
    zug = null,
    bild = 0,
    alt = 0,
    gemeldet = lage;
  const mass = () => parseFloat(getComputedStyle(zellen[0])[quer ? "width" : "height"]) || 44, // offsetWidth rundet, das summiert sich
    klein = el.className.includes("schmal") ? 0.42 : 0.3,
    weit = Math.max(4, liste.length * 0.4), // so weit läuft das Rad nach einem Schwung höchstens
    grenze = (x) => Math.max(0, Math.min(liste.length - 1, x));

  function male() {
    const m = mass(),
      sicht = (quer ? el.clientWidth : el.clientHeight) / 2 / m + 0.2;
    band.style.transform = quer ? `translateX(${-(lage + 0.5) * m}px)` : `translateY(${-(lage + 0.5) * m}px)`;
    zellen.forEach((z, i) => {
      const d = Math.abs(i - lage);
      z.style.visibility = d > sicht ? "hidden" : "";
      z.style.opacity = String(Math.max(0.12, 1 - Math.min(1, d) * 0.5 - Math.max(0, d - 1) * 0.16));
      z.style.transform = `scale(${1 - Math.min(1, d) * klein})`;
    });
    const i = Math.round(lage);
    if (i !== gemeldet) {
      gemeldet = i;
      r.klang.ton(900 + i * 12, { dauer: 0.03, staerke: 0.05, art: "triangle" });
      el.setAttribute("aria-valuetext", liste[i] === null ? "leer" : String(liste[i]));
      bei(liste[i]);
    }
  }
  function laufe(jetzt) {
    const dt = Math.min(0.05, (jetzt - alt) / 1000);
    alt = jetzt;
    lage += (ziel - lage) * (1 - Math.exp(-dt * 16));
    if (Math.abs(ziel - lage) < 0.004) lage = ziel;
    male();
    bild = lage === ziel ? 0 : requestAnimationFrame(laufe);
  }
  const hin = (i) => {
    ziel = grenze(i);
    if (!bild) ((alt = performance.now()), (bild = requestAnimationFrame(laufe)));
  };
  r.hoer(el, "pointerdown", (e) => {
    el.setPointerCapture(e.pointerId);
    cancelAnimationFrame(bild);
    bild = 0;
    zug = { von: quer ? e.clientX : e.clientY, lage, weit: 0, t: performance.now() };
    tempo = 0;
  });
  r.hoer(el, "pointermove", (e) => {
    if (!zug) return;
    const d = (quer ? e.clientX : e.clientY) - zug.von,
      neu = zug.lage - d / mass(),
      t = performance.now();
    zug.weit = Math.max(zug.weit, Math.abs(d));
    if (zug.weit < 7) return;
    tempo = 0.6 * tempo + (0.4 * (neu - lage) * 1000) / Math.max(8, t - zug.t);
    zug.t = t;
    lage = Math.max(-0.3, Math.min(liste.length - 0.7, neu));
    male();
  });
  const los = (e) => {
    if (!zug) return;
    const kurz = zug.weit < 7;
    if (performance.now() - zug.t > 90) tempo = 0;
    zug = null;
    if (!kurz) return hin(Math.round(lage + Math.max(-weit, Math.min(weit, tempo * 0.16))));
    const q = el.getBoundingClientRect(),
      d = quer ? e.clientX - q.left - q.width / 2 : e.clientY - q.top - q.height / 2;
    hin(Math.round(lage) + Math.round(d / mass()));
  };
  r.hoer(el, "pointerup", los);
  r.hoer(el, "pointercancel", () => zug && ((zug = null), hin(Math.round(lage))));
  r.hoer(el, "wheel", (e) => (e.preventDefault(), hin(Math.round(ziel) + Math.sign(e.deltaY || e.deltaX))), { passive: false });
  r.hoer(el, "keydown", (e) => {
    const s = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (s) (e.preventDefault(), hin(Math.round(ziel) + s));
  });
  return {
    el,
    male,
    wert: () => liste[grenze(Math.round(bild ? ziel : lage))],
    ruht: () => !bild && !zug,
    stelle: (w) => hin(liste.indexOf(w)),
    ruettle() {
      el.classList.remove("ruettel");
      void el.offsetWidth;
      el.classList.add("ruettel");
    },
  };
}
