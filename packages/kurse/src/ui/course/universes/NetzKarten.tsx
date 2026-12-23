import type { ReactNode } from "react";
import { fertigerSpeicher, teile, type NetzPaket, type NetzSetup, type NetzState } from "../../../course/universes/netz";
import { SERVER_FARBE } from "./netzOrte";

/** Tabellen, Listen und Streifen der Netzwerkzentrale als Papierkarten neben dem Diorama. */

const Karte = ({ titel, breit, children }: { titel: string; breit?: boolean; children: ReactNode }) => (
  <section className={`netz-karte w-karte${breit ? " ist-breit" : ""}`}>
    <h3>{titel}</h3>
    {children}
  </section>
);
const Anschluss = ({ nr }: { nr: number }) => <span className="netz-nr" data-nr={((nr - 1) % 5) + 1}>{nr}</span>;
const Haken = ({ titel }: { titel: string }) => <span className="netz-haken" title={titel}>✓</span>;
const sichtbar = (text: string) => text.replace(/ /g, "␣");

function AdressLegende() {
  return (
    <Karte titel="So liest du eine IP-Adresse" breit>
      <p className="netz-legende ist-gross">
        <span><span className="netz-farbfeld is-net" /> Netzanteil (erste drei Zahlen)</span>
        <span><span className="netz-farbfeld is-host" /> Gerätenummer (letzte Zahl)</span>
      </p>
    </Karte>
  );
}

function Routingtabelle({ setup }: { setup: NetzSetup }) {
  const ports = setup.ports ?? [];
  const router = setup.art === "router";
  // Lange Tabellen stehen in zwei Hälften nebeneinander, so bleibt mehr Platz für das Diorama.
  const alle = ports.map((_, i) => i);
  const haelften = ports.length > 3 ? [alle.slice(0, Math.ceil(ports.length / 2)), alle.slice(Math.ceil(ports.length / 2))] : [alle];
  return (
    <>
      <Karte titel={router ? "Routingtabelle" : "Anschlüsse am Switch"}>
        <div className="netz-tabellen">
          {haelften.map((zeilen) => (
            <table key={zeilen[0]} className="netz-tabelle">
              <thead>
                <tr>
                  <th>{router ? "Zeile" : "Rechner"}</th>
                  <th>{router ? "Netz" : "Adresse"}</th>
                  <th>Anschluss</th>
                </tr>
              </thead>
              <tbody>
                {zeilen.map((i) => {
                  const p = ports[i];
                  return (
                    <tr key={i}>
                      <td>{router ? (p.netz ? ports.slice(0, i).filter((q) => q.netz).length : "·") : p.name}</td>
                      <td className={p.internet ? "" : "ist-fest"}>{p.netz ?? (p.internet ? "alles andere" : (p.hosts?.[0] ?? ""))}</td>
                      <td><Anschluss nr={i + 1} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ))}
        </div>
      </Karte>
      {setup.sperre || setup.tracker ? (
        <Karte titel={setup.sperre ? "Sperrliste" : "Tracker-Liste (Eingabe)"}>
          <ul className="netz-liste">
            {(setup.sperre ?? setup.tracker ?? []).map((ip) => <li key={ip} className="ist-gesperrt"><code>{ip}</code></li>)}
          </ul>
        </Karte>
      ) : null}
    </>
  );
}

function Adresstabelle({ state }: { state: NetzState }) {
  const zeilen = Object.entries(state.gelernt);
  return (
    <Karte titel="Adresstabelle des Switches" breit>
      {zeilen.length ? (
        <ul className="netz-liste ist-zuordnung">
          {zeilen.map(([ip, port]) => <li key={ip} className="w-auf"><code>{ip}</code><span className="netz-pfeil">Anschluss</span><Anschluss nr={port} /></li>)}
        </ul>
      ) : (
        <p className="netz-legende">Noch leer. Der Switch kennt noch keinen Rechner.</p>
      )}
    </Karte>
  );
}

function ClientKarten({ setup, state }: { setup: NetzSetup; state: NetzState }) {
  const gemerkt = Object.entries(state.cache);
  // Mit Zwischenspeicher ist der Platz knapp: Ein einzelner Eintrag steht schon mit Name und Adresse auf dem Schild des Servers.
  const telefonbuch = !fertigerSpeicher(setup) || (setup.server?.length ?? 0) > 1;
  return (
    <>
      {telefonbuch ? (
        <Karte titel="Telefonbuch des DNS-Servers">
          <table className="netz-tabelle">
            <tbody>
              {(setup.server ?? []).map((s, i, alle) => <tr key={s.name}><td>{alle.length > 1 ? <span className="netz-punkt" data-nr={SERVER_FARBE[i]} /> : null}{s.name}</td><td className="ist-fest">{s.ip}</td></tr>)}
            </tbody>
          </table>
        </Karte>
      ) : null}
      <Karte titel="Antworten">
        <dl className="netz-antworten">
          <dt>DNS-Server</dt>
          <dd className={state.dnsAntwort ? "" : "ist-leer"}>{state.dnsAntwort || "noch nichts gefragt"}</dd>
          <dt>Webserver</dt>
          <dd className={state.antwort ? "" : "ist-leer"}>{state.antwort || "noch nichts gefragt"}</dd>
        </dl>
      </Karte>
      {fertigerSpeicher(setup) ? (
        <Karte titel="Zwischenspeicher" breit>
          {gemerkt.length ? (
            <ul className="netz-liste ist-speicher">{gemerkt.map(([k, text]) => <li key={k} className="w-auf"><b>{k}</b> {text}</li>)}</ul>
          ) : <p className="netz-legende">noch leer</p>}
        </Karte>
      ) : null}
    </>
  );
}

function ServerKarten({ setup, state }: { setup: NetzSetup; state: NetzState }) {
  const dhcp = setup.dienst === "dhcp";
  const eintraege = setup.tabelle ?? [];
  const geraet = new Map(Object.entries(state.vergeben).map(([name, ip]) => [ip, name]));
  return (
    <>
      <Karte titel="Anfragen der Reihe nach">
        <ol className="netz-liste">
          {(setup.anfragen ?? []).map((a, i) => (
            <li key={i} className={i < state.pos ? "ist-vorbei" : i === state.pos ? "ist-dran" : ""} aria-current={i === state.pos ? "step" : undefined}>
              {i < state.pos ? <Haken titel="beantwortet" /> : null}{a}
            </li>
          ))}
        </ol>
      </Karte>
      {dhcp ? (
        <Karte titel="Freie Adressen (Eingabe)" breit>
          <ul className="netz-liste ist-adressen">
            {(setup.frei ?? []).map((ip) => {
              const name = geraet.get(ip);
              return <li key={ip} className={name ? "ist-vergeben" : ""}><code>{ip}</code>{name ? <b className="w-auf">{name}</b> : <small>frei</small>}</li>;
            })}
          </ul>
        </Karte>
      ) : (
        <Karte titel={setup.dienst === "dns" ? "Einträge im DNS-Server" : "Seiten im Webserver"}>
          <table className="netz-tabelle">
            <tbody>
              {eintraege.map((t) => <tr key={t.name}><td>{t.name}</td><td className={setup.dienst === "web" ? "" : "ist-fest"}>{t.text}</td></tr>)}
            </tbody>
          </table>
        </Karte>
      )}
    </>
  );
}

const Nachgefordert = ({ state }: { state: NetzState }) => (state.nachgefordert.length ? <p className="netz-legende">Nachgefordert: {state.nachgefordert.join(", ")}</p> : null);

function Sendekarte({ setup, state }: { setup: NetzSetup; state: NetzState }) {
  return (
    <Karte titel={`Nachricht in Paketen (${setup.groesse ?? 1} Zeichen je Paket)`} breit>
      <ol className="netz-plaetze">
        {teile(setup.nachricht ?? "", setup.groesse ?? 1).map((text, i) => {
          const nr = i + 1;
          const fertig = setup.verluste ? state.quittiert.includes(nr) : state.gesendet[nr] !== undefined;
          return (
            <li key={i} className={fertig ? "ist-da" : ""}>
              <span className="netz-platz-nr">{nr}</span>
              <code>{sichtbar(text)}</code>
              {state.versuche[nr] ? <small>{state.versuche[nr]}× gesendet</small> : null}
              {state.quittiert.includes(nr) ? <Haken titel="quittiert" /> : null}
            </li>
          );
        })}
      </ol>
    </Karte>
  );
}

function Pruefsummen({ state }: { state: NetzState }) {
  return (
    <Karte titel="Warteschlange mit Prüfsummen" breit>
      <ul className="netz-liste">
        {state.queue.map((p, i) => (
          <li key={i} className={i < state.pos ? "ist-vorbei" : i === state.pos ? "ist-dran" : ""}>
            <b className="netz-platz-nr">{p.nr}</b> <code>{p.werte?.join(" ")}</code> <small>Summe {p.summe}</small>
            {i < state.pos && state.bestaetigt.includes(p.nr!) ? <Haken titel="bestätigt" /> : null}
          </li>
        ))}
      </ul>
      <Nachgefordert state={state} />
    </Karte>
  );
}

function Empfangskarten({ setup, state }: { setup: NetzSetup; state: NetzState }) {
  const plaetze = new Map<number, NetzPaket>();
  for (const p of state.queue.slice(0, Math.min(state.pos + 1, state.queue.length))) plaetze.set(p.nr!, p);
  return (
    <section className="netz-karte w-karte ist-breit">
      <div>
        <h3>Warteschlange (Ankunftsreihenfolge)</h3>
        <ul className="netz-liste">
          {state.queue.map((p, i) => (
            <li key={i} className={i < state.pos ? "ist-vorbei" : i === state.pos ? "ist-dran" : ""}>
              <b className="netz-platz-nr">{p.nr}</b> <code>{sichtbar(p.inhalt ?? "")}</code>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h3>Nachricht nach Paketnummer</h3>
        <ol className="netz-plaetze">
          {Array.from({ length: setup.gesamt ?? 0 }, (_, i) => {
            const p = plaetze.get(i + 1);
            return (
              <li key={i} className={p ? "ist-da" : ""}>
                <span className="netz-platz-nr">{i + 1}</span>
                <code>{p ? sichtbar(p.inhalt ?? "") : "?"}</code>
                {state.bestaetigt.includes(i + 1) ? <Haken titel="bestätigt" /> : null}
              </li>
            );
          })}
        </ol>
        <Nachgefordert state={state} />
      </div>
    </section>
  );
}

export default function NetzKarten({ setup, state }: { setup: NetzSetup; state: NetzState }) {
  switch (setup.art) {
    case "ausgabe": return <AdressLegende />;
    case "router":
    case "switch": return <Routingtabelle setup={setup} />;
    case "lernen": return <Adresstabelle state={state} />;
    case "client": return <ClientKarten setup={setup} state={state} />;
    case "server": return <ServerKarten setup={setup} state={state} />;
    case "senden": return <Sendekarte setup={setup} state={state} />;
    case "empfangen": return setup.originale ? <Pruefsummen state={state} /> : <Empfangskarten setup={setup} state={state} />;
    default: return null;
  }
}
