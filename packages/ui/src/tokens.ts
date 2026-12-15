/**
 * Design tokens (60-30-10). Single source of truth for colours, mirrored in tokens.css.
 * Values from CLAUDE.md, plus the on-colour and tint tokens the prototype uses.
 */
export const THEMES = ["light", "dark"] as const;
export type Theme = (typeof THEMES)[number];

export const COLOR_TOKENS = [
  "bg",
  "surface",
  "line",
  "ink",
  "quiet",
  "head",
  "on-head",
  "brand",
  "on-brand",
  "tint",
  "wire",
  "accent",
  "on-accent",
  "accent-tint",
  "good",
  "bad",
  "warn",
] as const;
export type ColorToken = (typeof COLOR_TOKENS)[number];

export const colors: Record<Theme, Record<ColorToken, string>> = {
  light: {
    bg: "#f6f6f3",
    surface: "#ffffff",
    line: "#dedcd6",
    ink: "#1b1d2e",
    quiet: "#555869",
    head: "#2d3277",
    "on-head": "#ffffff",
    brand: "#2d3277",
    "on-brand": "#ffffff",
    tint: "#ecedf8",
    wire: "#7c80b8",
    accent: "#c2410c",
    "on-accent": "#ffffff",
    "accent-tint": "#fdeee6",
    good: "#17774c",
    bad: "#bf2530",
    warn: "#8f5500",
  },
  dark: {
    bg: "#13141d",
    surface: "#1c1e2b",
    line: "#323548",
    ink: "#eef0f7",
    quiet: "#adb1c6",
    head: "#262a63",
    "on-head": "#ffffff",
    brand: "#a3a9f2",
    "on-brand": "#13141d",
    tint: "#222547",
    wire: "#7d83c9",
    accent: "#ff8f5e",
    "on-accent": "#1d0d05",
    "accent-tint": "#3a2219",
    good: "#58d3a3",
    bad: "#ff8086",
    warn: "#f5bb52",
  },
};

/** Minimum WCAG 2.1 AA ratios. */
export const AA_TEXT = 4.5;
export const AA_GRAPHIC = 3;

/**
 * Foreground/background pairs the UI actually uses, with the ratio each must meet.
 * `--line` is a decorative border and is deliberately not listed.
 */
export const CONTRAST_PAIRS: ReadonlyArray<{
  fg: ColorToken;
  bg: ColorToken;
  min: number;
  use: string;
}> = [
  ...(["bg", "surface", "tint"] as const).flatMap((bg) => [
    { fg: "ink" as const, bg, min: AA_TEXT, use: "body text" },
    { fg: "quiet" as const, bg, min: AA_TEXT, use: "secondary text" },
    { fg: "brand" as const, bg, min: AA_TEXT, use: "headings and icons" },
  ]),
  ...(["bg", "surface"] as const).flatMap((bg) => [
    { fg: "good" as const, bg, min: AA_TEXT, use: "status: met" },
    { fg: "bad" as const, bg, min: AA_TEXT, use: "status: missed" },
    { fg: "warn" as const, bg, min: AA_TEXT, use: "status: warning" },
    { fg: "accent" as const, bg, min: AA_TEXT, use: "accent text and focus ring" },
    { fg: "wire" as const, bg, min: AA_GRAPHIC, use: "wires and node borders" },
  ]),
  { fg: "on-head", bg: "head", min: AA_TEXT, use: "header text" },
  { fg: "on-brand", bg: "brand", min: AA_TEXT, use: "text on brand fills" },
  { fg: "on-accent", bg: "accent", min: AA_TEXT, use: "primary button label" },
  { fg: "accent", bg: "accent-tint", min: AA_TEXT, use: "accent text on tint" },
];
