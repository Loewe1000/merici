// The brand colours style the interface; block colours communicate their role.
export const schoolColors = {
  blue: "#27509b",
  lightBlue: "#96b3df",
  darkBlue: "#1d3d78",
  mediumBlue: "#496b9e",
  slateBlue: "#53658a",
  sky: "#f1f3f7",
} as const;

/** Jede Kategorie eine eigene, kräftige Farbe; weiße Schrift hat überall mindestens 4,5:1. */
export const blockColors = {
  entry: "#47556b",
  motion: "#1f6fd1",
  action: "#0f7b6c",
  /** Zweite und dritte Tätigkeit einer Welt */
  extra: "#6b6a1f",
  wait: "#5b6478",
  sensor: "#0a7a9b",
  loop: "#c8500a",
  condition: "#7048d6",
  variable: "#c92a4b",
  math: "#2f8036",
  function: "#a83297",
  data: "#9a6400",
  text: "#4a6285",
} as const;
