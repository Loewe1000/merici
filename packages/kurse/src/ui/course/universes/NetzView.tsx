import { useEffect, useMemo, useRef, useState } from "react";
import { createState } from "../../../course/engine";
import {
  fertigerSpeicher,
  salat,
  teile,
  type NetzEreignis,
  type NetzPaket,
  type NetzSetup,
  type NetzState,
} from "../../../course/universes/netz";
import type { UniverseViewProps } from "./UniverseView";
import "./netz.css";

/**
 * Netzwerkzentrale: Netzplan als SVG (Knoten, Leitungen, Umschläge, die beim Weiterleiten wandern), darunter je nach
 * Aufgabe Tabellen, Nachrichtenstreifen oder das Verbindungsprotokoll. Die Ansicht rechnet nichts nach: Sie zeigt
 * den Zustand der Welt und das letzte Ereignis (`state.letzte`).
 */

interface Box {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: "queue" | "router" | "switch" | "host" | "net" | "internet" | "client" | "dns" | "server" | "cache" | "trash" | "peer";
  title: string;
  lines?: string[];
  /** Flacher Kasten: Titel und Zeile rücken zusammen. */
  flach?: boolean;
}
interface Plan {
  w: number;
  h: number;
  boxes: Box[];
  wires: [string, string][];
  /** Kleine Nummern an den Leitungen (Anschlüsse). */
  tags: { x: number; y: number; text: string }[];
}
type Anim = { ev: NetzEreignis; t: number } | null;

const W = 560;
const centre = (box: Box): [number, number] => [box.x + box.w / 2, box.y + box.h / 2];
const cut = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);
const LEFT = new Set<Box["kind"]>(["queue", "server", "dns", "cache"]);

// ------------------------------------------------------------------ Pläne

function portsPlan(setup: NetzSetup, state: NetzState): Plan {
  const ports = setup.ports ?? [];
  const n = ports.length;
  const rowH = 54;
  const h = Math.max(250, n * rowH + 20);
  const verwirft = !!(setup.sperre || setup.tracker || state.queue.some((p) => p.ttl !== undefined));
  const cy = h / 2;
  const front = state.queue[state.pos];
  const waiting = state.queue.length - state.pos;
  const boxes: Box[] = [
    {
      id: "eingang",
      x: 2,
      y: cy - 52,
      w: 166,
      h: 104,
      kind: "queue",
      title: waiting > 0 ? `Eingang (${waiting})` : "Eingang leer",
      lines: front
        ? [`An ${front.ziel}`, `Von ${front.absender}`, ...(front.ttl !== undefined ? [`TTL ${front.ttl}`] : [])]
        : ["kein Paket"],
    },
    {
      id: "geraet",
      x: 214,
      y: cy - 40,
      w: 96,
      h: 80,
      kind: setup.art === "router" ? "router" : "switch",
      title: setup.art === "router" ? "Router" : "Switch",
    },
  ];
  const wires: Plan["wires"] = [["eingang", "geraet"]];
  const tags: Plan["tags"] = [];
  ports.forEach((p, i) => {
    const y = (h - n * rowH) / 2 + i * rowH + 4;
    const base = { id: `p${i + 1}`, x: 404, y, w: 152, h: 46, flach: true };
    const zeile = ports.slice(0, i).filter((q) => q.netz).length;
    const box: Box = p.internet
      ? { ...base, kind: "internet", title: "Internet", lines: ["alle anderen Ziele"] }
      : p.netz
        ? {
            ...base,
            kind: "net",
            title: p.name,
            lines: [setup.art === "router" ? `Zeile ${zeile}: ${p.netz}` : `Netz ${p.netz}`],
          }
        : { ...base, kind: "host", title: p.name, lines: [p.hosts?.[0] ?? ""] };
    boxes.push(box);
    wires.push(["geraet", box.id]);
    const [, by] = centre(box);
    tags.push({ x: 310 + (404 - 310) * 0.3, y: cy + (by - cy) * 0.3, text: String(i + 1) });
  });
  if (verwirft) {
    boxes.push({ id: "papierkorb", x: 214, y: h - 44, w: 96, h: 40, kind: "trash", title: "Verworfen" });
    wires.push(["geraet", "papierkorb"]);
  }
  return { w: W, h, boxes, wires, tags };
}

function clientPlan(setup: NetzSetup, state: NetzState): Plan {
  const servers = setup.server ?? [];
  const h = 250;
  const dnsLines = servers.slice(0, 4).map((s) => `${cut(s.name, 20)} ${s.ip}`);
  const gemerkt = Object.entries(state.cache);
  const cache = fertigerSpeicher(setup);
  const boxes: Box[] = [
    { id: "client", x: 6, y: 100, w: 120, h: 68, kind: "client", title: "Client", lines: ["dein Programm"] },
    { id: "dns", x: 140, y: 4, w: 262, h: 36 + dnsLines.length * 21, kind: "dns", title: "DNS-Server", lines: dnsLines },
    ...servers.map(
      (s, i): Box => ({
        id: `s${i}`,
        x: 410,
        y: (h - servers.length * 66) / 2 + i * 66 + 4,
        w: 148,
        h: 58,
        kind: "server",
        title: cut(s.name, 20),
        lines: [s.ip],
      }),
    ),
  ];
  const wires: Plan["wires"] = [["client", "dns"], ...servers.map((_, i): [string, string] => ["client", `s${i}`])];
  if (cache) {
    boxes.push({
      id: "cache",
      x: 140,
      y: 146,
      w: 262,
      h: 102,
      kind: "cache",
      title: "Zwischenspeicher",
      lines: gemerkt.length ? gemerkt.slice(0, 3).map(([key, text]) => `${cut(key, 9)}: ${cut(text, 22)}`) : ["noch leer"],
    });
    wires.push(["client", "cache"]);
  }
  return { w: W, h, boxes, wires, tags: [] };
}

function serverPlan(setup: NetzSetup, state: NetzState): Plan {
  const anfragen = setup.anfragen ?? [];
  const tabelle = setup.tabelle ?? [];
  const start = Math.max(0, Math.min(state.pos - 1, anfragen.length - 8));
  const shown = anfragen.slice(start, start + 8);
  const dhcp = setup.dienst === "dhcp";
  const eintraege = dhcp ? Object.entries(state.vergeben).map(([name, ip]) => ({ name, text: ip })) : tabelle;
  const rows = Math.max(shown.length, eintraege.length);
  const boxes: Box[] = [
    {
      id: "anfragen",
      x: 6,
      y: 10,
      w: 190,
      h: 40 + shown.length * 21,
      kind: "queue",
      title: `Anfragen (${anfragen.length - state.pos} offen)`,
      lines: shown.map((a, i) => `${start + i === state.pos ? "▶ " : start + i < state.pos ? "✓ " : "· "}${cut(a, 20)}`),
    },
    {
      id: "server",
      x: 290,
      y: 10,
      w: 264,
      h: 40 + Math.max(1, eintraege.length) * 21,
      kind: "server",
      title: dhcp ? "DHCP-Server: vergeben" : setup.dienst === "dns" ? "DNS-Server" : "Webserver",
      lines: eintraege.length
        ? eintraege.map((t) => `${cut(t.name, dhcp ? 14 : 13)} → ${cut(t.text, dhcp ? 15 : 18)}`)
        : ["noch keine Adresse"],
    },
  ];
  return { w: W, h: Math.max(200, 56 + rows * 21), boxes, wires: [["anfragen", "server"]], tags: [] };
}

function transportPlan(setup: NetzSetup, state: NetzState): Plan {
  const empfang = setup.art === "empfangen";
  const boxes: Box[] = [
    { id: "sender", x: 6, y: 24, w: 124, h: 84, kind: "peer", title: "Sender", lines: empfang ? ["schickt Pakete"] : ["dein Programm"] },
    { id: "netz", x: 218, y: 24, w: 124, h: 84, kind: "internet", title: "Netz", lines: ["Wege ändern sich"] },
    {
      id: "empfaenger",
      x: 430,
      y: 24,
      w: 124,
      h: 84,
      kind: "peer",
      title: "Empfänger",
      lines: empfang ? ["dein Programm"] : [`${Object.keys(state.gesendet).length} Pakete da`],
    },
  ];
  const wires: Plan["wires"] = [
    ["sender", "netz"],
    ["netz", "empfaenger"],
  ];
  return { w: W, h: 132, boxes, wires, tags: [] };
}

function planFor(setup: NetzSetup, state: NetzState): Plan | undefined {
  switch (setup.art) {
    case "switch":
    case "router":
    case "lernen":
      return portsPlan(setup, state);
    case "client":
      return clientPlan(setup, state);
    case "server":
      return serverPlan(setup, state);
    case "senden":
    case "empfangen":
      return transportPlan(setup, state);
    default:
      return undefined;
  }
}

// ------------------------------------------------------------------ Animation

const reduced = () =>
  typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** Punkt auf dem Linienzug nach dem Anteil `t` (0 bis 1) seiner Länge. */
function along(points: [number, number][], t: number): [number, number] {
  if (points.length === 1) return points[0];
  const lengths = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]));
  let rest = t * lengths.reduce((a, b) => a + b, 0);
  for (let i = 0; i < lengths.length; i++) {
    if (rest <= lengths[i] || i === lengths.length - 1) {
      const k = lengths[i] ? Math.min(1, rest / lengths[i]) : 1;
      return [points[i][0] + (points[i + 1][0] - points[i][0]) * k, points[i][1] + (points[i + 1][1] - points[i][1]) * k];
    }
    rest -= lengths[i];
  }
  return points[points.length - 1];
}

/** Spielt neue Ereignisse (`state.letzte`) als wandernden Umschlag ab und meldet währenddessen „beschäftigt“. */
function useEnvelope(
  letzte: NetzEreignis | undefined,
  steps: number,
  speed: number,
  enabled: boolean,
  onBusy: (busy: boolean) => void,
): Anim {
  const [anim, setAnim] = useState<Anim>(null);
  const shown = useRef(0);
  const speedRef = useRef(speed);
  speedRef.current = speed;
  useEffect(() => {
    if (!enabled || !letzte || steps === 0) {
      shown.current = letzte?.n ?? 0;
      setAnim(null);
      return undefined;
    }
    if (letzte.n === shown.current) return undefined;
    shown.current = letzte.n;
    if (reduced()) {
      setAnim({ ev: letzte, t: 1 });
      return undefined;
    }
    const duration = Math.max(420, (letzte.route.length - 1) * 460) / Math.max(speedRef.current, 0.25);
    const start = performance.now();
    let frame = 0;
    onBusy(true);
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      setAnim({ ev: letzte, t });
      if (t < 1) frame = requestAnimationFrame(tick);
      else onBusy(false);
    };
    setAnim({ ev: letzte, t: 0 });
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      onBusy(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [letzte?.n, steps, enabled]);
  return anim;
}

// ------------------------------------------------------------------ Zeichnung

function Envelope({ x, y, label, labelDy = -19, bad }: { x: number; y: number; label?: string; labelDy?: number; bad?: boolean }) {
  const text = label ? cut(label, 26) : "";
  // Lange Beschriftungen bleiben innerhalb der Zeichnung.
  const halb = text.length * 3.6 + 4;
  const dx = Math.min(W - halb, Math.max(halb, x)) - x;
  return (
    <g className={`netz-env${bad ? " is-bad" : ""}`} transform={`translate(${x.toFixed(1)},${y.toFixed(1)})`}>
      <rect x={-17} y={-12} width={34} height={24} rx={4} />
      <path d="M-17 -12 L0 3 L17 -12" fill="none" />
      {text ? (
        <text className="netz-env-label" x={dx} y={labelDy} textAnchor="middle">
          {text}
        </text>
      ) : null}
    </g>
  );
}

/** Der Weg endet am Rand des Zielkastens, damit der Umschlag Name und Adresse nicht verdeckt. */
function bisZumRand(points: [number, number][], ziel: Box): [number, number][] {
  if (points.length < 2) return points;
  const [vx, vy] = points[points.length - 2];
  const [zx, zy] = points[points.length - 1];
  const dx = zx - vx;
  const dy = zy - vy;
  const k = Math.min(dx ? (ziel.w / 2 + 17) / Math.abs(dx) : 1, dy ? (ziel.h / 2 + 12) / Math.abs(dy) : 1, 1);
  return [...points.slice(0, -1), [zx - dx * k, zy - dy * k]];
}

function BoxView({ box, mark }: { box: Box; mark: "ok" | "bad" | "from" | undefined }) {
  const lines = box.lines ?? [];
  const left = LEFT.has(box.kind);
  return (
    <g className={`netz-box kind-${box.kind}${mark ? ` is-${mark}` : ""}`}>
      <rect x={box.x} y={box.y} width={box.w} height={box.h} rx={10} />
      <text className="netz-title" x={box.x + box.w / 2} y={box.y + (box.flach ? 19 : 21)} textAnchor="middle">
        {box.title}
      </text>
      {box.kind === "router" || box.kind === "switch" ? (
        <g className="netz-icon" transform={`translate(${box.x + box.w / 2},${box.y + 50})`}>
          <path d="M-22 -6 H22 M16 -12 L22 -6 L16 0 M22 10 H-22 M-16 4 L-22 10 L-16 16" fill="none" />
        </g>
      ) : null}
      {lines.map((line, i) => (
        <text
          key={i}
          className="netz-line"
          x={left ? box.x + 10 : box.x + box.w / 2}
          y={box.y + (left ? (box.kind === "cache" ? 40 : 44) + i * 21 : (box.flach ? 37 : 42) + i * 17)}
          textAnchor={left ? "start" : "middle"}
        >
          {line}
        </text>
      ))}
    </g>
  );
}

function PlanView({ plan, anim, setup, state, label }: { plan: Plan; anim: Anim; setup: NetzSetup; state: NetzState; label: string }) {
  const byId = new Map(plan.boxes.map((b) => [b.id, b]));
  const ev = anim?.ev;
  const done = !!anim && anim.t >= 0.98;
  const lastId = ev?.route[ev.route.length - 1];
  const portOf = (ip: string | undefined) => (setup.ports ?? []).findIndex((p) => ip !== undefined && p.hosts?.includes(ip)) + 1;
  const senderPort = setup.art === "lernen" ? portOf(state.queue[state.pos]?.absender) : 0;
  // Senden: Grün erst, wenn alles angekommen ist. Empfangen: nie, das Ergebnis steht erst am Ende fest.
  const fertig =
    setup.art === "senden"
      ? (setup.verluste ? state.quittiert.length : Object.keys(state.gesendet).length) >=
        teile(setup.nachricht ?? "", setup.groesse ?? 1).length
      : setup.art !== "empfangen";
  const mark = (id: string) =>
    done && lastId === id && ev
      ? ev.schlecht
        ? "bad"
        : fertig
          ? "ok"
          : "from"
      : senderPort && id === `p${senderPort}`
        ? "from"
        : undefined;
  const pointsOf = (route: string[]) => {
    const boxes = route.map((id) => byId.get(id)).filter((b): b is Box => !!b);
    return boxes.length ? bisZumRand(boxes.map(centre), boxes[boxes.length - 1]) : [];
  };
  const angekommen = !!anim && anim.t >= 1;
  let paths: [number, number][][] = [];
  if (ev) {
    if (ev.route[2] === "alle") {
      // Fluten: ein Umschlag je Anschluss, außer dem, aus dem das Paket kam.
      const skip = portOf(state.queue[state.pos - 1]?.absender);
      paths = (setup.ports ?? [])
        .map((_, i) => i + 1)
        .filter((n) => n !== skip)
        .map((n) => pointsOf([ev.route[0], ev.route[1], `p${n}`]));
    } else paths = [pointsOf(ev.route)];
  }
  return (
    <svg className="netz-svg" viewBox={`0 0 ${plan.w} ${plan.h}`} role="img" aria-label={label}>
      {plan.wires.map(([a, b]) => {
        const [ax, ay] = centre(byId.get(a)!);
        const [bx, by] = centre(byId.get(b)!);
        return <line key={`${a}-${b}`} className="netz-wire" x1={ax} y1={ay} x2={bx} y2={by} />;
      })}
      {plan.boxes.map((box) => (
        <BoxView key={box.id} box={box} mark={mark(box.id)} />
      ))}
      {plan.tags.map((tag) => (
        <g key={tag.text} className="netz-tag" transform={`translate(${tag.x},${tag.y})`}>
          <circle r={11} />
          <text textAnchor="middle" y={5}>
            {tag.text}
          </text>
        </g>
      ))}
      {ev && !(angekommen && !ev.schlecht)
        ? paths.map((points, i) => {
            const [x, y] = along(points, anim!.t);
            const text = ev.text2 !== undefined && anim!.t > 0.5 ? ev.text2 : ev.text;
            // Über dem Gerät läge die Beschriftung auf dem Text „Router“/„Switch“: Dann unter das Gerät setzen.
            const geraet = byId.get("geraet");
            const imGeraet = !!geraet && x >= geraet.x - 8 && x <= geraet.x + geraet.w + 8 && y >= geraet.y - 8 && y <= geraet.y + geraet.h + 8;
            const labelDy = imGeraet && geraet ? geraet.y + geraet.h + 18 - y : undefined;
            const label = i === 0 && !angekommen ? text : undefined;
            return <Envelope key={i} x={x} y={y} label={label} labelDy={labelDy} bad={ev.schlecht} />;
          })
        : null}
    </svg>
  );
}

// ------------------------------------------------------------------ Tabellen und Streifen

function IpView({ ip }: { ip: string }) {
  return (
    <span className="netz-ip" aria-label={ip}>
      {ip.split(".").map((part, i) => (
        <span key={i} className={i < 3 ? "is-net" : "is-host"}>
          {part}
        </span>
      ))}
    </span>
  );
}

function AddressPanel({ setup }: { setup: NetzSetup }) {
  const ips = (setup.inputs ?? []).filter((v): v is string => typeof v === "string" && /^\d+\.\d+\.\d+\.\d+$/.test(v));
  return (
    <section className="netz-panel">
      <h3>IP-Adressen</h3>
      <div className="netz-ips">
        {ips.map((ip, i) => (
          <IpView key={i} ip={ip} />
        ))}
      </div>
      <p className="netz-legend">
        <span className="netz-swatch is-net" /> Netzanteil (erste drei Zahlen)
        <span className="netz-swatch is-host" /> Gerätenummer (letzte Zahl)
      </p>
    </section>
  );
}

function RouteTable({ setup }: { setup: NetzSetup }) {
  const ports = setup.ports ?? [];
  const router = setup.art === "router";
  return (
    <section className="netz-panel">
      <h3>{router ? "Routingtabelle" : "Anschlüsse am Switch"}</h3>
      <table className="netz-table">
        <thead>
          <tr>
            {router ? <th>Zeile</th> : <th>Rechner</th>}
            <th>{router ? "Netz" : "Adresse"}</th>
            <th>Anschluss</th>
          </tr>
        </thead>
        <tbody>
          {ports.map((p, i) => (
            <tr key={i}>
              <td>{router ? (p.netz ? ports.slice(0, i).filter((q) => q.netz).length : "·") : p.name}</td>
              <td>{p.netz ?? (p.internet ? "alles andere" : (p.hosts?.[0] ?? ""))}</td>
              <td>{i + 1}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {setup.sperre ? (
        <p className="netz-legend">
          Sperrliste: <code>{setup.sperre.join(", ")}</code>
        </p>
      ) : null}
      {setup.tracker ? (
        <p className="netz-legend">
          Tracker-Liste (Eingabe): <code>{setup.tracker.join(", ")}</code>
        </p>
      ) : null}
    </section>
  );
}

function LearnTable({ state }: { state: NetzState }) {
  const rows = Object.entries(state.gelernt);
  return (
    <section className="netz-panel">
      <h3>Adresstabelle des Switches</h3>
      {rows.length ? (
        <table className="netz-table">
          <thead>
            <tr>
              <th>Adresse</th>
              <th>Anschluss</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([ip, port]) => (
              <tr key={ip}>
                <td>{ip}</td>
                <td>{port}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="netz-legend">Noch leer. Der Switch kennt noch keinen Rechner.</p>
      )}
    </section>
  );
}

function ClientPanel({ state }: { state: NetzState }) {
  return (
    <section className="netz-panel">
      <h3>Antworten</h3>
      <dl className="netz-answers">
        <dt>DNS-Server</dt>
        <dd>{state.dnsAntwort || "noch nichts gefragt"}</dd>
        <dt>Webserver</dt>
        <dd>{state.antwort || "noch nichts gefragt"}</dd>
      </dl>
    </section>
  );
}

function FreeAddresses({ setup, state }: { setup: NetzSetup; state: NetzState }) {
  const vergeben = new Set(Object.values(state.vergeben));
  return (
    <section className="netz-panel">
      <h3>Freie Adressen (Eingabe)</h3>
      <ul className="netz-chips">
        {(setup.frei ?? []).map((ip) => (
          <li key={ip} className={vergeben.has(ip) ? "is-past" : ""}>
            <code>{ip}</code>
          </li>
        ))}
      </ul>
    </section>
  );
}

const sichtbar = (text: string) => text.replace(/ /g, "␣");

function SendStrip({ setup, state }: { setup: NetzSetup; state: NetzState }) {
  const stuecke = teile(setup.nachricht ?? "", setup.groesse ?? 1);
  return (
    <section className="netz-panel">
      <h3>Nachricht in Paketen ({setup.groesse ?? 1} Zeichen je Paket)</h3>
      <ol className="netz-slots">
        {stuecke.map((text, i) => (
          <li key={i} className={(setup.verluste ? state.quittiert.includes(i + 1) : state.gesendet[i + 1] !== undefined) ? "is-sent" : ""}>
            <span className="netz-slot-nr">{i + 1}</span>
            <code>{sichtbar(text)}</code>
            {state.versuche[i + 1] ? <span className="netz-versuche">{state.versuche[i + 1]}× gesendet</span> : null}
            {state.quittiert.includes(i + 1) ? (
              <span className="netz-ack" title="quittiert">
                ✓
              </span>
            ) : null}
          </li>
        ))}
      </ol>
    </section>
  );
}

function ChecksumStrip({ state }: { state: NetzState }) {
  return (
    <section className="netz-panel netz-breit">
      <h3>Warteschlange mit Prüfsummen</h3>
      <ul className="netz-chips">
        {state.queue.map((p, i) => (
          <li key={i} className={i < state.pos ? "is-past" : i === state.pos ? "is-now" : ""}>
            <b>{p.nr}</b> <code>{p.werte?.join(" ")}</code> <span className="netz-summe">Summe {p.summe}</span>
            {i < state.pos && state.bestaetigt.includes(p.nr!) ? <span className="netz-ack">✓</span> : null}
          </li>
        ))}
      </ul>
      {state.nachgefordert.length ? <p className="netz-legend">Nachgefordert: {state.nachgefordert.join(", ")}</p> : null}
    </section>
  );
}

function ReceiveStrip({ setup, state }: { setup: NetzSetup; state: NetzState }) {
  const gesamt = setup.gesamt ?? 0;
  const bySlot = new Map<number, NetzPaket>();
  for (const p of state.queue.slice(0, Math.min(state.pos + 1, state.queue.length))) bySlot.set(p.nr!, p);
  return (
    <>
      <section className="netz-panel">
        <h3>Warteschlange (Ankunftsreihenfolge)</h3>
        <ul className="netz-chips">
          {state.queue.map((p, i) => (
            <li key={i} className={i < state.pos ? "is-past" : i === state.pos ? "is-now" : ""}>
              <b>{p.nr}</b> <code>{sichtbar(p.inhalt ?? "")}</code>
            </li>
          ))}
        </ul>
      </section>
      <section className="netz-panel">
        <h3>Nachricht nach Paketnummer</h3>
        <ol className="netz-slots">
          {Array.from({ length: gesamt }, (_, i) => {
            const p = bySlot.get(i + 1);
            return (
              <li key={i} className={p ? "is-sent" : "is-empty"}>
                <span className="netz-slot-nr">{i + 1}</span>
                <code>{p ? sichtbar(p.inhalt ?? "") : "?"}</code>
                {state.bestaetigt.includes(i + 1) ? (
                  <span className="netz-ack" title="bestätigt">
                    ✓
                  </span>
                ) : null}
              </li>
            );
          })}
        </ol>
        {state.nachgefordert.length ? <p className="netz-legend">Nachgefordert: {state.nachgefordert.join(", ")}</p> : null}
      </section>
    </>
  );
}

function Lock() {
  return (
    <svg className="netz-lock" viewBox="0 0 16 18" width="14" height="16" aria-label="verschlüsselt" role="img">
      <rect x="2" y="8" width="12" height="9" rx="2" />
      <path d="M4.5 8 V5.5 a3.5 3.5 0 0 1 7 0 V8" fill="none" />
    </svg>
  );
}

function ProtocolTable({ setup, state }: { setup: NetzSetup; state: NetzState }) {
  const rows = setup.pakete ?? [];
  const dienst = new Map((setup.ziele ?? []).map((z) => [z.ip, z.name]));
  const tage = rows.some((p) => p.tag);
  const current = useRef<HTMLTableRowElement | null>(null);
  useEffect(() => {
    current.current?.scrollIntoView?.({ block: "nearest" });
  }, [state.pos]);
  return (
    <section className={`netz-panel netz-protocol${setup.inhaltSpalte ? " netz-mitschnitt" : ""}`}>
      <h3>{setup.inhaltSpalte ? "Mitschnitt im WLAN" : "Verbindungsprotokoll"}</h3>
      <div className="netz-scroll">
        <table className="netz-table">
          <thead>
            <tr>
              <th>Nr.</th>
              {tage ? <th>Tag</th> : null}
              <th>Uhrzeit</th>
              <th>Absender</th>
              <th>Ziel</th>
              {setup.inhaltSpalte ? <th>Inhalt</th> : null}
            </tr>
          </thead>
          <tbody>
            {rows.map((p, i) => (
              <tr
                key={i}
                ref={i === state.pos ? current : undefined}
                className={i < state.pos ? "is-past" : i === state.pos ? "is-now" : ""}
              >
                <td>{i + 1}</td>
                {tage ? <td>{p.tag}</td> : null}
                <td>{p.zeit}</td>
                <td>{p.absender}</td>
                <td>
                  {p.ziel}
                  {dienst.has(p.ziel) ? <span className="netz-dienst">{dienst.get(p.ziel)}</span> : null}
                </td>
                {setup.inhaltSpalte ? (
                  <td className="netz-content">
                    {p.verschluesselt ? (
                      <>
                        <Lock /> <code>{salat(p.inhalt ?? "")}</code>
                      </>
                    ) : (
                      <code>{p.inhalt}</code>
                    )}
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!setup.inhaltSpalte ? <p className="netz-legend">Der Inhalt der Pakete wird nicht gespeichert.</p> : null}
    </section>
  );
}

// ------------------------------------------------------------------ Ansicht

export default function NetzView({ task, state, speed, onAnimationBusyChange, onReady }: UniverseViewProps) {
  const setup = task.universeSetup as NetzSetup;
  const initial = useMemo(() => createState(task).universe as NetzState, [task]);
  const current = (state.universe ?? initial) as NetzState;
  const plan = planFor(setup, current);
  const anim = useEnvelope(current.letzte, state.steps, speed, !!plan, onAnimationBusyChange);

  useEffect(() => {
    onReady?.(true);
    return () => onReady?.(false);
  }, [onReady, task]);

  const art = setup.art;
  const zeichnung = plan ? (
    <PlanView plan={plan} anim={anim} setup={setup} state={current} label={`Netzplan der Aufgabe, Art ${art}`} />
  ) : null;
  // Beim Empfangen zählt, was in den Streifen passiert: Sie stehen über dem Plan.
  const planUnten = art === "empfangen";
  return (
    <div className={`netz-view art-${art}`}>
      {planUnten ? null : zeichnung}
      <div className="netz-panels">
        {art === "ausgabe" ? <AddressPanel setup={setup} /> : null}
        {art === "router" || art === "switch" ? <RouteTable setup={setup} /> : null}
        {art === "lernen" ? <LearnTable state={current} /> : null}
        {art === "client" ? <ClientPanel state={current} /> : null}
        {art === "senden" ? <SendStrip setup={setup} state={current} /> : null}
        {art === "server" && setup.dienst === "dhcp" ? <FreeAddresses setup={setup} state={current} /> : null}
        {art === "empfangen" ? (
          setup.originale ? <ChecksumStrip state={current} /> : <ReceiveStrip setup={setup} state={current} />
        ) : null}
        {art === "protokoll" ? <ProtocolTable setup={setup} state={current} /> : null}
      </div>
      {planUnten ? zeichnung : null}
    </div>
  );
}
