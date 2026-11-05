// Breiter Inhalt (Tabellen) mit Wischhinweis: Schatten-Rand dort, wo noch etwas verborgen ist, und „→ wischen“, bis
// das Kind einmal gewischt hat. Sonst wirkt eine abgeschnittene Tabelle wie ein Fehler.
import { useEffect, useRef, useState, type ReactNode } from "react";

export function ScrollX({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ left: false, right: false });
  const [swiped, setSwiped] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () => {
      const left = element.scrollLeft > 4;
      const right = element.scrollLeft + element.clientWidth < element.scrollWidth - 4;
      setEdge((now) => (now.left === left && now.right === right ? now : { left, right }));
    };
    measure();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(element);
    if (element.firstElementChild) observer?.observe(element.firstElementChild);
    return () => observer?.disconnect();
  }, []);
  const onScroll = () => {
    const element = ref.current;
    if (!element) return;
    const left = element.scrollLeft > 4;
    const right = element.scrollLeft + element.clientWidth < element.scrollWidth - 4;
    setEdge({ left, right });
    if (left) setSwiped(true);
  };
  const wrapClass = "ct-scroll-wrap" + (edge.left ? " more-left" : "") + (edge.right ? " more-right" : "") + (edge.right && !swiped ? " has-hint" : "");
  return (
    <div className={wrapClass}>
      <div ref={ref} className={"ct-scroll " + className} onScroll={onScroll} tabIndex={edge.left || edge.right ? 0 : undefined}>{children}</div>
      {/* unter der Tabelle (nicht darüber): verdeckt keine Zelle */}
      {edge.right && !swiped && <span className="ct-swipe-hint" aria-hidden="true">wischen →</span>}
    </div>
  );
}
