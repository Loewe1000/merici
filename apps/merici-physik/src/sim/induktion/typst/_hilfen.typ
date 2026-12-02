// Zeichenhilfen für die Abbildungen des Induktionskurses (Dateien mit _ übersetzt das Skript nicht).
#import "/packages/kern/typst/bild.typ": *

// Feldsymbol: Kreis mit Kreuz (Feld zeigt in die Zeichenebene hinein) oder mit Punkt (Feld zeigt aus der Zeichenebene heraus)
#let feldsymbol(p, hinein, farbe, r: 0.11, dicke: 0.6pt) = {
  import cetz.draw: *
  circle(p, radius: r, stroke: dicke + farbe)
  if hinein {
    let d = r * 0.5
    line((p.at(0) - d, p.at(1) - d), (p.at(0) + d, p.at(1) + d), stroke: dicke + farbe)
    line((p.at(0) - d, p.at(1) + d), (p.at(0) + d, p.at(1) - d), stroke: dicke + farbe)
  } else {
    circle(p, radius: r * 0.3, fill: farbe, stroke: none)
  }
}

// Feldsymbol als Schriftzeichen (⊗ oder ⊙): sehr viel kleiner im SVG als gezeichnete Pfade, gut für Raster aus vielen Symbolen
#let fsym(p, hinein, farbe, groesse: 12pt) = {
  import cetz.draw: *
  content(p, text(font: "Fira Math", size: groesse, fill: farbe, if hinein { "⊗" } else { "⊙" }), padding: 0pt)
}
