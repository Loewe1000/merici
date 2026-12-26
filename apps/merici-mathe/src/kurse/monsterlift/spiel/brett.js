// Die Schiefertafel im Bedienfeld: Zeilen antippen oder aufeinanderziehen, umstellen, vervielfachen. Unten steht die nächste Fahrt mit „= ?“.
import { formel, op } from "../../spielwerk/satz.js";
import { gleiche, herkunft, ROEMISCH, schreibe, term, umstellbar, verbinde, vielfach } from "./tafel.js";

const NUGGET = '<svg class="nugget" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 14l3-7 6-3 6 4 1.500 7-5 5H8z"/></svg>';
/**
 * melde(html): Satz über dem Bedienfeld. frag(zeile): Das Kind soll die rechte Seite dieser Zeile ausrechnen.
 * neueZeile(): Das Kind hat selbst eine Zeile dazugeschrieben
 */
export function baueBrett(r, { melde, frag, neueZeile }) {
  const { $ } = r,
    feld = document.createElement("div");
  feld.id = "tafel";
  feld.innerHTML = '<div id="zeilen"></div><div id="kreide"></div>';
  $("feld").append(feld);
  const liste = $("zeilen"),
    kreide = $("kreide");
  let zeilen = [],
    nr = 0,
    werkzeug = [],
    rechne = false, // rechte Seite einer Differenz selbst ausrechnen
    wahl = null, // angetippte Zeile (nr)
    offen = [1, 1],
    frisch = -1,
    zug = null,
    frei = true;
  const hole = (n) => zeilen.find((z) => z.nr === n);

  function zeichne() {
    liste.innerHTML = "";
    for (const z of zeilen) {
      const b = document.createElement("button"),
        kann = werkzeug.length && !z.eine;
      b.type = "button";
      b.dataset.nr = z.nr;
      b.className = "zeile" + (wahl === z.nr ? " an" : "") + (frisch === z.nr ? " neu" : "")
        + (z.her.art === "alt" || z.her.art === "fahrt" ? "" : " selbst") + (kann || z.frage ? "" : " fest") + (z.frage ? " frage" : "");
      b.innerHTML = `<span class="nr">${ROEMISCH[z.nr]}</span><span class="gl">${schreibe(z)}</span><span class="her">${z.gold ? NUGGET
        : z.her.art === "alt" ? "gestern" : formel(herkunft(z))}</span>`;
      liste.append(b);
    }
    const o = document.createElement("div");
    o.className = "zeile offen";
    liste.append(o);
    schreibeOffen();
    zeichneKreide();
    feld.classList.toggle("voll", zeilen.length > 5);
    passe();
  }
  function schreibeOffen() {
    const o = liste.querySelector(".offen");
    if (o) o.innerHTML = `<span class="nr">${ROEMISCH[nr]}</span><span class="gl">${formel(term(...offen) + op("=")
      + "?")}</span><span class="her"></span>`;
  }
  /** Fußzeile der Tafel: Hinweis oder die Knöpfe zur angetippten Zeile */
  function zeichneKreide() {
    kreide.hidden = !werkzeug.length;
    const z = wahl !== null && hole(wahl);
    kreide.innerHTML = "";
    if (!z) return void (kreide.innerHTML = `<span>${zeilen.filter((x) => !x.eine).length > 1 ? "Zieh eine Zeile auf eine andere." : ""}</span>`);
    const knopf = (html, name, tu) => {
      const b = document.createElement("button");
      b.type = "button";
      b.innerHTML = html;
      b.setAttribute("aria-label", name);
      b.addEventListener("click", () => (r.klang.tipp(), tu()));
      kreide.append(b);
    };
    if (werkzeug.includes("um")) {
      if (z.form) knopf("zurück", "Zeile wieder zurück umstellen", () => stelleUm(z, null));
      for (const n of ["x", "y"]) if (z.form !== n && umstellbar(z, n)) knopf(`nach ${formel(`<i class="v">${n}</i>`)}`, `Nach ${n} umstellen`,
        () => stelleUm(z, n));
    }
    if (werkzeug.includes("mal") && !z.form) for (const k of [2, 3]) if (Math.max(z.a, z.b) * k <= 30) knopf(formel("·" + "\u202f" + k), `Mal ${k}`,
      () => nimmAuf(vielfach(z, k)));
    if (z.her.art !== "fahrt" && z.her.art !== "alt") knopf("weg", "Zeile wegwischen", () => {
      zeilen = zeilen.filter((x) => x !== z);
      waehle(null);
    });
    if (!kreide.children.length) kreide.innerHTML = "<span>Tippe auf eine zweite Zeile.</span>";
  }
  function stelleUm(z, n) {
    z.form = n;
    frisch = z.nr;
    zeichne();
    if (n) melde(`Umgestellt. Zieh Zeile ${ROEMISCH[z.nr]} auf eine andere, um sie dort einzusetzen.`);
  }
  function waehle(n) {
    wahl = n;
    frisch = -1;
    zeichne();
  }
  function nimmAuf(z) {
    const da = zeilen.find((x) => gleiche(x, z));
    wahl = null;
    if (da) {
      frisch = da.nr;
      zeichne();
      return void melde(`Das steht schon in Zeile ${ROEMISCH[da.nr]}.`);
    }
    // Platz auf der Tafel: höchstens vier eigene Rechnungen, die älteste weicht
    const eigene = zeilen.filter((x) => x.her.art !== "fahrt" && x.her.art !== "alt");
    if (eigene.length >= 4) zeilen = zeilen.filter((x) => x !== eigene[0]);
    if (nr >= ROEMISCH.length - 1) nr = Math.max(...zeilen.map((x) => x.nr)) + 1;
    z.nr = nr++;
    zeilen.push(z);
    frisch = z.nr;
    zeichne();
    r.klang.rausch({ dauer: 0.22, staerke: 0.1, von: 3200, bis: 2400, guete: 2 });
    neueZeile();
    return z;
  }
  function zusammen(a, b) {
    const p = hole(a), q = hole(b);
    if (!p || !q || p === q) return;
    waehle(null);
    const ohne = p.frage ? p : q.frage ? q : null;
    if (ohne) {
      melde(`Rechne zuerst die rechte Seite von Zeile ${ROEMISCH[ohne.nr]} aus.`);
      return frag(ohne);
    }
    const e = verbinde(p, q);
    if (e.nein) return void melde("Diese Zeile hat nur noch eine Variable. Löse sie und notiere das Gewicht.");
    if (e.nichts) return void melde(`${formel("0" + op("=")
      + "0")} Zeile ${ROEMISCH[Math.max(a, b)]} verrät nichts Neues, sie ist ein Vielfaches von Zeile ${ROEMISCH[Math.min(a, b)]}.`);
    if (rechne && e.art === "minus" && !zeilen.some((x) => gleiche(x, e.zeile))) e.zeile.frage = true;
    const z = nimmAuf(e.zeile);
    if (!z) return;
    if (z.frage) {
      melde("Links ist schon abgezogen. Rechne jetzt die rechte Seite aus.");
      return frag(z);
    }
    if (e.art === "ein") melde(`Eingesetzt:<br>${e.worte}`);
    else if (e.art === "gleich") melde("Gleichgesetzt. Löse die neue Zeile und notiere das Gewicht.");
    else melde(bleibt(z));
  }
  const bleibt = (z) => (!z.a || !z.b ? `Jetzt steht nur noch ${z.a ? "x" : "y"} da. Rechne das Gewicht aus und notiere es.`
    : "In der neuen Zeile stehen noch x und y.");
  const zeileBei = (e) => [...liste.querySelectorAll("button.zeile")].find((b) => ((q) => e.clientX >= q.left && e.clientX <= q.right
    && e.clientY >= q.top && e.clientY <= q.bottom)(b.getBoundingClientRect()));
  function tippe(n) {
    const z = hole(n);
    if (!z || !werkzeug.length || !frei) return;
    r.klang.tipp();
    if (z.frage && (wahl === null || wahl === n)) return frag(z);
    if (wahl !== null && wahl !== n) return zusammen(wahl, n);
    if (z.eine) return void melde("Diese Zeile hat nur noch eine Variable. Löse sie und notiere das Gewicht.");
    waehle(wahl === n ? null : n);
  }
  r.hoer(liste, "pointerdown", (e) => {
    const b = e.target.closest("button.zeile");
    if (!b || zug || !frei || (e.button ?? 0) > 0) return;
    zug = { id: e.pointerId, nr: +b.dataset.nr, el: b, x: e.clientX, y: e.clientY, weit: false, geist: null, ueber: null };
    liste.setPointerCapture(e.pointerId);
  });
  r.hoer(liste, "pointermove", (e) => {
    if (!zug || e.pointerId !== zug.id) return;
    const dx = e.clientX - zug.x, dy = e.clientY - zug.y;
    if (!zug.geist) {
      if (Math.hypot(dx, dy) < 12 || !werkzeug.length || hole(zug.nr)?.eine) return;
      const q = zug.el.getBoundingClientRect(), o = $("blatt").getBoundingClientRect();
      zug.geist = zug.el.cloneNode(true);
      zug.geist.id = "geist";
      zug.geist.className = "zeile";
      Object.assign(zug.geist.style, { left: q.left - o.left + "px", top: q.top - o.top + "px", width: q.width + "px", height: q.height + "px" });
      $("blatt").append(zug.geist);
      zug.el.classList.add("weg");
    }
    zug.geist.style.transform = `translate(${dx}px, ${dy}px)`;
    const u = zeileBei(e), ziel = u && +u.dataset.nr !== zug.nr ? u : null;
    if (ziel !== zug.ueber) {
      zug.ueber?.classList.remove("ziel");
      ziel?.classList.add("ziel");
      zug.ueber = ziel;
    }
  });
  function lass(e, gilt) {
    if (!zug || e.pointerId !== zug.id) return;
    const z = zug;
    zug = null;
    z.geist?.remove();
    z.el.classList.remove("weg");
    z.ueber?.classList.remove("ziel");
    if (!gilt) return;
    if (Math.hypot(e.clientX - z.x, e.clientY - z.y) < 24) tippe(z.nr); // ein wackliger Tipp ist kein Ziehen
    else if (z.ueber) zusammen(z.nr, +z.ueber.dataset.nr);
  }
  r.hoer(liste, "pointerup", (e) => lass(e, true));
  r.hoer(liste, "pointercancel", (e) => lass(e, false));
  // Tastatur
  r.hoer(liste, "click", (e) => e.detail === 0 && e.target.closest("button.zeile") && tippe(+e.target.closest("button.zeile").dataset.nr));

  /** Schrift so groß, dass jede Gleichung in ihre Spalte passt */
  function passe() {
    for (const g of liste.querySelectorAll(".gl")) {
      g.style.fontSize = "";
      const m = g.firstElementChild;
      if (m && m.offsetWidth > g.clientWidth && g.clientWidth) g.style.fontSize = Math.max(0.62, (g.clientWidth / m.offsetWidth) * 0.98) + "em";
    }
  }
  new ResizeObserver(passe).observe(liste);

  return {
    zeilen: () => zeilen,
    /** rechte Seite eingetragen: true, wenn sie stimmt */
    rechts(z, c) {
      if (c !== z.c) return false;
      z.frage = false;
      frisch = z.nr;
      zeichne();
      melde(bleibt(z));
      return true;
    },
    /** nach der Schicht: Zeilen nur noch ansehen */
    still(betont) {
      wahl = null;
      frisch = -1;
      frei = false;
      zeichne();
      this.betone(betont);
    },
    neu(tools, selbst) {
      zeilen = [];
      nr = 0;
      wahl = null;
      frisch = -1;
      werkzeug = tools;
      rechne = !!selbst;
      frei = true;
      zug?.geist?.remove();
      zug = null;
      zeichne();
    },
    /** Fahrt eintragen, gibt die Zeile zurück */
    fahrt(f, gold) {
      const z = { a: f.r, b: f.b, c: f.d, nr: nr++, gold, her: { art: f.alt ? "alt" : "fahrt" } };
      zeilen.push(z);
      wahl = null;
      frisch = f.alt ? -1 : z.nr;
      zeichne();
      return z;
    },
    offen(a, b) {
      offen = [a, b];
      schreibeOffen();
      passe();
    },
    betone: (nummern) => liste.querySelectorAll("button.zeile").forEach((b) => b.classList.toggle("ziel", nummern.includes(+b.dataset.nr))),
    zusammen,
    stelleUm: (n, v) => stelleUm(hole(n), v),
  };
}
