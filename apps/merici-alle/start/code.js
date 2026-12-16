// Anmeldung mit einem Code für alle Fächer auf der Startseite (Plan einheitliche Anmeldung, Paket 15): Der QR-Code der Karte „Merici“ führt auf
// /anmelden#code=…. Der Code steht nur im Fragment (nie in einer Server-Anfrage als Adresse), dieses Skript nimmt ihn heraus, trägt ihn ins
// Eingabefeld ein und schickt ihn erst nach dem Tippen auf „Anmelden“ per POST mit JSON an GENAU EIN laufendes Fach (merici-code-fach, ein Fach mit Konto-Sitzung;
// POST <fach>/api/login-code, derselbe Weg wie auf der Anmeldeseite jedes Fachs). Jedes Fach nimmt die Codes für alle Fächer an, dazu seine
// eigenen alten Codes. Ein Fehlversuch zählt so nur einmal in der Drossel (früher probierte die Seite ein Fach nach dem anderen). Alte Codes
// eines anderen Fachs gelten nur auf dessen Anmeldeseite; die Fehlermeldung sagt das. Danach gibt es eine Konto-Sitzung, und jedes Fach mit
// Zugang öffnet sich ohne neue Anmeldung.
// Klassisches Skript (CSP: script-src 'self'), ohne eigene Abhängigkeiten.
(function (global) {
  "use strict";
  var FACH = /^[a-z-]+$/;
  var ZEICHEN = /[^34679ACDEFHJKMNPRTWXY]/g;

  /** Code aus dem Fragment „#code=ACDE-FH34-KMNP“ (groß, ohne fremde Zeichen) oder null */
  function codeAusFragment(hash) {
    var m = /^#code=([^&]*)/.exec(hash || "");
    if (!m) return null;
    var roh;
    try { roh = decodeURIComponent(m[1]); } catch (e) { return null; }
    var code = roh.toUpperCase().replace(ZEICHEN, "");
    return code.length === 8 || code.length === 12 ? format(code) : null;
  }

  /** in Vierergruppen mit Bindestrich, wie auf der Karte */
  function format(eingabe) {
    var code = String(eingabe || "").toUpperCase().replace(ZEICHEN, "").slice(0, 12);
    return (code.match(/.{1,4}/g) || []).join("-");
  }

  /**
   * Ziel nach der Anmeldung: genau ein Fach mit Zugang öffnet sich gleich, sonst die Startseite mit allen Fächern. Ohne Liste (Code nur für
   * das angefragte Fach, ohne Konto-Sitzung) geht es in dieses Fach. `mitSitzung` (Meta „merici-konto-faecher“): nur in diese Fächer geht
   * es direkt; ein Fach ohne Konto-Sitzung zeigte nur wieder seine Anmeldeseite.
   */
  function ziel(faecher, fach, mitSitzung) {
    if (!Array.isArray(faecher)) return fach + "/";
    var liste = faecher.filter(function (f) {
      return typeof f === "string" && FACH.test(f) && (!Array.isArray(mitSitzung) || mitSitzung.indexOf(f) >= 0);
    });
    return liste.length === 1 ? liste[0] + "/" : "./";
  }

  /** Fächer mit Konto-Sitzung aus dem Meta „merici-konto-faecher“, ohne Meta null (dann keine Einschränkung) */
  function faecherMitSitzung(dokument) {
    var meta = dokument.querySelector('meta[name="merici-konto-faecher"]');
    if (!meta) return null;
    return String(meta.content || "").split(",").filter(function (f) { return FACH.test(f); });
  }

  /**
   * Das Fach, das den Code prüft: das vom Verteiler gewählte (merici-code-fach: ein Fach mit Konto-Sitzung und Geheimnis, codeZielFach in
   * faecher.mjs), sonst das Standardfach, sonst das erste laufende
   */
  function fachFuerAnfrage(dokument) {
    var codeFach = dokument.querySelector('meta[name="merici-code-fach"]');
    if (codeFach && FACH.test(codeFach.content || "")) return codeFach.content;
    var standard = dokument.querySelector('meta[name="merici-standard"]');
    if (standard && FACH.test(standard.content || "")) return standard.content;
    var kachel = dokument.querySelector("li[data-fach]");
    var f = kachel && kachel.getAttribute("data-fach");
    return f && FACH.test(f) ? f : null;
  }

  /** Fehlermeldung: bei „Code passt nicht“ (400) der Hinweis auf alte Codes nur für ein Fach */
  function fehlerText(fehler) {
    return fehler.status === 400 ? fehler.message + " Ein älterer Code nur für ein Fach geht auf der Seite dieses Fachs: Tippe unten auf das Fach." : fehler.message;
  }

  function sendeAn(fach, code) {
    return fetch(fach + "/api/login-code", {
      method: "POST", credentials: "same-origin", cache: "no-store",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      // Haken „Auf diesem Gerät angemeldet bleiben“ oder installierte App (sitzung.js); ohne Frist fehlt das Feld
      body: JSON.stringify({ code: code, geraet: typeof global.mericiGeraet === "function" ? global.mericiGeraet() : undefined }),
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (daten) {
        if (!r.ok) {
          var fehler = new Error(typeof daten.error === "string" && daten.error ? daten.error : "Die Anmeldung hat nicht geklappt. Bitte versuch es nochmal.");
          fehler.status = r.status;
          throw fehler;
        }
        return { daten: daten, fach: fach };
      });
    });
  }

  function starte(dokument, fenster) {
    var form = dokument.getElementById("code-anmeldung");
    if (!form) return;
    var feld = dokument.getElementById("code-eingabe");
    var knopf = form.querySelector("button[type=submit]");
    var meldung = dokument.getElementById("code-meldung");
    var ausQr = codeAusFragment(fenster.location.hash);
    if (fenster.location.hash) fenster.history.replaceState(null, "", fenster.location.pathname + fenster.location.search);
    var aufAnmelden = /\/anmelden\/?$/.test(fenster.location.pathname);
    if (!ausQr && !aufAnmelden) return;
    form.hidden = false;
    if (dokument.body) dokument.body.classList.add("mit-code");
    if (ausQr) {
      feld.value = ausQr;
      meldung.textContent = "Dein Code ist eingetragen. Tippe auf „Anmelden“.";
    }
    feld.addEventListener("input", function () { feld.value = format(feld.value); meldung.textContent = ""; });
    form.addEventListener("submit", function (ereignis) {
      ereignis.preventDefault();
      var code = feld.value;
      var fach = fachFuerAnfrage(dokument);
      if (!fach || code.replace(/-/g, "").length < 8) { meldung.textContent = "Bitte gib deinen ganzen Code ein."; return; }
      knopf.disabled = true;
      meldung.textContent = "Einen Moment …";
      sendeAn(fach, code).then(function (antwort) {
        // Der Haken galt für diese Anmeldung: nicht für die nächste Person im Tab stehen lassen (HAKEN_SCHLUESSEL in leerlauf-kern)
        try { fenster.sessionStorage.removeItem("merici.geraet-bleibt"); } catch (e) { /* ohne Speicher gibt es ihn nicht */ }
        if (typeof global.mericiRufe === "function") global.mericiRufe();
        fenster.location.replace(ziel(antwort.daten.faecher, antwort.fach, faecherMitSitzung(dokument)));
      }, function (fehler) {
        knopf.disabled = false;
        meldung.textContent = fehlerText(fehler);
      });
    });
    if (!ausQr) feld.focus();
  }

  var api = { codeAusFragment: codeAusFragment, format: format, ziel: ziel, fachFuerAnfrage: fachFuerAnfrage, faecherMitSitzung: faecherMitSitzung, fehlerText: fehlerText };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { starte(document, window); });
    else starte(document, window);
  }
  global.mericiCode = api;
})(typeof window !== "undefined" ? window : globalThis);
