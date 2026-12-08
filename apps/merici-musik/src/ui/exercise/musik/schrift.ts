// Notenfont Bravura (SIL Open Font License, npm-Paket @vexflow-fonts/bravura), lokal ausgeliefert, kein CDN.
// Einmal beim ersten Import angemeldet; Notensystem, Rhythmus und Klaviatur zeichnen ihre Zeichen damit.
import bravuraUrl from "@vexflow-fonts/bravura/bravura.woff2?url";

if (typeof document !== "undefined" && !document.getElementById("mu-bravura")) {
  const stil = document.createElement("style");
  stil.id = "mu-bravura";
  stil.textContent = `@font-face { font-family: "Bravura"; src: url(${bravuraUrl}) format("woff2"); font-display: block; }`;
  document.head.appendChild(stil);
}
