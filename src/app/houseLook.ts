/**
 * THE HOUSE'S OWN COLOURS AS THE THEME LAYER READS THEM (`tokens.css`'s,
 * flattened; `tokens.test.ts` holds the two together), in a module of their
 * own so the skins' data (`../view/skins/looks.ts`) and the hold (`brand.ts`)
 * both read them with no import cycle.
 */
import type { HoldLook } from "@adminiumjs/skin-kit";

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
      "--accent-2": "#191920",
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
      "--accent-2": "#f4f4f6",
      "--accent-2-fg": "#0f0f14",
      "--pos": "#3ecf8e",
      "--warn": "#e0a458",
      "--danger": "#ff6b6b",
      "--info": "#6ea8ff",
    },
  },
  accent: { light: "#1e3a8a", dark: "#9db4f5" },
};
