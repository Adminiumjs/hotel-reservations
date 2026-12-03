/**
 * THE BUILT-IN SKINS: which one the site wears, what each draws, and what
 * none of them may reach.
 *
 *   - the house's choice, its own when it chose none or something unknown; the
 *     demo's `?skin=` only in the demo build;
 *   - the house's own keeps its id and draws every slot itself; each other
 *     skin draws every slot of the house's;
 *   - every rule of a skin's sheet is scoped to it, on its own classes (drawn
 *     by its slots only), the page's own controls inside them, or Postcard's
 *     postmark (a built-in skin may decorate the house's blocks);
 *   - no skin rule touches the contract button, the legal band, the
 *     no-withdrawal line, the legal texts or a rules screen's main
 *     they stay the house's, coloured by the skin's tokens;
 *   - the settings offer exactly these skins, the house's own first.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { TABLES } from "../../manifest/tables.ts";
import { SETTINGS_SELECT } from "../../manifest/public.ts";
import { DEMO } from "../../surface.ts";
import { SLOT_PROPS } from "../skin/props.ts";
import { isSkinId, SKIN_IDS, skinFor, skinOf } from "./index.ts";
import { FACE_CATALOGUE, FACES, LOOKS } from "./looks.ts";

const PREFIX: Record<string, string> = { editorial: "ed-", soft: "sf-", postcard: "pc-" };
const css = (id: string) => readFileSync(join(process.cwd(), `src/view/skins/${id}/${id}.css`), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

/** Every rule's selectors in a sheet, `@font-face`, `@import` and `@media` heads aside, each selector of a list apart. */
function selectors(id: string): string[] {
  const out: string[] = [];
  for (const m of css(id).matchAll(/([^{}]+)\{[^{}]*\}/g)) {
    const head = m[1]!.trim().split("\n").at(-1)!.trim();
    if (head.startsWith("@") || head === "") continue;
    for (const one of head.split(/,(?![^(]*\))/)) out.push(one.trim());
  }
  return out;
}

describe("the skin the site wears", () => {
  it("is the house's choice, or its own", () => {
    expect(skinOf("postcard", "")).toBe("postcard");
    expect(skinOf("soft", "")).toBe("soft");
    expect(skinOf(null, "")).toBe("house");
    expect(skinOf("poster", "")).toBe("house");
    expect(skinOf(42, "")).toBe("house");
  });

  it("takes the address's skin only in the demo, and only one the site has", () => {
    expect(skinOf("soft", "?skin=postcard")).toBe(DEMO ? "postcard" : "soft");
    expect(skinOf("soft", "?skin=off")).toBe("soft");
    expect(skinOf(null, "?skin=poster")).toBe("house");
  });

  it("knows its ids, the house's own first", () => {
    expect(SKIN_IDS).toEqual(["house", "editorial", "soft", "postcard"]);
    expect(isSkinId("editorial")).toBe(true);
    expect(isSkinId("look")).toBe(false);
  });
});

describe("what each skin draws", () => {
  it("leaves the house's own drawings and sheet as they are", () => {
    expect(skinFor("house").drawings).toEqual({});
    expect(skinFor("house").sheet).toBeUndefined();
    expect(skinFor("house").look).toBe(LOOKS.house);
  });

  for (const id of ["editorial", "soft", "postcard"] as const) {
    it(`${id} draws every slot of the house's and loads its own sheet`, () => {
      expect(Object.keys(skinFor(id).drawings).sort()).toEqual(Object.keys(SLOT_PROPS).sort());
      expect(skinFor(id).sheet).toBeTypeOf("function");
      expect(skinFor(id).look).toBe(LOOKS[id]);
    });
  }
});

describe("the skins' sheets", () => {
  for (const id of ["editorial", "soft", "postcard"]) {
    const all = selectors(id);

    it(`${id}: scopes every rule to the skin`, () => {
      expect(all.length).toBeGreaterThan(50);
      expect(all.filter((s) => !s.startsWith(`:root[data-skin="${id}"] `) && !s.startsWith(`:root[dir="rtl"][data-skin="${id}"] `))).toEqual([]);
    });

    it(`${id}: styles only its own classes and the page's controls a slot places`, () => {
      // A rule is on the skin's own class (drawn by its slots only, or Postcard's postmark), or on a host inside one.
      const own = new RegExp(`\\.${PREFIX[id]!}`);
      expect(all.filter((s) => !own.test(s))).toEqual([]);
      const house = all.flatMap((s) => [...s.matchAll(/\.(wh-[\w-]+)/g)].map((m) => m[1]!));
      expect([...new Set(house)].filter((c) => !["wh-nav", "wh-nav-link", "wh-icon-button", "wh-lang-select"].includes(c))).toEqual([]);
    });

    it(`${id}: never touches the contract button, the legal band and texts, the no-withdrawal line or a rules screen's main`, () => {
      const locked = /kit-contract|wh-contract|data-kit-contract|wh-band|data-kit-band|data-legal|wh-legal|wh-steps|wh-accept|wh-terms-moved|wh-chg|kit-rules-main|wh-main|wh-rules-layer/;
      // A rule may say it leaves one out (`:not(…)`); it may never name one.
      expect(all.filter((s) => locked.test(s.replace(/:not\([^)]*\)/g, "")))).toEqual([]);
    });

    it(`${id}: sets no token outside its tokens.css`, () => {
      expect(css(id).replace(/@font-face\s*\{[^}]*\}/g, "")).not.toMatch(/(^|[\s;{])--[\w-]+\s*:/);
    });
  }
});

describe("the faces a skin offers", () => {
  it("offers its own first and the house's Manrope, never a script face as text", () => {
    for (const id of SKIN_IDS) {
      const { heading, text } = LOOKS[id].faces;
      expect(heading, id).toContain("manrope");
      expect(text, id).toContain("manrope");
      for (const f of text) expect(FACE_CATALOGUE[f]?.script, `${id} ${f}`).not.toBe(true);
    }
    expect(Object.keys(FACE_CATALOGUE).sort()).toEqual(Object.keys(FACES).sort());
  });
});

describe("the settings' choice", () => {
  it("offers the house's own and the three skins, each named, empty being the house's", () => {
    const settings = TABLES.find((t) => t.ref === "settings")!;
    const column = settings.columns.find((c) => c.ref === "skin")!;
    expect(column.type).toBe("enum");
    expect(column.enum).toEqual([...SKIN_IDS]);
    expect(column.nullable).toBe(true);
    expect(SETTINGS_SELECT).toContain("skin");
  });
});
