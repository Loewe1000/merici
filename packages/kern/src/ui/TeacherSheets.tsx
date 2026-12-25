// Lehrkraft: Hilfen rund um Trainingspläne (intern Übungsseiten) – Link kopieren, QR-Code, Adresse aus dem Titel und
// die Ansicht eingebauter Pläne (nur ansehen, Link/QR, verteilen, als Vorlage kopieren). Bearbeitet werden eigene Pläne
// im Editor (editor/PlanEditor.tsx); die Liste steht im Reiter „Trainingspläne“ der Seite „Aufgaben“.
import { useMemo, useState } from "react";
import { Check, Copy, ExternalLink, QrCode, Send } from "lucide-react";
import qrcode from "qrcode-generator";
import { isReady } from "@app/src/content";
import type { ClassInfo, PracticeSheet, SheetSection } from "@app/src/shared/api-types";
import { Dialog } from "./common";
import { href } from "@app/src/ui/router";
import { assignableClasses, defaultClassId, useDistribute } from "./assign/useDistribute";
import { openPlanEditorNew, openPlanEditorWith } from "@app/src/ui/editor/PlanEditor";
import { PageHead } from "./layout";

/** Editor für einen neuen Plan öffnen, optional vorbefüllt */
export function openNewPlan(template?: { title: string; sections: SheetSection[] }, /** aus einer Klasse: Rückweg dorthin */ back?: string) {
  openPlanEditorNew(template, back);
}

/** Bestehenden Plan mit zusätzlichen Einträgen öffnen (gespeichert wird im Editor) */
export function openPlanWith(sheetId: string, sections: SheetSection[]) {
  openPlanEditorWith(sheetId, sections);
}

export const publicUrl = (slug: string) => `${window.location.origin}${window.location.pathname}${href.sheet(slug)}`;

export function slugify(title: string): string {
  return title.toLowerCase()
    .replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")
    .slice(0, 60).replace(/-+$/, "");
}

const itemCount = (sheet: Pick<PracticeSheet, "sections">) => sheet.sections.reduce((sum, section) => sum + section.items.filter((item) => item.kind !== "note").length, 0);

/** Kopie eines Plans als neuer eigener Plan (nur fertige Blöcke) */
function copyAsTemplate(sheet: PracticeSheet) {
  openPlanEditorNew({
    title: sheet.title + " (Kopie)",
    subtitle: sheet.subtitle,
    intro: sheet.intro,
    rules: sheet.rules,
    legacy: !sheet.rules,
    sections: sheet.sections.map((section) => ({
      title: section.title,
      items: section.items.map(({ worksheetTitle: _t, worksheetCount: _c, worksheetBlocks: _b, ...item }) => ({ ...item, blockIds: item.blockIds.filter(isReady) })),
    })),
  });
}

// ---------------------------------------------------------------------------
// Link kopieren und QR-Code

export function CopyLinkButton({ slug, url: fixedUrl, className = "button secondary small" }: { slug: string; url?: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    const url = fixedUrl ?? publicUrl(slug);
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      window.prompt("Link zum Kopieren:", url);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button type="button" className={className} onClick={() => void copy()}>
      {copied ? <Check size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />} {copied ? "Kopiert" : "Link kopieren"}
    </button>
  );
}

/** QR-Code als SVG (ohne externe Dienste) */
export function QrImage({ text, size = 320 }: { text: string; size?: number }) {
  const { path, count } = useMemo(() => {
    const qr = qrcode(0, "M");
    qr.addData(text);
    qr.make();
    const n = qr.getModuleCount();
    let d = "";
    for (let row = 0; row < n; row++) for (let col = 0; col < n; col++) if (qr.isDark(row, col)) d += `M${col + 4} ${row + 4}h1v1h-1z`;
    return { path: d, count: n + 8 };
  }, [text]);
  return (
    <svg className="qr" viewBox={`0 0 ${count} ${count}`} width={size} height={size} role="img" aria-label={"QR-Code für " + text} shapeRendering="crispEdges">
      <rect width={count} height={count} fill="#fff" />
      <path d={path} fill="#000" />
    </svg>
  );
}

export function QrDialog({ sheet, url: fixedUrl, title = "QR-Code zum Projizieren", hinweis, onClose }: { sheet: Pick<PracticeSheet, "slug" | "title">; url?: string; title?: string; /** ein Satz unter dem Link */ hinweis?: string; onClose: () => void }) {
  const url = fixedUrl ?? publicUrl(sheet.slug);
  return (
    <Dialog title={title} onClose={onClose} wide>
      <div className="qr-box">
        <QrImage text={url} size={Math.min(440, window.innerWidth - 120, window.innerHeight - 260)} />
        <p className="qr-title">{sheet.title}</p>
        <p className="qr-url">{url}</p>
        <CopyLinkButton slug={sheet.slug} url={url} />
        {hinweis && <p className="muted small-print">{hinweis}</p>}
      </div>
    </Dialog>
  );
}

/** Eingebauter Plan: nur ansehen, Link/QR, verteilen, als Vorlage kopieren */
export function BuiltinPlan({ sheet, classes }: { sheet: PracticeSheet; classes: ClassInfo[] | null }) {
  const assignable = assignableClasses(classes);
  const distribute = useDistribute({ classes: assignable });
  const [qr, setQr] = useState(false);
  const onDistribute = assignable.length
    ? () => distribute.open({ type: "plan", id: sheet.id, title: sheet.title, entries: itemCount(sheet), label: `„${sheet.title}“` }, { classIds: [defaultClassId(assignable)!] })
    : undefined;
  return (
    <main className="page teacher-page">
      <PageHead
        crumbs={[{ label: "Aufgaben", href: href.teacherAssign() }, { label: "Trainingspläne", href: href.teacherSheets() }]}
        title={sheet.title}
        meta="Eingebauter Trainingsplan, nicht bearbeitbar. Verteilen oder als Vorlage für einen eigenen Plan kopieren."
        actions={onDistribute && <button type="button" className="button primary" onClick={onDistribute}><Send size={18} aria-hidden="true" /> Verteilen …</button>}
      />
      <div className="toolbar">
        <a className="button secondary" href={href.sheet(sheet.slug)} target="_blank" rel="noopener"><ExternalLink size={18} aria-hidden="true" /> Ansehen</a>
        <CopyLinkButton slug={sheet.slug} className="button secondary" />
        <button type="button" className="button secondary" onClick={() => setQr(true)}><QrCode size={18} aria-hidden="true" /> QR-Code</button>
        <button type="button" className="button secondary" onClick={() => copyAsTemplate(sheet)}>Als Vorlage kopieren</button>
      </div>
      {qr && <QrDialog sheet={sheet} onClose={() => setQr(false)} />}
      {distribute.element}
    </main>
  );
}
