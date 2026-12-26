// Das Rad als Zeichnung im Bedienfeld: r, α und der Bogen b, die Kleckse lassen sich ziehen. Immer gleich groß.
import { abstand, W_LUECKE, W_SCHRITT } from "./regeln.js";

const R = 70,
  punkt = (w, r) => [Math.sin((w / 180) * Math.PI) * r, Math.cos((w / 180) * Math.PI) * r].map((x) => x.toFixed(2)),
  /** Bogen vom Boden aus nach vorn, gegen den Uhrzeigersinn */
  bogen = (w, r) => (w ? `M0 ${r}A${r} ${r} 0 ${w > 180 ? 1 : 0} 0 ${punkt(w, r).join(" ")}` : ""),
  speichen = Array.from({ length: 12 }, (_, i) => `M${punkt(i * 30, 8).join(" ")}L${punkt(i * 30, R - 4).join(" ")}`).join("");

/** beiZug(i, winkel) beim Ziehen, fertig nur für Winkel, die erlaubt sind */
export function baueScheibe(r, box, beiZug) {
  box.innerHTML = `<svg viewBox="-96 -90 192 182" aria-hidden="true">
    <path class="boden" d="M-94 ${R + 7}H94"/><path class="richtung" d="M-80 ${R + 15}h38m-7 -5l7 5l-7 5"/>
    <circle class="reifen" r="${R}"/><path class="speichen" d="${speichen}"/>
    <path class="bogen"/><path class="alpha"/><path class="arm" d="M0 0V${R}"/><path class="arm zwei"/><circle class="mitte" r="4.5"/>
    <text class="tr" x="-15" y="46">r</text><text class="ta">α</text><text class="tb">b</text>
    <g class="kl"></g></svg>`;
  const q = (s) => box.querySelector(s);
  let winkel = [],
    aktiv = 0,
    farbe = "#000",
    zieht = false;
  function male() {
    const w = winkel[aktiv] ?? 0;
    q(".bogen").setAttribute("d", bogen(w, R));
    q(".alpha").setAttribute("d", bogen(w, 25));
    q(".zwei").setAttribute("d", `M0 0L${punkt(w, R).join(" ")}`);
    const [ax, ay] = punkt(w / 2, w < 50 ? 50 : 38),
      [bx, by] = punkt(w / 2, R + 16);
    for (const [k, x, y, da] of [["ta", ax, ay, w >= 20], ["tb", bx, by, w >= 30]]) {
      q("." + k).setAttribute("x", x);
      q("." + k).setAttribute("y", +y + 6);
      q("." + k).style.display = da ? "" : "none";
    }
    q(".tr").setAttribute("x", w > 300 ? 15 : -15); // r nie im Winkelbogen
    q(".kl").innerHTML = winkel
      .map((x, i) => {
        const [px, py] = punkt(x, R);
        return `<circle cx="${px}" cy="${py}" r="${i === aktiv && winkel.length > 1 ? 15 : 13}" fill="${farbe}" class="${i === aktiv ? "an"
          : ""}"/>` +
          (winkel.length > 1 ? `<text class="nr" x="${px}" y="${+py + 5.5}">${i + 1}</text>` : "");
      })
      .join("");
  }
  const wo = (e) => {
    const b = q("svg").getBoundingClientRect(),
      x = e.clientX - b.left - b.width * (96 / 192),
      y = e.clientY - b.top - b.height * (90 / 182);
    return Math.hypot(x, y) < b.width * 0.07 ? null : (Math.round((((Math.atan2(x, y) / Math.PI) * 180 + 360) % 360) / W_SCHRITT) * W_SCHRITT) % 360;
  };
  const zieh = (e) => {
    const w = wo(e);
    if (w === null || w === winkel[aktiv]) return;
    if (winkel.some((x, i) => i !== aktiv && abstand(x, w) < W_LUECKE)) return;
    beiZug(aktiv, w);
  };
  r.hoer(box, "pointerdown", (e) => {
    if (box.classList.contains("starr")) return;
    const w = wo(e);
    if (w === null) return;
    if (winkel.length > 1) aktiv = abstand(w, winkel[0]) <= abstand(w, winkel[1]) ? 0 : 1;
    zieht = true;
    box.setPointerCapture(e.pointerId);
    zieh(e);
    male();
  });
  r.hoer(box, "pointermove", (e) => zieht && zieh(e));
  for (const art of ["pointerup", "pointercancel"]) r.hoer(box, art, () => (zieht = false));
  return {
    zeige(ws, f, an = aktiv) {
      winkel = ws;
      farbe = f;
      aktiv = Math.min(an, ws.length - 1);
      male();
    },
  };
}
