// Bildreihe (t: "figrow"): kleine Darstellungen nebeneinander mit Namen darunter, am Handy zwei je Zeile;
// Gegenstandsbild (t: "object"): Illustration eines Alltagsgegenstands auf hellem Bildgrund (public/gegenstand/…).
// Bildspalte einer Tabelle (table.figs) nutzt FigCell.
import { useState, type ReactNode } from "react";
import type { Content } from "@app/src/content";
import { OBJECTS_INFO, objectSrc } from "../../content/objects";
import { RichText } from "@app/src/ui/content/richText";
import "./figrow.css";

type FigRowNode = Extract<Content, { t: "figrow" }>;
type ObjectNode = Extract<Content, { t: "object" }>;

export function FigRowView({ node, render }: { node: FigRowNode; render: (content: Content) => ReactNode }) {
  const cols = Math.max(1, Math.min(6, Math.round(node.cols ?? 4)));
  return (
    <div className="ct-figrow" role="list" style={{ ["--figrow-cols" as string]: String(Math.min(cols, node.items.length || 1)), ...(node.phoneCols === 1 ? { ["--figrow-phone-cols" as string]: "1" } : {}) }}>
      {node.items.map((item, index) => (
        <figure key={index} className="figrow-item" role="listitem">
          <div className="figrow-pic">{render(item.content)}</div>
          {item.label && <figcaption className="figrow-label"><RichText text={item.label} formulas /></figcaption>}
        </figure>
      ))}
    </div>
  );
}

/** kleine Darstellung in einer Tabellenzelle (Bildspalte table.figs) */
export function FigCell({ content, render }: { content: Content | null | undefined; render: (content: Content) => ReactNode }) {
  return <div className="ct-table-fig">{content ? render(content) : null}</div>;
}

export function ObjectView({ node }: { node: ObjectNode }) {
  const info = OBJECTS_INFO[node.name];
  const [failed, setFailed] = useState(false);
  const width = Math.min(Number(node.width) > 0 ? Number(node.width) : 160, 360);
  return (
    <figure className="ct-object" style={{ maxWidth: width }}>
      <div className="ct-object-pic">
        {info && !failed
          ? <img src={objectSrc(node.name)} alt={info.name.replace(/^(ein|eine|die|der|das) /, "")} loading="lazy" draggable={false} onError={() => setFailed(true)} />
          : <span className="ct-object-missing">{info?.name ?? node.name}</span>}
      </div>
      {node.label && <figcaption><RichText text={node.label} formulas /></figcaption>}
    </figure>
  );
}
