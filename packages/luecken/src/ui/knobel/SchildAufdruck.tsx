// Karte mit einem Namen, der unter eine Säule oder an ein Feld gehört
import type { AufdruckProps } from "./ansichten";
import "./ente.css";

export default function SchildAufdruck({ karte }: AufdruckProps) { return <span className="knb-aufdruck">{karte.text}</span>; }
