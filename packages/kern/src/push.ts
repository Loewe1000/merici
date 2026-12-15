// Mitteilungen (Web-Push) im Browser: Gerät anmelden, abmelden, Zustand. Server: packages/kern/server/push und /api/mail/geraet.
// Der Hintergrunddienst (/sw.js) kommt aus dem Kern (server/pwa.ts) und zeigt die Mitteilungen an.
//
// iPad/iPhone: Mitteilungen gibt es nur in der Web-App vom Home-Bildschirm (iPadOS 16.4+), nicht im Safari-Tab.

import { apiRequest } from "@app/src/api";
import { BASIS, mitBasis } from "./basis";
import type { MailSettings, PushDeviceBody } from "./shared/mail-types";
import type { KontoPushAboStand } from "./shared/konto-types";

export type PushState = "on" | "off" | "denied" | "ios-home" | "unsupported";

const isIos = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes("Macintosh") && navigator.maxTouchPoints > 1);
const isStandalone = () => window.matchMedia?.("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
/** iPad oder iPhone (auch iPadOS mit Desktop-Kennung): dort gehen Mitteilungen nur über die App vom Home-Bildschirm */
export const aufIos = isIos;
const supported = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

/** Hintergrunddienst holen (angemeldet beim Start, s. pwa.ts); notfalls jetzt anmelden. null = nicht verfügbar (z. B. unter Vite) */
async function registration(): Promise<ServiceWorkerRegistration | null> {
  if (!("serviceWorker" in navigator)) return null;
  try {
    const found = await navigator.serviceWorker.getRegistration(BASIS + "/");
    // nur der eigene Hintergrunddienst des Fachs: ohne ihn passt sonst der der Merici-App an der Wurzel (Bereich /, anderer Schlüssel)
    if (found && new URL(found.scope).pathname === BASIS + "/") return found;
    return await navigator.serviceWorker.register(mitBasis("/sw.js"), { scope: BASIS + "/" });
  } catch { return null; }
}

export async function currentSubscription(): Promise<PushSubscription | null> {
  if (!supported()) return null;
  const reg = await registration();
  return reg ? reg.pushManager.getSubscription().catch(() => null) : null;
}

export async function pushState(): Promise<PushState> {
  if (!supported()) return isIos() && !isStandalone() ? "ios-home" : "unsupported";
  if (Notification.permission === "denied") return "denied";
  return Notification.permission === "granted" && (await currentSubscription()) ? "on" : "off";
}

function keyBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const raw = atob(base64url.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (base64url.length % 4)) % 4));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

function deviceName(): string {
  const ua = navigator.userAgent;
  const os = /iPad/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1) ? "iPad" : /iPhone/.test(ua) ? "iPhone" : /Android/.test(ua) ? "Android" : /Mac OS X/.test(ua) ? "Mac" : /Windows/.test(ua) ? "Windows" : /CrOS/.test(ua) ? "Chromebook" : "Gerät";
  const browser = /Edg\//.test(ua) ? "Edge" : /Firefox\//.test(ua) ? "Firefox" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "";
  return browser ? `${os}, ${browser}` : os;
}

const bodyOf = (sub: PushSubscription): PushDeviceBody => {
  const json = sub.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } };
  return { endpoint: json.endpoint, keys: json.keys, device: deviceName() };
};

const sameKey = (sub: PushSubscription, wanted: Uint8Array) => {
  const current = sub.options.applicationServerKey ? new Uint8Array(sub.options.applicationServerKey) : null;
  return !!current && current.length === wanted.length && current.every((b, i) => b === wanted[i]);
};

/** Mitteilungen auf diesem Gerät erlauben (muss aus einem Tippen kommen); liefert die neuen Einstellungen oder einen Fehlertext */
export async function enablePush(publicKey: string): Promise<{ settings: MailSettings } | { error: string }> {
  if (!supported()) return { error: isIos() && !isStandalone() ? "Auf dem iPad geht das nur in der App vom Home-Bildschirm." : "Dieser Browser kann keine Mitteilungen." };
  const permission = await Notification.requestPermission();
  if (permission !== "granted") return { error: permission === "denied" ? "Mitteilungen sind im Browser blockiert. Du kannst sie in den Einstellungen des Browsers erlauben." : "Mitteilungen wurden nicht erlaubt." };
  const reg = await registration();
  if (!reg) return { error: "Der Hintergrunddienst fehlt. Lade die Seite neu und versuche es noch einmal." };
  try {
    await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    // mit einem anderen Schlüssel angemeldet (Server-Schlüssel gewechselt): neu anmelden
    const wanted = keyBytes(publicKey);
    if (sub && !sameKey(sub, wanted)) { await sub.unsubscribe(); sub = null; }
    sub ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: wanted });
    return { settings: await apiRequest<MailSettings>("POST", "/api/mail/geraet", bodyOf(sub)) };
  } catch (error) {
    return { error: (error as Error)?.message ? `Das hat nicht geklappt: ${(error as Error).message}` : "Das hat nicht geklappt." };
  }
}

/** Mitteilungen auf diesem Gerät ausschalten (Anmeldung beim Server und im Browser löschen) */
export async function disablePush(): Promise<MailSettings | null> {
  const sub = await currentSubscription();
  if (!sub) return null;
  const settings = await apiRequest<MailSettings>("DELETE", "/api/mail/geraet", { endpoint: sub.endpoint }).catch(() => null);
  await sub.unsubscribe().catch(() => undefined);
  return settings;
}

/** Angemeldetes Gerät beim Server auffrischen (falls der Server es vergessen hat oder es jetzt einer anderen Person gehört) */
export async function syncPush(): Promise<MailSettings | null> {
  const sub = Notification?.permission === "granted" ? await currentSubscription() : null;
  return sub ? apiRequest<MailSettings>("POST", "/api/mail/geraet", bodyOf(sub)).catch(() => null) : null;
}

export async function testPush(): Promise<string | null> {
  const sub = await currentSubscription();
  if (!sub) return "Dieses Gerät ist nicht angemeldet.";
  try { await apiRequest("POST", "/api/mail/geraet/probe", { endpoint: sub.endpoint }); return null; }
  catch (error) { return (error as Error)?.message ?? "Das hat nicht geklappt."; }
}

/** Beim Abmelden vom Konto: Gerät abmelden, damit die nächste Person am geteilten iPad nichts von dir bekommt. Wirft nie. */
export async function forgetPushDevice(): Promise<void> {
  try {
    const sub = await Promise.race([currentSubscription(), new Promise<null>((resolve) => setTimeout(() => resolve(null), 1500))]);
    if (!sub) return;
    await apiRequest("DELETE", "/api/mail/geraet", { endpoint: sub.endpoint }).catch(() => undefined);
    await sub.unsubscribe().catch(() => undefined);
  } catch { /* Abmelden geht trotzdem weiter */ }
  await forgetAppDevice();
}

/** Service Worker der Merici-App an der Wurzel (Bereich „/“), nur im gemeinsamen Container (BASIS gesetzt); sonst null. Wirft nie. */
async function wurzelRegistrierung(): Promise<ServiceWorkerRegistration | null> {
  try {
    if (!BASIS || !("serviceWorker" in navigator)) return null;
    const reg = await Promise.race([navigator.serviceWorker.getRegistration("/"), new Promise<undefined>((resolve) => setTimeout(() => resolve(undefined), 1500))]);
    return reg && new URL(reg.scope).pathname === "/" ? reg : null;
  } catch { return null; }
}

/**
 * Fächer, die auf diesem Gerät über die Merici-App als Ganzes Mitteilungen bekommen (Abo des Wurzel-Service-Workers, für die angemeldete
 * Person), oder null: keine Merici-App, kein Abo, Fach ohne Konto-Sitzung. Für den Hinweis auf doppelte Mitteilungen. Wirft nie.
 */
export async function appAboFaecher(): Promise<string[] | null> {
  try {
    if (!supported() || Notification.permission !== "granted") return null;
    const reg = await wurzelRegistrierung();
    const sub = reg ? await reg.pushManager.getSubscription().catch(() => null) : null;
    if (!sub) return null;
    const stand = await apiRequest<KontoPushAboStand>("POST", "/api/konto/push/stand", { endpoint: sub.endpoint }).catch(() => null);
    return stand?.abo ? stand.abo.faecher : null;
  } catch { return null; }
}

let letzteMeldung = 0;
/**
 * Zähler am Symbol der Merici-App: offene Hausaufgaben dieses Fachs an den Wurzel-Service-Worker melden, damit die Zahl auch sinkt, wenn das
 * Kind im Fach etwas erledigt (sonst stimmt sie erst nach der nächsten Mitteilung oder dem nächsten Öffnen der Startseite). Nur, wenn dieses
 * Fach im Abo der Merici-App gewählt ist; höchstens alle 30 Sekunden. Wirft nie.
 */
export async function meldeOffenAnMericiApp(): Promise<void> {
  try {
    if (!BASIS || Date.now() - letzteMeldung < 30_000) return;
    letzteMeldung = Date.now();
    const fach = BASIS.slice(1);
    const faecher = await appAboFaecher();
    if (!faecher?.includes(fach)) return;
    const reg = await wurzelRegistrierung();
    if (!reg?.active) return;
    const d = await apiRequest<{ offen: number }>("GET", "/api/mail/offen").catch(() => null);
    if (!d || typeof d.offen !== "number") return;
    reg.active.postMessage({ art: "stand", offen: { [fach]: d.offen } });
  } catch { /* ohne Zähler */ }
}

/**
 * Gerät der Merici-App als Ganzes (Service Worker an der Wurzel, nur im gemeinsamen Container unter /<fach>) beim Abmelden ebenfalls
 * abmelden: beim Server (/api/konto/push/abo, solange die Sitzung noch gilt) und, wenn der Server es bestätigt (entfernt), im Browser. Im
 * Einzel-Container (ohne BASIS) nichts. Wirft nie.
 */
async function forgetAppDevice(): Promise<void> {
  try {
    const reg = await wurzelRegistrierung();
    const sub = reg ? await reg.pushManager.getSubscription().catch(() => null) : null;
    if (!sub) return;
    const antwort = await apiRequest<KontoPushAboStand>("DELETE", "/api/konto/push/abo", { endpoint: sub.endpoint }).catch(() => null);
    // nur kündigen, wenn der Server das Abo wirklich abgemeldet hat: Ein Fach ohne Konto-Sitzung kennt die Konto-Person nicht, dort bliebe das
    // Abo auf dem Server stehen und die Mitteilungen der Merici-App wären nur im Browser still aus
    if (antwort?.entfernt === true) await sub.unsubscribe().catch(() => undefined);
  } catch { /* Abmelden geht trotzdem weiter */ }
}

/**
 * Beim Start der App (leise, wirft nie): Ist dieses Gerät für Mitteilungen angemeldet, beim Server auffrischen. Hat der Server
 * inzwischen andere Schlüssel (z. B. neu erzeugt), meldet sich das Gerät ohne Nachfrage neu an; die Erlaubnis bleibt ja bestehen.
 * Hat die Schule Mitteilungen ausgeschaltet, bleibt die Anmeldung im Browser liegen und wird beim Wiedereinschalten genutzt.
 */
export async function autoSyncPush(): Promise<void> {
  try {
    if (!supported() || Notification.permission !== "granted") return;
    let sub = await currentSubscription();
    if (!sub) return;
    const settings = await apiRequest<MailSettings>("GET", "/api/mail").catch(() => null);
    if (!settings?.push) return;   // nicht angemeldet oder Mitteilungen aus
    const wanted = keyBytes(settings.push.publicKey);
    if (!sameKey(sub, wanted)) {
      const reg = await registration();
      if (!reg) return;
      await sub.unsubscribe().catch(() => undefined);
      sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: wanted });
    }
    await apiRequest("POST", "/api/mail/geraet", bodyOf(sub)).catch(() => undefined);
  } catch { /* nächster Start versucht es wieder */ }
}
