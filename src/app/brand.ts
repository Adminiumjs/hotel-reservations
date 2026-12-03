/**
 * THE HOUSE'S OWN LOOK ON ITS GUEST SITE, FROM ITS SETTINGS ROW: its logo and
 * the line under its name (drawn by the header slot, `../view/skin/house.tsx`)
 * and its accent colour in each theme (here). An owner restyles the site on
 * the desk (Hotel Reservations › Settings) with no build of their own;
 * whatever they leave empty stays as the site ships (the bird, no line, the
 * house's navy).
 *
 * THE ACCENT IS HELD TO AA IN BOTH THEMES, WHATEVER IS TYPED, by the skin
 * kit's own hold (`holdOwnerTheme`), the one every app's theme layer uses: the
 * light accent is darkened until its words read on it and it reads as words
 * on every ground and on its own tint, the dark one (the owner's, or else the
 * light one) lightened until it does on the dark grounds. A colour that
 * already reads is kept as it is; anything that is no colour is ignored. The
 * pair is written as `--wh-accent` (and its words' colour), the house's own
 * name under `--accent`, so the contract button (`--app-contract-*`) follows
 * the owner's brand too. Under a built-in skin (`../view/skins/`) the accent is
 * held to that skin's grounds, not the house's, and outweighs the skin's own
 * accent (four `:root`s, a skin's blocks have one). The desk is staff: it
 * keeps the house's own.
 */
import { holdOwnerTheme, type HeldTheme, type HoldLook } from "@adminiumjs/skin-kit";

import type { HouseV } from "./world.ts";

/** The house's colours as the hold reads them: `tokens.css`'s, flattened (`tokens.test.ts` holds the two together). */
export const HOUSE_LOOK: HoldLook = {
  tokens: {
    light: {
      "--bg": "#f6f6f8",
      "--surface": "#ffffff",
      "--surface-2": "#fafafa",
      "--surface-3": "#f1f1f4",
      "--border-control": "#84848f",
      "--fg": "#191920",
      "--fg-muted": "#4a4a54",
      "--fg-subtle": "#5a5a65",
      "--accent-fg": "#ffffff",
      "--accent-2-fg": "#ffffff",
      "--pos": "#0b7d59",
      "--warn": "#a95800",
      "--danger": "#cf273c",
      "--info": "#1c59e0",
    },
    dark: {
      "--bg": "#0a0a0d",
      "--surface": "#141419",
      "--surface-2": "#1a1a20",
      "--surface-3": "#24242c",
      "--border-control": "#8b8b96",
      "--fg": "#f4f4f6",
      "--fg-muted": "#b7b7c3",
      "--fg-subtle": "#a1a1ad",
      "--accent-fg": "#0f0f14",
      "--accent-2-fg": "#0f0f14",
      "--pos": "#3ecf8e",
      "--warn": "#e0a458",
      "--danger": "#ff6b6b",
      "--info": "#6ea8ff",
    },
  },
  accent: { light: "#1e3a8a", dark: "#9db4f5" },
};

type Owner = Pick<HouseV, "accent" | "accentDark">;

/**
 * The owner's accent held over the look the site wears (the house's, or a built-in skin's): each theme's accent and its
 * words' colour; null where the look keeps its own.
 */
export function heldAccent(house: Owner | null, look: HoldLook = HOUSE_LOOK): { light: { accent: string; fg: string }; dark: { accent: string; fg: string } } | null {
  const held: HeldTheme = holdOwnerTheme(look, { accent: house?.accent ?? null, accentDark: house?.accentDark ?? null });
  if (held.accentPair === null) return null;
  const fg = (theme: "light" | "dark") => held.tokens[theme]["--accent-fg"] ?? look.tokens[theme]["--accent-fg"]!;
  return { light: { accent: held.accentPair.light, fg: fg("light") }, dark: { accent: held.accentPair.dark, fg: fg("dark") } };
}

/**
 * The rule the house's look sets on the page, or null when it has none of its
 * own. Every value is a colour the hold wrote, never what was typed, so nothing
 * but these properties can reach the page. Written on four `:root`s so it
 * outweighs `tokens.css` and a worn skin's blocks (`:root[data-skin=…]`, and
 * its dark one) whatever order the sheets load in, and on the house's own
 * root, which carries the theme too.
 */
export function brandCss(house: Owner | null, look: HoldLook = HOUSE_LOOK): string | null {
  const pair = heldAccent(house, look);
  if (pair === null) return null;
  const one = (p: { accent: string; fg: string }) => `--wh-accent: ${p.accent}; --wh-accent-fg: ${p.fg};`;
  return [
    `:root:root:root:root, [data-wh-root][data-wh-root] { ${one(pair.light)} }`,
    `:root:root:root:root[data-theme="dark"], [data-wh-root][data-wh-root][data-theme="dark"] { ${one(pair.dark)} }`,
  ].join("\n");
}

/** Set the house's look on the page, held over the look it wears; gives back what puts the page as it was. */
export function applyBrand(house: Owner | null, look: HoldLook = HOUSE_LOOK): () => void {
  if (typeof document === "undefined") return () => {};
  const css = brandCss(house, look);
  if (css === null) return () => {};
  const style = document.createElement("style");
  style.dataset["brand"] = "house";
  style.textContent = css;
  document.head.append(style);
  return () => style.remove();
}
