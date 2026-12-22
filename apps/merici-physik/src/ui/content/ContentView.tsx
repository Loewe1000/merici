// Darstellung der Aufgaben: gemeinsam in packages/luecken. Fach-Bausteine meldet nodeViews.app.tsx an.
import "./nodeViews.app";
import "./richText";
export * from "@schule/luecken/src/ui/content/ContentView";
// nach content.css, damit die Regeln der Physik gelten
import "@schule/luecken/src/ui/content/auswahl-breit.css";
import "./auswahl.physik.css";
