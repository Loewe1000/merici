// Gemeinsamer Stil für Abbildungen in den Apps (Erklär-Level): Schrift, Farben, Strichstärken, kleine Zeichenhilfen.
// Farben sind Platzhalter: scripts/typst-bilder.ts ersetzt sie im SVG durch CSS-Variablen (hell und dunkel).
#import "@preview/cetz:0.5.2"

// Platzhalterfarben (genau diese Werte ersetzt das Skript, siehe FARBEN dort)
#let ink = rgb("#010203")        // Text und Hauptlinien  → var(--ink)
#let muted = rgb("#040506")      // Nebenlinien, Hilfslinien, leise Beschriftung → var(--muted)
#let linie = rgb("#070809")      // Rahmen, Glas, Kanten  → var(--line-strong)
#let flaeche = rgb("#0a0b0c")    // helle Füllfläche (Kolben, Kasten) → var(--surface-2)
#let papier = rgb("#0d0e0f")     // Hintergrund der Karte (zum Aussparen) → var(--surface)
#let strahl = rgb("#101112")     // einfallender Strahl, Welle → var(--draw-1)
#let gebeugt = rgb("#131415")    // gebeugter, reflektierter Strahl → var(--good)
#let mass = rgb("#161718")       // Maße, Gangunterschied, Hervorhebung → var(--hint)
#let akzent = rgb("#191a1b")     // zweite Hervorhebung → var(--accent)
#let heiss = rgb("#1c1d1e")      // Glühdraht, Wärme → var(--accent)
#let material = rgb("#1f2021")   // Folie, Atome, Elektroden → var(--accent-2)

// Schriftgrößen: Beschriftung 10 pt, Hinweis 9 pt
#let beschriftung(body) = text(size: 10pt, body)
#let hinweis(body) = text(size: 9pt, fill: muted, body)

// Strichstärken
#let duenn = 0.6pt
#let normal = 1pt
#let kraeftig = 1.6pt
#let strahl-breite = 2.2pt

#let bild(body) = {
  set page(width: auto, height: auto, margin: 2pt, fill: none)
  set text(font: "Fira Sans", size: 10.5pt, fill: ink, lang: "de")
  show math.equation: set text(font: "Fira Math")
  body
}

// Pfeilspitze im einheitlichen Stil
#let spitze = (end: "stealth", fill: auto, scale: 0.9)
#let beidseitig = (start: "stealth", end: "stealth", fill: auto, scale: 0.7)

// Maßpfeil zwischen a und b mit Beschriftung in der Mitte (Abstand: Versatz der Beschriftung senkrecht zur Linie)
#let masspfeil(a, b, beschriftung, farbe: ink, seite: "east", abstand: 0.15) = {
  import cetz.draw: *
  line(a, b, stroke: duenn + farbe, mark: beidseitig)
  content((a, 50%, b), pad(left: if seite == "east" { abstand * 1cm } else { 0pt }, right: if seite == "west" { abstand * 1cm } else { 0pt }, top: if seite == "south" { abstand * 1cm } else { 0pt }, bottom: if seite == "north" { abstand * 1cm } else { 0pt }, text(fill: farbe, beschriftung)), anchor: if seite == "east" { "west" } else if seite == "west" { "east" } else if seite == "south" { "north" } else { "south" })
}

// Unsichtbarer Rahmen: legt die Bildgröße fest, damit alle Stufen einer Abbildung gleich groß sind und nicht springen
#let rahmen(a, b) = {
  import cetz.draw: *
  rect(a, b, stroke: none, fill: none)
}
