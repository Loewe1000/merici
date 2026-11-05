import type { ReactNode } from "react";

/** Leerer Zustand: Symbol, ein Satz was fehlt, EINE Handlung (Button/Link als `action`). */
export function EmptyState({ icon, title, text, action }: { icon?: ReactNode; title: string; text?: ReactNode; action?: ReactNode }) {
  return (
    <div className="ui-empty">
      {icon && <span className="ui-empty__icon" aria-hidden="true">{icon}</span>}
      <strong className="ui-empty__title">{title}</strong>
      {text && <p className="ui-empty__text">{text}</p>}
      {action}
    </div>
  );
}
