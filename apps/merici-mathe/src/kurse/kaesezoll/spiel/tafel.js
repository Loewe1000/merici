// Die Vierfeldertafel im Bedienfeld: Das Kind schreibt vor dem Lauf hinein, was es ausrechnet, der Lauf schreibt die gezählten Werte dazu.
import { zahl } from "../../spielwerk/satz.js";
import { KOFFER } from "./regeln.js";

const FELDER = ["bk", "ba", "sk", "sa"];
/**
 * Fehlende Felder ergänzen, soweit sie aus Summe und Nachbarfeld folgen.
 * w: { bk, ba, sk, sa, b, s, K, A, N }, Werte oder null
 */
export function ergaenze(w) {
  const e = { ...w },
    drei = [["bk", "sk", "K"], ["ba", "sa", "A"], ["bk", "ba", "b"], ["sk", "sa", "s"], ["K", "A", "N"], ["b", "s", "N"]],
    da = (x) => x !== null && x !== undefined;
  for (let i = 0; i < 6; i++)
    for (const [x, y, z] of drei) {
      if (da(e[x]) && da(e[y]) && !da(e[z])) e[z] = e[x] + e[y];
      else if (da(e[x]) && da(e[z]) && !da(e[y]) && e[z] >= e[x]) e[y] = e[z] - e[x];
      else if (da(e[y]) && da(e[z]) && !da(e[x]) && e[z] >= e[y]) e[x] = e[z] - e[y];
    }
  return e;
}

/**
 * r: Rahmen, o: { geaendert(schluessel, feld), darf() }
 * Blatt: { id, name, titel (steht über der Tafel: „Gestern: Otto am Anfang“), bild, marke (steht am Reiter: gestern, Tag 1), fest: { Felder, die feststehen },
 * folge: { Summen aus der Tafel davor }, notiz: { Felder des Kindes }, schreibbar, geheim, laeuft }
 */
export function baueTafel(r, wurzel, tasten, o) {
  wurzel.innerHTML = `<div class="reiter"></div><div class="vier" role="table" aria-label="Vierfeldertafel"><b class="woher"></b>${
    ["", "K0", "A0", "N0"].map((x) => `<span class="kopf ${x}">${{ K0: "Käse", A0: "andere",
      N0: "Summe" }[x] ?? '<b class="wer"></b>'}</span>`).join("")}${
    [["bellt", "bk", "ba", "b"], ["still", "sk", "sa", "s"], ["Summe", "K", "A", "N"]]
      .map(([t, ...f]) => `<span class="kopf zeile">${t}</span>${f.map((x) => `<button type="button" class="zelle z-${x}" data-f="${x}"></button>`).join("")}`).join("")}</div>`;
  tasten.innerHTML = [1, 2, 3, 4, 5, "weg", 6, 7, 8, 9, 0, "ok"]
    .map((x) => `<button type="button" class="ziffer ${x === "ok" ? "fertig-taste"
      : ""}" data-z="${x}" aria-label="${{ weg: "Löschen", ok: "Fertig" }[x] ?? x}">${{ weg: "⌫", ok: "OK" }[x] ?? x}</button>`).join("");
  const reiter = wurzel.querySelector(".reiter"),
    zellen = Object.fromEntries([...wurzel.querySelectorAll(".zelle")].map((z) => [z.dataset.f, z]));
  let blaetter = [],
    jetzt = 0,
    aktiv = null, // Feld, in das gerade geschrieben wird
    neu = false; // erste Ziffer ersetzt den alten Wert

  const blatt = () => blaetter[jetzt] ?? null,
    werte = (b) => ergaenze({ ...b.folge, ...b.notiz, ...b.fest }),
    schreibbar = (b, f) => b?.schreibbar && !(f in b.fest && b.fest[f] !== null) && (FELDER.includes(f) || (f === "K" && b.geheim));

  function male() {
    const b = blatt();
    reiter.innerHTML = blaetter.length < 2 && !b?.marke ? "" : blaetter.map((x, i) =>
      `<button type="button" class="blatt ${i === jetzt ? "an" : ""} ${x.marke ? "alt" : ""}" data-i="${i}" aria-label="Tafel ${x.titel || x.name}"><img src="${x.bild}" alt="">${x.marke ? `<i>${x.marke}</i>` : ""}</button>`).join("");
    wurzel.querySelector(".wer").textContent = b?.kurz ?? "";
    wurzel.querySelector(".woher").textContent = b?.titel ?? "";
    wurzel.classList.toggle("alt", !!b?.marke);
    const e = b ? werte(b) : {};
    for (const [f, z] of Object.entries(zellen)) {
      const fest = b?.fest[f] ?? null,
        eigen = b?.notiz[f] ?? null,
        x = fest ?? eigen ?? e[f] ?? null,
        frei = schreibbar(b, f);
      let text = x === null ? (b && (f === "K" || f === "A" || f === "N" || f === "b" || f === "s" || !b.schreibbar) ? "?" : "")
        : zahl(Math.round(x * 10) / 10);
      if (aktiv === f) text = (eigen === null ? "" : zahl(eigen)) + '<u class="strich"></u>';
      z.innerHTML = fest !== null && eigen !== null && (b.laeuft || eigen !== fest)
        ? `<small class="${b.laeuft ? "" : "falsch"}">${zahl(eigen)}</small>${text}` : text;
      z.disabled = !frei;
      z.className = `zelle z-${f} ${fest !== null ? "echt" : eigen !== null ? "notiz" : x !== null ? "folgt" : "leer"} ${aktiv === f ? "aktiv"
        : ""} ${frei ? "frei" : ""} ${b?.leuchtet?.includes(f) ? "leuchtet" : ""}`;
      z.setAttribute("aria-label", `${f}: ${x === null ? "leer" : zahl(x)}`);
    }
    tasten.hidden = !aktiv;
    r.$("feld").classList.toggle("tippt", !!aktiv);
  }
  function waehle(f) {
    if (aktiv && aktiv !== f) o.geaendert(blatt(), aktiv);
    aktiv = f;
    neu = true;
    male();
  }
  function schliesse() {
    if (!aktiv) return;
    const f = aktiv;
    aktiv = null;
    male();
    o.geaendert(blatt(), f);
  }
  function taste(x) {
    const b = blatt();
    if (!aktiv || !b) return;
    if (x === "ok") return schliesse();
    const alt = neu ? null : b.notiz[aktiv] ?? null;
    let w = x === "weg" ? (neu || alt === null || alt < 10 ? null : Math.floor(alt / 10)) : Number(`${alt ?? ""}${x}`);
    if (w > KOFFER) return;
    neu = false;
    if (w === null || Number.isNaN(w)) delete b.notiz[aktiv];
    else {
      b.notiz[aktiv] = w;
      // Steht das Nachbarfeld schon als eigene Zahl da und passt nicht mehr zur Summe, folgt es jetzt der neuen Zahl
      const nachbar = { bk: "sk", sk: "bk", ba: "sa", sa: "ba" }[aktiv];
      if (nachbar && b.notiz[nachbar] !== undefined && werteSumme(b, aktiv) !== null) delete b.notiz[nachbar];
    }
    male();
  }
  const werteSumme = (b, f) => ({ ...b.folge, ...b.notiz, ...b.fest })[f.endsWith("k") ? "K" : "A"] ?? null;

  r.hoer(wurzel, "click", (e) => {
    const z = e.target.closest(".zelle"),
      t = e.target.closest(".blatt");
    if (t) {
      schliesse();
      jetzt = +t.dataset.i;
      r.klang.tipp();
      return male();
    }
    if (z && !z.disabled && o.darf()) (r.klang.tipp(), waehle(z.dataset.f));
  });
  r.hoer(tasten, "click", (e) => {
    const t = e.target.closest("[data-z]");
    if (t) (r.klang.tipp(), taste(t.dataset.z));
  });
  r.hoer(r.wurzel, "pointerdown", (e) => aktiv && !e.target.closest("#tafel, #tasten, header, #karte") && schliesse());
  r.hoer(document, "keydown", (e) => {
    if (!aktiv || e.ctrlKey || e.metaKey) return;
    const x = /^\d$/.test(e.key) ? e.key : { Backspace: "weg", Enter: "ok", Escape: "ok" }[e.key];
    if (x) (e.preventDefault(), taste(x));
  });
  return {
    /** neue Blätter, zeig: id des Blatts, das vorn liegen soll */
    blaetter(l, zeig) {
      const id = zeig ?? blatt()?.id;
      if (aktiv && blatt()?.id !== l.find((b) => b.id === id)?.id) aktiv = null;
      blaetter = l;
      jetzt = Math.max(0, l.findIndex((b) => b.id === id));
      male();
    },
    male,
    schliesse,
    zelle: (f) => zellen[f],
    offen: () => aktiv,
    vorn: () => blatt()?.id,
    werte: (id) => ((b) => (b ? werte(b) : null))(blaetter.find((b) => b.id === id)),
  };
}
