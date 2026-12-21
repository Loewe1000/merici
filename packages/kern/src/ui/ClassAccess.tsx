// Klassen-Zugriff der Lehrkräfte: Wer eine Klasse betreut (owner), sieht die Daten – andere nur, wenn die Klasse
// mit ihnen geteilt ist. Klassenübersicht („Meine Klassen“ / „Weitere Klassen aus IServ“ / ausgeblendete), Übernehmen,
// „Klasse teilen …“, Übergeben, Betreuung beenden.
import { useEffect, useState } from "react";
import { ArrowRightLeft, CalendarDays, Check, ChevronRight, Copy, Eye, EyeOff, Info, Lock, MoreHorizontal, Pencil, Plus, Search, ShieldCheck, Trash2, UserPlus, Users, X } from "lucide-react";
import type { ClassAccess, ClassInfo, ClassSharing } from "@app/src/shared/api-types";
import { api, ApiError, errorMessage } from "@app/src/api";
import { ConfirmDialog, Dialog, ErrorBox, formatClassName, Loading } from "./common";
import { href, navigate } from "@app/src/ui/router";
import { Empty, MenuItem, PageHead, Pop } from "./layout";
import { lessonDaysText } from "../shared/schedule";
import { AdminClassesSection } from "./AdminAccess";
import { Select } from "./Select";
import { Segment } from "./controls";
import { profil } from "../shared/profil";

const ACCESS_OPTIONS = [{ value: "view", label: "Nur Einsicht" }, { value: "edit", label: "Einsicht + Aufgaben" }] as const;

export const ACCESS_LABEL: Record<ClassAccess, string> = {
  owner: "du betreust diese Klasse",
  "shared-edit": "geteilt: Einsicht + Aufgaben",
  "shared-view": "geteilt: nur Einsicht",
  admin: "Admin-Zugriff (fremde Klasse)",
  none: "keine Einsicht",
};

const CLAIM_TEXT = "Dann siehst nur du die Ergebnisse dieser Klasse, bis du sie mit Kolleg:innen teilst.";

/** 403 verständlich formulieren */
export function accessError(error: unknown): string {
  if (error instanceof ApiError && error.status === 403) {
    return `Für diese Klasse hast du keine Einsicht. Die Ergebnisse sieht nur die Lehrkraft, die hier ${profil.fach} unterrichtet, oder wer die Klasse von ihr geteilt bekommen hat.`;
  }
  return errorMessage(error);
}

/** Menüpunkt „Klassen“: eigene/geteilte Klassen als Karten, darunter weitere Klassen aus IServ, ganz unten ausgeblendete */
export function ClassesPage({ classes, error, admin, onRetry, onNewClass, onChanged, onRemoved }: {
  /** Admin: zusätzlich „Alle Klassen (Admin)“ */
  admin?: boolean;
  classes: ClassInfo[] | null;
  error: string | null;
  onRetry: () => void;
  /** fehlt, wenn Klassen aus IServ kommen (SSO aktiv) */
  onNewClass?: () => void;
  onChanged: (item: ClassInfo) => void;
  onRemoved: (classId: string) => void;
}) {
  const [info, setInfo] = useState<ClassInfo | null>(null);
  const [claiming, setClaiming] = useState<ClassInfo | null>(null);
  const [deleting, setDeleting] = useState<ClassInfo | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const byName = (a: ClassInfo, b: ClassInfo) => a.name.localeCompare(b.name, "de");
  const visible = (classes ?? []).filter((item) => !item.hidden);
  const mine = visible.filter((item) => item.access !== "none").sort(byName);
  const others = visible.filter((item) => item.access === "none").sort(byName);
  const hidden = (classes ?? []).filter((item) => item.hidden).sort(byName);

  async function claim(item: ClassInfo) {
    setClaiming(null);
    setActionError(null);
    try {
      const updated = await api.claimClass(item.id);
      onChanged(updated);
      navigate(href.teacherClass(updated.id));
    } catch (err) {
      setActionError(errorMessage(err));
    }
  }

  async function setHidden(item: ClassInfo, value: boolean) {
    setActionError(null);
    try { onChanged(await api.setClassHidden(item.id, value)); } catch (err) { setActionError(errorMessage(err)); }
  }

  async function remove(item: ClassInfo) {
    setDeleting(null);
    setActionError(null);
    try { await api.deleteClass(item.id); onRemoved(item.id); } catch (err) { setActionError(errorMessage(err)); }
  }

  const claimable = others.filter((item) => !item.ownerName && item.canAssign);
  const meta = classes && claimable.length ? `${claimable.length} aus IServ verfügbar` : null;
  const action = onNewClass
    ? <button type="button" className="button primary" onClick={onNewClass}><Plus size={20} aria-hidden="true" /> Klasse anlegen</button>
    : claimable.length > 0 && mine.length === 0
      ? <a className="button primary" href="#weitere-klassen" onClick={(event) => { event.preventDefault(); document.getElementById("weitere-klassen")?.scrollIntoView({ behavior: "smooth" }); }}>Klasse übernehmen</a>
      : null;

  return (
    <main className="page teacher-page page--wide">
      <PageHead title="Klassen" meta={meta} actions={action} />
      {error && <ErrorBox message={error} onRetry={onRetry} />}
      {actionError && <ErrorBox message={actionError} />}
      {!classes && !error && <Loading />}

      {classes && (
        <section className="section" aria-labelledby="mine-heading">
          <h2 id="mine-heading" className="section-title">Meine Klassen</h2>
          {mine.length === 0 ? (
            <Empty icon={<Users size={28} />} title="Du betreust noch keine Klasse." text={others.length ? `Unten eine Klasse aus IServ mit „${profil.claim}“ übernehmen.` : undefined} />
          ) : (
            <ul className="class-cards">
              {mine.map((item) => (
                <li key={item.id} className="class-card">
                  <a className="class-card-link" href={href.teacherClass(item.id)}>
                    <span className="class-card-name">{formatClassName(item.name)}</span>
                    <span className="class-card-meta">
                      <span><Users size={15} aria-hidden="true" /> {item.studentCount} Schüler:innen</span>
                      {!!item.lessonDays?.length && <span><CalendarDays size={15} aria-hidden="true" /> {profil.stunden}: {lessonDaysText(item.lessonDays)}</span>}
                    </span>
                    <span className="class-card-meta">
                      {item.access === "owner"
                        ? <span className="access-badge">Du betreust</span>
                        : <><AccessBadge access={item.access} />{item.ownerName && <span>von {item.ownerName}</span>}</>}
                      {item.source === "manual" && <span>von Hand angelegt</span>}
                    </span>
                  </a>
                  <Pop label={`${formatClassName(item.name)}: weitere Aktionen`} className="class-card-more" button={<MoreHorizontal size={20} />}>
                    {(close) => (
                      <>
                        <MenuItem icon={<EyeOff size={18} />} label="Aus meiner Liste ausblenden" onClick={() => { close(); void setHidden(item, true); }} />
                        {item.canDelete && <MenuItem icon={<Trash2 size={18} />} label="Klasse löschen …" danger onClick={() => { close(); setDeleting(item); }} />}
                      </>
                    )}
                  </Pop>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {others.length > 0 && (
        <details className="section fold" id="weitere-klassen" open={others.length <= 6 || mine.length === 0}>
          <summary><ChevronRight size={18} aria-hidden="true" className="fold-chevron" /> Weitere Klassen aus IServ <span className="fold-count">{others.length}</span></summary>
          <p className="hint-text muted small-print">Du bist in der IServ-Gruppe, siehst aber keine Namen und Ergebnisse. Unterrichtest du hier {profil.fach}, übernimm die Klasse.</p>
          <ul className="list">
            {others.map((item) => (
              <li key={item.id} className="row compact">
                <Lock size={18} aria-hidden="true" className="row-icon muted" />
                <button type="button" className="row-main plain-button" onClick={() => setInfo(item)}>
                  <strong className="row-title">{formatClassName(item.name)}</strong>
                  <span className="row-meta">{item.ownerName ? `betreut von ${item.ownerName}` : "noch nicht übernommen"}</span>
                </button>
                <span className="row-actions">
                  {!item.ownerName && item.canAssign && <button type="button" className="button secondary small" onClick={() => setClaiming(item)}>{profil.claim}</button>}
                  <button type="button" className="icon-button" aria-label={`${formatClassName(item.name)} aus meiner Liste ausblenden`} title="Aus meiner Liste ausblenden" onClick={() => void setHidden(item, true)}>
                    <EyeOff size={20} aria-hidden="true" />
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}

      {admin && classes && <AdminClassesSection ownIds={new Set(mine.map((item) => item.id))} />}

      {hidden.length > 0 && (
        <details className="section fold">
          <summary><ChevronRight size={18} aria-hidden="true" className="fold-chevron" /> Ausgeblendet <span className="fold-count">{hidden.length}</span></summary>
          <p className="hint-text muted small-print">Nur in deiner Liste ausgeblendet. Zugriff, Aufgaben und Ergebnisse bleiben.</p>
          <ul className="list">
            {hidden.map((item) => (
              <li key={item.id} className="row compact">
                <EyeOff size={18} aria-hidden="true" className="row-icon muted" />
                <span className="row-main">
                  <strong className="row-title">{formatClassName(item.name)}</strong>
                  <span className="row-meta">{item.access === "none" ? "keine Einsicht" : ACCESS_LABEL[item.access]}</span>
                </span>
                <span className="row-actions">
                  <button type="button" className="button secondary small" onClick={() => void setHidden(item, false)}><Eye size={18} aria-hidden="true" /> Wieder einblenden</button>
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}

      {info && (
        <Dialog title={formatClassName(info.name)} onClose={() => setInfo(null)} actions={<>
          <button type="button" className="button secondary" onClick={() => setInfo(null)}>Schließen</button>
          {!info.ownerName && info.canAssign && <button type="button" className="button primary" onClick={() => { setClaiming(info); setInfo(null); }}>{profil.claim}</button>}
        </>}>
          <NoAccessText item={info} />
        </Dialog>
      )}
      {claiming && (
        <ConfirmDialog
          title={`${formatClassName(claiming.name)} übernehmen?`}
          text={CLAIM_TEXT}
          confirmLabel={profil.claim}
          onCancel={() => setClaiming(null)}
          onConfirm={() => void claim(claiming)}
        />
      )}
      {deleting && <DeleteClassDialog item={deleting} onCancel={() => setDeleting(null)} onConfirm={() => void remove(deleting)} />}
    </main>
  );
}

export function DeleteClassDialog({ item, onCancel, onConfirm }: { item: ClassInfo; onCancel: () => void; onConfirm: () => void }) {
  return (
    <ConfirmDialog
      title={`${formatClassName(item.name)} löschen?`}
      text={<>Die Klasse wird mit <strong>allen Aufgaben</strong>, der Klassenliste und den Freigaben gelöscht. Die Ergebnisse und der Lernstand der Schüler:innen bleiben erhalten, gehören aber zu keiner Klasse mehr. Das lässt sich nicht rückgängig machen.</>}
      confirmLabel="Endgültig löschen"
      danger
      onCancel={onCancel}
      onConfirm={onConfirm}
    />
  );
}

/** kurzes Kennzeichen der geteilten Klasse: „nur Einsicht“ / „Einsicht + Aufgaben“ */
export function AccessBadge({ access }: { access: ClassAccess }) {
  if (access === "owner" || access === "none") return null;
  if (access === "admin") return <span className="access-badge admin" title={ACCESS_LABEL[access]}><ShieldCheck size={13} aria-hidden="true" /> Admin</span>;
  return (
    <span className={"access-badge " + access} title={ACCESS_LABEL[access]}>
      {access === "shared-edit" ? <Pencil size={13} aria-hidden="true" /> : <Eye size={13} aria-hidden="true" />}
      {access === "shared-edit" ? "Einsicht + Aufgaben" : "nur Einsicht"}
    </span>
  );
}

function NoAccessText({ item }: { item: ClassInfo }) {
  return item.ownerName
    ? <p className="dialog-text">Diese Klasse betreut {item.ownerName} in {profil.fach}. Namen und Ergebnisse siehst du nur, wenn {item.ownerName} die Klasse mit dir teilt.</p>
    : <p className="dialog-text">Diese Klasse hat noch niemand in {profil.fach} übernommen. Wenn du hier unterrichtest, übernimm sie. {CLAIM_TEXT}</p>;
}

/** Klassenseite ohne Zugriff: nur Info, ggf. Übernehmen */
export function NoAccessPage({ item, onChanged }: { item: ClassInfo; onChanged: (item: ClassInfo) => void }) {
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function claim() {
    setConfirm(false);
    try { onChanged(await api.claimClass(item.id)); } catch (err) { setError(errorMessage(err)); }
  }
  return (
    <main className="page teacher-page narrow">
      <PageHead
        crumbs={[{ label: "Klassen", href: href.teacherClasses() }]}
        title={formatClassName(item.name)}
        meta={<><Lock size={15} aria-hidden="true" /> keine Einsicht</>}
        actions={!item.ownerName && item.canAssign ? <button type="button" className="button primary" onClick={() => setConfirm(true)}>{profil.claim}</button> : undefined}
      />
      <NoAccessText item={item} />
      {error && <ErrorBox message={error} />}
      {confirm && <ConfirmDialog title={`${formatClassName(item.name)} übernehmen?`} text={CLAIM_TEXT} confirmLabel={profil.claim} onCancel={() => setConfirm(false)} onConfirm={() => void claim()} />}
    </main>
  );
}

// ---------------------------------------------------------------------------
// Klasse teilen, übergeben (nur Owner)

/** Wer außer mir die Klasse sieht (für die Einstellungen): „Nur du“ bzw. Namen */
export function useSharing(classId: string, enabled: boolean) {
  const [data, setData] = useState<ClassSharing | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = async () => {
    if (!enabled) return;
    setError(null);
    try { setData(await api.classSharing(classId)); } catch (err) { setError(accessError(err)); }
  };
  useEffect(() => { void load(); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [classId, enabled]);
  return { data, error, reload: load, setData };
}

export function SharingDialog({ item, asAdmin = false, onClose, onChanged }: { item: ClassInfo; /** Admin in einer Klasse, die er nicht selbst betreut */ asAdmin?: boolean; onClose: () => void; onChanged: (data: ClassSharing) => void }) {
  const { data, error: loadError, setData } = useSharing(item.id, true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [addAccess, setAddAccess] = useState<"view" | "edit">("view");

  const share = async (teacherId: string, access: "view" | "edit" | null) => {
    setBusy(true);
    setError(null);
    try {
      const next = await api.setClassShare(item.id, teacherId, access);
      setData(next);
      onChanged(next);
    } catch (err) { setError(accessError(err)); }
    setBusy(false);
  };

  const shared = new Set(data?.shares.map((entry) => entry.teacherId));
  const candidates = (data?.candidates ?? []).filter((entry) => !shared.has(entry.teacherId) && entry.teacherId !== data?.owner?.teacherId && !entry.self);
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  // aus der Klassengruppe zuerst; ohne Suche höchstens 8
  const matches = [...candidates].sort((x, y) => Number(y.inClassGroup) - Number(x.inClassGroup) || x.name.localeCompare(y.name, "de"))
    .filter((entry) => !needle || entry.name.toLowerCase().includes(needle)).slice(0, 8);
  const appUrl = `${window.location.origin}${window.location.pathname}`;

  return (
    <Dialog title={`${formatClassName(item.name)} teilen`} subtitle={`Namen und Ergebnisse sieht sonst nur, wer die Klasse betreut.${asAdmin ? " Änderungen stehen mit deinem Namen im Protokoll." : ""}`} onClose={onClose} wide>
      {(error || loadError) && <ErrorBox message={(error ?? loadError)!} />}
      {!data && !loadError && <Loading />}
      {data && (
        <>
          <section className="share-section">
            <h3>Geteilt mit</h3>
            {data.shares.length === 0 ? <p className="muted">Noch mit niemandem.</p> : (
              <ul className="share-list">
                {data.shares.map((entry) => (
                  <li key={entry.teacherId}>
                    <span className="share-name">{entry.name}</span>
                    <Segment<"view" | "edit"> size="sm" aria-label={`Recht für ${entry.name}`} value={entry.access} disabled={busy} onChange={(value) => void share(entry.teacherId, value)} options={ACCESS_OPTIONS} />
                    <button type="button" className="button ghost small danger-text" disabled={busy} onClick={() => void share(entry.teacherId, null)}><X size={16} aria-hidden="true" /> nicht mehr teilen</button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="share-section">
            <h3>Kolleg:in hinzufügen</h3>
            <div className="share-add">
              <label className="search share-search">
                <Search size={20} aria-hidden="true" />
                <span className="visually-hidden">Lehrkraft suchen</span>
                <input type="search" value={query} placeholder="Name suchen" onChange={(event) => setQuery(event.target.value)} />
              </label>
              <Segment<"view" | "edit"> size="sm" value={addAccess} onChange={setAddAccess} aria-label="Recht" options={ACCESS_OPTIONS} />
            </div>
            {matches.length > 0 && (
              <ul className="list share-candidates">
                {matches.map((entry) => (
                  <li key={entry.teacherId} className="row compact">
                    <UserPlus size={18} aria-hidden="true" className="row-icon" />
                    <span className="row-main"><strong className="row-title">{entry.name}</strong>{entry.inClassGroup && <span className="row-meta">aus der Klassengruppe</span>}</span>
                    <span className="row-actions"><button type="button" className="button secondary small" disabled={busy} onClick={() => void share(entry.teacherId, addAccess)}>Teilen</button></span>
                  </li>
                ))}
              </ul>
            )}
            {candidates.length > 0 && matches.length === 0 && <p className="muted">Niemand mit „{query.trim()}“ gefunden.</p>}
            <div className="callout share-help">
              <Info size={18} aria-hidden="true" />
              <div>
                <p>Nicht dabei? Die Kollegin muss sich einmal mit IServ bei {profil.name} anmelden, dann erscheint sie hier.</p>
                <p className="share-link"><code>{appUrl}</code> <CopyText text={appUrl} /></p>
              </div>
            </div>
          </section>
        </>
      )}
    </Dialog>
  );
}

/** Betreuung an eine andere Lehrkraft übergeben – mit dem Satz, was danach passiert */
export function TransferDialog({ item, asAdmin = false, onClose, onChanged }: {
  item: ClassInfo;
  /** Admin in einer Klasse, die er nicht selbst betreut */
  asAdmin?: boolean;
  onClose: () => void;
  onChanged: (item: ClassInfo) => void;
}) {
  const { data, error: loadError } = useSharing(item.id, true);
  const [transferId, setTransferId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const transferable = (data?.candidates ?? []).filter((entry) => entry.teacherId !== data?.owner?.teacherId);
  const name = transferable.find((entry) => entry.teacherId === transferId)?.name ?? "";
  const className = formatClassName(item.name);

  async function transfer() {
    setBusy(true);
    setError(null);
    try { onChanged(await api.transferClass(item.id, transferId)); } catch (err) { setError(accessError(err)); setBusy(false); }
  }

  return (
    <Dialog
      title={`${className} übergeben`}
      onClose={onClose}
      actions={<>
        <button type="button" className="button secondary" onClick={onClose}>Abbrechen</button>
        <button type="button" className="button danger" disabled={!transferId || busy} onClick={() => void transfer()}><ArrowRightLeft size={18} aria-hidden="true" /> {name ? `An ${name} übergeben` : "Übergeben"}</button>
      </>}
    >
      {(error || loadError) && <ErrorBox message={(error ?? loadError)!} />}
      {!data && !loadError && <Loading />}
      {data && (
        <div className="form">
          <label className="field">
            <span>Übergeben an</span>
            <Select
              wide
              value={transferId === "" ? null : transferId}
              onChange={setTransferId}
              placeholder="Lehrkraft wählen …"
              emptyText="Keine Lehrkraft zum Übergeben"
              options={transferable.map((entry) => ({ value: entry.teacherId, label: entry.name, hint: entry.inClassGroup ? "Klassengruppe" : undefined, text: entry.name }))}
            />
          </label>
          <p className="dialog-text">
            {name ? `${name} betreut dann ${className} und sieht alle Ergebnisse.` : "Die neue Lehrkraft betreut die Klasse dann und sieht alle Ergebnisse."}{" "}
            {!asAdmin ? "Du selbst siehst die Klasse danach nicht mehr, außer sie wird mit dir geteilt."
              : data.owner ? `${data.owner.name} sieht die Klasse danach nicht mehr, außer du teilst sie danach wieder.` : ""}{" "}
            Aufgaben und Ergebnisse der Schüler:innen bleiben erhalten.
          </p>
          {asAdmin && <p className="muted small-print">Die Übergabe steht mit deinem Namen im Protokoll.</p>}
        </div>
      )}
    </Dialog>
  );
}

/** Text kopieren; „Kopiert“ erscheint kurz am Knopf */
function CopyText({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button type="button" className="button secondary small" onClick={() => { void navigator.clipboard?.writeText(text).then(() => { setCopied(true); window.setTimeout(() => setCopied(false), 2000); }).catch(() => undefined); }}>
      {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />} {copied ? "Kopiert" : "Link kopieren"}
    </button>
  );
}
