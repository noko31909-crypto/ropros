/** Colour theme: dark (default), light, or follow the device. Stored in the `theme` cookie; the CSS does the rest. */
export const THEMES = ["dark", "light", "system"] as const;
export type Theme = (typeof THEMES)[number];
export const THEME_COOKIE = "theme";
export const DEFAULT_THEME: Theme = "dark";
export const parseTheme = (v: string | undefined | null): Theme => (THEMES as readonly string[]).includes(v ?? "") ? (v as Theme) : DEFAULT_THEME;
