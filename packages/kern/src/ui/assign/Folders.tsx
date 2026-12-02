// Ordner für „Aufgabenserien“ und „Trainingspläne“: EIN Ordnerbaum je Lehrkraft (höchstens 3 Ebenen, server/folders.ts),
// jede Liste zeigt darin ihre eigenen Elemente. Breit: Baum links (auf-/zuklappbar, Ziehen einer Zeile auf einen Ordner
// verschiebt sie), schmal: Auswahl „Ordner ▾“ mit eingerücktem Baum. Dazu Brotkrume und die Dialoge Anlegen/Umbenennen,
// Ordner verschieben, Löschen und „In Ordner verschieben …“.
import { Fragment, useCallback, useEffect, useRef, useState, type DragEvent, type FormEvent, type ReactNode } from "react";
import { Check, ChevronDown, ChevronRight, Folder as FolderIcon, FolderInput, FolderOpen, FolderPlus, FolderTree, Inbox, Layers, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { FOLDER_MAX_DEPTH, type Folder } from "@app/src/shared/api-types";
import { api, errorMessage } from "@app/src/api";
import { ConfirmDialog, Dialog } from "../common";
import { MenuItem, Pop } from "../layout";
import { profil } from "../../shared/profil";

/** Ordner-Ansicht: alle, nur ohne Ordner oder ein Ordner (ID; zeigt auch den Inhalt der Unterordner) */
export type FolderView = "all" | "none" | string;
export type FolderKind = "series" | "plan";

const DRAG_TYPE: Record<FolderKind, string> = { series: "application/x-mm-series", plan: "application/x-mm-plan" };
const collator = new Intl.Collator("de", { numeric: true, sensitivity: "base" });

/** Baum-Hilfen über der Ordnerliste */
export function folderTree(folders: readonly Folder[]) {
  const byId = new Map(folders.map((folder) => [folder.id, folder]));
  const children = (parentId: string | null) => folders.filter((folder) => (folder.parentId ?? null) === parentId).sort((a, b) => collator.compare(a.name, b.name));
  const ancestors = (id: string): Folder[] => {
    const list: Folder[] = [];
    for (let current = byId.get(id); current && list.length <= folders.length; current = current.parentId ? byId.get(current.parentId) : undefined) list.unshift(current);
    return list;
  };
  const depth = (id: string) => ancestors(id).length;
  const subtree = (id: string): string[] => [id, ...children(id).flatMap((child) => subtree(child.id))];
  const height = (id: string): number => 1 + Math.max(0, ...children(id).map((child) => height(child.id)));
  /** alle Ordner in Baumreihenfolge mit Ebene (0 = oben) */
  const flat = (): { folder: Folder; level: number }[] => {
    const walk = (parentId: string | null, level: number): { folder: Folder; level: number }[] =>
      children(parentId).flatMap((folder) => [{ folder, level }, ...walk(folder.id, level + 1)]);
    return walk(null, 0);
  };
  return { byId, children, ancestors, depth, subtree, height, flat };
}
export type FolderTreeApi = ReturnType<typeof folderTree>;

export function useFolders(kind: FolderKind, onMoved: () => void) {
  const [folders, setFolders] = useState<Folder[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(() => { api.folders().then((list) => { setFolders(list); setError(null); }).catch((err) => setError(errorMessage(err))); }, []);
  useEffect(load, [load]);
  const move = useCallback(async (ids: string[], folderId: string | null) => {
    try {
      await api.moveToFolder({ kind, ids, folderId });
      onMoved();
    } catch (err) {
      setError(errorMessage(err));
    }
  }, [kind, onMoved]);
  return { folders, error, setError, clearError: () => setError(null), reload: load, move };
}

export type FoldersApi = ReturnType<typeof useFolders>;

/** Zeile ziehbar machen (nur mit Maus/Stift sinnvoll; auf Touch bleibt ⋯ › „In Ordner verschieben …“) */
export function dragProps(kind: FolderKind, id: string) {
  return {
    draggable: true,
    onDragStart: (event: DragEvent<HTMLElement>) => {
      event.dataTransfer.setData(DRAG_TYPE[kind], id);
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setDragImage(event.currentTarget as HTMLElement, 24, 24);
    },
  };
}

/** Ablegen auf einem Ordner-Eintrag */
function useDrop(kind: FolderKind, onDrop: (id: string) => void) {
  const [over, setOver] = useState(false);
  const depth = useRef(0);
  const accepts = (event: DragEvent) => event.dataTransfer.types.includes(DRAG_TYPE[kind]);
  return {
    over,
    props: {
      onDragEnter: (event: DragEvent) => { if (!accepts(event)) return; event.preventDefault(); depth.current++; setOver(true); },
      onDragOver: (event: DragEvent) => { if (!accepts(event)) return; event.preventDefault(); event.dataTransfer.dropEffect = "move"; },
      onDragLeave: () => { depth.current = Math.max(0, depth.current - 1); if (!depth.current) setOver(false); },
      onDrop: (event: DragEvent) => {
        if (!accepts(event)) return;
        event.preventDefault();
        depth.current = 0;
        setOver(false);
        const id = event.dataTransfer.getData(DRAG_TYPE[kind]);
        if (id) onDrop(id);
      },
    },
  };
}

/** zugeklappte Ordner (je Gerät gemerkt) */
const COLLAPSED_KEY = `${profil.storage.dash}-folders-collapsed`;
function useCollapsed() {
  const [collapsed, setCollapsed] = useState<Set<string>>(() => {
    try { return new Set(JSON.parse(localStorage.getItem(COLLAPSED_KEY) ?? "[]") as string[]); } catch { return new Set(); }
  });
  const toggle = (id: string, open?: boolean) => setCollapsed((prev) => {
    const next = new Set(prev);
    if (open ?? next.has(id)) next.delete(id); else next.add(id);
    try { localStorage.setItem(COLLAPSED_KEY, JSON.stringify([...next])); } catch { /* ohne Speicher */ }
    return next;
  });
  return { collapsed, toggle };
}

export interface FolderCounts { all: number; none: number; byFolder: Record<string, number> }

export interface FolderActions {
  onView: (view: FolderView) => void;
  onNew: (parent: Folder | null) => void;
  onRename: (folder: Folder) => void;
  onMoveFolder: (folder: Folder) => void;
  onDelete: (folder: Folder) => void;
}

interface NavProps extends FolderActions {
  kind: FolderKind;
  folders: readonly Folder[];
  view: FolderView;
  counts: FolderCounts;
  onMove: (id: string, folderId: string | null) => void;
}

/** ⋯ eines Ordners: Unterordner, Umbenennen, Verschieben, Löschen */
function folderMenu(folder: Folder, level: number, actions: FolderActions, close: () => void) {
  return (
    <>
      {level + 1 < FOLDER_MAX_DEPTH && <MenuItem icon={<FolderPlus size={18} />} label="Unterordner anlegen …" onClick={() => { close(); actions.onNew(folder); }} />}
      <MenuItem icon={<Pencil size={18} />} label="Umbenennen …" onClick={() => { close(); actions.onRename(folder); }} />
      <MenuItem icon={<FolderTree size={18} />} label="Verschieben …" onClick={() => { close(); actions.onMoveFolder(folder); }} />
      <MenuItem icon={<Trash2 size={18} />} label="Löschen …" danger onClick={() => { close(); actions.onDelete(folder); }} />
    </>
  );
}

function NavRow({ kind, icon, name, count, on, level = 0, onPick, onDropId, toggle, menu }: {
  kind: FolderKind; icon: ReactNode; name: string; count: number; on: boolean; level?: number; onPick: () => void;
  onDropId?: (id: string) => void;
  toggle?: { open: boolean; onToggle: () => void } | null;
  menu?: (onOpenChange: (open: boolean) => void) => ReactNode;
}) {
  const drop = useDrop(kind, (id) => onDropId?.(id));
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <div
      className={"folder-item" + (on ? " on" : "") + (drop.over ? " drop" : "") + (menu ? " with-menu" : "") + (menuOpen ? " menu-open" : "")}
      style={{ paddingLeft: level * 14 }}
      {...(onDropId ? drop.props : {})}
    >
      {toggle !== undefined && (
        toggle
          ? <button type="button" className="folder-toggle" aria-expanded={toggle.open} aria-label={`${name} ${toggle.open ? "zuklappen" : "aufklappen"}`} onClick={toggle.onToggle}>
              <ChevronRight size={16} aria-hidden="true" className={toggle.open ? "open" : ""} />
            </button>
          : <span className="folder-toggle-space" aria-hidden="true" />
      )}
      <button type="button" className="folder-pick" aria-current={on ? "true" : undefined} onClick={onPick}>
        {icon}
        <span className="folder-name" title={name}>{name}</span>
        <span className="folder-count" aria-label={`${count} Einträge`}>{count}</span>
      </button>
      {menu?.(setMenuOpen)}
    </div>
  );
}

/** Ordner-Baum (breit) */
export function FolderNav({ kind, folders, view, counts, onMove, ...actions }: NavProps) {
  const tree = folderTree(folders);
  const { collapsed, toggle } = useCollapsed();
  // gewählter Ordner: Vorfahren aufklappen
  const viewKey = view;
  useEffect(() => {
    if (view === "all" || view === "none") return;
    for (const folder of tree.ancestors(view).slice(0, -1)) if (collapsed.has(folder.id)) toggle(folder.id, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewKey, folders]);

  const branch = (parentId: string | null, level: number): ReactNode => {
    const list = tree.children(parentId);
    if (!list.length) return null;
    return (
      <ul role={level ? "group" : undefined}>
        {list.map((folder) => {
          const hasChildren = tree.children(folder.id).length > 0;
          const open = !collapsed.has(folder.id);
          return (
            <li key={folder.id}>
              <NavRow
                kind={kind}
                level={level}
                icon={view === folder.id ? <FolderOpen size={18} aria-hidden="true" /> : <FolderIcon size={18} aria-hidden="true" />}
                name={folder.name}
                count={counts.byFolder[folder.id] ?? 0}
                on={view === folder.id}
                onPick={() => actions.onView(folder.id)}
                onDropId={(id) => onMove(id, folder.id)}
                toggle={hasChildren ? { open, onToggle: () => toggle(folder.id) } : null}
                menu={(onOpenChange) => (
                  <Pop label={`Ordner ${folder.name}: weitere Aktionen`} className="row-more folder-more" onOpenChange={onOpenChange} button={<MoreHorizontal size={18} />}>
                    {(close) => folderMenu(folder, level, actions, close)}
                  </Pop>
                )}
              />
              {hasChildren && open && branch(folder.id, level + 1)}
            </li>
          );
        })}
      </ul>
    );
  };

  return (
    <nav className="folder-nav" aria-label="Ordner">
      <ul>
        <li><NavRow kind={kind} icon={<Layers size={18} aria-hidden="true" />} name="Alle" count={counts.all} on={view === "all"} onPick={() => actions.onView("all")} /></li>
        <li><NavRow kind={kind} icon={<Inbox size={18} aria-hidden="true" />} name="Ohne Ordner" count={counts.none} on={view === "none"} onPick={() => actions.onView("none")} onDropId={(id) => onMove(id, null)} /></li>
      </ul>
      {folders.length > 0 && <p className="folder-head">Ordner</p>}
      {branch(null, 0)}
      <button type="button" className="button ghost small folder-new" onClick={() => actions.onNew(null)}><FolderPlus size={18} aria-hidden="true" /> Neuer Ordner</button>
    </nav>
  );
}

export const viewName = (view: FolderView, folders: readonly Folder[]) =>
  view === "all" ? "Alle" : view === "none" ? "Ohne Ordner" : folders.find((folder) => folder.id === view)?.name ?? "Alle";

/** Brotkrume über der Liste: „Alle › Klasse 6 › Ordner“ */
export function FolderCrumbs({ folders, view, onView }: { folders: readonly Folder[]; view: FolderView; onView: (view: FolderView) => void }) {
  if (view === "all") return null;
  const path: { view: FolderView; name: string }[] = view === "none"
    ? [{ view: "none", name: "Ohne Ordner" }]
    : folderTree(folders).ancestors(view).map((folder) => ({ view: folder.id, name: folder.name }));
  return (
    <nav className="folder-crumbs" aria-label="Ordnerpfad">
      <button type="button" className="link-button" onClick={() => onView("all")}>Alle</button>
      {path.map((step, index) => (
        <Fragment key={step.view}>
          <ChevronRight size={16} aria-hidden="true" className="folder-crumb-sep" />
          {index === path.length - 1
            ? <span className="folder-crumb-current" aria-current="page">{step.name}</span>
            : <button type="button" className="link-button" onClick={() => onView(step.view)}>{step.name}</button>}
        </Fragment>
      ))}
    </nav>
  );
}

/** Ordner-Auswahl (schmal), als erstes Feld der Filterleiste – Baum eingerückt */
export function FolderPicker({ folders, view, counts, ...actions }: Omit<NavProps, "kind" | "onMove">) {
  const tree = folderTree(folders);
  const current = tree.byId.get(view);
  const item = (value: FolderView, label: string, count: number, icon: ReactNode, close: () => void, level = 0) => (
    <button key={value} type="button" role="menuitemradio" aria-checked={view === value} className={"menu-item" + (view === value ? " on" : "")} style={level ? { paddingLeft: 10 + level * 18 } : undefined} onClick={() => { close(); actions.onView(value); }}>
      {icon} <span className="menu-label">{label}</span><span className="muted">{count}</span>
    </button>
  );
  return (
    <Pop
      label={`Ordner: ${viewName(view, folders)}`}
      className={"filter-chip folder-chip" + (view !== "all" ? " set" : "")}
      align="left"
      button={<>{view === "all" ? <FolderIcon size={18} aria-hidden="true" /> : <FolderOpen size={18} aria-hidden="true" />}<span>{view === "all" ? "Ordner" : viewName(view, folders)}</span><ChevronDown size={16} aria-hidden="true" /></>}
    >
      {(close) => (
        <div className="folder-menu">
          {item("all", "Alle", counts.all, <Layers size={18} aria-hidden="true" />, close)}
          {item("none", "Ohne Ordner", counts.none, <Inbox size={18} aria-hidden="true" />, close)}
          {tree.flat().map(({ folder, level }) => item(folder.id, folder.name, counts.byFolder[folder.id] ?? 0, <FolderIcon size={18} aria-hidden="true" />, close, level))}
          <span className="menu-sep" role="separator" />
          <MenuItem icon={<FolderPlus size={18} />} label="Neuer Ordner …" onClick={() => { close(); actions.onNew(null); }} />
          {current && <p className="pop-title">Ordner „{current.name}“</p>}
          {current && folderMenu(current, tree.depth(current.id) - 1, actions, close)}
        </div>
      )}
    </Pop>
  );
}

/** Ordner anlegen (optional als Unterordner) bzw. umbenennen */
export function FolderNameDialog({ folder, parent, onDone, onClose }: { folder: Folder | null; parent?: Folder | null; onDone: (folder: Folder) => void; onClose: () => void }) {
  const [name, setName] = useState(folder?.name ?? "");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = async (event?: FormEvent) => {
    event?.preventDefault();
    if (!name.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      onDone(folder ? await api.renameFolder(folder.id, name) : await api.createFolder(name, parent?.id ?? null));
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };
  return (
    <Dialog
      title={folder ? "Ordner umbenennen" : parent ? "Unterordner anlegen" : "Neuer Ordner"}
      subtitle={!folder && parent ? `in „${parent.name}“` : undefined}
      onClose={onClose}
      actions={<>
        <button type="button" className="button secondary" onClick={onClose}>Abbrechen</button>
        <button type="button" className="button primary" disabled={!name.trim() || busy} onClick={() => void submit()}>{folder ? "Umbenennen" : "Anlegen"}</button>
      </>}
    >
      <form onSubmit={submit}>
        <label className="field">
          <span>Name</span>
          <input type="text" value={name} maxLength={60} autoFocus placeholder={`z. B. ${profil.beispiele.ordner}`} aria-invalid={error ? true : undefined} onChange={(event) => { setName(event.target.value); setError(null); }} />
        </label>
        {error && <p className="ed-error" role="alert">{error}</p>}
      </form>
    </Dialog>
  );
}

/** Ordner löschen – Unterordner und Inhalt wandern eine Ebene nach oben */
export function DeleteFolderDialog({ folder, folders, onDone, onClose }: { folder: Folder; folders: readonly Folder[]; onDone: () => void; onClose: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const tree = folderTree(folders);
  const parent = folder.parentId ? tree.byId.get(folder.parentId) : undefined;
  const hasChildren = tree.children(folder.id).length > 0;
  const target = parent ? `in „${parent.name}“` : hasChildren ? "auf die oberste Ebene bzw. nach „Ohne Ordner“" : "nach „Ohne Ordner“";
  const confirm = async () => {
    try {
      await api.deleteFolder(folder.id);
      onDone();
    } catch (err) {
      setError(errorMessage(err));
    }
  };
  return (
    <ConfirmDialog
      title={`Ordner „${folder.name}“ löschen?`}
      text={<>
        Gelöscht wird nur der Ordner. {hasChildren ? "Seine Unterordner und alles, was darin liegt" : "Was darin liegt"} (Aufgabenserien und Trainingspläne) wandert eine Ebene nach oben, {target}.
        {error && <span className="ed-error" role="alert">{error}</span>}
      </>}
      confirmLabel="Ordner löschen"
      danger
      onConfirm={() => void confirm()}
      onCancel={onClose}
    />
  );
}

/** Ziel-Liste (eingerückter Baum) für die Verschieben-Dialoge */
function TargetList({ items, current, topLabel, topIcon, onPick }: {
  items: { folder: Folder; level: number }[];
  current: string | null;
  topLabel: string;
  topIcon: ReactNode;
  onPick: (folderId: string | null) => void;
}) {
  const option = (folderId: string | null, label: string, icon: ReactNode, level = 0) => (
    <button key={folderId ?? "top"} type="button" className={"menu-item move-option" + (current === folderId ? " on" : "")} style={level ? { paddingLeft: 10 + level * 18 } : undefined} aria-current={current === folderId ? "true" : undefined} onClick={() => onPick(folderId)}>
      {icon} <span className="menu-label">{label}</span>{current === folderId && <Check size={18} aria-label="jetzt hier" className="move-here" />}
    </button>
  );
  return (
    <div className="move-options" role="group" aria-label="Ziel">
      {option(null, topLabel, topIcon)}
      {items.map(({ folder, level }) => option(folder.id, folder.name, <FolderIcon size={18} aria-hidden="true" />, level))}
    </div>
  );
}

/** ⋯ › „In Ordner verschieben …“: Ziel antippen = verschieben; neuer Ordner (oberste Ebene) direkt hier */
export function MoveDialog({ title, current, folders, onMove, onCreated, onClose }: {
  title: string;
  current: string | null;
  folders: readonly Folder[];
  onMove: (folderId: string | null) => void;
  onCreated: () => void;
  onClose: () => void;
}) {
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const create = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    try {
      const folder = await api.createFolder(name);
      onCreated();
      onMove(folder.id);
    } catch (err) {
      setError(errorMessage(err));
    }
  };
  return (
    <Dialog title="In Ordner verschieben" subtitle={`„${title}“`} onClose={onClose}>
      <TargetList items={folderTree(folders).flat()} current={current} topLabel="Ohne Ordner" topIcon={<Inbox size={18} aria-hidden="true" />} onPick={onMove} />
      {creating ? (
        <form className="move-new" onSubmit={create}>
          <label className="field">
            <span>Neuer Ordner</span>
            <input type="text" value={name} maxLength={60} autoFocus placeholder={`z. B. ${profil.beispiele.ordner}`} onChange={(event) => { setName(event.target.value); setError(null); }} />
          </label>
          {error && <p className="ed-error" role="alert">{error}</p>}
          <button type="submit" className="button primary" disabled={!name.trim()}><FolderInput size={18} aria-hidden="true" /> Anlegen und verschieben</button>
        </form>
      ) : (
        <button type="button" className="button ghost move-create" onClick={() => setCreating(true)}><FolderPlus size={18} aria-hidden="true" /> Neuer Ordner …</button>
      )}
    </Dialog>
  );
}

/** Ordner verschieben: nur Ziele ohne Zyklus und innerhalb von FOLDER_MAX_DEPTH Ebenen */
export function MoveFolderDialog({ folder, folders, onDone, onClose }: { folder: Folder; folders: readonly Folder[]; onDone: () => void; onClose: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const tree = folderTree(folders);
  const inside = new Set(tree.subtree(folder.id));
  const height = tree.height(folder.id);
  const items = tree.flat().filter(({ folder: target }) => !inside.has(target.id) && tree.depth(target.id) + height <= FOLDER_MAX_DEPTH);
  const pick = async (parentId: string | null) => {
    if (parentId === (folder.parentId ?? null)) { onClose(); return; }
    try {
      await api.moveFolder(folder.id, parentId);
      onDone();
    } catch (err) {
      setError(errorMessage(err));
    }
  };
  return (
    <Dialog title="Ordner verschieben" subtitle={`„${folder.name}“${height > 1 ? " mit Unterordnern" : ""}`} onClose={onClose}>
      <TargetList items={items} current={folder.parentId ?? null} topLabel="Oberste Ebene" topIcon={<Layers size={18} aria-hidden="true" />} onPick={(id) => void pick(id)} />
      <p className="muted small-print">Höchstens {FOLDER_MAX_DEPTH} Ebenen. Ordner, unter denen es zu tief würde, fehlen hier.</p>
      {error && <p className="ed-error" role="alert">{error}</p>}
    </Dialog>
  );
}
