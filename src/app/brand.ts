/**
 * THE OWNER'S THEME OVER THE SKIN THE GUEST SITE WEARS, FROM ITS SETTINGS ROW:
 * the accent and the second accent, the page and card grounds (each a light
 * and an optional dark value), the heading and text faces, the corners
 * (`theme.ts` reads them; the desk's Skin pane writes them). The logo and the
 * line under the name are drawn by the header slot (`../view/skin/house.tsx`).
 * Whatever the owner leaves empty stays as the worn skin draws it (the house's
 * own: the bird, no line, the navy).
 *
 * EVERY COLOUR IS HELD TO AA IN BOTH THEMES, WHATEVER IS TYPED, by the skin
 * kit's own hold (`holdOwnerTheme`), the one every app's theme layer uses,
 * over the worn skin's colours (`../view/skins/looks.ts`), not the house's:
 * the accent darkened or lightened until its words read on it and it reads as
 * words on every ground and on its own tint; a ground moved toward the skin's
 * own until every text and control edge reads on it. A colour that already
 * reads is kept as it is; anything that is no colour is ignored. A face is
 * one of the worn skin's list (`allowedFace`), the corners one of the kit's
 * three shapes (`SHAPE_RADII`).
 *
 * WRITTEN AS ONE SHEET OF ITS OWN, never a `style`: the accent as the house
 * names it (`--wh-accent`, `--wh-accent-fg`, so `--accent`, its tint and the
 * contract button follow), every other colour by its token, per theme; the
 * faces and corners whatever the theme. On four `:root`s, so it outweighs
 * `tokens.css` and a worn skin's blocks (`:root[data-skin=…]` and its dark one)
 * whatever order the sheets load in; and on the house's own root, which
 * carries the theme too. Every value is one the hold wrote, never what was
 * typed. The desk is staff: no theme reaches it.
 *
 * Over an install's own skin package (the kit's, `../view/skin/kit.tsx`), the
 * colours and corners are held to the package's own colours (`packageLook`);
 * its faces stand (a package lists none).
 */
import { holdOwnerTheme, parseHex, type HeldTheme, type HoldLook, type OwnerTheme, type ResolvedTokens } from "@adminiumjs/skin-kit";

import { FACE_CATALOGUE, HOUSE_SKIN_LOOK, type SkinLook } from "../view/skins/looks.ts";
import { HOUSE_LOOK } from "./houseLook.ts";

export { HOUSE_LOOK };

type Owner = { accent?: string | null; accentDark?: string | null };

/** The share of the accent in its tint per theme, as each skin draws it (`--accent-soft`): Postcard's light is .08. */
const softOf = (look: HoldLook): Readonly<Record<"light" | "dark", number>> => (look as Partial<SkinLook>).accentSoft ?? { light: 0.1, dark: 0.2 };

/** The owner's theme held over a look: the kit's hold, with the look's faces and its tint's share. */
export function holdTheme(theme: OwnerTheme | null, look: HoldLook = HOUSE_SKIN_LOOK): HeldTheme {
  return holdOwnerTheme(look, theme ?? {}, { faces: FACE_CATALOGUE, accentSoft: softOf(look) });
}

/**
 * The owner's accent held over the look the site wears (the house's, or a built-in skin's): each theme's accent and
 * its words' colour; null where the look keeps its own.
 */
export function heldAccent(house: Owner | null, look: HoldLook = HOUSE_LOOK): { light: { accent: string; fg: string }; dark: { accent: string; fg: string } } | null {
  const held = holdTheme({ accent: house?.accent ?? null, accentDark: house?.accentDark ?? null }, look);
  if (held.accentPair === null) return null;
  const fg = (theme: "light" | "dark") => held.tokens[theme]["--accent-fg"] ?? look.tokens[theme]["--accent-fg"]!;
  return { light: { accent: held.accentPair.light, fg: fg("light") }, dark: { accent: held.accentPair.dark, fg: fg("dark") } };
}

/**
 * A worn skin package's own colours over the look beneath it, as the hold reads them: each of the look's tokens the
 * package sets as `#rrggbb` (its `ResolvedTokens`), and its accent. The owner's colours are then held to what a guest
 * really sees under the package.
 */
export function packageLook(look: HoldLook, tokens: ResolvedTokens | null): HoldLook {
  if (tokens === null) return look;
  const over = (theme: "light" | "dark") => Object.fromEntries(Object.entries(look.tokens[theme]).map(([name, own]) => [name, parseHex(tokens[theme][name]) ?? own]));
  return {
    ...look,
    tokens: { light: over("light"), dark: over("dark") },
    accent: { light: parseHex(tokens.light["--accent"]) ?? look.accent.light, dark: parseHex(tokens.dark["--accent"]) ?? look.accent.dark },
  };
}

const rule = (selector: string, vars: Readonly<Record<string, string>>) => `${selector} { ${Object.entries(vars).map(([name, value]) => `${name}: ${value};`).join(" ")} }`;

/** Four `:root`s, and the house's own root twice: outweighs `tokens.css` and a worn skin's blocks. */
const ROOT = ":root:root:root:root";
const HOUSE_ROOT = "[data-wh-root][data-wh-root]";

/** The house names the accent's words `--wh-accent-fg` (`--accent-fg` reads it): the hold's name is written as the house's. */
const asHouse = (vars: Readonly<Record<string, string>>): Record<string, string> =>
  Object.fromEntries(Object.entries(vars).map(([name, value]) => [name === "--accent-fg" ? "--wh-accent-fg" : name, value]));

/**
 * The rules the owner's theme sets on the page, or null when it sets none. Every value is one the hold wrote, never
 * what was typed, so nothing but these properties can reach the page. `packageWorn`: a skin package's faces stand.
 */
export function brandCss(theme: OwnerTheme | Owner | null, look: HoldLook = HOUSE_SKIN_LOOK, options: { packageWorn?: boolean } = {}): string | null {
  const owner: OwnerTheme = theme ?? {};
  const held = holdTheme(options.packageWorn === true ? { ...owner, headingFace: null, textFace: null } : owner, look);
  const rules: string[] = [];
  for (const t of ["light", "dark"] as const) {
    const vars = asHouse({ ...held.vars[t], ...(held.accentPair === null ? {} : { "--wh-accent": held.accentPair[t] }) });
    delete vars["--accent"];
    if (Object.keys(vars).length === 0) continue;
    const ordered = { ...(vars["--wh-accent"] === undefined ? {} : { "--wh-accent": vars["--wh-accent"] }), ...vars };
    // Each theme on its own word: the site always names the theme on the page's root (`HouseRoot`), never leaves it to the device.
    rules.push(rule(`${ROOT}[data-theme="${t}"], ${HOUSE_ROOT}[data-theme="${t}"]`, ordered));
  }
  if (Object.keys(held.common).length > 0) rules.push(rule(ROOT, held.common));
  return rules.length === 0 ? null : rules.join("\n");
}

/** A sheet of its own on the page (no inline style): adopted where the browser can, a `<style>` element otherwise. */
function putCss(css: string): () => void {
  const doc = document as Document & { adoptedStyleSheets?: CSSStyleSheet[] };
  try {
    if (Array.isArray(doc.adoptedStyleSheets) && typeof CSSStyleSheet === "function" && "replaceSync" in CSSStyleSheet.prototype) {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(css);
      doc.adoptedStyleSheets = [...doc.adoptedStyleSheets, sheet];
      return () => {
        doc.adoptedStyleSheets = (doc.adoptedStyleSheets ?? []).filter((s) => s !== sheet);
      };
    }
  } catch {
    // an older browser: the element below
  }
  const el = document.createElement("style");
  el.dataset["brand"] = "house";
  el.textContent = css;
  document.head.append(el);
  return () => el.remove();
}

/** Set the owner's theme on the page, held over the look it wears; gives back what puts the page as it was. */
export function applyBrand(theme: OwnerTheme | Owner | null, look: HoldLook = HOUSE_SKIN_LOOK, options: { packageWorn?: boolean } = {}): () => void {
  if (typeof document === "undefined") return () => {};
  const css = brandCss(theme, look, options);
  return css === null ? () => {} : putCss(css);
}
