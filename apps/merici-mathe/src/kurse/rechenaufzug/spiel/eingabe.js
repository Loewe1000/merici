// Der Term als Zeile wie im Buch: Karten antippen oder ziehen, Einfügemarke setzen, löschen. Kennt nur die Zeichen, nicht das Spiel.
const ZEICHEN = { "+": "plus", "−": "minus", "·": "mal", ":": "geteilt durch", "(": "Klammer auf", ")": "Klammer zu" };
const istOp = (t) => "+−·:".includes(t);
/** Ein Stück Term als HTML in der Matheschrift */
export const setzeZeichen = (t) => `<span class="${typeof t === "number" ? "zi" : istOp(t) ? "op" : "kl"}">${t}</span>`;

/** kasten: Element mit #term und #tasten. geaendert() nach jeder Änderung durch das Kind */
export function baueEingabe(r, geaendert) {
  const zeile = r.$("term"),
    tasten = r.$("tasten"),
    blatt = r.$("blatt");
  let term = [],
    stelle = 0,
    vorrat = null,
    nur = null,
    fest = 0, // so viele Zeichen am Anfang lassen sich nicht ändern (Einführung)
    gesperrt = false,
    zug = null,
    geklickt = true,
    fehlt = -1;

  const frei = (t) => (typeof t === "number" ? !term.includes(t) && zug?.wert !== t : true) && (!nur || nur.includes(t));
  function neu(v) {
    vorrat = v;
    nur = null;
    fest = 0;
    zug = null;
    const taste = (t, art) =>
      `<button type="button" class="knopf ${art}" data-t="${t}" ${ZEICHEN[t] ? `aria-label="${ZEICHEN[t]}"` : ""}>${t}</button>`;
    tasten.innerHTML =
      `<div class="reihe karten">${v.karten.map((k) => taste(k, "karte")).join("")}</div>` +
      `<div class="reihe zeichen">${[...v.zeichen, ...(v.klammern ? ["(", ")"] : [])].map((z) => taste(z, "rz")).join("")}</div>`;
    setze([]);
  }
  function setze(neuerTerm) {
    term = [...neuerTerm];
    stelle = term.length;
    fehlt = -1;
    male();
  }
  const wertVon = (b) => (ZEICHEN[b.dataset.t] ? b.dataset.t : Number(b.dataset.t));
  function male() {
    const teile = term.map((t, i) => setzeZeichen(t).replace("<span ", `<span data-i="${i}" `)),
      marke = `<i class="marke${fehlt >= 0 ? " fehlt" : ""}"></i>`;
    teile.splice(stelle, 0, marke);
    zeile.innerHTML = term.length
      ? `<span class="satz">${teile.join("")}</span>`
      : `<span class="satz">${marke}</span><span class="leer">Tippe Zahlen und Zeichen an.</span>`;
    const innen = zeile.firstChild;
    innen.style.fontSize = "";
    const platz = zeile.clientWidth - 20;
    if (platz > 0 && innen.scrollWidth > platz) innen.style.fontSize = Math.max(0.45, (platz / innen.scrollWidth) * 0.98) + "em";
    for (const b of tasten.querySelectorAll("button")) b.disabled = gesperrt || !frei(wertVon(b));
    r.$("zurueckloesche").disabled = r.$("leeren").disabled = gesperrt || term.length <= fest;
  }
  /** Lücke zwischen den Zeichen, die dem Zeiger am nächsten liegt */
  function stelleBei(x) {
    const l = [...zeile.querySelectorAll("[data-i]")];
    let best = fest,
      d = Infinity;
    for (let i = fest; i <= l.length; i++) {
      const p = i < l.length ? l[i].getBoundingClientRect().left : l.length ? l[l.length - 1].getBoundingClientRect().right : 0;
      if (Math.abs(p - x) < d) ((d = Math.abs(p - x)), (best = i));
    }
    return best;
  }
  function fuegeEin(t) {
    if (gesperrt || !frei(t) || term.length >= 17) return;
    // zweites Rechenzeichen an derselben Stelle ersetzt das erste
    if (istOp(String(t)) && stelle > fest && istOp(String(term[stelle - 1]))) term[stelle - 1] = t;
    else term.splice(stelle++, 0, t);
    fertig();
  }
  function fertig() {
    fehlt = -1;
    r.klang.tipp();
    male();
    geaendert();
  }
  function loesche() {
    if (gesperrt || stelle <= fest) return;
    term.splice(--stelle, 1);
    fertig();
  }
  r.hoer(tasten, "click", (e) => {
    const b = e.target.closest("button");
    if (b && geklickt) fuegeEin(wertVon(b));
    geklickt = true;
  });
  r.hoer(r.$("zurueckloesche"), "click", loesche);
  r.hoer(r.$("leeren"), "click", () => {
    if (!gesperrt) (setze(term.slice(0, fest)), fertig());
  });

  // Ziehen: Karte oder Zeichen in die Zeile, in der Zeile umordnen, hinaus zum Löschen
  const start = (e, wert, von) => {
    if (!gesperrt && !zug) zug = { id: e.pointerId, x: e.clientX, y: e.clientY, wert: null, was: wert, von, el: null };
  };
  r.hoer(tasten, "pointerdown", (e) => {
    geklickt = true;
    const b = e.target.closest("button");
    if (b && !b.disabled) start(e, wertVon(b), -1);
  });
  r.hoer(zeile, "pointerdown", (e) => {
    const t = e.target.closest("[data-i]");
    if (gesperrt) return;
    if (t && t.dataset.i >= fest) start(e, term[t.dataset.i], Number(t.dataset.i));
    if (term.length) ((stelle = stelleBei(e.clientX)), (fehlt = -1), male());
  });
  r.hoer(window, "pointermove", (e) => {
    if (!zug || e.pointerId !== zug.id) return;
    if (!zug.el) {
      if (Math.hypot(e.clientX - zug.x, e.clientY - zug.y) < 9) return;
      zug.wert = zug.was;
      if (zug.von >= 0) (term.splice(zug.von, 1), (stelle = Math.min(stelle, term.length)));
      zug.el = document.createElement("div");
      zug.el.id = "zieh";
      zug.el.className = "knopf " + (typeof zug.was === "number" ? "karte" : "rz");
      zug.el.textContent = zug.was;
      blatt.append(zug.el);
      geklickt = false;
    }
    const o = blatt.getBoundingClientRect(),
      q = zeile.getBoundingClientRect();
    zug.el.style.transform = `translate(${e.clientX - o.left}px, ${e.clientY - o.top}px) translate(-50%, -80%)`;
    zug.drin = e.clientY > q.top - 34 && e.clientY < q.bottom + 22 && e.clientX > q.left - 30 && e.clientX < q.right + 30;
    if (zug.drin) stelle = stelleBei(e.clientX);
    male();
  });
  const ende = (e) => {
    if (!zug || e.pointerId !== zug.id) return;
    const z = zug;
    zug = null;
    if (!z.el) return;
    z.el.remove();
    setTimeout(() => (geklickt = true), 60); // der Klick nach dem Ziehen zählt nicht
    if (z.drin && e.type === "pointerup" && !gesperrt) term.splice(stelle++, 0, z.was);
    fertig();
  };
  r.hoer(window, "pointerup", ende);
  r.hoer(window, "pointercancel", ende);

  /** Tastatur (Lehrkraft am Beamer): true, wenn die Taste gebraucht wurde */
  function taste(k) {
    if (gesperrt || !vorrat) return false;
    if (/^\d$/.test(k)) {
      const t = vorrat.karten.find((x) => String(x) === k) ?? vorrat.karten.find((x) => String(x)[0] === k);
      if (t !== undefined) fuegeEin(t);
      return true;
    }
    const z = { "+": "+", "-": "−", "*": "·", x: "·", "/": ":", ":": ":", "(": "(", ")": ")" }[k];
    if (z) {
      if (vorrat.zeichen.includes(z) || (vorrat.klammern && "()".includes(z))) fuegeEin(z);
      return true;
    }
    if (k === "Backspace") return (loesche(), true);
    if (k === "ArrowLeft" || k === "ArrowRight")
      return ((stelle = Math.max(fest, Math.min(term.length, stelle + (k === "ArrowLeft" ? -1 : 1)))), male(), true);
    return false;
  }
  r.beiMass(() => vorrat && male());
  return {
    neu,
    setze,
    taste,
    term: () => [...term],
    sperre(ja) {
      gesperrt = ja;
      male();
    },
    /** nur diese Karten und Zeichen gehen, was schon dasteht, bleibt (Einführung) */
    nur(liste) {
      nur = liste;
      fest = term.length;
      stelle = term.length;
      male();
    },
    zeigeLuecke(i) {
      stelle = i;
      fehlt = i;
      male();
    },
  };
}
