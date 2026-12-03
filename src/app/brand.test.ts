/**
 * The house's own look from its settings: its logo and tagline reach the
 * header slot, and its accent is held to AA in both themes before it reaches
 * the page, whatever was typed; an install that serves none of it (one from
 * before) reads as the site's own.
 */
import { contrast } from "@adminiumjs/skin-kit";
import { describe, expect, it } from "vitest";

import { brandCss, heldAccent, HOUSE_LOOK } from "./brand.ts";
import { houseOf } from "./world.ts";

const GROUNDS = ["--bg", "--surface", "--surface-2", "--surface-3"];

describe("the house's accent", () => {
  it("is the house's own navy while the owner sets none, or sets something that is no colour", () => {
    expect(brandCss(null)).toBeNull();
    expect(brandCss({ accent: null, accentDark: null })).toBeNull();
    expect(brandCss({ accent: "orange-ish", accentDark: "" })).toBeNull();
  });

  it("is held to AA in both themes: words on every ground and its own words on it", () => {
    const pair = heldAccent({ accent: "#ffd400", accentDark: null })!;
    expect(pair).not.toBeNull();
    for (const theme of ["light", "dark"] as const) {
      const look = HOUSE_LOOK.tokens[theme];
      for (const g of GROUNDS) expect(contrast(pair[theme].accent, look[g]!), `${theme} on ${g}`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(pair[theme].fg, pair[theme].accent), `${theme} words on it`).toBeGreaterThanOrEqual(4.5);
    }
    // A pale yellow cannot carry words in light: it was darkened, never taken as typed.
    expect(pair.light.accent).not.toBe("#ffd400");
  });

  it("keeps a colour that already reads as it was typed", () => {
    expect(heldAccent({ accent: "#0f5132", accentDark: "#9ee6b8" })).toEqual({ light: { accent: "#0f5132", fg: "#ffffff" }, dark: { accent: "#9ee6b8", fg: "#0f0f14" } });
  });

  it("writes the house's own names only, never what was typed and never a skin's token", () => {
    const css = brandCss({ accent: "#0f5132", accentDark: "#9ee6b8" })!;
    expect(css).toContain("--wh-accent: #0f5132;");
    expect(css).toContain("--wh-accent: #9ee6b8;");
    expect([...css.matchAll(/(--[\w-]+):/g)].map((m) => m[1]).sort()).toEqual(["--wh-accent", "--wh-accent", "--wh-accent-fg", "--wh-accent-fg"]);
    expect(brandCss({ accent: "#0f5132; } body { display: none", accentDark: null })).toBeNull();
  });
});

describe("the house's settings row", () => {
  const row = { id: 1, name: "Wren House", logo: "logo-1.png", tagline: "  Rooms above the harbour ", accent: "#0F5132", accent_dark: "" };

  it("hands the logo's address, the tagline and the accents to the site", () => {
    const H = houseOf(row, "https://example.test/pictures/logo-1.png");
    expect([H.logo, H.tagline, H.accent, H.accentDark]).toEqual(["https://example.test/pictures/logo-1.png", "Rooms above the harbour", "#0F5132", null]);
  });

  it("reads an install that serves none of them (one from before) as the site's own", () => {
    const H = houseOf({ id: 1, name: "Wren House" });
    expect([H.logo, H.tagline, H.accent, H.accentDark]).toEqual([null, null, null, null]);
    // A logo the key serves no address for draws no picture.
    expect(houseOf(row).logo).toBeNull();
  });
});
