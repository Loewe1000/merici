// Mitteilungen der Merici-App als Ganzes auf der Startseite (Plan einheitliche Anmeldung, Paket 16). Nur wenn der Verteiler das Fach der
// Anmeldung gesetzt hat (Meta „merici-push-fach“, wurzel-app.mjs) und die Person angemeldet ist (GET <fach>/api/konto/push, verfuegbar).
// Der Service Worker an der Wurzel (/sw.js, Bereich /) hält ein eigenes Push-Abo der Konto-Person; man wählt die Fächer, aus denen etwas
// kommen soll. Vorausgewählt sind die Fächer ohne eigene Fach-App mit Mitteilungen (GET <fach>/api/mail, push.devices), damit nichts doppelt
// kommt; ein Hinweis nennt die Fächer, die schon eine eigene App mit Mitteilungen haben.
// Ist das Abo im Browser noch da, beim Server aber nicht mehr (aufgeräumt nach einer Abmeldung, neues Geheimnis), meldet die Seite das Gerät
// für die angemeldete Person wieder an, mit der zuletzt hier gewählten Auswahl (localStorage) oder der Vorauswahl, wie syncPush bei den Fach-Abos.
// Dazu der Zähler am Symbol: offene Hausaufgaben der gewählten Fächer (GET <fach>/api/mail/offen), wo der Browser es kann.
// Der Abschnitt ist zu, bis man unter den Fachkacheln auf „Mitteilungen“ tippt. Im Safari-Tab auf iPad und iPhone heißt der Knopf „Als App nutzen“ und
// öffnet die Anleitung „Merici als App auf den Home-Bildschirm legen“ (drei Schritte, mit Grund). Kann der Browser keine Mitteilungen, fehlt der Knopf.
// Klassisches Skript (CSP: script-src 'self'), ohne eigene Abhängigkeiten. Die reinen Teile sind über module.exports testbar.
(function (global) {
  "use strict";
  var FACH = /^[a-z-]+$/;

  /** „Mathe“, „Mathe und Physik“, „Mathe, Physik und Musik“ */
  function aufzaehlung(namen) {
    if (namen.length <= 1) return namen[0] || "";
    return namen.slice(0, -1).join(", ") + " und " + namen[namen.length - 1];
  }

  /** Vorauswahl: Fächer der Person ohne eigene Fach-App mit Mitteilungen */
  function vorauswahl(faecher, mitFachAbo) {
    var aus = [];
    for (var i = 0; i < faecher.length; i++) if (mitFachAbo.indexOf(faecher[i]) < 0) aus.push(faecher[i]);
    return aus;
  }

  /** Hinweis auf Fächer, die schon eine eigene App mit Mitteilungen haben (Namen); leer, wenn es keine gibt */
  function hinweisText(namen) {
    if (!namen.length) return "";
    var erster = namen.length === 1
      ? "Für " + namen[0] + " bekommst du schon Mitteilungen über die " + namen[0] + "-App."
      : "Für " + aufzaehlung(namen) + " bekommst du schon Mitteilungen über die Apps dieser Fächer.";
    return erster + " Wenn du " + aufzaehlung(namen) + " hier auch wählst, kommt alles doppelt.";
  }

  /**
   * Auswahl für eine erneute Anmeldung (Abo im Browser da, beim Server unbekannt: aufgeräumt nach dem Abmelden, neuer Schlüssel): die zuletzt
   * auf diesem Gerät gewählten Fächer, soweit die Person sie hat, sonst die Vorauswahl
   */
  function wiederAuswahl(gemerkt, faecher, mitFachAbo) {
    var liste = Array.isArray(gemerkt) ? gemerkt.filter(function (f) { return typeof f === "string" && faecher.indexOf(f) >= 0; }) : null;
    return liste && liste.length ? liste : vorauswahl(faecher, mitFachAbo);
  }

  /** Summe offener Hausaufgaben aus { fach: Zahl } */
  function summe(stand) {
    var n = 0;
    for (var fach in stand) if (Object.prototype.hasOwnProperty.call(stand, fach) && typeof stand[fach] === "number" && stand[fach] > 0) n += Math.floor(stand[fach]);
    return n;
  }

  /** Antwort von GET <fach>/api/konto/push: versendet dieses Fach an die Merici-App mit demselben Schlüssel? */
  function versendet(d, publicKey) {
    return !!d && d.verfuegbar === true && d.publicKey === publicKey;
  }

  function schluessel(b64url) {
    var roh = atob(b64url.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((b64url.length + 3) % 4));
    var aus = new Uint8Array(roh.length);
    for (var i = 0; i < roh.length; i++) aus[i] = roh.charCodeAt(i);
    return aus;
  }

  function gleicherSchluessel(abo, gewuenscht) {
    var jetzt = abo.options && abo.options.applicationServerKey ? new Uint8Array(abo.options.applicationServerKey) : null;
    if (!jetzt || jetzt.length !== gewuenscht.length) return false;
    for (var i = 0; i < jetzt.length; i++) if (jetzt[i] !== gewuenscht[i]) return false;
    return true;
  }

  function geraeteName(ua, touch) {
    var os = /iPad/.test(ua) || (ua.indexOf("Macintosh") >= 0 && touch > 1) ? "iPad" : /iPhone/.test(ua) ? "iPhone" : /Android/.test(ua) ? "Android" : /Mac OS X/.test(ua) ? "Mac" : /Windows/.test(ua) ? "Windows" : /CrOS/.test(ua) ? "Chromebook" : "Gerät";
    return os + ", Merici-App";
  }

  function istIos() { return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.userAgent.indexOf("Macintosh") >= 0 && navigator.maxTouchPoints > 1); }
  function eigenstaendig() { return (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true; }
  function kannPush() { return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window; }

  function anfrage(methode, url, koerper) {
    var abbruch = typeof AbortController === "function" ? new AbortController() : null;
    var uhr = abbruch ? setTimeout(function () { abbruch.abort(); }, 8000) : null;
    var opt = { method: methode, credentials: "same-origin", cache: "no-store", headers: { Accept: "application/json" }, signal: abbruch ? abbruch.signal : undefined };
    if (koerper !== undefined) { opt.headers["Content-Type"] = "application/json"; opt.body = JSON.stringify(koerper); }
    return fetch(url, opt).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (daten) {
        if (!r.ok) { var e = new Error((daten && daten.error) || "Das hat nicht geklappt."); e.status = r.status; throw e; }
        return daten;
      });
    }).finally(function () { if (uhr) clearTimeout(uhr); });
  }

  /** Schritte der Anleitung zum Home-Bildschirm (iPad, iPhone im Safari-Tab) */
  var SCHRITTE = [
    "Tippe in Safari auf Teilen (das Quadrat mit dem Pfeil nach oben).",
    "Wähle „Zum Home-Bildschirm“ und tippe auf „Hinzufügen“.",
    "Öffne Merici über das neue Symbol. Tippe dort unter den Fächern auf „Mitteilungen“.",
  ];

  var SPEICHER = "merici-mitteilungen-faecher";
  function merke(faecher) { try { localStorage.setItem(SPEICHER, JSON.stringify(faecher)); } catch (e) { /* ohne Speicher */ } }
  function gemerkt() { try { return JSON.parse(localStorage.getItem(SPEICHER) || "null"); } catch (e) { return null; } }

  function starte(dokument) {
    var meta = dokument.querySelector('meta[name="merici-push-fach"]');
    var apiFach = meta && FACH.test(meta.content || "") ? meta.content : null;
    var teil = dokument.getElementById("mitteilungen");
    if (!apiFach || !teil) return;
    var oeffnen = dokument.getElementById("mitteilungen-oeffnen");
    if (!oeffnen) return;
    oeffnen.addEventListener("click", function () {
      teil.hidden = !teil.hidden;
      oeffnen.setAttribute("aria-expanded", String(!teil.hidden));
      if (!teil.hidden) teil.scrollIntoView({ block: "nearest" });
    });
    function biete(name) { oeffnen.textContent = name; oeffnen.hidden = false; }
    var basis = apiFach + "/api/konto/push";
    var el = function (id) { return dokument.getElementById("mitteilungen-" + id); };
    var text = el("text"), feld = el("faecher"), hinweis = el("hinweis"), meldung = el("meldung");
    var knopf = { an: el("an"), probe: el("probe"), aus: el("aus") };
    var stand = null, abo = null, registrierung = null, beschaeftigt = false;

    function zeigeKnoepfe(liste) { for (var k in knopf) if (knopf[k]) knopf[k].hidden = liste.indexOf(k) < 0; }
    function melde(t, fehler) { meldung.textContent = t || ""; meldung.style.color = fehler ? "var(--bad)" : ""; }
    function gewaehlt() {
      var aus = [];
      var kaestchen = feld.querySelectorAll("input[type=checkbox]");
      for (var i = 0; i < kaestchen.length; i++) if (kaestchen[i].checked) aus.push(kaestchen[i].value);
      return aus;
    }
    /** Doppelt kommt nur, was hier gewählt ist und im Fach schon eine eigene App hat */
    function zeigeHinweis() {
      var wahl = gewaehlt();
      hinweis.textContent = hinweisText(stand.faecher.filter(function (f) { return wahl.indexOf(f.fach) >= 0 && stand.mitFachAbo.indexOf(f.fach) >= 0; }).map(function (f) { return f.name; }));
      hinweis.hidden = !hinweis.textContent;
    }
    function baueFaecher(auswahl) {
      var alt = feld.querySelectorAll("label");
      for (var i = 0; i < alt.length; i++) alt[i].remove();
      for (var j = 0; j < stand.faecher.length; j++) {
        var f = stand.faecher[j];
        var label = dokument.createElement("label");
        var box = dokument.createElement("input");
        box.type = "checkbox";
        box.value = f.fach;
        box.checked = auswahl.indexOf(f.fach) >= 0;
        label.appendChild(box);
        label.appendChild(dokument.createTextNode(f.name));
        feld.appendChild(label);
      }
      feld.hidden = false;
      zeigeHinweis();
    }
    function aboKoerper(sub, faecher) {
      var j = sub.toJSON();
      return { endpoint: j.endpoint, keys: j.keys, device: geraeteName(navigator.userAgent, navigator.maxTouchPoints || 0), faecher: faecher };
    }
    function zaehlerAuffrischen() {
      if (!abo || !abo.faecher.length) return;
      Promise.all(abo.faecher.map(function (fach) {
        return anfrage("GET", fach + "/api/mail/offen").then(function (d) { return [fach, typeof d.offen === "number" ? d.offen : 0]; }, function () { return [fach, null]; });
      })).then(function (paare) {
        var offen = {};
        for (var i = 0; i < paare.length; i++) if (paare[i][1] !== null) offen[paare[i][0]] = paare[i][1];
        var n = summe(offen);
        try { if ("setAppBadge" in navigator) { if (n > 0) navigator.setAppBadge(n); else navigator.clearAppBadge(); } } catch (e) { /* ohne Zähler */ }
        if (registrierung && registrierung.active) registrierung.active.postMessage({ art: "stand", offen: offen });
      });
    }
    function zeigeAn() {
      merke(abo.faecher);
      text.textContent = "Eingeschaltet. Sie kommen auch, wenn Merici geschlossen ist, aber nicht zwischen 21 und 7 Uhr.";
      baueFaecher(abo.faecher);
      zeigeKnoepfe(["probe", "aus"]);
      zaehlerAuffrischen();
    }
    function zeigeAus(vorschlag) {
      text.textContent = "Zum Beispiel bei neuen Hausaufgaben, auch wenn Merici geschlossen ist."
        + (typeof Notification !== "undefined" && Notification.permission === "default" ? " Danach fragt dich dein Browser noch einmal." : "");
      baueFaecher(vorschlag);
      zeigeKnoepfe(["an"]);
    }
    function sicher(aktion) {
      return function () {
        if (beschaeftigt) return;
        beschaeftigt = true;
        // gesperrt verliert das Kästchen den Fokus (Tastatur, Vorleser): danach zurückgeben
        var fokus = feld.contains(dokument.activeElement) ? dokument.activeElement.value : null;
        feld.disabled = true;
        for (var k in knopf) if (knopf[k]) knopf[k].disabled = true;
        melde("");
        Promise.resolve().then(aktion).catch(function (e) { melde((e && e.message) || "Das hat nicht geklappt.", true); }).finally(function () {
          beschaeftigt = false;
          feld.disabled = false;
          feld.querySelectorAll("input").forEach(function (i) { if (fokus !== null && i.value === fokus) i.focus(); });
          for (var k in knopf) if (knopf[k]) knopf[k].disabled = false;
        });
      };
    }

    knopf.an.addEventListener("click", sicher(async function () {
      var faecher = gewaehlt();
      if (!faecher.length) { melde("Wähle mindestens ein Fach.", true); return; }
      var erlaubt = await Notification.requestPermission();
      if (erlaubt !== "granted") { melde(erlaubt === "denied" ? "Mitteilungen sind blockiert. Du kannst sie in den Einstellungen erlauben." : "Mitteilungen wurden nicht erlaubt.", true); return; }
      registrierung = registrierung || await navigator.serviceWorker.register("/sw.js", { scope: "/" });
      await navigator.serviceWorker.ready;
      var gewuenscht = schluessel(stand.publicKey);
      var sub = await registrierung.pushManager.getSubscription();
      if (sub && !gleicherSchluessel(sub, gewuenscht)) { await sub.unsubscribe(); sub = null; }
      sub = sub || await registrierung.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: gewuenscht });
      abo = (await anfrage("POST", basis + "/abo", aboKoerper(sub, faecher))).abo;
      if (!abo) throw new Error("Das hat nicht geklappt.");
      zeigeAn();
      melde("Mitteilungen sind auf diesem Gerät eingeschaltet.");
    }));
    // Eingeschaltet wird jede Änderung der Auswahl gleich gespeichert
    var speichere = sicher(async function () {
      var faecher = gewaehlt();
      try {
        if (!faecher.length) throw new Error("Mindestens ein Fach muss gewählt sein. Sonst tippe auf „Ausschalten“.");
        var sub = registrierung && await registrierung.pushManager.getSubscription();
        if (!sub) throw new Error("Dieses Gerät ist nicht mehr angemeldet. Lade die Seite neu.");
        var neu = (await anfrage("POST", basis + "/abo", aboKoerper(sub, faecher))).abo;
        if (!neu) throw new Error("Das hat nicht geklappt.");
        abo = neu;
      } catch (e) {
        baueFaecher(abo.faecher); // zurück auf das, was wirklich gilt
        throw e;
      }
      merke(abo.faecher);
      zaehlerAuffrischen();
      melde("Gespeichert.");
    });
    feld.addEventListener("change", function () { zeigeHinweis(); if (abo) speichere(); });
    knopf.probe.addEventListener("click", sicher(async function () {
      var sub = registrierung && await registrierung.pushManager.getSubscription();
      if (!sub) throw new Error("Dieses Gerät ist nicht angemeldet.");
      await anfrage("POST", basis + "/probe", { endpoint: sub.endpoint });
      melde("Test-Mitteilung gesendet. Sie sollte gleich erscheinen.");
    }));
    knopf.aus.addEventListener("click", sicher(async function () {
      var sub = registrierung && await registrierung.pushManager.getSubscription();
      if (sub) {
        await anfrage("DELETE", basis + "/abo", { endpoint: sub.endpoint }).catch(function () { return null; });
        await sub.unsubscribe().catch(function () { return false; });
      }
      abo = null;
      try { if ("clearAppBadge" in navigator) navigator.clearAppBadge(); } catch (e) { /* ohne Zähler */ }
      zeigeAus(vorauswahl(stand.faecher.map(function (f) { return f.fach; }), stand.mitFachAbo));
      melde("Auf diesem Gerät ausgeschaltet.");
    }));

    (async function () {
      try { stand = await anfrage("GET", basis); } catch (e) { return; }
      if (!stand || stand.verfuegbar !== true || !Array.isArray(stand.faecher) || !stand.faecher.length || typeof stand.publicKey !== "string") return;
      stand.faecher = stand.faecher.filter(function (f) { return f && typeof f.fach === "string" && FACH.test(f.fach); });
      // nur Fächer, die selbst an die Merici-App versenden (Konto-Sitzung dort an, Mitteilungen dort eingeschaltet, derselbe Schlüssel)
      var bereit = await Promise.all(stand.faecher.map(function (f) {
        if (f.fach === apiFach) return true;
        return anfrage("GET", f.fach + "/api/konto/push").then(function (d) { return versendet(d, stand.publicKey); }, function () { return false; });
      }));
      stand.faecher = stand.faecher.filter(function (f, i) { return bereit[i]; });
      if (!stand.faecher.length) return;
      // Fächer, die schon eine eigene App mit Mitteilungen haben (Geräte der Person im Fach); ein Fach, das nicht antwortet, zählt nicht
      var mitFachAbo = [];
      await Promise.all(stand.faecher.map(function (f) {
        return anfrage("GET", f.fach + "/api/mail").then(function (d) { if (d && d.push && d.push.devices > 0) mitFachAbo.push(f.fach); }, function () { /* unbekannt */ });
      }));
      stand.mitFachAbo = mitFachAbo;
      if (!kannPush()) {
        if (istIos() && !eigenstaendig()) {
          // Anleitung statt Mitteilungen: eigener Titel, drei Schritte
          dokument.getElementById("mitteilungen-titel").textContent = "Merici als App auf den Home-Bildschirm legen";
          text.textContent = "Dann kommen Mitteilungen aus deinen Fächern auch auf dem iPad oder iPhone an, zum Beispiel zu neuen Hausaufgaben.";
          var liste = el("schritte");
          for (var nr = 0; nr < SCHRITTE.length; nr++) {
            var punkt = dokument.createElement("li");
            punkt.textContent = SCHRITTE[nr];
            liste.appendChild(punkt);
          }
          liste.hidden = false;
          biete("Als App nutzen");
        }
        return;
      }
      biete("Mitteilungen");
      // Verweis auf „Mein Konto“ (welche Mitteilungen, je Fach abweichen): im Fach der Anmeldung
      var verweis = el("konto");
      var verweisLink = verweis && verweis.querySelector("a");
      if (verweisLink) { verweisLink.setAttribute("href", apiFach + "/#/konto"); verweis.hidden = false; }
      if (Notification.permission === "denied") {
        text.textContent = istIos()
          ? "Mitteilungen sind für Merici blockiert. Erlaube sie in den Einstellungen des Geräts: Einstellungen, Mitteilungen, dann Merici."
          : "Mitteilungen sind für Merici blockiert. Erlaube sie in den Website-Einstellungen des Browsers (meist über das Schloss neben der Adresse).";
        return;
      }
      try {
        registrierung = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
        var sub = Notification.permission === "granted" ? await registrierung.pushManager.getSubscription() : null;
        var gewuenscht = schluessel(stand.publicKey);
        var neuerSchluessel = false;
        if (sub && !gleicherSchluessel(sub, gewuenscht)) {
          // neuer Schlüssel auf dem Server (neues Geheimnis): mit dem neuen Schlüssel neu anmelden, die Erlaubnis bleibt ja bestehen
          await sub.unsubscribe().catch(function () { return false; });
          await navigator.serviceWorker.ready;
          sub = await registrierung.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: gewuenscht });
          neuerSchluessel = true;
        }
        if (sub) {
          // beim Server auffrischen (Gerät gehört der angemeldeten Person); die gewählten Fächer bleiben
          abo = neuerSchluessel ? null : (await anfrage("POST", basis + "/stand", { endpoint: sub.endpoint })).abo;
          if (abo) abo = (await anfrage("POST", basis + "/abo", aboKoerper(sub, abo.faecher))).abo;
          else {
            // Kennt der Server das Gerät nicht (mehr), etwa weil das Aufräumen es nach einer Abmeldung schon gelöscht hat, oder gehört es einer
            // anderen Person (geteiltes iPad): wieder anmelden, für die jetzt angemeldete Person, mit der zuletzt hier gewählten Auswahl. Das
            // Gerät gehört auf dem Server ohnehin der jetzt angemeldeten Person; nichts kommt mehr für die vorige.
            var auswahl = wiederAuswahl(gemerkt(), stand.faecher.map(function (f) { return f.fach; }), mitFachAbo);
            if (auswahl.length) abo = (await anfrage("POST", basis + "/abo", aboKoerper(sub, auswahl))).abo;
            else await sub.unsubscribe().catch(function () { return false; });
          }
        }
      } catch (e) { abo = null; }
      if (abo) zeigeAn();
      else zeigeAus(vorauswahl(stand.faecher.map(function (f) { return f.fach; }), mitFachAbo));
    })();
  }

  var api = { versendet: versendet, aufzaehlung: aufzaehlung, vorauswahl: vorauswahl, wiederAuswahl: wiederAuswahl, hinweisText: hinweisText, summe: summe, geraeteName: geraeteName };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { starte(document); });
    else starte(document);
  }
  global.mericiMitteilungen = api;
})(typeof window !== "undefined" ? window : globalThis);
