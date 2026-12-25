// Farben und gezeichnete Oberflächen: Pappe, Markierung, Abfall, Griff, Buchstaben auf den Flächen.
import { leinwand, matt } from "../../spielwerk/welt.js";
import { wuerfel } from "../../spielwerk/zufall.js";

/** Gegenüberliegende Flächen: A, B, C. Dieselben Farben stehen in spiel.css */
export const PAAR = [
  { farbe: "#d9633f", text: "#fff", name: "A" },
  { farbe: "#e9b63c", text: "#3a2e12", name: "B" },
  { farbe: "#2f8c94", text: "#fff", name: "C" },
];
/** Fehler: rot, bei zwei Paaren Rot mit 1 und Violett mit 2. Auch in spiel.css */
const FEHLER = [["#d3372f", ""], ["#d3372f", "1"], ["#7a4392", "2"]];
const G = 256;
function griff(g, y = G / 2) {
  const kapsel = (b, h, f) => {
    g.fillStyle = f;
    g.beginPath();
    g.roundRect(G / 2 - b / 2, y - h / 2, b, h, h / 2);
    g.fill();
  };
  kapsel(172, 92, "#fdf6e4");
  kapsel(156, 76, "#23505c");
  kapsel(116, 38, "#0f262d");
}
function pappe(g, { grund = "#cc9a5e", faser = "#a97842", rand = "#9c6d38", mitGriff = false, streifen = null }) {
  const w = wuerfel(3);
  g.fillStyle = grund;
  g.fillRect(0, 0, G, G);
  for (let i = 0; i < 260; i++) {
    g.globalAlpha = 0.05 + w.zahl() * 0.12;
    g.fillStyle = w.zahl() < 0.5 ? faser : "#fff1d4";
    g.fillRect(w.zahl() * G, w.zahl() * G, 8 + w.zahl() * 46, 1.5);
  }
  g.globalAlpha = 1;
  if (streifen) {
    g.strokeStyle = streifen;
    g.lineWidth = 9;
    for (let i = -G; i < G; i += 42) {
      g.beginPath();
      g.moveTo(i, G);
      g.lineTo(i + G, 0);
      g.stroke();
    }
  }
  if (rand) {
    g.strokeStyle = rand;
    g.lineWidth = 5;
    g.strokeRect(0, 0, G, G);
  }
  if (mitGriff) griff(g);
}
function feld(g, grund, schrift, zeichen, y = G / 2 + 8) {
  g.fillStyle = grund;
  g.fillRect(0, 0, G, G);
  g.fillStyle = schrift;
  g.font = '700 150px "Jost"';
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(zeichen, G / 2, y);
}
export function baueStoffe() {
  const oben = (o) => matt(0xffffff, 0.92, { map: leinwand(G, G, (g) => pappe(g, o)) }),
    zwei = (o) => [oben(o), oben({ ...o, mitGriff: true })],
    seite = matt(0xb98a50, 0.95);
  const s = {
    /** je [ohne, mit Griff] */
    pappe: zwei({}),
    marke: zwei({ grund: "#cfe7ee", faser: "#9fc6d2", rand: null }),
    abfall: zwei({ grund: "#a48d72", faser: "#86715a", rand: "#8a745b", streifen: "#8e785e" }),
    blatt: zwei({ rand: null }),
    papier: zwei({ grund: "#eaf3f1", faser: "#bcd5d6", rand: "#9fbcc0" }),
    seite,
    markeSeite: matt(0x9cc4cf, 0.9),
    papierSeite: matt(0xcfe0df, 0.9),
    fehler: FEHLER.map(([farbe, ziffer]) => leinwand(G, G, (g) => feld(g, farbe, "#fff", ziffer))),
    /** Kästchen eines Drucks, die nichts bedeuten */
    leer: leinwand(G, G, (g) => feld(g, "#e6d2ae", "#fff", "")),
    buchstabe: PAAR.map((p) => leinwand(G, G, (g) => feld(g, p.farbe, p.text, p.name))),
    /** auf dem Leuchttisch: Buchstabe groß, Griff darunter */
    druckGriff: PAAR.map((p) => leinwand(G, G, (g) => (feld(g, p.farbe, p.text, p.name, 88), griff(g, 198)))),
    buchstabeGriff: PAAR.map((p) => leinwand(G, G, (g) => {
      g.fillStyle = p.farbe;
      g.fillRect(0, 0, G, G);
      griff(g);
      g.fillStyle = p.text;
      g.font = '700 58px "Jost"';
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(p.name, G / 2, 42);
    })),
    altpapier: leinwand(512, 128, (g, b, h) => {
      g.fillStyle = "#2f6f78";
      g.fillRect(0, 0, b, h);
      g.fillStyle = "#fdf6e4";
      g.font = '700 84px "Jost"';
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText("Altpapier", b / 2, h / 2 + 6);
    }),
  };
  return s;
}
