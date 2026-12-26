// Konfetti als eigenes kleines Canvas.
//
// Wer keine Bewegung sehen möchte
// (`prefers-reduced-motion`), bekommt gar nichts — dann trägt der Text allein.

import { pausiert } from "../../spielwerk/pause.js";

const FARBEN = ["#db9800", "#f7da00", "#f0da6c", "#8ecf4d", "#6cc7f0"];

export function konfettiRegen(behaelter, dauer = 2600) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const canvas = document.createElement("canvas");
  canvas.className = "konfetti";
  behaelter.appendChild(canvas);

  const breite = (canvas.width = behaelter.clientWidth);
  const hoehe = (canvas.height = behaelter.clientHeight);
  const stift = canvas.getContext("2d");

  const schnipsel = Array.from({ length: 90 }, () => ({
    x: Math.random() * breite,
    y: -Math.random() * hoehe * 0.5,
    b: 5 + Math.random() * 7,
    h: 8 + Math.random() * 10,
    vy: 90 + Math.random() * 160,
    vx: -40 + Math.random() * 80,
    dreh: Math.random() * Math.PI,
    vdreh: -4 + Math.random() * 8,
    farbe: FARBEN[Math.floor(Math.random() * FARBEN.length)],
  }));

  let start = null;
  let letzte = null;

  function bild(jetzt) {
    if (pausiert()) {
      if (letzte !== null) start += jetzt - letzte;
      letzte = jetzt;
      return void requestAnimationFrame(bild);
    }
    if (start === null) start = jetzt;
    const verstrichen = jetzt - start;
    const delta = letzte === null ? 0 : (jetzt - letzte) / 1000;
    letzte = jetzt;

    stift.clearRect(0, 0, breite, hoehe);
    for (const s of schnipsel) {
      s.x += s.vx * delta;
      s.y += s.vy * delta;
      s.vy += 260 * delta;
      s.dreh += s.vdreh * delta;
      stift.save();
      stift.translate(s.x, s.y);
      stift.rotate(s.dreh);
      stift.globalAlpha = Math.max(0, 1 - verstrichen / dauer);
      stift.fillStyle = s.farbe;
      stift.fillRect(-s.b / 2, -s.h / 2, s.b, s.h);
      stift.restore();
    }

    if (verstrichen < dauer) {
      requestAnimationFrame(bild);
    } else {
      canvas.remove();
    }
  }

  requestAnimationFrame(bild);
}
