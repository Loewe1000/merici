// Anmeldezustand auf der Startseite „Fach wählen“ (Plan 3.5): fragt GET <fach>/api/konto/me eines laufenden Fachs (ohne Fachdaten, als Name nur
// der Vorname der eigenen Person) und zeigt „Angemeldet als <Vorname>. Mein Konto · Abmelden“ und, in welchen Fächern die Person ein Konto hat.
// „Dein Fach fehlt?“ erscheint nur für Lehrkräfte. Abmelden geht über POST <fach>/api/logout mit JSON (derselbe Weg wie in den Fächern, mit dem
// CSRF-Schutz der Fächer). Antwortet kein Fach oder läuft die Konto-Schicht nicht, bleibt die Seite wie sie ist („nicht angemeldet“).
// Klassisches Skript (CSP: script-src 'self'), ohne eigene Abhängigkeiten.
(function (global) {
  "use strict";
  var FACH = /^[a-z-]+$/;

  /** Fächer mit Konto aus einer Antwort von /api/konto/me; null, wenn nicht angemeldet, die Schicht aus ist oder die Antwort unbrauchbar ist */
  function auswerten(antwort) {
    var z = zustand(antwort);
    return z ? z.faecher : null;
  }

  /** Vorname aus der Antwort: nur ein Wort, ohne Steuerzeichen, höchstens 40 Zeichen; sonst null */
  function vornameAus(wert) {
    if (typeof wert !== "string") return null;
    var w = wert.trim().split(/\s+/)[0] || "";
    w = w.replace(/[\u0000-\u001f\u007f<>]/g, "").slice(0, 40);
    return w ? w : null;
  }

  /**
   * Anmeldezustand aus einer Antwort von /api/konto/me: Fächer mit Konto, ob die Person in einem Fach Lehrkraft ist, der Vorname (falls das Fach ihn
   * kennt); null, wenn nicht angemeldet, die Schicht aus ist oder die Antwort unbrauchbar ist
   */
  function zustand(antwort) {
    if (!antwort || typeof antwort !== "object" || antwort.schicht !== true || antwort.angemeldet !== true || !Array.isArray(antwort.faecher)) return null;
    var faecher = [];
    var lehrkraft = false;
    for (var i = 0; i < antwort.faecher.length; i++) {
      var f = antwort.faecher[i];
      if (!f || typeof f.fach !== "string" || !FACH.test(f.fach)) continue;
      if (faecher.indexOf(f.fach) < 0) faecher.push(f.fach);
      if (f.rolle === "teacher") lehrkraft = true;
    }
    // Link „Verwaltung“ (Paket 17): nur wenn das Fach ihn für eine Lehrkraft mit Konto-Sitzung meldet; ohne das Feld wie vorher
    var z = { faecher: faecher, lehrkraft: lehrkraft, vorname: vornameAus(antwort.vorname), verwaltung: lehrkraft && antwort.verwaltung === true };
    // „Überall abmelden“ (Paket 19): nur mit Konto-Sitzung und Konto-Person, sonst gäbe es auf anderen Geräten nichts zu beenden
    if (antwort.sitzungAn === true && faecher.length) z.ueberall = true;
    // IServ bleibt im Browser angemeldet: Hinweis für geteilte Geräte (Paket 19), nur mit Konto-Sitzung
    if (antwort.sitzungAn === true && antwort.iservBleibt === true) z.iserv = true;
    return z;
  }

  /**
   * Fragt die Fächer der Reihe nach, bis eines mit gültiger Antwort (JSON mit Feld schicht) antwortet; ein ausgefallenes Fach (Fehler,
   * 503, kein JSON) wird übersprungen. holen(url) liefert das geparste JSON oder wirft. Ergebnis: die Fächer mit Konto (wie `auswerten`).
   */
  async function ermittle(faecher, holen) {
    var z = await suche(faecher, holen, false);
    return z ? z.faecher : null;
  }

  /**
   * Wie `ermittle`, mit Rolle, Vorname und dem antwortenden Fach (`fach`, für „Mein Konto“ und „Abmelden“). Kennt das antwortende Fach die Person
   * nicht (kein Vorname), fragt es danach die übrigen Fächer der Person nach dem Vornamen, nie andere.
   */
  function ermittleZustand(faecher, holen) {
    return suche(faecher, holen, true);
  }

  async function suche(faecher, holen, mitVorname) {
    for (var i = 0; i < faecher.length; i++) {
      var antwort;
      try { antwort = await holen(faecher[i] + "/api/konto/me"); } catch (e) { continue; }
      if (!antwort || typeof antwort !== "object" || !("schicht" in antwort)) continue;
      var z = zustand(antwort);
      if (!z) return null;
      z.fach = faecher[i];
      for (var j = 0; mitVorname && !z.vorname && j < z.faecher.length; j++) {
        var weiteres = z.faecher[j];
        if (weiteres === faecher[i] || faecher.indexOf(weiteres) < 0) continue;
        try { z.vorname = vornameAus((await holen(weiteres + "/api/konto/me") || {}).vorname); } catch (e) { /* nächstes Fach */ }
      }
      return z;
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

  /**
   * Abmelden über das Fach, das geantwortet hat: dieser Browser in allen Fächern, mit `ueberall` alle Geräte der Person. POST mit JSON (CSRF-Schutz der
   * Fächer), danach lädt die Seite neu. Liefert false, wenn die Person nach der Rückfrage zu ungespeicherten Texten doch angemeldet bleibt (sitzung.js).
   */
  function abmelden(fach, ueberall) {
    if (typeof global.mericiVorAbmelden !== "function") return sendeAbmelden(fach, ueberall);
    return global.mericiVorAbmelden().then(function (ja) { return ja ? sendeAbmelden(fach, ueberall) : false; });
  }
  function sendeAbmelden(fach, ueberall) {
    return fetch(fach + (ueberall ? "/api/konto/abmelden-ueberall" : "/api/logout"), {
      method: "POST", credentials: "same-origin", cache: "no-store",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: "{}",
    }).then(function (r) {
      if (!r.ok) throw new Error("status");
      // offene Tabs der Fächer und der Verwaltung sehen sofort nach (sitzung.js)
      if (typeof global.mericiRufe === "function") global.mericiRufe();
    });
  }

  /**
   * Zeigt den Zustand: Kacheln der Fächer mit Konto markiert, im Kopf „Angemeldet als <Vorname>. Mein Konto · Abmelden“ (ohne Vorname „Du bist
   * angemeldet.“), „Dein Fach fehlt?“ nur für Lehrkräfte. `z` ist ein Zustand (oder, wie früher, nur die Liste der Fächer). Text nur über textContent.
   */
  function zeige(dokument, z, optionen) {
    if (Array.isArray(z)) z = { faecher: z, lehrkraft: false, vorname: null, fach: null };
    var kacheln = dokument.querySelectorAll("li[data-fach]");
    var gefunden = 0;
    for (var i = 0; i < kacheln.length; i++) {
      var fach = kacheln[i].getAttribute("data-fach");
      if (z.faecher.indexOf(fach) < 0) continue;
      kacheln[i].classList.add("hat-konto");
      gefunden++;
    }
    var kopf = dokument.querySelector("header");
    if (!kopf || !gefunden) return;
    if (dokument.body) dokument.body.classList.add("angemeldet");
    var zeile = dokument.createElement("p");
    zeile.className = "anmeldezustand";
    zeile.setAttribute("role", "status");
    var wer = dokument.createElement("span");
    wer.className = "wer";
    wer.textContent = z.vorname ? "Angemeldet als " + z.vorname + ". " : "Du bist angemeldet. ";
    zeile.appendChild(wer);
    // „Mein Konto“ im antwortenden Fach, wenn die Person dort ein Konto hat, sonst im ersten Fach mit Konto
    var kontoFach = z.fach && z.faecher.indexOf(z.fach) >= 0 ? z.fach : z.faecher[0];
    if (kontoFach) {
      var konto = dokument.createElement("a");
      konto.setAttribute("href", kontoFach + "/#/konto");
      konto.className = "konto";
      konto.textContent = "Mein Konto";
      zeile.appendChild(konto);
    }
    if (z.verwaltung) {
      var verwaltung = dokument.createElement("a");
      verwaltung.setAttribute("href", "verwaltung/");
      verwaltung.className = "konto verwaltung";
      verwaltung.textContent = "Verwaltung";
      if (kontoFach) {
        var vorTrenner = dokument.createElement("span");
        vorTrenner.className = "trenner";
        vorTrenner.textContent = " \u00b7 ";
        zeile.appendChild(vorTrenner);
      }
      zeile.appendChild(verwaltung);
    }
    var abmeldeFach = z.fach || kontoFach;
    if (abmeldeFach) {
      if (kontoFach) {
        // Trenner nur für Vorleser und Textansicht: sichtbar stehen zwei Knöpfe nebeneinander
        var trenner = dokument.createElement("span");
        trenner.className = "trenner";
        trenner.textContent = " \u00b7 ";
        zeile.appendChild(trenner);
      }
      var knopf = dokument.createElement("button");
      knopf.setAttribute("type", "button");
      knopf.className = "abmelden";
      knopf.textContent = "Abmelden";
      if (z.ueberall) symbol(dokument, knopf, ABMELDEN);
      var abmelder = (optionen && optionen.abmelden) || abmelden;
      var neuLaden = (optionen && optionen.neuLaden) || function () { if (global.location) global.location.reload(); };
      var ruhe = function () {
        knopf.disabled = false;
        knopf.textContent = "Abmelden";
        if (z.ueberall) symbol(dokument, knopf, ABMELDEN);
      };
      var los = function (ueberall) {
        knopf.disabled = true;
        knopf.textContent = "Einen Moment …";
        (ueberall ? abmelder(abmeldeFach, true) : abmelder(abmeldeFach)).then(function (ab) {
          if (ab !== false) return neuLaden();
          ruhe();
        }, function () {
          ruhe();
          zeile.setAttribute("data-fehler", "");
          var hinweis = dokument.createElement("span");
          hinweis.className = "abmelden-fehler";
          hinweis.textContent = " Abmelden hat nicht geklappt. Bitte versuch es nochmal.";
          zeile.appendChild(hinweis);
        });
      };
      knopf.addEventListener("click", function () { los(false); });
      zeile.appendChild(knopf);
      if (z.ueberall) zeile.appendChild(ueberallKnopf(dokument, z, los, optionen && optionen.frage));
      if (z.iserv) {
        var iserv = dokument.createElement("span");
        iserv.className = "iserv-bleibt";
        iserv.textContent = z.lehrkraft ? "IServ bleibt angemeldet. Auf einem geteilten Gerät dort auch abmelden." : "IServ bleibt angemeldet. Ist das Gerät nicht deins, melde dich dort auch ab.";
        zeile.appendChild(iserv);
      }
    }
    kopf.appendChild(zeile);
    // „Dein Fach fehlt?“ richtet sich an Lehrkräfte (Ideen-Board): nur für sie sichtbar
    if (z.lehrkraft) {
      var idee = dokument.querySelector(".idee");
      if (idee) idee.removeAttribute("hidden");
    }
  }

  // dieselben Symbole wie in Mein Konto und im Menü der Fächer (lucide: log-out, monitor-smartphone)
  var ABMELDEN = ["M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4", "m16 17 5-5-5-5", "M21 12H9"];
  var UEBERALL = ["M18 8V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h8", "M10 19v-3.96 3.15", "M7 19h5", "M18 12h2a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2z"];
  /** Symbol vor die Beschriftung eines Knopfs setzen */
  function symbol(dokument, knopf, pfade) {
    if (!dokument.createElementNS) return;
    var NS = "http://www.w3.org/2000/svg";
    var svg = dokument.createElementNS(NS, "svg");
    var werte = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", "stroke-width": "2", "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" };
    for (var k in werte) svg.setAttribute(k, werte[k]);
    for (var i = 0; i < pfade.length; i++) {
      var p = dokument.createElementNS(NS, "path");
      p.setAttribute("d", pfade[i]);
      svg.appendChild(p);
    }
    knopf.insertBefore(svg, knopf.firstChild);
  }

  /** „Überall abmelden“ (folgenreicher: alle Geräte), Symbol und Warnfarbe wie in Mein Konto; fragt vorher nach (Dialog aus sitzung.js, sonst der des Browsers) */
  function ueberallKnopf(dokument, z, los, frage) {
    var knopf = dokument.createElement("button");
    knopf.setAttribute("type", "button");
    knopf.className = "abmelden ueberall";
    knopf.textContent = "Überall abmelden";
    symbol(dokument, knopf, UEBERALL);
    knopf.addEventListener("click", function () {
      // erst beim Tippen nachsehen: Der Knopf steht manchmal schon da, bevor sitzung.js geladen ist
      var frag = frage || global.mericiFrageUeberall || function () { return Promise.resolve(global.confirm("Überall abmelden? Die Anmeldung endet in allen Fächern und auf allen Geräten.")); };
      frag({ lehrkraft: z.lehrkraft === true, iserv: z.iserv === true }).then(function (ja) { if (ja) los(true); });
    });
    return knopf;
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

  /** Fragt die Fächer der Reihe nach, bis eines einen Hinweis meldet (ein Fach ohne Hinweis beendet die Suche nicht); Ergebnis: der Text oder null */
  async function ermittleTestsystem(faecher, holen) {
    for (var i = 0; i < faecher.length; i++) {
      var antwort;
      try { antwort = await holen(faecher[i] + "/api/config"); } catch (e) { continue; }
      if (antwort && typeof antwort === "object" && typeof antwort.testsystemHinweis === "string" && antwort.testsystemHinweis.trim()) return antwort.testsystemHinweis;
    }
    return null;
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
    ermittleTestsystem(faecher, holeJson).then(function (hinweis) { if (hinweis) zeigeTestsystem(dokument, hinweis); }, function () { /* ohne Banner */ });
    // erste brauchbare Antwort samt Fach für sitzung.js (Haken, Hinweis nach dem Ablauf, Frage „Bist du noch da?“), auch wenn niemand angemeldet ist
    var holen = function (url) {
      return holeJson(url).then(function (antwort) {
        var m = /^([a-z-]+)\/api\/konto\/me$/.exec(url);
        if (m && !global.mericiKonto && antwort && typeof antwort === "object" && antwort.schicht === true) {
          global.mericiKonto = { fach: m[1], antwort: antwort };
          global.dispatchEvent(new Event("merici-konto"));
        }
        return antwort;
      });
    };
    ermittleZustand(faecher, holen).then(function (z) { if (z && z.faecher.length) zeige(dokument, z); }, function () { /* bleibt „nicht angemeldet“ */ });
  }

  var api = { auswerten: auswerten, zustand: zustand, ermittle: ermittle, ermittleZustand: ermittleZustand, ermittleTestsystem: ermittleTestsystem, zeige: zeige, zeigeTestsystem: zeigeTestsystem, abmelden: abmelden };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { starte(document); });
    else starte(document);
  }
  global.mericiAnmeldezustand = api;
})(typeof window !== "undefined" ? window : globalThis);
