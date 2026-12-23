// Gemeinsame Gestaltung der Fundstücke. --input fassung=hell (Druck) | dunkel (iPad), --input loesung=1 (Lehrkraft)
#let hell = sys.inputs.at("fassung", default: "dunkel") == "hell"
#let mit-loesung = sys.inputs.at("loesung", default: "0") == "1"
#let tinte = if hell { rgb("#1d1710") } else { rgb("#2e1a08") }
#let rot = if hell { rgb("#7a1a0a") } else { rgb("#8a1c0c") }
#let feder = if hell { rgb("#3a2f22") } else { rgb("#4a2208") }
#let linie = if hell { rgb("#8f8371") } else { rgb("#8a6a3c") }
#let feldgrund = if hell { white } else { rgb(255, 250, 232, 175) }
#let blau = rgb("#1746b0")
// IM Fell hat nur Mediävalziffern, die 1 sieht aus wie ein I: Ziffern kommen darum aus der Schreibmaschinenschrift
#let schrift = ((name: "Courier Prime", covers: regex("[0-9]")), "IM FELL English")
#let zahl(n, size: 15pt, fill: tinte) = text(font: "Courier Prime", weight: 700, size: size, fill: fill, top-edge: "cap-height", bottom-edge: "baseline", [#n])
#let hand(size: 15pt, fill: feder, body) = text(font: "Caveat", weight: 600, size: size, fill: fill, body)
#let lsg(body, size: 15pt) = if mit-loesung { text(font: "Caveat", weight: 700, size: size, fill: blau, top-edge: "cap-height", bottom-edge: "baseline", body) }
#let feld(w: 11mm, h: 11mm, wert: none, stark: false) = box(width: w, height: h, fill: feldgrund, stroke: (if stark { 1.4pt } else { 0.8pt }) + tinte, radius: 0.6mm, align(center + horizon, lsg(wert, size: if stark { 22pt } else { 16pt })))
#let luecke(w, wert) = box(width: w, height: 5mm, outset: (bottom: 1.2mm), stroke: (bottom: 0.9pt + tinte), align(center + horizon, if mit-loesung { lsg(wert) } else { hide(zahl(0)) }))
#let linien(n, abstand: 10mm, inhalt: none) = block(width: 100%, height: n * abstand, above: 1mm, below: 0mm, { for i in range(1, n + 1) { place(top, dy: i * abstand, line(length: 100%, stroke: 0.7pt + linie)) }; if inhalt != none { place(top, dy: 3.2mm, block(width: 100%, par(leading: 10mm - 0.66em, lsg(inhalt, size: 14pt)))) } })
#let zufall(i) = { let x = calc.sin(i * 127.1 * 1rad) * 43758.5453; x - calc.floor(x) }
// gerissener Rand für die helle Fassung: nur eine dünne Linie, kaum Tinte
#let rand(b, h) = { let a = 7mm; let n = 26; let m = 38; let p = (); let k(i) = zufall(i) * 1.5mm
  for i in range(n) { p.push((a + (b - 2 * a) * i / n, a + k(i))) }; for i in range(m) { p.push((b - a - k(i + 50), a + (h - 2 * a) * i / m)) }
  for i in range(n) { p.push((b - a - (b - 2 * a) * i / n, h - a - k(i + 120))) }; for i in range(m) { p.push((a + k(i + 180), h - a - (h - 2 * a) * i / m)) }
  polygon(stroke: 0.8pt + rgb("#a08a62"), fill: none, ..p) }
// Wachssiegel mit dem Zeichen des Kapitels (Zeichnung, kein Schriftzeichen)
#let tribar(u, f) = { let e = calc.sqrt(3) / 2; let P = ((-2, -1), (-1, -2), (6, -2), (0, 4), (0, 3), (4, -1)); box(width: 6 * u, height: 5.4 * u, for i in range(3) { place(top + left, polygon(fill: f.at(i), stroke: 0.4pt + rgb("#4d0408"), ..P.map(((a, b)) => ((a + b / 2 + 1) * u + 0.6 * u, (3.6 - b) * e * u + 0.2 * u)))); P = P.map(((a, b)) => (3 - a - b, a)) }) }
#let eule(h, f, g) = { let s = h / 1.65; let p(x, y) = (x * s + 1.25 * s, y * s + 0.65 * s); box(width: 2.5 * s, height: h, { place(polygon(fill: f, p(-0.55, -0.35), p(-1.25, -0.65), p(-0.5, 0.5))); place(polygon(fill: f, p(0.55, -0.35), p(1.25, -0.65), p(0.5, 0.5))); place(dx: 0.7 * s, dy: 0.05 * s, ellipse(width: 1.1 * s, height: 1.5 * s, fill: f)); for x in (-0.22, 0.22) { place(dx: (1.25 + x - 0.16) * s, dy: 0.34 * s, circle(radius: 0.16 * s, fill: g)) }; place(polygon(fill: g, p(-0.08, 0.05), p(0.08, 0.05), p(0, 0.25))) }) }
#let mond(h, f, g) = box(width: h, height: h, { place(circle(radius: h / 2, fill: f)); place(dx: h * 0.315, dy: h * 0.134, circle(radius: h * 0.313, fill: g)) })
// Wappenschild wie im Spiel (content.js, drawShield)
#let wappen(art, b) = { let (hell1, tief, schein) = (eule: ("#d58a12", "#5a3203", "#ffe2a0"), tribar: ("#7b3fd6", "#2a0f57", "#dec4ff"), mond: ("#5f86bd", "#1c2f4d", "#e2f0ff")).at(art).map(rgb); let H = b * 1.13; let f = if hell { tinte } else { schein }; let g = if hell { white } else { tief }
  box(width: b, height: H, { place(curve(fill: if hell { white } else { gradient.linear(hell1, tief, angle: 50deg) }, stroke: (if hell { 1pt + tinte } else { 1.4pt + rgb("#e8b64a") }), curve.move((b * 0.08, H * 0.05)), curve.line((b * 0.92, H * 0.05)), curve.line((b * 0.92, H * 0.45)), curve.quad((b * 0.9, H * 0.8), (b * 0.5, H * 0.97)), curve.quad((b * 0.1, H * 0.8), (b * 0.08, H * 0.45)), curve.close()))
    place(top + center, dy: H * 0.2, if art == "eule" { eule(b * 0.5, f, g) } else if art == "mond" { mond(b * 0.5, f, if hell { white } else { hell1 }) } else { tribar(b * 0.087, if hell { (white, white, white) } else { ("#f4e8ff", "#c4a3f0", "#9268cf").map(rgb) }) }) }) }
#let siegelfarbe = if hell { tinte } else { rgb("#f0b9a8") }
#let siegelgrund = if hell { white } else { rgb("#9c1f16") }
#let siegel(r, zeichen) = box(width: 2 * r, height: 2 * r, {
  let ring(k, amp, s) = range(40).map(i => { let w = i * 9deg; let q = r * k * (1 + amp * (zufall(i + s) - 0.5)); (r + q * calc.cos(w), r + q * calc.sin(w)) })
  if hell { place(polygon(stroke: 1pt + rot, ..ring(0.98, 0.09, 3))); place(dx: r * 0.26, dy: r * 0.26, circle(radius: r * 0.74, stroke: 0.7pt + rot)) }
  else { place(dx: 0.5mm, dy: 0.7mm, polygon(fill: rgb(60, 20, 5, 90), ..ring(0.98, 0.09, 3))); place(polygon(fill: gradient.radial(rgb("#c23a2a"), rgb("#8c1610"), center: (35%, 30%), radius: 80%), ..ring(0.98, 0.09, 3))); place(dx: r * 0.26, dy: r * 0.26, circle(radius: r * 0.74, fill: gradient.radial(rgb("#8c1610"), rgb("#b02a1e"), center: (35%, 30%), radius: 90%), stroke: 0.6pt + rgb("#6d0e0a"))) }
  place(center + horizon, dy: 0.9mm, zeichen) })
// Marke (Nummer im Kreis oder Buchstabe im Kasten) in der Textzeile, auf halber Versalhöhe; der Text läuft daneben eingerückt weiter
#let marke(form, r, zeichen, abstand: 3.5mm, body) = par(hanging-indent: 2 * r + abstand, { context { let kh = measure(text(top-edge: "cap-height", bottom-edge: "baseline", "H")).height; box(width: 2 * r, place(top + left, dy: -(r + kh / 2), box(width: 2 * r, height: 2 * r, radius: if form == "kreis" { r } else { 1mm }, fill: if form == "kreis" { none } else { rot }, stroke: if form == "kreis" { 1.1pt + rot }, align(center + horizon, zeichen)))) }; h(abstand); body })
#let kopf(t) = text(size: 11.5pt, style: "italic", fill: feder, par(leading: 0.62em, t))
#let brief(body) = hand(size: 16pt, body)
#let teil(n, t) = block(above: 4.6mm, below: 2mm, { text(font: "Cinzel", weight: 600, size: 13pt, fill: rot, n + ".") + h(2mm) + text(size: 14pt, fill: rot, t) })
// Urheber und Lizenz gehören auf jedes Blatt, weil es auch ohne das Spiel weitergegeben wird
#let quelle = [Nach „The Mystery of Crypto-Castle“ von Tobias Fuchs und Dr. Wolfgang Pfeffer, bearbeitet von Merici contributors. #link("https://creativecommons.org/licenses/by-nc-sa/4.0/deed.de")[CC BY-NC-SA 4.0]]
#let fundstueck(titel: "", nr: "", ort: "", zeichen: none, loesungstitel: "", body) = {
  set document(title: titel, author: ("Tobias Fuchs", "Dr. Wolfgang Pfeffer", "Merici contributors"), description: "Lizenz: CC BY-NC-SA 4.0, https://creativecommons.org/licenses/by-nc-sa/4.0/"); set page(paper: "a4", margin: (x: 19mm, top: 15mm, bottom: 13mm), background: if hell { rand(210mm, 297mm) } else { image("bild/pergament.jpg", width: 100%, height: 100%) },
    foreground: place(bottom + center, dy: -9.4mm, text(font: "IM FELL English", size: 7.5pt, fill: feder, quelle)))
  set text(font: schrift, size: 13pt, fill: tinte, lang: "de", hyphenate: false); set par(leading: 0.52em, spacing: 0.7em)
  place(top + right, dx: 4mm, dy: -3mm, siegel(11mm, zeichen))
  align(center, { text(font: "UnifrakturMaguntia", size: 31pt, fill: tinte, titel); v(-5.2mm); text(style: "italic", size: 12.5pt, fill: feder)[Fundstück #nr #h(1.5mm)·#h(1.5mm) #ort] ; if mit-loesung { text(font: "Caveat", weight: 700, fill: blau, size: 14pt)[ #h(2mm) Lösung] } })
  v(-1.5mm); align(center, curve(stroke: 0.9pt + linie, curve.move((0mm, 0.6mm)), curve.cubic((30mm, -0.6mm), (70mm, 1.6mm), (110mm, 0.2mm)))); v(-1mm)
  body }
// Kasten am Ende: Das kommt zurück ins Spiel. Der Satz steht wortgleich am Pult (geprüft von pruefe.mjs)
#let zurueck(text1, felder) = block(width: 100%, above: 0mm, inset: (x: 4mm, y: 3.2mm), stroke: 1.2pt + rot, radius: 1mm, fill: if hell { none } else { rgb(255, 246, 220, 120) }, grid(columns: (1fr, auto), column-gutter: 5mm, align: horizon, { text(font: "Cinzel", weight: 600, size: 11.5pt, fill: rot)[Zurück in die Burg]; linebreak(); text1 }, felder))
