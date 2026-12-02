// Dielektrikum zwischen geladenen Platten (Quelle getrennt): freie Ladung auf den Platten, Dipole im Stoff, gebundene Ladung an der Oberfläche,
// weniger Feldlinien im Stoff. Werte aus dielektrikum.stufen.ts (sys.inputs): name, eps (Text mit Komma), nnet = Linien im Stoff, nfrei = freie Ladungen je Platte, neigung = Streuung der Dipole in Grad.
#import "/packages/kern/typst/bild.typ": *
#import "_hilfen.typ": *
#show: bild

#let name = sys.inputs.at("name", default: "Glas")
#let epstext = sys.inputs.at("eps", default: "6")
#let nnet = int(sys.inputs.at("nnet", default: "2"))
#let nf = int(sys.inputs.at("nfrei", default: "12"))
#let neigung = float(sys.inputs.at("neigung", default: "9"))

#cetz.canvas(length: 1cm, {
  import cetz.draw: *
  rahmen((-3.4, -2.85), (11.9, 2.2))

  let yp = 1.8          // Innenseite der oberen Platte (untere: −yp)
  let ys = 1.1          // Oberfläche des Stoffes
  let l = 8.0
  let r = 0.085
  platten(2 * yp, l: l)
  let mitStoff = nnet < nf
  let x(i) = (i + 0.5) * l / nf
  let netz = range(nnet).map(k => calc.floor((k + 0.5) * nf / nnet))
  if mitStoff {
    rect((0, -ys), (l, ys), fill: flaeche, stroke: 1pt + linie)
    // Dipole: Plus-Ende zeigt in Feldrichtung (nach unten); Streuung der Neigung nimmt mit der Ausrichtung ab
    let wink = (-1, 0.6, 0.2, -0.8, 0.9, -0.4, 0.5, -0.9, 0.3, -0.6, 0.8, -0.2)
    let k = 0
    let minus = ()
    let plus = ()
    for j in range(6) {
      for yy in (0.42, -0.42) {
        let cx = (2 * j + 1) * l / nf
        let t = wink.at(k) * neigung * 1deg
        k += 1
        let dd = (calc.sin(t) * 0.24, -calc.cos(t) * 0.24)
        minus.push((cx - dd.at(0), yy - dd.at(1)))
        plus.push((cx + dd.at(0), yy + dd.at(1)))
      }
    }
    let fen = fenster(minus + plus, rand: 0.2)
    pfad(fen, minus.zip(plus).map(((m, p)) => strecke-teile(fen, m, p)), stroke: 0.8pt + muted)
    pfad(fen, minus.map(p => kreis-teile(fen, p, 0.06)), fill: strahl, stroke: none)
    pfad(fen, plus.map(p => kreis-teile(fen, p, 0.06)), fill: akzent, stroke: none)
  }

  let xs = range(nf).map(x)
  let oben = yp - r - 0.02
  ladungen(xs.map(xx => (xx, oben)), true, r: r)
  ladungen(xs.map(xx => (xx, -oben)), false, r: r)
  let a0 = yp - 2 * r - 0.04
  if mitStoff {
    let gebundene = range(nf).filter(i => not netz.contains(i))
    // gebundene Ladung an der Stoffoberfläche: negativ oben (Seite der Plus-Platte), positiv unten
    ladungen(gebundene.map(i => (x(i), ys - r - 0.02)), false, r: r)
    ladungen(gebundene.map(i => (x(i), -ys + r + 0.02)), true, r: r)
    // Linien: In den Lücken laufen alle, im Stoff nur die ohne gebundene Ladung (Pfeilspitze in der Mitte)
    let lue = ys + 0.03
    linienpfeile(
      gebundene.map(i => ((x(i), a0), (x(i), lue))) + gebundene.map(i => ((x(i), -lue), (x(i), -a0))) + netz.map(i => ((x(i), a0), (x(i), -a0), 0.5)),
    )
  } else {
    linienpfeile(xs.map(xx => ((xx, a0), (xx, -a0), 0.5)))
  }

  // Beschriftung links: Stoff und Dielektrizitätszahl
  content((-0.3, 0.3), beschriftung[#name], anchor: "east")
  content((-0.3, -0.3), beschriftung[$epsilon_r = #epstext$], anchor: "east")

  // Beschriftung rechts: freie und gebundene Ladung
  content((l + 0.3, yp - 0.1), beschriftung(text(fill: akzent)[freie Ladung $+Q$]), anchor: "west")
  content((l + 0.3, -yp + 0.1), beschriftung(text(fill: strahl)[freie Ladung $-Q$]), anchor: "west")
  if mitStoff {
    content((l + 0.3, ys - 0.1), beschriftung(text(fill: strahl)[gebundene Ladung]), anchor: "west")
    content((l + 0.3, -ys + 0.1), beschriftung(text(fill: akzent)[gebundene Ladung]), anchor: "west")
    content((l + 0.3, 0), beschriftung(text(fill: muted)[Moleküle als Dipole]), anchor: "west")
  }
  if mitStoff {
    content((-3.3, -2.55), hinweis[schematisch: Zahl der Linien gerundet, Luftspalt vergrößert], anchor: "west")
  } else {
    content((-3.3, -2.55), hinweis[schematisch: je freie Ladung eine Feldlinie], anchor: "west")
  }
})
