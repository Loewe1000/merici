// Abmelden nach Inaktivität auf der Startseite (Plan einheitliche Anmeldung, Paket 19): Haken „Auf diesem Gerät angemeldet bleiben“ für Code und Fachkarten,
// Frage „Bist du noch da?“, Hinweis nach dem Ablauf und Abgleich mit Tabs der Fächer und der Verwaltung. Der Ablauf selbst steht in leerlauf-kern.js
// (packages/kern/src/leerlauf, dieselbe Datei wie in den Fächern). Den Anmeldezustand hat anmeldezustand.js schon geholt (Ereignis „merici-konto“).
// Der Verteiler liefert Skript, Stil und Haken nur, wenn ein Fach Konto-Sitzungen annimmt.
import { frageUeberall, hakenText, istApp, merkeHaken, rufeAndereTabs, starteWaechter, vorAbmelden } from "./leerlauf-kern.js";

const JSON_KOPF = { "Content-Type": "application/json", Accept: "application/json" };

/** Wer ist laut /api/konto/me angemeldet? Nur zum Vergleichen: Vorname und Fächer, keine Kennung */
const merkmal = (a) => (a && a.angemeldet === true ? JSON.stringify([a.vorname ?? "", (a.faecher ?? []).map((f) => [f.fach, f.rolle])]) : null);

async function hole(url, init) {
  const r = await fetch(url, { credentials: "same-origin", cache: "no-store", headers: { Accept: "application/json" }, ...init });
  if (!r.ok) throw new Error("status");
  return r.json();
}

// „Überall abmelden“ im Kopf (anmeldezustand.js): dieselbe Rückfrage wie in den Fächern
window.mericiFrageUeberall = (o) => frageUeberall(document, o);

function starte({ antwort, fach }) {
  const haken = [...document.querySelectorAll(".geraet-haken")];
  const app = istApp(window);
  const frist = Number(antwort.leerlaufMinuten) > 0;
  let bleiben = false;
  // Wert für code.js; ohne Frist nichts (Anfrage wie vorher)
  window.mericiGeraet = () => (!frist ? undefined : app ? "app" : bleiben ? "bleiben" : undefined);
  window.mericiRufe = rufeAndereTabs;
  merkeHaken(sessionStorage, false);

  if (antwort.angemeldet !== true) {
    if (antwort.abgelaufen === true) document.getElementById("leerlauf-hinweis")?.removeAttribute("hidden");
    if (!frist || app) return;
    for (const h of haken) {
      h.hidden = false;
      // der Haken über den Fachkarten gilt nicht für „Ich habe einen Anmeldecode“ (dort steht ein eigener)
      h.querySelector("small").textContent = (h.closest("form") ? "" : "Setz ihn, bevor du ein Fach wählst. ") + hakenText(Number(antwort.leerlaufMinuten));
      const feld = h.querySelector("input");
      feld.checked = false;
      feld.addEventListener("change", () => {
        bleiben = feld.checked;
        for (const x of haken) x.querySelector("input").checked = bleiben;
        // die Anmeldeseite des Fachs übernimmt ihn einmal (holeHaken)
        merkeHaken(sessionStorage, bleiben);
      });
    }
    // Zurück über den Verlauf: Haken wieder leer, er gilt nur für diese eine Anmeldung
    window.addEventListener("pageshow", (e) => { if (e.persisted) location.reload(); });
    return;
  }
  // „Abmelden“ im Kopf (anmeldezustand.js): andere Tabs erst sichern lassen, bei ungespeicherten Texten nachfragen
  window.mericiVorAbmelden = () => vorAbmelden(window);
  const vorher = merkmal(antwort);
  starteWaechter({
    name: antwort.vorname ?? null,
    lehrkraft: (antwort.faecher ?? []).some((f) => f.rolle === "teacher"),
    async frage(meldung) {
      if (meldung) return hole(`${fach}/api/konto/aktivitaet`, { method: "POST", headers: JSON_KOPF, body: JSON.stringify(meldung) });
      // ohne Kennung der Person: Inzwischen kann sich in einem anderen Tab jemand anderes angemeldet haben
      const [stand, jetzt] = await Promise.all([hole(`${fach}/api/konto/aktivitaet`), hole(`${fach}/api/konto/me`)]);
      const neu = merkmal(jetzt);
      if (neu === null) return { weg: jetzt.abgelaufen === true ? "leerlauf" : "abgemeldet" };
      return neu === vorher ? stand : { weg: "anderes-konto" };
    },
    async abmelden() {
      if (!(await vorAbmelden(window))) return;
      await hole(`${fach}/api/logout`, { method: "POST", headers: JSON_KOPF, body: "{}" });
      rufeAndereTabs();
      location.reload();
    },
    ende: () => location.reload(),
  });
  rufeAndereTabs();
}

/**
 * Nehmen nur einige Fächer Konto-Sitzungen an (gestaffeltes Einschalten), kann ein Fach ohne sie zuerst geantwortet haben: Dann zählt das erste Fach mit
 * Konto-Sitzung, nur dort gibt es die Frist. Sonst bleibt es bei der einen Antwort, ohne weitere Anfragen.
 */
async function waehle(erste) {
  if (erste.antwort.sitzungAn === true) return erste;
  for (const kachel of document.querySelectorAll("li[data-fach]")) {
    const fach = kachel.getAttribute("data-fach");
    if (!/^[a-z-]+$/.test(fach) || fach === erste.fach) continue;
    try {
      const antwort = await hole(`${fach}/api/konto/me`);
      if (antwort?.sitzungAn === true) return { fach, antwort };
    } catch { /* Fach gerade nicht erreichbar: das nächste */ }
  }
  return erste;
}
const beginne = () => waehle(window.mericiKonto).then(starte);

if (window.mericiKonto) void beginne();
else window.addEventListener("merici-konto", () => void beginne(), { once: true });
