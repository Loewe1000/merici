// Mitteilungen (Web-Push) im Browser: Gerät anmelden, abmelden, Zustand. Server: packages/kern/server/push und /api/mail/geraet.
// Der Hintergrunddienst (/sw.js) kommt aus dem Kern (server/pwa.ts) und zeigt die Mitteilungen an.
//
// iPad/iPhone: Mitteilungen gibt es nur in der Web-App vom Home-Bildschirm (iPadOS 16.4+), nicht im Safari-Tab.

import { apiRequest } from "@app/src/api";
import { BASIS, mitBasis } from "./basis";
import type { MailSettings, PushDeviceBody } from "./shared/mail-types";

export type PushState = "on" | "off" | "denied" | "ios-home" | "unsupported";

const isIos = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes("Macintosh") && navigator.maxTouchPoints > 1);
const isStandalone = () => window.matchMedia?.("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
const supported = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

/** Hintergrunddienst holen (angemeldet beim Start, s. pwa.ts); notfalls jetzt anmelden. null = nicht verfügbar (z. B. unter Vite) */
async function registration(): Promise<ServiceWorkerRegistration | null> {
  if (!("serviceWorker" in navigator)) return null;
  try {
    const found = await navigator.serviceWorker.getRegistration(BASIS + "/");
    if (found) return found;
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
