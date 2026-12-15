/**
 * Shared components and design tokens.
 * Tokens from CLAUDE.md arrive in Task 2.
 */
export const THEMES = ["light", "dark"] as const;
export type Theme = (typeof THEMES)[number];
