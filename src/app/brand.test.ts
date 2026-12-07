/**
 * THE OWNER'S THEME OVER EVERY SKIN, HELD.
 *
 * Whatever the owner types, over the house's own look and each built-in skin
 * (Editorial, Soft, Postcard) and over an install's own skin package, in both
 * themes, the site draws what reads: every text token at 4.5:1 and every
 * control edge at 3:1 on every ground, the accent as words on every ground and
 * on its own tint over each, its own words on it (the contract button's
 * among them: its colour is the accent in force), the second accent under its
 * own words. Measured as the page applies the sheet `brandCss` writes, over the
 * skin's own colours (`../view/skins/looks.ts`, held equal to each
 * `tokens.css` elsewhere). Faces come from the worn skin's own list only,
 * never a script face as text; the corners are the kit's. The logo and the
 * line under the name reach the header from the settings row.
 */
import { contrast, HOLD_GROUNDS, HOLD_TEXTS, mix, SHAPE_RADII, type HoldLook, type OwnerTheme, type ResolvedTokens } from "@adminiumjs/skin-kit";
import { describe, expect, it } from "vitest";

import { FACES, LOOKS, SKIN_IDS, type SkinId } from "../view/skins/looks.ts";
import { brandCss, heldAccent, HOUSE_LOOK, packageLook } from "./brand.ts";
import { ownerThemeOf } from "./theme.ts";
import { houseOf } from "./world.ts";

type Theme = "light" | "dark";
const THEMES = ["light", "dark"] as const;
const ROOT = ":root:root:root:root";
const LIGHT = `${ROOT}[data-theme="light"], [data-wh-root][data-wh-root][data-theme="light"]`;
const DARK = `${ROOT}[data-theme="dark"], [data-wh-root][data-wh-root][data-theme="dark"]`;
const NO_THEME: OwnerTheme = ownerThemeOf({});

/** The values a rule sheet sets, by selector. */
function rules(css: string): Record<string, Record<string, string>> {
  const out: Record<string, Record<string, string>> = {};
  for (const m of css.matchAll(/([^{}]+?)\s*\{\s*([^{}]*?)\s*\}/g)) {
    const selector = m[1]!.trim();
    out[selector] = { ...out[selector], ...Object.fromEntries([...m[2]!.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((d) => [d[1]!, d[2]!.trim()])) };
  }
  return out;
}

/** A theme's colours as the page draws them: the look's, then that theme's rule. */
function drawn(css: string | null, look: HoldLook, theme: Theme): Record<string, string> {
  const r = rules(css ?? "");
  const t: Record<string, string> = { ...look.tokens[theme], "--accent": look.accent[theme] };
  for (const sel of theme === "light" ? [LIGHT] : [DARK]) {
    for (const [name, value] of Object.entries(r[sel] ?? {})) t[name === "--wh-accent" ? "--accent" : name === "--wh-accent-fg" ? "--accent-fg" : name] = value;
  }
  return t;
}

/** The accent's share in its tint, as each skin draws it. */
const soft = (look: HoldLook, theme: Theme) => ((look as { accentSoft?: Record<Theme, number> }).accentSoft?.[theme] ?? (theme === "light" ? 0.1 : 0.2)) * 100;

/** Every pair the page draws, held: what fails, as `pair: ratio`. */
function failures(t: Record<string, string>, look: HoldLook, theme: Theme): string[] {
  const out: string[] = [];
  const need = (what: string, ratio: number, min: number) => {
    if (ratio < min) out.push(`${what} ${ratio.toFixed(2)}`);
  };
  for (const ground of HOLD_GROUNDS) {
    for (const text of HOLD_TEXTS) need(`${text} on ${ground}`, contrast(t[text]!, t[ground]!), 4.5);
    need(`--border-control on ${ground}`, contrast(t["--border-control"]!, t[ground]!), 3);
    need(`--accent on ${ground}`, contrast(t["--accent"]!, t[ground]!), 4.5);
  }
  // The contract button: the accent with its own words on it, and its ring (the accent) on every ground, above.
  need("--accent-fg on --accent (the contract button)", contrast(t["--accent-fg"]!, t["--accent"]!), 4.5);
  // Its tint over the card ground, as the page draws it.
  need("--accent on its tint", contrast(t["--accent"]!, mix(t["--accent"]!, t["--surface"]!, soft(look, theme))), 4.5);
  if (t["--accent-2"] !== undefined) need("--accent-2-fg on --accent-2", contrast(t["--accent-2-fg"]!, t["--accent-2"]!), 4.5);
  return out;
}

/** What owners type: nothing, light and dark extremes, mid tones, colours close to each skin's own text. */
const TYPED: [string, OwnerTheme][] = [
  ["nothing", NO_THEME],
  ["a white page", { ...NO_THEME, bg: "#ffffff", bgDark: "#ffffff", surface: "#ffffff", surfaceDark: "#ffffff" }],
  ["a black page", { ...NO_THEME, bg: "#000000", bgDark: "#000000", surface: "#000000", surfaceDark: "#000000" }],
  ["a grey page", { ...NO_THEME, bg: "#777777", surface: "#888888" }],
  ["a yellow accent", { ...NO_THEME, accent: "#ffe14d" }],
  ["a black accent and second accent", { ...NO_THEME, accent: "#000000", accent2: "#000000" }],
  ["a white accent and second accent", { ...NO_THEME, accent: "#ffffff", accentDark: "#ffffff", accent2: "#ffffff", accent2Dark: "#ffffff" }],
  ["a teal accent with its own dark", { ...NO_THEME, accent: "#0d9488", accentDark: "#5eead4" }],
  ["a purple accent on a cream page", { ...NO_THEME, accent: "#7c3aed", bg: "#fff8e6", surface: "#fffdf5", accent2: "#f59e0b" }],
  ["a red second accent on a navy dark page", { ...NO_THEME, accent2: "#e11d48", accent2Dark: "#e11d48", bgDark: "#0b1530", surfaceDark: "#13204a" }],
  ["everything at once", { accent: "#ff6600", accentDark: "#ffaa66", accent2: "#123456", accent2Dark: "#abcdef", bg: "#fafafa", bgDark: "#1a1a1a", surface: "#ffffff", surfaceDark: "#262626", headingFace: "serif", textFace: "system", shape: "round" }],
];

describe("the owner's theme over the house's own look and every built-in skin, in both themes", () => {
  for (const skin of SKIN_IDS) {
    for (const [what, owner] of TYPED) {
      it(`${skin}: ${what} reads everywhere`, () => {
        const look = LOOKS[skin];
        const css = brandCss(owner, look);
        if (what === "nothing") expect(css).toBeNull();
        for (const theme of THEMES) expect(failures(drawn(css, look, theme), look, theme), `${skin} ${theme}`).toEqual([]);
      });
    }
  }

  it("never writes what was typed where it would not read", () => {
    const r = rules(brandCss({ ...NO_THEME, bg: "#333333", accent: "#ffe14d" }, LOOKS.soft)!);
    // A dark grey page under Soft's dark words, a yellow accent on a light page: both moved until they read.
    expect(r[LIGHT]!["--bg"]).not.toBe("#333333");
    expect(r[LIGHT]!["--wh-accent"]).not.toBe("#ffe14d");
    // In the dark the same yellow reads as it is.
    expect(r[DARK]!["--wh-accent"]).toBe("#ffe14d");
  });

  it("writes only the theme's own custom properties, the accent as the house names it, never anyone else's", () => {
    const css = brandCss(TYPED.at(-1)![1], LOOKS.editorial)!;
    const declared = [...css.matchAll(/\{([^{}]*)\}/g)].flatMap((b) => [...b[1]!.matchAll(/([\w-]+)\s*:/g)].map((d) => d[1]!));
    expect(declared.length).toBeGreaterThan(0);
    // `--radius-block` is the kit's own corner for a block (skin kit 0.3.93), set with the others by a shape.
    for (const name of declared) expect(name).toMatch(/^--(wh-accent(-fg)?|accent-(2|2-fg|soft)|bg|surface(-2|-3)?|font-(display|heading|text)|radius-(card|control|chip|pill|block))$/);
    expect(css).not.toMatch(/url\(|expression|javascript|@import|--app-/i);
    expect(brandCss({ ...NO_THEME, accent: "#0f5132; } body { display: none" }, LOOKS.house)).toBeNull();
  });
});

describe("the faces and the corners", () => {
  it("takes a face only from the worn skin's own list, never a script face as text", () => {
    const head = (skin: SkinId, face: string) => rules(brandCss({ ...NO_THEME, headingFace: face, textFace: face }, LOOKS[skin]) ?? "")[ROOT] ?? {};
    expect(head("soft", "pacifico")["--font-heading"]).toBe(FACES.pacifico.stack);
    expect(head("soft", "pacifico")["--font-text"]).toBeUndefined();
    expect(head("house", "fraunces")).toEqual({});
    expect(head("editorial", "fraunces")["--font-text"]).toBe(FACES.fraunces.stack);
    expect(head("postcard", "karla")["--font-heading"]).toBe(FACES.karla.stack);
    expect(head("house", "not-a-face")).toEqual({});
    for (const skin of SKIN_IDS) for (const use of ["heading", "text"] as const) expect(LOOKS[skin].faces[use].every((f) => f in FACES), `${skin} ${use}`).toBe(true);
  });

  it("sets the corners as the kit's four radii", () => {
    for (const shape of ["square", "soft", "round"] as const) expect(rules(brandCss({ ...NO_THEME, shape }, LOOKS.house)!)[ROOT]).toEqual(SHAPE_RADII[shape]);
    expect(brandCss({ ...NO_THEME, shape: "wobbly" as never }, LOOKS.house)).toBeNull();
  });
});

describe("over an install's own skin package", () => {
  /** A package's tokens as the kit applied them: a green page, its own accent. */
  const tokens: ResolvedTokens = {
    light: { "--bg": "#eef5ee", "--surface": "#ffffff", "--fg": "#10251a", "--accent": "#1b5e20", "--accent-fg": "#ffffff" },
    dark: { "--bg": "#0c1a10", "--surface": "#12241a", "--fg": "#e6f2e8", "--accent": "#81c784", "--accent-fg": "#0c1a10" },
  };
  const look = packageLook(LOOKS.house, tokens);

  it("holds the owner's colours to the package's own, its faces standing", () => {
    expect(look.accent).toEqual({ light: "#1b5e20", dark: "#81c784" });
    expect(look.tokens.light["--bg"]).toBe("#eef5ee");
    for (const [, owner] of TYPED) {
      const css = brandCss(owner, look, { packageWorn: true });
      for (const theme of THEMES) expect(failures(drawn(css, look, theme), look, theme), theme).toEqual([]);
      expect(css ?? "").not.toMatch(/--font-/);
    }
    expect(packageLook(LOOKS.house, null)).toBe(LOOKS.house);
  });
});

describe("the house's accent alone (an install that sets nothing else)", () => {
  it("is the look's own while the owner sets none, or sets something that is no colour", () => {
    expect(brandCss(null)).toBeNull();
    expect(brandCss({ accent: null, accentDark: null })).toBeNull();
    expect(brandCss({ accent: "orange-ish", accentDark: "" })).toBeNull();
  });

  it("keeps a colour that already reads as it was typed, and writes it as the house's own name", () => {
    expect(heldAccent({ accent: "#0f5132", accentDark: "#9ee6b8" })).toEqual({ light: { accent: "#0f5132", fg: "#ffffff" }, dark: { accent: "#9ee6b8", fg: "#0f0f14" } });
    const css = brandCss({ accent: "#0f5132", accentDark: "#9ee6b8" }, HOUSE_LOOK)!;
    expect(css).toContain("--wh-accent: #0f5132;");
    expect(css).toContain("--wh-accent: #9ee6b8;");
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
    expect([H.logo, H.tagline, H.accent, H.accentDark, H.skin]).toEqual([null, null, null, null, null]);
    // A logo the key serves no address for draws no picture.
    expect(houseOf(row).logo).toBeNull();
  });
});
