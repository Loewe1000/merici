// SVG-Export der Zeichnungen einer Aufgabe (Figur, Koordinatensystem, Kästchenpapier, Einheitskreis, Sachskizze) per SSR –
// für dump-tasks --svg <ordner>. Die Styles (Farbvariablen, content.css, formats.css) stehen in jeder SVG-Datei.
import { existsSync, readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { register } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Content, Task } from "../src/content/index";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
let ready: Promise<{ render: (node: Content) => string }> | null = null;

function setup() {
  register("./css-noop-hook.mjs", import.meta.url);
  return (async () => {
    const React = await import("react");
    const { renderToStaticMarkup } = await import("react-dom/server");
    const { ContentView } = await import("../src/ui/content/ContentView");
    return { render: (node: Content) => renderToStaticMarkup(React.createElement(ContentView, { content: [node] })) };
  })();
}

/** Farbvariablen (erster :root-Block) und die Inhalts-Styles */
function styles(): string {
  const main = readFileSync(join(root, "src/styles.css"), "utf8");
  const rootVars = /:root\s*{[^}]*}/.exec(main)?.[0] ?? "";
  const css = ["../../packages/luecken/src/ui/content/content.css", "../../packages/luecken/src/ui/content/formats.css", "../../packages/luecken/src/ui/content/sketch.css"].map((file) => readFileSync(join(root, file), "utf8")).join("\n");
  return `${rootVars}\nsvg { background: var(--surface); font-family: system-ui, sans-serif; }\n${css}`;
}

const VISUAL = new Set(["figure", "coord", "coord3", "grid", "unitcircle", "hist", "boxplot", "share", "constr", "chance", "dist", "arrowdiag", "konten", "numberline", "wheel", "sketch", "solid3d"]);

/** schreibt je Zeichnung eine SVG-Datei; gibt die Dateinamen zurück */
export async function exportSvgs(task: Task, dir: string, prefix: string): Promise<string[]> {
  ready ??= setup();
  const { render } = await ready;
  mkdirSync(dir, { recursive: true });
  const css = styles().replace(/]]>/g, "");
  const nodes = [...(task.intro ?? []), ...task.steps.flatMap((step) => step.content)].filter((node) => VISUAL.has(node.t));
  const files: string[] = [];
  nodes.forEach((node, k) => {
    const html = render(node);
    // Konstruktion: Bildfolge = eine Datei je Bild
    const parts = node.t === "constr" ? [...html.matchAll(/<svg class="ct-svg cs"[\s\S]*?<\/svg>/g)].map((m) => m[0]) : [/<svg[\s\S]*?<\/svg>/.exec(html)?.[0]];
    parts.forEach((svg0, j) => {
      if (!svg0) return;
      // Bilder (SketchItem "pic") einbetten, damit die SVG-Datei allein steht
      const svg = svg0.replace(/href="\/massstab\/([a-z]+)\.webp"/g, (m, id: string) => {
        const file = join(root, "public/massstab", `${id}.webp`);
        return existsSync(file) ? `href="data:image/webp;base64,${readFileSync(file).toString("base64")}"` : m;
      });
      const withNs = svg.includes("xmlns=") ? svg : svg.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
      const out = withNs.replace(/<svg([^>]*)>/, `<svg$1><style><![CDATA[${css}]]></style>`);
      const file = join(dir, `${prefix}-${k + 1}${parts.length > 1 ? "-" + (j + 1) : ""}.svg`);
      writeFileSync(file, out);
      files.push(file);
    });
  });
  return files;
}
