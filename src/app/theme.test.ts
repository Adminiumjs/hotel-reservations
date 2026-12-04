/**
 * The owner's theme layer as the settings row keeps it: read the same way for a
 * saved row, a preview's values and a row a release behind (no column at all).
 */
import { describe, expect, it } from "vitest";

import { buildManifest } from "../manifest/build.ts";
import { SETTINGS_SELECT } from "../manifest/public.ts";
import { announcementOf, announcementTarget, contactLinesOf, footerLinksOf, footerLinksText, HOME_SECTIONS, NEW_THEME_COLUMNS, ownerThemeOf, sectionsOf, sectionsText, shownSections, socialTarget, THEME_COLUMNS } from "./theme.ts";

describe("the theme layer's columns", () => {
  it("are settings columns, every one empty by default and served to the guest site", () => {
    const manifest = buildManifest() as { requiredSchema: { tables: { ref: string; columns: { ref: string; nullable?: boolean; default?: unknown; label?: Record<string, string> }[] }[] } };
    const settings = manifest.requiredSchema.tables.find((t) => t.ref === "settings")!.columns;
    for (const column of THEME_COLUMNS) {
      const col = settings.find((c) => c.ref === column);
      expect(col, column).toBeDefined();
      expect([col!.nullable, col!.default], column).toEqual([true, undefined]);
      // Readable in all eight languages.
      expect(Object.keys(col!.label ?? {}).sort(), column).toEqual(["ar-EG", "cs-CZ", "da-DK", "de-DE", "en-US", "fr-FR", "zh-CN", "zh-TW"]);
      expect(SETTINGS_SELECT, column).toContain(column);
    }
    expect(NEW_THEME_COLUMNS).not.toContain("accent");
  });
});

describe("a row a release behind", () => {
  it("reads as no theme at all", () => {
    expect(Object.values(ownerThemeOf({})).every((v) => v === null)).toBe(true);
    expect(shownSections(undefined)).toEqual([...HOME_SECTIONS]);
    expect(announcementOf({})).toBeNull();
    expect([contactLinesOf(undefined), footerLinksOf(undefined)]).toEqual([[], []]);
  });
});

describe("the home page's sections", () => {
  it("are every section once, in the owner's order, the rest after in the house's", () => {
    expect(sectionsOf("rooms,-morning,hero")).toEqual([
      { section: "rooms", shown: true },
      { section: "morning", shown: false },
      { section: "hero", shown: true },
      { section: "story", shown: true },
      { section: "visit", shown: true },
    ]);
    expect(shownSections("rooms,-morning,hero")).toEqual(["rooms", "hero", "story", "visit"]);
    // Junk, repeats and unknown sections are left out.
    expect(shownSections(" hero , hero, -nope, <b>, -visit,,")).toEqual(["hero", "story", "morning", "rooms"]);
  });

  it("are kept as a short line, or nothing while they are the house's own", () => {
    expect(sectionsText(sectionsOf(""))).toBeNull();
    expect(sectionsText(sectionsOf("hero,story,morning,visit,rooms"))).toBeNull();
    expect(sectionsText(sectionsOf("rooms,-morning"))).toBe("rooms,-morning,hero,story,visit");
    expect(sectionsOf(sectionsText(sectionsOf("visit,-hero"))!)).toEqual(sectionsOf("visit,-hero"));
  });
});

describe("the announcement", () => {
  it("is one line of the owner's words while written and not switched off", () => {
    expect(announcementOf({ announcement_text: "  Rooms for\nthe summer  " })).toEqual({ text: "Rooms for the summer", link: null });
    expect(announcementOf({ announcement_text: "Closed Monday", announcement_on: false })).toBeNull();
    expect(announcementOf({ announcement_text: "Closed Monday", announcement_on: 0 })).toBeNull();
    expect(announcementOf({ announcement_text: "Closed Monday", announcement_on: 1 })).toEqual({ text: "Closed Monday", link: null });
    expect(announcementOf({ announcement_text: "   ", announcement_on: true })).toBeNull();
  });

  it("links one of the house's pages, or an https: or mailto: address, with words, and nothing else", () => {
    const with_ = (link: string, label = "The rooms") => announcementOf({ announcement_text: "Summer rooms", announcement_link: link, announcement_link_label: label })?.link ?? null;
    expect(with_("rooms")).toEqual({ label: "The rooms", to: "rooms" });
    expect(with_("https://wren.example/summer")).toEqual({ label: "The rooms", to: "https://wren.example/summer" });
    expect(with_("mailto:desk@wren.example")).toEqual({ label: "The rooms", to: "mailto:desk@wren.example" });
    for (const bad of ["javascript:alert(1)", "//evil.example", "http://wren.example", "terms", "reserve", "conf", "/rooms", "data:text/html,x"]) expect(with_(bad), bad).toBeNull();
    expect(with_("rooms", "  ")).toBeNull();
    expect(announcementTarget("giftcard")).toBe("giftcard");
  });
});

describe("the footer's own lines", () => {
  it("keeps four contact lines, plain words each", () => {
    expect(contactLinesOf("Four Quay Steps\n\n  Bellhaven   \nA\nB\nC")).toEqual(["Four Quay Steps", "Bellhaven", "A", "B"]);
  });

  it("keeps a known network and an https: address per line, and nothing else", () => {
    const typed = ["Instagram https://instagram.com/wren", "Mastodon https://mastodon.social/@wren", "Facebook http://facebook.com/wren", "MySpace https://myspace.com/wren", "Pinterest javascript:alert(1)", "LinkedIn", "Instagram   https://instagram.com/second"].join("\n");
    expect(footerLinksOf(typed)).toEqual([
      { network: "Instagram", to: "https://instagram.com/wren" },
      { network: "Mastodon", to: "https://mastodon.social/@wren" },
      { network: "Instagram", to: "https://instagram.com/second" },
    ]);
    expect(socialTarget("mailto:a@b.example")).toBeNull();
    expect(footerLinksText([{ network: "Instagram", url: " https://instagram.com/wren " }, { network: "Facebook", url: "" }])).toBe("Instagram https://instagram.com/wren");
    expect(footerLinksText([])).toBeNull();
  });
});
