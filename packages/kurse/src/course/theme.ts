// The brand colours style the interface; block colours communicate their role.
export const schoolColors = {
  blue: "#27509b",
  lightBlue: "#96b3df",
  darkBlue: "#1d3d78",
  mediumBlue: "#496b9e",
  slateBlue: "#53658a",
  sky: "#f1f3f7",
} as const;

export const blockColors = {
  entry: "#47556b",
  motion: schoolColors.blue,
  action: "#9f5918",
  loop: "#7850a6",
  condition: "#176c78",
  variable: "#a45b25",
  math: "#807021",
  function: "#a13f75",
  data: "#9a4f29",
  text: "#4e658c",
} as const;
