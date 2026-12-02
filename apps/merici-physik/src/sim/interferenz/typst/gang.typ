// Gangunterschied am Doppelspalt: zwei Spalte, parallele Strahlen unter dem Winkel α, Umwegstück Δs = g · sin(α) und die beiden Wellen mit Summe.
// Werte kommen aus gang.stufen.ts (sys.inputs): alpha in Grad, dsl = Δs/λ, modus = "verstaerkt" | "aus" | "teil", dsltext = dsl als Text mit Komma.
#import "/packages/kern/typst/bild.typ": *
#show: bild

#let al = float(sys.inputs.at("alpha", default: "20"))
#let dsl = float(sys.inputs.at("dsl", default: "1"))
#let dsltext = sys.inputs.at("dsltext", default: "1,00")
#let modus = sys.inputs.at("modus", default: "verstaerkt")
#let sa = calc.sin(al * 1deg)
#let ca = calc.cos(al * 1deg)

#cetz.canvas(length: 1cm, {
  import cetz.draw: *
  rahmen((-2.9, -4.7), (9.9, 4.5))

  let g = 1.5                     // gezeichneter Spaltabstand
  let u = (ca, sa)                // Richtung der Strahlen
  let S1 = (0, g / 2)
  let S2 = (0, -g / 2)
  let punkt(p, r, s) = (p.at(0) + s * r.at(0), p.at(1) + s * r.at(1))
  let Lr = 3.0
  let hilfe = (paint: muted, thickness: duenn, dash: "dotted")

  // Blende mit zwei Spalten (Lücken von 0,2 cm)
  let w = (paint: ink, thickness: 2.4pt, cap: "butt")
  line((0, 3.4), (0, g / 2 + 0.14), stroke: w)
  line((0, g / 2 - 0.14), (0, -g / 2 + 0.14), stroke: w)
  line((0, -g / 2 - 0.14), (0, -3.4), stroke: w)
  content((-0.3, g / 2), hinweis[Spalt 1], anchor: "east")
  content((-0.3, -g / 2), hinweis[Spalt 2], anchor: "east")
  masspfeil((-1.95, g / 2), (-1.95, -g / 2), beschriftung($g$), seite: "west")

  // waagerechte Hilfslinie durch Spalt 2 und die beiden Strahlen
  line((1.15, -g / 2), (3.0, -g / 2), stroke: (paint: muted, thickness: duenn, dash: "dashed"))
  line(S1, punkt(S1, u, Lr), stroke: strahl-breite + gebeugt, mark: spitze)
  line(S2, punkt(S2, u, Lr), stroke: strahl-breite + gebeugt, mark: spitze)

  if al > 0 {
    // Lot von Spalt 1 auf den unteren Strahl, Umwegstück Δs hervorgehoben
    let F = punkt(S2, u, g * sa)
    line(S1, F, stroke: hilfe)
    line(S2, F, stroke: kraeftig + mass)
    // rechter Winkel bei F
    if al >= 10 {
      let a = 0.16
      let e = ((S1.at(0) - F.at(0)) / (g * ca), (S1.at(1) - F.at(1)) / (g * ca))
      let rv = (-u.at(0), -u.at(1))
      line(punkt(F, e, a), punkt(punkt(F, e, a), rv, a), punkt(F, rv, a), stroke: duenn + ink)
    }
    // Winkel α am unteren Spalt zwischen waagerechter Linie und Strahl
    arc(S2, start: 0deg, stop: al * 1deg, radius: 1.3, anchor: "origin", stroke: duenn + ink)
    if al >= 14 {
      content(punkt(S2, (calc.cos(al * 0.5deg), calc.sin(al * 0.5deg)), 1.62), beschriftung($alpha$))
    } else {
      // kleiner Winkel: Beschriftung unter der waagerechten Linie, Führungslinie an den Bogen
      let M = punkt(S2, (calc.cos(al * 0.5deg), calc.sin(al * 0.5deg)), 1.3)
      line((M.at(0) - 0.05, M.at(1) - 0.05), (1.55, -g / 2 - 0.55), stroke: duenn + ink)
      content((1.6, -g / 2 - 0.7), beschriftung($alpha$))
    }
    // gleicher Winkel α am oberen Spalt (im Dreieck aus g, Δs und Lot)
    if al >= 14 {
      arc(S1, start: -90deg, stop: (-90 + al) * 1deg, radius: 0.55, anchor: "origin", stroke: duenn + ink)
      content(punkt(S1, (calc.cos((-90 + al * 0.5) * 1deg), calc.sin((-90 + al * 0.5) * 1deg)), 0.88), beschriftung($alpha$))
    }
    // Beschriftung des Umwegstücks unter dem Strahl, wenn genug Platz ist
    let m = punkt(S2, u, g * sa / 2)
    if al >= 14 {
      content((m.at(0) + 0.28 * sa, m.at(1) - 0.28 * ca), beschriftung(text(fill: mass, $Delta s$)), anchor: "west")
    } else {
      // kleiner Winkel: Beschriftung unter der Blende, Führungslinie zum Umwegstück
      line((m.at(0), m.at(1) - 0.04), (0.55, -g / 2 - 0.5), stroke: duenn + mass)
      content((0.6, -g / 2 - 0.62), beschriftung(text(fill: mass, $Delta s$)), anchor: "west")
    }
  }

  // Formel und Hinweis unter dem Aufbau
  content((-2.7, -3.85), beschriftung(text(fill: mass, $Delta s = g dot sin(alpha)$)), anchor: "west")
  content((-2.7, -4.4), hinweis[Schirm sehr weit entfernt, stark vergrößert: hier ist $g = 3 thin lambda$], anchor: "west")

  // ---- Wellen rechts: beide laufen nach rechts, Welle 2 hinkt um Δs nach ----
  let X0 = 5.7
  let W = 3.6
  let lw = 0.7
  let A = 0.36
  let xp = X0 + 0.35
  let s = dsl * lw
  let y1 = 3.0
  let y2 = 0.8
  let y3 = -2.2
  let N = 140
  let welle(yc, f) = range(N + 1).map(i => { let x = X0 + i * W / N; (x, yc + f(x)) })
  let w1(x) = A * calc.cos(2 * calc.pi * (x - xp) / lw)
  let w2(x) = w1(x + s)

  for yc in (y1, y2, y3) {
    line((X0, yc), (X0 + W, yc), stroke: (paint: muted, thickness: duenn))
  }
  line((X0, y3 + 2 * A), (X0 + W, y3 + 2 * A), stroke: hilfe)
  line((X0, y3 - 2 * A), (X0 + W, y3 - 2 * A), stroke: hilfe)

  line(..welle(y1, w1), stroke: kraeftig + gebeugt)
  line(..welle(y2, w2), stroke: kraeftig + gebeugt)
  let sumfarbe = if modus == "verstaerkt" { gebeugt } else if modus == "aus" { muted } else { ink }
  line(..welle(y3, x => w1(x) + w2(x)), stroke: kraeftig + sumfarbe)

  content((3.75, y1), beschriftung[Welle von \ Spalt 1], anchor: "west")
  content((3.75, y2), beschriftung[Welle von \ Spalt 2], anchor: "west")
  content((3.75, y3), beschriftung[zusammen], anchor: "west")
  if modus == "verstaerkt" {
    content((X0 + W, y3 + 2 * A + 0.28), beschriftung(text(fill: gebeugt)[*verstärkt*]), anchor: "east")
  } else if modus == "aus" {
    content((X0 + W, y3 + 2 * A + 0.28), beschriftung(text(fill: muted)[fast ausgelöscht]), anchor: "east")
  }

  // Laufrichtung
  line((X0 + W - 1.0, 4.1), (X0 + W, 4.1), stroke: duenn + muted, mark: spitze)
  content((X0 + W - 1.1, 4.1), hinweis[Laufrichtung], anchor: "east")

  // Wellenlänge λ an der oberen Welle
  let xl = xp + 3 * lw
  let yt = y1 + A + 0.45
  line((xl, y1 + A), (xl, yt + 0.05), stroke: hilfe)
  line((xl + lw, y1 + A), (xl + lw, yt + 0.05), stroke: hilfe)
  line((xl, yt), (xl + lw, yt), stroke: duenn + mass, mark: beidseitig)
  content((xl + lw + 0.1, yt), beschriftung(text(fill: mass, $lambda$)), anchor: "west")

  // Verschiebung Δs zwischen einander entsprechenden Bergen
  let xr = xp + 2 * lw
  let xb = xr - s
  let ya = (y1 + y2) / 2 - 0.1
  line((xr, y1 - A), (xr, ya - 0.1), stroke: hilfe)
  line((xb, y2 + A), (xb, ya + 0.1), stroke: hilfe)
  if dsl >= 0.75 {
    line((xr, ya), (xb, ya), stroke: duenn + mass, mark: beidseitig)
  } else if dsl > 0.02 {
    line((xr + 0.4, ya), (xr, ya), stroke: duenn + mass, mark: (end: "stealth", fill: auto, scale: 0.7))
    line((xb - 0.4, ya), (xb, ya), stroke: duenn + mass, mark: (end: "stealth", fill: auto, scale: 0.7))
  }
  content((xr + (if dsl >= 0.75 { 0.15 } else { 0.62 }), ya), beschriftung(text(fill: mass)[$Delta s = #dsltext thin lambda$]), anchor: "west")
})
