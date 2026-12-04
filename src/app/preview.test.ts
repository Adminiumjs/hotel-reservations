/**
 * The skin preview's guest side: a tab takes the desk's unsaved skin only from
 * the window that opened it, only from an origin the config trusts, only with
 * its number, each value through the saved row's own check; and the site reads
 * what it took as it reads a saved row.
 */
import type { PreviewWindow } from "@adminiumjs/skin-kit/preview";
import { afterEach, describe, expect, it } from "vitest";

import { askMakeLive, lookNow, previewed, previewNow, showPreview, startSkinPreview, stopPreview } from "./preview.ts";
import { announcementOf, ownerThemeOf, PREVIEW_COLUMNS, PREVIEW_SHAPE, shownSections } from "./theme.ts";

const NONCE = "a".repeat(32);
const SITE = "https://wren.example";

/** A tab the desk opened: its opener, the messages it posts back, and a way to hand it a message. */
function tab(hash = `#look-preview=${NONCE}`) {
  const posted: { message: unknown; origin: string }[] = [];
  const listeners = new Set<(event: MessageEvent) => void>();
  const opener = { postMessage: (message: unknown, origin: string) => posted.push({ message, origin }) };
  const win: PreviewWindow = {
    location: { hash },
    opener,
    addEventListener: (_type, listener) => listeners.add(listener),
    removeEventListener: (_type, listener) => listeners.delete(listener),
  };
  const send = (data: unknown, from: { origin?: string; source?: unknown } = {}) => {
    for (const listener of listeners) listener({ data, origin: from.origin ?? SITE, source: from.source ?? opener } as MessageEvent);
  };
  return { win, posted, send };
}

afterEach(() => stopPreview());

describe("a preview tab", () => {
  it("asks the window that opened it, at the trusted origins only, with its number", () => {
    const t = tab();
    expect(startSkinPreview([SITE, "not an origin"], t.win)).toBe(true);
    expect(t.posted).toEqual([{ message: { kind: "hotel-skin-preview-ready", nonce: NONCE }, origin: SITE }]);
  });

  it("is no preview without a number in its fragment or a window that opened it", () => {
    expect(startSkinPreview([SITE], tab("#wh-main").win)).toBe(false);
    const t = tab();
    expect(startSkinPreview([SITE], { ...t.win, opener: null })).toBe(false);
    expect(previewNow()).toBeNull();
  });

  it("takes only checked values, from its opener, at a trusted origin, with its number", () => {
    const t = tab();
    startSkinPreview([SITE], t.win);
    const values = (settings: Record<string, unknown>) => ({ kind: "hotel-skin-preview", nonce: NONCE, values: { settings, lists: {} } });
    // From another window, another origin, or with another number: nothing.
    t.send(values({ skin: "postcard" }), { source: {} });
    t.send(values({ skin: "postcard" }), { origin: "https://evil.example" });
    t.send({ ...values({ skin: "postcard" }), nonce: "b".repeat(32) });
    expect(previewNow()).toBeNull();
    t.send(values({ skin: "postcard", accent: "#7a2e1f", page_bg: "url(x)", heading_face: "comic-sans", announcement_text: "The garden rooms open in August", announcement_link: "javascript:alert(1)", home_sections: "rooms,-morning", logo: "https://evil.example/x.png" }));
    expect(previewNow()?.settings).toEqual({ skin: "postcard", accent: "#7a2e1f", announcement_text: "The garden rooms open in August", home_sections: "rooms,-morning" });
    // "Make it live" asks the desk; its answer is said.
    askMakeLive();
    expect(previewNow()?.state).toBe("saving");
    expect(t.posted.at(-1)).toEqual({ message: { kind: "hotel-skin-preview-live", nonce: NONCE }, origin: SITE });
    t.send({ kind: "hotel-skin-preview-saved", nonce: NONCE, ok: true });
    expect(previewNow()?.state).toBe("live");
  });
});

describe("the site under a preview", () => {
  const saved = { skin: "editorial", accent: "#25415c", home_sections: null, announcement_text: "Saved line" };

  it("reads the previewed columns over the saved look, and nothing else", () => {
    expect(lookNow(saved)).toEqual(saved);
    showPreview({ skin: "soft", accent: "#123456", home_sections: "visit,hero", announcement_text: "Unsaved line", logo: "x" });
    const look = lookNow(saved);
    expect(look["skin"]).toBe("soft");
    expect(ownerThemeOf(look).accent).toBe("#123456");
    expect(shownSections(look["home_sections"])).toEqual(["visit", "hero", "story", "morning", "rooms"]);
    expect(announcementOf(look)?.text).toBe("Unsaved line");
    expect(look["logo"]).toBeUndefined();
    expect(previewed(saved, null)).toEqual(saved);
  });

  it("takes the house's own skin back as an empty skin", () => {
    showPreview({ skin: null });
    expect(lookNow(saved)["skin"]).toBeNull();
  });

  it("makes the demo's preview live through the page's own save, and says when it failed", async () => {
    let closed = false;
    showPreview({ accent: "#123456" }, { makeLive: () => Promise.resolve(false), close: () => (closed = true) });
    askMakeLive();
    expect(previewNow()?.state).toBe("saving");
    await Promise.resolve();
    await Promise.resolve();
    expect(previewNow()?.state).toBe("failed");
    expect(closed).toBe(false);
  });

  it("carries the skin and every column of the theme layer, nothing more", () => {
    expect([...PREVIEW_COLUMNS].sort()).toEqual(["skin", "accent", "accent_dark", "accent_2", "accent_2_dark", "page_bg", "page_bg_dark", "surface_bg", "surface_bg_dark", "heading_face", "text_face", "shape", "home_sections", "announcement_on", "announcement_text", "announcement_link", "announcement_link_label", "footer_contact", "footer_links"].sort());
    expect(PREVIEW_SHAPE.prefix).toBe("hotel-skin-preview");
  });
});
