// Klassenblatt für den Elternabend: immer genau eine Seite A4 hoch. Texte und Stufen kommen fertig aus server/kennzahlen/druck-daten.ts (elternabendDruck).
#import "uebersicht-basis.typ": *
#let d = json(sys.inputs.at("daten"))

#set document(title: d.titel)
#show: grundsatz
#set page(paper: "a4", margin: rand, footer-descent: 4mm, footer: fusszeile((d.fuss,)))

#let links = 62mm
#let fach(f, hoch, kompakt) = if "ohne" in f {
  // Fach ohne Auskunft: an seiner Stelle, ohne Diagramm
  block(breakable: false, width: 100%, grid(columns: (links, 1fr), column-gutter: 6mm, text(1.25em, weight: "bold", fill: green-dk, f.name), align(horizon, text(fill: muted, f.ohne))))
} else { block(breakable: false, width: 100%, {
  grid(
    columns: (links, 1fr), column-gutter: 6mm,
    {
      block(below: 0.6em, text(1.25em, weight: "bold", fill: green-dk, f.name))
      f.satz
    },
    {
      klein(f.diagramm)
      v(if kompakt { 0em } else { 0.3em })
      wochen(f.reihe, breite - links - 6mm, hoch, stufen: d.stufen)
    },
  )
  v(if kompakt { -0.5em } else { -0.2em })
  if f.kapitel.len() > 0 { par[#text(weight: "semibold")[#f.kapitelTitel:] #f.kapitel.join([~· ])] } else { klein(f.ohneKapitel) }
}) }

#let inhalt(groesse, luft, hoch) = {
  set text(groesse)
  set block(spacing: 0.75em)
  let trenner = { v(luft, weak: true); line(length: 100%, stroke: 0.5pt + ring); v(luft, weak: true) }
  if d.hinweise.len() > 0 { kasten(d.hinweise); v(luft, weak: true) }
  d.faecher.map(f => fach(f, hoch, groesse < 10pt)).join(trenner)
  v(luft, weak: true)
  klein(d.balken)
  legende(d.legende)
  if d.unterstuetzen != "" { v(luft, weak: true); block(width: 100%, fill: green-soft, inset: (x: 4mm, y: 3mm), breakable: false, {
    // Zeilen bis zum Rand füllen: Der ausgeglichene Umbruch ließe kurze Texte schmaler aussehen als lange
    set par(linebreaks: "simple")
    block(below: 0.6em, text(1.1em, weight: "bold", fill: green-dk, d.unterstuetzenTitel))
    zeilen(d.unterstuetzen)
  }) }
}

#let oben = kopf(d.titel, grosser-name(d.ueberschrift), angaben(d.kopf))
#oben
#v(6mm, weak: true)
// Immer eine Seite: Die erste Stufe, die passt, sonst die engste verkleinert
#context {
  let frei = 297mm - rand.top - rand.bottom - measure(block(width: breite, oben)).height - 6mm - 1mm
  let stufen = ((11.5pt, 6mm, 24mm), (11pt, 5mm, 20mm), (10.5pt, 4mm, 17mm), (10pt, 3.4mm, 14.5mm), (9.5pt, 2.8mm, 13mm), (9pt, 2.4mm, 12mm))
  let hoehe(s) = measure(block(width: breite, inhalt(..s))).height
  let s = stufen.find(s => hoehe(s) <= frei)
  if s != none { inhalt(..s) } else {
    let eng = stufen.last()
    let f = frei / hoehe(eng) * 100%
    align(center, scale(f, origin: top + center, reflow: true, block(width: breite, inhalt(..eng))))
  }
}
