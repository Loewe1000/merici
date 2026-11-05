// Warnung vor dem Verlassen des Editors mit ungespeicherten Änderungen: beim Schließen/Neuladen des Tabs (beforeunload)
// und beim Wechsel innerhalb der App (Klick auf einen Link, navigate() aus dem Code, Zurück-/Vorwärts-Taste des Browsers).
// Der Entwurf bleibt in jedem Fall im Browser liegen; die Rückfrage verhindert nur, dass man es versehentlich tut.
import { useEffect, useRef, useState } from "react";
import { ConfirmDialog } from "@schule/kern/src/ui/common";
import { navigate, setNavigateGuard } from "@app/src/ui/router";

/** Ziel einer Rückfrage: per Adresse (Link, navigate) oder per Browser-Verlauf (Zurück-Taste) */
type Pending = { kind: "link"; target: string } | { kind: "history"; url: string; state: unknown; delta: number };

const navPos = (state: unknown): number | null => {
  const pos = state && typeof state === "object" ? (state as { navPos?: unknown }).navPos : null;
  return typeof pos === "number" ? pos : null;
};

export function useLeaveGuard(active: boolean): { dialog: React.ReactNode; skip: () => void } {
  const [pending, setPending] = useState<Pending | null>(null);
  const activeRef = useRef(active);
  activeRef.current = active;
  /** nächster Wechsel ist gewollt (z. B. nach dem Löschen) */
  const skipRef = useRef(false);
  /** Adresse und Verlaufsposition des Editors – wird bei jedem Adresswechsel neu gelesen */
  const here = useRef({ hash: window.location.hash, pos: navPos(window.history.state) });

  useEffect(() => {
    if (!active) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [active]);

  useEffect(() => {
    const blocked = () => !activeRef.current || skipRef.current;
    // Klicks auf Links innerhalb der App (Brotkrumen, Menü …) abfangen, bevor der Router wechselt
    const onClick = (event: MouseEvent) => {
      if (blocked() || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
      const link = event.target instanceof Element ? event.target.closest("a[href^='#/']") : null;
      if (!link) return;
      const target = link.getAttribute("href")!;
      if (target === here.current.hash) return;
      event.preventDefault();
      setPending({ kind: "link", target });
    };
    // navigate() aus dem Code (Knöpfe, „Zurück“, Weiterleitungen)
    setNavigateGuard((target) => {
      if (blocked() || target === here.current.hash) return false;
      setPending({ kind: "link", target });
      return true;
    });
    // Zurück-/Vorwärts-Taste: „popstate“ kommt vor „hashchange“, also bevor der Router die Seite wechselt. Die Adresse wird dort
    // sofort auf den Editor gesetzt (der Router liest sie danach unverändert). Die Adresse des Eintrags, auf dem wir gelandet
    // sind, merken wir uns und stellen sie nach der Antwort wieder her – so bleibt der Verlauf der Vorseite heil.
    const onPop = (event: PopStateEvent) => {
      const next = window.location.hash;
      if (blocked() || next === here.current.hash) return;
      const pos = navPos(event.state);
      // Richtung: Unterschied der Verlaufspositionen (ohne Stempel: als „zurück“ behandeln)
      const delta = pos !== null && here.current.pos !== null ? pos - here.current.pos : -1;
      setPending({ kind: "history", url: window.location.href, state: event.state, delta: delta || -1 });
      const url = new URL(window.location.href);
      url.hash = here.current.hash;
      window.history.replaceState(event.state, "", url.href);
    };
    const onHash = () => { here.current = { hash: window.location.hash, pos: navPos(window.history.state) }; };
    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onPop);
    window.addEventListener("hashchange", onHash);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("hashchange", onHash);
      setNavigateGuard(null);
    };
  }, []);

  const cancel = () => {
    const p = pending;
    setPending(null);
    if (p?.kind !== "history") return;
    // wir stehen noch auf dem Eintrag der Vorseite (mit der Editor-Adresse): Adresse zurückgeben und in den Editor zurückgehen
    window.history.replaceState(p.state, "", p.url);
    window.history.go(-p.delta);
  };
  const leave = () => {
    const p = pending;
    skipRef.current = true;
    setPending(null);
    if (!p) return;
    if (p.kind === "link") { navigate(p.target); return; }
    window.history.replaceState(p.state, "", p.url);
    window.dispatchEvent(new HashChangeEvent("hashchange", { newURL: p.url }));
  };

  const dialog = pending ? (
    <ConfirmDialog
      title="Ungespeicherte Änderungen"
      text="Du hast Änderungen an dieser Übung noch nicht gespeichert. Sie bleiben als Entwurf in diesem Browser liegen, sind aber für andere nicht sichtbar."
      confirmLabel="Trotzdem verlassen"
      cancelLabel="Hier bleiben"
      safeDefault
      onCancel={cancel}
      onConfirm={leave}
    />
  ) : null;
  return { dialog, skip: () => { skipRef.current = true; } };
}
