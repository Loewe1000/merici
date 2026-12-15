// Anmeldezustand auf der Startseite „Fach wählen“ (Plan 3.5): fragt GET <fach>/api/konto/me eines laufenden Fachs (ohne Fachdaten, ohne
// Namen) und zeigt, in welchen Fächern die Person ein Konto hat. Antwortet kein Fach oder läuft die Konto-Schicht nicht, bleibt die Seite
// wie sie ist („nicht angemeldet“). Klassisches Skript (CSP: script-src 'self'), ohne eigene Abhängigkeiten.
(function (global) {
  "use strict";
  var FACH = /^[a-z-]+$/;

  /** Fächer mit Konto aus einer Antwort von /api/konto/me; null, wenn nicht angemeldet, die Schicht aus ist oder die Antwort unbrauchbar ist */
  function auswerten(antwort) {
    if (!antwort || typeof antwort !== "object" || antwort.schicht !== true || antwort.angemeldet !== true || !Array.isArray(antwort.faecher)) return null;
    var faecher = [];
    for (var i = 0; i < antwort.faecher.length; i++) {
      var f = antwort.faecher[i];
      if (f && typeof f.fach === "string" && FACH.test(f.fach) && faecher.indexOf(f.fach) < 0) faecher.push(f.fach);
    }
    return faecher;
  }

  /**
   * Fragt die Fächer der Reihe nach, bis eines mit gültiger Antwort (JSON mit Feld schicht) antwortet; ein ausgefallenes Fach (Fehler,
   * 503, kein JSON) wird übersprungen. holen(url) liefert das geparste JSON oder wirft.
   */
  async function ermittle(faecher, holen) {
    for (var i = 0; i < faecher.length; i++) {
      var antwort;
      try { antwort = await holen(faecher[i] + "/api/konto/me"); } catch (e) { continue; }
      if (antwort && typeof antwort === "object" && "schicht" in antwort) return auswerten(antwort);
    }
    return null;
  }

  function holeJson(url) {
    var abbruch = typeof AbortController === "function" ? new AbortController() : null;
    var uhr = abbruch ? setTimeout(function () { abbruch.abort(); }, 3000) : null;
    return fetch(url, { credentials: "same-origin", cache: "no-store", headers: { Accept: "application/json" }, signal: abbruch ? abbruch.signal : undefined })
      .then(function (r) { if (!r.ok) throw new Error("status"); return r.json(); })
      .finally(function () { if (uhr) clearTimeout(uhr); });
  }

  function zeige(dokument, faecherMitKonto) {
    var kacheln = dokument.querySelectorAll("li[data-fach]");
    var namen = [];
    for (var i = 0; i < kacheln.length; i++) {
      var fach = kacheln[i].getAttribute("data-fach");
      if (faecherMitKonto.indexOf(fach) < 0) continue;
      kacheln[i].classList.add("hat-konto");
      var name = kacheln[i].querySelector("strong");
      if (name) namen.push(name.textContent);
    }
    var kopf = dokument.querySelector("header");
    if (!kopf || !namen.length) return;
    if (dokument.body) dokument.body.classList.add("angemeldet");
    var zeile = dokument.createElement("p");
    zeile.className = "anmeldezustand";
    zeile.setAttribute("role", "status");
    zeile.textContent = "Du bist angemeldet. Dein Konto gibt es in: " + namen.join(", ") + ".";
    kopf.appendChild(zeile);
  }

  /** Testsystem-Hinweis (wie TestsystemHinweis.tsx in den Apps): Text aus GET <fach>/api/config, Feld testsystemHinweis; ohne Wert bleibt die Seite wie sie ist */
  function zeigeTestsystem(dokument, text) {
    if (typeof text !== "string" || !text.trim() || !dokument.body || dokument.querySelector("[data-testsystem]")) return;
    var band = dokument.createElement("div");
    band.className = "testsystem-hinweis";
    band.setAttribute("role", "status");
    band.setAttribute("data-testsystem", "");
    var marke = dokument.createElement("strong");
    marke.textContent = "Testsystem";
    var satz = dokument.createElement("span");
    satz.textContent = text.trim().replace(/^Testsystem:?\s*/i, "");
    band.appendChild(marke);
    band.appendChild(satz);
    dokument.body.insertBefore(band, dokument.body.firstChild);
    dokument.body.classList.add("mit-testsystem");
  }

  function ermittleTestsystem(faecher, holen, dokument) {
    (async function () {
      for (var i = 0; i < faecher.length; i++) {
        var antwort;
        try { antwort = await holen(faecher[i] + "/api/config"); } catch (e) { continue; }
        if (antwort && typeof antwort === "object") { zeigeTestsystem(dokument, antwort.testsystemHinweis); return; }
      }
    })();
  }

  function starte(dokument) {
    var kacheln = dokument.querySelectorAll("li[data-fach]");
    var faecher = [];
    var standard = dokument.querySelector('meta[name="merici-standard"]');
    if (standard && FACH.test(standard.content || "")) faecher.push(standard.content);
    for (var i = 0; i < kacheln.length; i++) {
      var f = kacheln[i].getAttribute("data-fach");
      if (f && FACH.test(f) && faecher.indexOf(f) < 0) faecher.push(f);
    }
    ermittleTestsystem(faecher, holeJson, dokument);
    ermittle(faecher, holeJson).then(function (mitKonto) { if (mitKonto && mitKonto.length) zeige(dokument, mitKonto); }, function () { /* bleibt „nicht angemeldet“ */ });
  }

  var api = { auswerten: auswerten, ermittle: ermittle, zeige: zeige, zeigeTestsystem: zeigeTestsystem };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { starte(document); });
    else starte(document);
  }
  global.mericiAnmeldezustand = api;
})(typeof window !== "undefined" ? window : globalThis);
