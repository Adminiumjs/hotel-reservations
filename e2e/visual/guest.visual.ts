/**
 * HOTEL'S GUEST SIDE, DRAWN IN A REAL BROWSER: A SCREENSHOT AND AXE PER STATE.
 *
 * Why this exists. `npm run e2e` walks every screen of the demo card with axe,
 * but keeps no baselines and leaves the two rules jsdom cannot run to chance.
 * The skin seam that follows maps every inline style literal of the guest side
 * onto tokens, one for one, and moves the screens a skin restyles onto classes;
 * this run is how that change proves it moved nothing. Every state below is
 * screenshotted against a Linux baseline and swept by axe with
 * `color-contrast` and `target-size` ON. A change meant to show updates the
 * baselines in the same commit and says so in `DECLARED-DIFFS.md`.
 *
 * What it drives. The demo build (`npm run build:demo`), served as the website
 * frames it (`adminium-app serve-demo`), with no Adminium anywhere: Wren House lives in the
 * page (`src/demo/`) and mounts the same `HouseRoot` a real guest site does.
 * The demo reads its language, its theme and (for this run) `?eu=on` from the
 * address as it starts (`src/main.tsx`). A state is then reached through the
 * demo's own handles (`window.__house`: the card's `go` and its shortcuts, the
 * same code `src/demoBridge.ts` runs for the card's messages, but awaited, so
 * no message can be lost or overtaken), or by pressing what a guest presses.
 *
 * Determinism. The demo keeps its own clock (Tue 28 Jul 2026, 09:05 in New
 * York, `src/demo/world.ts`); the browser's `Date` is pinned to the same moment
 * and zone. Fonts are waited for, motion is reduced, animations and the caret
 * are off in every screenshot, toasts are waited out, the pointer is moved off
 * whatever it pressed, and the server answers nothing but the built files. Each
 * test is a fresh browser context, so a fresh Wren House.
 *
 * ─── THE STATE TABLE ───────────────────────────────────────────────────────
 *
 * Every state at 1280 light in en-US (`BASE`), and about twenty of them again
 * in a chosen mix of dark, Arabic (ar-EG, right to left) and 390 (`more`), the
 * busiest screens first: the home page, the rooms, the results, a room type,
 * reserving with the pay-now / pay-at-desk choice (pay now is chosen in every
 * reserve state but `reserve-pay-desk`) and the button that books,
 * the confirmation, signing in, the guest's reservations and one of them. One
 * German shot is the button that books at 390 (the locked "Zahlungspflichtig
 * buchen", V24), with the EU parts on.
 *
 * The EU parts (the no-withdrawal line above the button, on the price that
 * moved, in the confirmation) show only while the house sells to the EU; the
 * demo's house is in the US, so those states open with `?eu=on` (`eu: true`)
 * and the rest are the EU-off look. `open()` checks which.
 *
 * Every screen is shot as the viewport shows it from the top, but for the home
 * page at 1280, shot whole; a state about a part lower down (`at`) is scrolled
 * until that part is in the middle of the viewport first. Overlays are shot
 * where they are.
 *
 * The house's legal texts (the demo's Adminium keeps Wren House's samples as
 * version 1): the band after the footer on every screen, each legal page (the
 * terms page with how the contract is made), how the contract is made opened
 * before the button, and the line a press gets when the texts moved while the
 * guest reserved. A stay on set dates carries no right of withdrawal, so there
 * is no withdrawal page and no "Cancel a contract". A phone menu: the guest
 * header has none (its nav wraps at 390), so V24's "Arabic phone menu" is the
 * Arabic 390 home page and rooms instead.
 *
 * ─── THE AXE ALLOW-LIST ────────────────────────────────────────────────────
 *
 * Hotel as it is in 0.3.5 is the baseline. Each violation it already has is
 * listed in `ALLOWED` with its rule, the element and why, so the run is green
 * today and red the moment anything adds a new one. Nothing is fixed here; an
 * entry is deleted when the app is fixed.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import AxeBuilder from "@axe-core/playwright";
import { contractLabelProblem } from "@adminiumjs/skin-kit";
import { expect, test, type Page, type TestInfo } from "@playwright/test";

// ── the looks ───────────────────────────────────────────────────────────────

/** The built-in skins a house may wear instead of its own (`src/view/skins/`), opened with the demo's `?skin=`. */
const SKINS = ["editorial", "soft", "postcard"] as const;
type Skin = (typeof SKINS)[number];
/** Each skin's accent (its `tokens.css`): the contract button wears it (the owner's rule), in its own face and words. */
const SKIN_ACCENT: Record<Skin, Record<"light" | "dark", string>> = {
  editorial: { light: "#8a1d14", dark: "#f2a091" },
  soft: { light: "#a83c62", dark: "#f4a9c3" },
  postcard: { light: "#13695b", dark: "#6fcfba" },
};
const rgb = (hex: string) => `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(", ")})`;

type Theme = "light" | "dark";
type Surface = "closed" | "sign-in" | "invited";
type Lang = "en-US" | "ar-EG" | "de-DE";
interface Look {
  theme: Theme;
  width: 390 | 1280;
  lang: Lang;
}

const HEIGHT = { 390: 844, 1280: 900 } as const;
const look = (theme: Theme, width: 390 | 1280, lang: Lang = "en-US"): Look => ({ theme, width, lang });

/** Every state, once. */
const BASE = look("light", 1280);
const DARK = look("dark", 1280);
const PHONE = look("light", 390);
const PHONE_AR = look("light", 390, "ar-EG");
const PHONE_DARK = look("dark", 390);
const PHONE_DE = look("light", 390, "de-DE");

// ── the demo ────────────────────────────────────────────────────────────────

/** The demo's own "now" (`src/demo/world.ts` `DEMO_START`): Tue 28 Jul 2026, 09:05 in New York. */
const DEMO_START = Date.parse("2026-07-28T13:05:00Z");

interface Handles {
  app: { state: { view: string } };
  scenes: { go(view: string): Promise<void>; shortcuts: Record<string, () => void | Promise<void>> };
}

/** The card's `go`, awaited: the screen with what it needs to show (`src/demo/scenes.ts`). */
async function go(page: Page, view: string): Promise<void> {
  await page.evaluate(async (v) => {
    await (window as unknown as { __house: Handles }).__house.scenes.go(v);
  }, view);
}

/** One of the card's shortcuts, awaited. */
async function play(page: Page, id: string): Promise<void> {
  // The run is held on the window and waited for from here: a promise only `evaluate` held was once collected
  // mid-shortcut on the PC ("Resulting promise was garbage collected", close-309).
  await page.evaluate((s) => {
    const w = window as unknown as { __house: Handles; __visualPlay?: { done: boolean; error: string | null; run: Promise<void> } };
    const run = w.__house.scenes.shortcuts[s];
    if (run === undefined) throw new Error(`no shortcut ${s}`);
    const held: { done: boolean; error: string | null; run: Promise<void> } = { done: false, error: null, run: Promise.resolve() };
    held.run = Promise.resolve()
      .then(() => run())
      .then(
        () => void (held.done = true),
        (e: unknown) => void (held.error = String(e)),
      );
    w.__visualPlay = held;
  }, id);
  await page.waitForFunction(() => {
    const held = (window as unknown as { __visualPlay?: { done: boolean; error: string | null } }).__visualPlay;
    return held !== undefined && (held.done || held.error !== null);
  }, undefined, { timeout: 15_000 });
  const error = await page.evaluate(() => (window as unknown as { __visualPlay: { error: string | null } }).__visualPlay.error);
  expect(error, `shortcut ${id}`).toBeNull();
}

/** A fresh Wren House in a look, opened as the website opens it, with its EU parts on or off, in a built-in skin. */
async function open(page: Page, l: Look, eu: boolean, skin?: Skin, owner = false, pages = false, surface?: Surface): Promise<void> {
  await page.setViewportSize({ width: l.width, height: HEIGHT[l.width] });
  await page.emulateMedia({ colorScheme: l.theme, reducedMotion: "reduce" });
  await page.clock.setFixedTime(DEMO_START);
  const q = new URLSearchParams({ lang: l.lang, theme: l.theme });
  if (eu) q.set("eu", "on");
  if (skin !== undefined) q.set("skin", skin);
  // The owner's theme over the skin (the demo's `?owner=on`: an accent, the sections reordered, the announcement, footer lines).
  if (owner) q.set("owner", "on");
  // The house's Landing pages (the demo's `?pages=on`: "Our story" live, "Weddings" a draft).
  if (pages) q.set("pages", "on");
  // A customer surface's gate (the demo's `?surface=`): switched off, for signed-in guests, or for invited guests.
  if (surface !== undefined) q.set("surface", surface);
  await page.goto(`./?${q.toString()}`);
  await page.waitForFunction(() => (window as unknown as { __house?: unknown }).__house !== undefined);
  await expect(page.locator("[data-wh-root] main")).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-theme", l.theme);
  await expect(page.locator("html")).toHaveAttribute("lang", l.lang);
  await expect(page.locator("html")).toHaveAttribute("dir", l.lang === "ar-EG" ? "rtl" : "ltr");
  const euOn = await page.evaluate(() => (window as unknown as { __house: { app: { world(): { H: { euOn: boolean | null } } | null } } }).__house.app.world()?.H.euOn ?? null);
  expect(euOn, "the house's EU parts").toBe(eu);
  if (skin === undefined) await expect(page.locator("html")).not.toHaveAttribute("data-skin", /./);
  else await expect(page.locator("html")).toHaveAttribute("data-skin", skin);
}

/** Everything drawn and still: no toast passing, nothing loading, fonts in, then placed and two frames painted. */
async function still(page: Page, place: "top" | "here" | string): Promise<void> {
  await page.mouse.move(0, 0);
  await expect(page.locator('[data-wh-frame] > div > [role="status"]:not(#wh-said) > *')).toHaveCount(0, { timeout: 10_000 });
  await expect(page.locator('[style*="wh-shimmer"]')).toHaveCount(0, { timeout: 10_000 });
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0, { timeout: 10_000 });
  await page.waitForLoadState("networkidle");
  await page.evaluate(async (place) => {
    await document.fonts.ready;
    if (place === "top") window.scrollTo(0, 0);
    else if (place !== "here") document.querySelector(place)?.scrollIntoView({ block: "center", inline: "nearest" });
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  }, place);
}

// ── what a guest does ───────────────────────────────────────────────────────

/** The contract button: the skin kit's locked one (`kit-contract`, `data-kit-contract`). */
const BOOK = "[data-kit-contract]";

/** The house's own words for an English sentence in the page's language (`translations/`), to press a button by its name. */
async function say(page: Page, key: string): Promise<string> {
  const lang = (await page.locator("html").getAttribute("lang")) ?? "en-US";
  if (lang === "en-US") return key;
  const part = (name: string, tag: string) => JSON.parse(readFileSync(join(import.meta.dirname, `../../translations/${name}/${tag}.json`), "utf8")) as Record<string, string>;
  for (const name of ["customer", "shared"]) {
    const found = Object.entries(part(name, "en-US")).find(([, english]) => english === key)?.[0];
    const said = found === undefined ? undefined : part(name, lang)[found];
    if (said !== undefined) return said;
  }
  throw new Error(`no ${lang} words for "${key}"`);
}

/** A button pressed by its name, as a guest finds it. */
async function press(page: Page, key: string): Promise<void> {
  await page.getByRole("button", { name: await say(page, key), exact: true }).click();
}

/**
 * A part with no id or mark of its own, marked for `at` (`[data-visual-at]`): an attribute only this run reads, never
 * drawn. Selectors on inline `style` would break the moment A1 moves a literal onto a token.
 */
async function markAt(page: Page, name: string): Promise<void> {
  await page.getByRole("button", { name: await say(page, name), exact: true }).evaluate((e) => e.setAttribute("data-visual-at", ""));
}

/** Reserving the Garden room for the card's dates, the guest's details filled by the card's "fill-guest". */
async function reserveFilled(page: Page): Promise<void> {
  await go(page, "reserve");
  await expect(page.locator("#rv-first")).toBeVisible();
  await play(page, "fill-guest");
  await expect(page.locator("#rv-first")).not.toHaveValue("");
  await expect(page.locator('[data-legal="before-book"] [data-legal="contract-total"]')).not.toBeEmpty();
}

/** A legal page of the house (`legal/<page>`), opened as the band's link opens it. */
async function legal(page: Page, which: "legal-notice" | "terms" | "privacy"): Promise<void> {
  await page.evaluate((w) => (window as unknown as { __house: { app: { openLegal(p: string): void } } }).__house.app.openLegal(w), which);
  await expect(page.locator('[data-legal="page"] h1')).toBeVisible();
}

/** Priya, signed in through the card's "go", on her reservations. */
async function priyaList(page: Page): Promise<void> {
  await go(page, "list");
  await expect(page.locator('[data-screen-label="Your reservations"]')).toBeVisible();
}

/** Priya's next stay (WH-S3303), opened from the card's "go". */
async function priyaOne(page: Page): Promise<void> {
  await go(page, "one");
  await expect(page.locator('[data-screen-label="One reservation"]')).toBeVisible();
}

/** The desk's Skin pane, as the demo's manager opens it: the house's desk, the manager signed in, on Skin. */
async function skinPane(page: Page): Promise<void> {
  await page.evaluate(() => {
    const h = (window as unknown as { __house: { app: { forget(k: string): void; setPersona(p: string): void; go(v: string): void }; demo: { desk: { person: unknown } } } }).__house;
    h.demo.desk.person = { name: "Owen Tremayne", roles: ["manager"] };
    h.app.forget("desk:me");
    h.app.setPersona("desk");
    h.app.go("skin");
  });
  await expect(page.locator("#wh-sk-bar-line")).toBeVisible({ timeout: 15_000 });
}

/**
 * The pane with a field the site can't take: an accent that is no colour, the bar naming it, "Make it live" off; and
 * a card ground too dark for the words, shown as the colour the site would use.
 */
async function skinPaneInvalid(page: Page): Promise<void> {
  await skinPane(page);
  await page.locator("#wh-sk-c-accent-light").fill("navy");
  await page.locator("#wh-sk-c-surface-light").fill("#333333");
  await expect(page.locator("#wh-sk-c-accent-light")).toHaveAttribute("aria-invalid", "true");
  await expect(page.locator("#wh-sk-c-surface-light-msg")).toContainText("so text stays readable");
}

/** The pane changed: Postcard chosen, the rooms moved up, the announcement written. */
async function skinPaneChanged(page: Page): Promise<void> {
  await skinPane(page);
  await page.locator(".wh-sk-thumb input").nth(3).check();
  await page.locator("#wh-sk-sec-rooms-up").click();
  await page.locator("#wh-sk-ann-text").fill("The garden rooms open again on 1 August.");
  await page.locator("#wh-sk-ann-link").selectOption("rooms");
  await page.locator("#wh-sk-ann-label").fill("See the rooms");
  await expect(page.locator(".wh-sk-bar button[data-primary]")).toBeEnabled();
}

/** The pane's Preview: the demo's guest side in the unsaved skin, under the band that says it is not live. */
async function skinPreview(page: Page): Promise<void> {
  await skinPaneChanged(page);
  await page.locator(".wh-sk-bar button:not([data-primary])").click();
  await expect(page.locator(".wh-preview")).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-skin", "postcard");
}

/** One of the house's pages, from the nav as a guest opens it, or by its address (`/pages/<address>`) for a draft. */
async function ownerPage(page: Page, address: string): Promise<void> {
  if (address === "our-story") {
    await page.locator(".wh-nav-link", { hasText: "Our story" }).first().click();
    await expect(page.locator("main .kit-page h1")).toHaveText("Our story");
    return;
  }
  await page.evaluate((a) => (window as unknown as { __house: { app: { go(v: string, p: unknown): void } } }).__house.app.go("page", { page: a }), address);
  await expect(page.locator("main h1")).toBeVisible();
}

/**
 * "How was your stay?" as a review e-mail's link opens it (`/review#<code>&star=4`): the demo's link for a stay that
 * has left (`src/demo/reviews.ts`), four stars chosen in the mail, nothing sent.
 */
async function reviewLink(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const h = (window as unknown as { __house: { app: { arrive(place: string, token: string): Promise<void> }; demo: { world: { all(t: string): Record<string, unknown>[] } } } }).__house;
    const left = h.demo.world.all("stays").find((s) => s["status"] === "departed" && s["customer_id"] !== null && s["customer_id"] !== undefined)!;
    await h.app.arrive("v", `wren-house-demo-review-link-for-the-stay-${String(left["ref"])}&star=4`);
  });
  await expect(page.locator('.rv-review [role="radio"][aria-checked="true"]')).toBeVisible();
}

/** The demo's house with settings written as a manager would (the desk's Reviews screen), every answer read again. */
async function houseSays(page: Page, values: Record<string, unknown>): Promise<void> {
  await page.evaluate((v) => {
    const h = (window as unknown as { __house: { app: { now: number; setClock(n: number): void }; demo: { world: { settings(): { id: unknown }; update(t: string, id: unknown, v: Record<string, unknown>): unknown } } } }).__house;
    h.demo.world.update("settings", h.demo.world.settings().id, v);
    h.app.setClock(h.app.now);
  }, values);
}

/** The house asks guests for a review ("Ask guests for a review" on): the reservation's notice line and its box. */
async function reserveAsking(page: Page): Promise<void> {
  await houseSays(page, { reviews_on: true });
  await reserveFilled(page);
  await expect(page.locator("#rv-no-review")).toBeVisible();
}

/** The desk's Reviews screen, as the demo's manager opens it, on a tab. */
async function deskReviews(page: Page, tab: "waiting" | "published" | "hidden" = "waiting"): Promise<void> {
  await page.evaluate(() => {
    const h = (window as unknown as { __house: { app: { forget(k: string): void; setPersona(p: string): void; go(v: string): void }; demo: { desk: { person: unknown } } } }).__house;
    h.demo.desk.person = { name: "Owen Tremayne", roles: ["manager"] };
    h.app.forget("desk:me");
    h.app.setPersona("desk");
    h.app.go("deskreviews");
  });
  await expect(page.locator("#wh-rvp-set-h")).toBeVisible({ timeout: 15_000 });
  await expect(page.locator(".wh-rvp-card").first()).toBeVisible({ timeout: 15_000 });
  if (tab !== "waiting") {
    await page.locator(`#wh-rvp-tab-${tab}`).click();
    await expect(page.locator(`#wh-rvp-tab-${tab}`)).toHaveAttribute("aria-selected", "true");
  }
}

/**
 * The desk taking a booking for a guest it knows (Priya, by her e-mail), linked to her, while the house asks for
 * reviews: "Told about the review e-mail" and the sentence to read out, ticked.
 */
async function deskTold(page: Page): Promise<void> {
  await houseSays(page, { reviews_on: true });
  await page.evaluate(() => {
    const h = (window as unknown as { __house: { app: { forget(k: string): void; setPersona(p: string): void; go(v: string): void }; demo: { desk: { person: unknown } } } }).__house;
    h.demo.desk.person = { name: "Maeve R.", roles: ["front-desk"] };
    h.app.forget("desk:me");
    h.app.setPersona("desk");
  });
  // The card's "known-guest": Take a booking, Priya's address typed.
  await play(page, "known-guest");
  await expect(page.locator("#nb-email")).toBeVisible({ timeout: 15_000 });
  await page.locator("#nb-first").fill("Priya");
  await page.locator("#nb-last").fill("Raman");
  await page.locator("button[aria-pressed]", { hasText: /Priya/ }).first().click();
  await page.locator("#nb-told-reviews").check();
  await expect(page.locator("#nb-told-reviews")).toBeChecked();
}

/** "How was your stay?" sent: the thanks, with the house's "review us elsewhere" link. */
async function reviewSent(page: Page): Promise<void> {
  await houseSays(page, { review_link: "https://reviews.example/wren-house" });
  await reviewLink(page);
  await page.locator(".rv-review .rv-btn--primary[type='submit'], .rv-review button.rv-btn--primary").first().click();
  await expect(page.locator(".rv-review .rv-status")).toBeVisible();
}

const shortcut = (id: string, then?: (page: Page) => Promise<void>) => async (page: Page) => {
  await play(page, id);
  if (then !== undefined) await then(page);
};

// ── the states ──────────────────────────────────────────────────────────────

interface State {
  id: string;
  /** What a guest (or the card) does after the page opens on the home page. */
  drive: (page: Page) => Promise<void>;
  /** The selector that proves the state was reached. */
  proof: string;
  /** Opened with the house's EU parts on (`?eu=on`). */
  eu?: boolean;
  /** Opened with the owner's theme set over the skin (`?owner=on`). */
  owner?: boolean;
  /** Opened with the house's Landing pages served (`?pages=on`). */
  pages?: boolean;
  /** Opened as a customer surface's gate draws it (`?surface=`). */
  surface?: Surface;
  /** The looks beyond `BASE`. */
  more?: Look[];
  /** Instead of `[BASE, ...more]`: a state that exists only at some widths. */
  looks?: Look[];
  /** A part lower down, scrolled into the middle of the viewport. */
  at?: string;
  /** An overlay, shot where it is. */
  overlay?: boolean;
}

const STATES: State[] = [
  // The home page, its search, the rooms, finding the house.
  { id: "home", drive: async () => undefined, proof: "#s-arrive", more: [DARK, PHONE, PHONE_AR, PHONE_DARK] },
  { id: "home-saturday", drive: shortcut("saturday"), proof: '#s-arrive' },
  { id: "rooms", drive: (p) => go(p, "rooms"), proof: "main article", more: [DARK, PHONE, PHONE_AR] },
  // The EU look of the lists: "Prices before <tax>" once on each (phase 0, Q8), the house adding its tax on top.
  { id: "rooms-eu", eu: true, drive: (p) => go(p, "rooms"), proof: '[data-legal="vat-note"]' },
  { id: "find", drive: (p) => go(p, "find"), proof: "main h1", more: [PHONE] },

  // What is open for the dates.
  { id: "results", drive: (p) => go(p, "results"), proof: "main article", more: [DARK, PHONE, PHONE_AR] },
  { id: "results-eu", eu: true, drive: (p) => go(p, "results"), proof: '[data-legal="vat-note"]', more: [PHONE_AR] },
  { id: "results-four", drive: shortcut("four-guests"), proof: 'main [role="status"] button' },
  {
    id: "results-offline",
    drive: async (p) => {
      await go(p, "results");
      await play(p, "results-offline");
    },
    proof: 'main [role="alert"]',
  },

  // One room type, priced for the dates.
  { id: "type", drive: (p) => go(p, "type"), proof: "#rt-arrive", more: [DARK, PHONE] },
  {
    id: "type-priced",
    drive: async (p) => {
      await go(p, "type");
      await press(p, "See the price");
      await expect(p.locator("#rt-arrive")).toHaveCount(0);
      await markAt(p, "Reserve");
    },
    proof: "[data-visual-at]",
    at: "[data-visual-at]",
    more: [PHONE_AR],
  },

  // Reserving: the form, the pay-now / pay-at-desk choice, the total and the button that books.
  { id: "reserve", drive: (p) => go(p, "reserve"), proof: "#rv-first", more: [PHONE] },
  { id: "reserve-book", drive: reserveFilled, proof: BOOK, at: '[data-legal="before-book"]', more: [DARK, PHONE, PHONE_AR] },
  {
    id: "reserve-pay-desk",
    drive: async (p) => {
      await reserveFilled(p);
      await p.locator("#rv-pay-desk").click();
      await expect(p.locator("#rv-pay-desk")).toHaveAttribute("aria-checked", "true");
    },
    proof: '#rv-pay-desk[aria-checked="true"]',
    at: '[role="radiogroup"][aria-labelledby="rv-pay-how"]',
    more: [PHONE_AR],
  },
  { id: "reserve-book-eu", eu: true, drive: reserveFilled, proof: '[data-legal="before-book"] [data-legal="no-withdrawal"]', at: '[data-legal="before-book"]', more: [DARK, PHONE, PHONE_AR, PHONE_DE] },
  {
    id: "reserve-pay-first",
    drive: async (p) => {
      await go(p, "reserve");
      await expect(p.locator("#rv-first")).toBeVisible();
      await play(p, "pay-first");
      await expect(p.locator("#rv-first")).not.toHaveValue("");
    },
    proof: BOOK,
    at: '[data-legal="before-book"]',
    more: [PHONE],
  },
  {
    id: "reserve-refused",
    drive: async (p) => {
      await go(p, "reserve");
      await p.locator(BOOK).click();
    },
    proof: "#rv-first-err",
    at: "#rv-first",
    more: [PHONE_AR],
  },
  {
    id: "reserve-room-goes",
    drive: async (p) => {
      await go(p, "reserve");
      await expect(p.locator("#rv-first")).toBeVisible();
      await play(p, "room-goes");
    },
    proof: 'main [role="alert"]',
    at: 'main [role="alert"]',
  },
  {
    id: "reserve-offline",
    drive: async (p) => {
      await reserveFilled(p);
      await play(p, "reserve-offline");
      await p.locator(BOOK).click();
    },
    proof: 'main [role="alert"]',
    at: 'main [role="alert"]',
  },
  {
    id: "reserve-price-moved",
    drive: async (p) => {
      await reserveFilled(p);
      await play(p, "price-moves");
    },
    proof: 'main [role="alert"] [data-legal="contract-total"]',
    at: 'main [role="alert"]',
    more: [PHONE],
  },
  {
    id: "reserve-price-moved-eu",
    eu: true,
    drive: async (p) => {
      await reserveFilled(p);
      await play(p, "price-moves");
    },
    proof: 'main [role="alert"] [data-legal="no-withdrawal"]',
    at: 'main [role="alert"]',
  },
  {
    id: "reserve-code",
    drive: async (p) => {
      await reserveFilled(p);
      await play(p, "code-midweek");
      await p.locator("#code-box button").click();
    },
    proof: 'button[aria-label="Remove MIDWEEK"]',
    at: "#code-link",
  },

  // The confirmation: a reservation made, paid at the desk; paid online through the demo's pay page; no e-mails.
  // Reserved through the form, paid at the desk. (The card's own `go("conf")` books through the demo's pay page and
  // lands on the confirmation a moment after it returns: shot from there, the home page was in the picture.)
  {
    id: "conf",
    drive: async (p) => {
      await reserveFilled(p);
      await p.locator("#rv-pay-desk").click();
      await p.locator(BOOK).click();
      await expect(p.locator("#rv-first")).toHaveCount(0, { timeout: 15_000 });
    },
    proof: "main .wh-ticket",
    more: [DARK, PHONE, PHONE_AR],
  },
  {
    id: "conf-paid",
    drive: async (p) => {
      await reserveFilled(p);
      await p.locator("#rv-pay-now").click();
      await p.locator(BOOK).click();
      await expect(p.locator("#rv-first")).toHaveCount(0, { timeout: 15_000 });
    },
    proof: "main .wh-ticket",
    more: [PHONE],
  },
  { id: "conf-no-emails", drive: shortcut("no-emails"), proof: "main .wh-ticket" },

  // Signing in: the form, a refusal, the code sent, an unknown address, the link opened, the link expired.
  { id: "signin", drive: (p) => go(p, "signin"), proof: "#au-email", more: [PHONE, PHONE_AR] },
  {
    id: "signin-refused",
    drive: async (p) => {
      await go(p, "signin");
      await p.locator('[data-screen-label="Sign in"] button[aria-busy]').click();
    },
    proof: "#au-email-err",
  },
  {
    id: "signin-sent",
    drive: async (p) => {
      await play(p, "priya");
      await p.locator('[data-screen-label="Sign in"] button[aria-busy]').click();
    },
    proof: '[aria-labelledby="au-code-l"]',
    more: [DARK],
  },
  { id: "signin-unknown", drive: shortcut("unknown-address"), proof: '[aria-labelledby="au-code-l"], #au-email-err' },
  { id: "signin-link", drive: shortcut("open-link"), proof: '[data-screen-label="Sign in"] h1' },
  { id: "signin-expired", drive: shortcut("link-expires"), proof: '[data-screen-label="Sign in"] h1' },

  // The guest's reservations.
  { id: "list", drive: priyaList, proof: '[data-screen-label="Your reservations"]', more: [DARK, PHONE, PHONE_AR] },
  { id: "list-rafe", drive: shortcut("rafe"), proof: '[data-screen-label="Your reservations"]' },
  {
    id: "list-menu",
    drive: async (p) => {
      await priyaList(p);
      await p.locator('button[aria-haspopup="menu"]').click();
    },
    proof: '[role="menu"]',
    overlay: true,
  },
  {
    id: "delete-details",
    drive: async (p) => {
      await priyaList(p);
      await p.locator('button[aria-haspopup="menu"]').click();
      await p.locator('[role="menu"] [role="menuitem"]').last().click();
    },
    proof: '[aria-labelledby="dd-title"]',
    overlay: true,
    more: [PHONE],
  },
  {
    id: "delete-details-stale",
    drive: async (p) => {
      await priyaList(p);
      await play(p, "signed-20");
      await p.locator('button[aria-haspopup="menu"]').click();
      await p.locator('[role="menu"] [role="menuitem"]').last().click();
    },
    proof: '[aria-labelledby="dd-title"]',
    overlay: true,
  },

  // One reservation: Priya's next, inside and outside the free-cancellation window, opened by its link.
  { id: "one", drive: priyaOne, proof: '[data-screen-label="One reservation"]', more: [DARK, PHONE, PHONE_AR] },
  { id: "one-inside", drive: shortcut("inside-48"), proof: '[data-screen-label="One reservation"]' },
  { id: "one-outside", drive: shortcut("outside-48"), proof: '[data-screen-label="One reservation"]', more: [PHONE] },
  { id: "one-link", drive: shortcut("priya-link"), proof: '[data-screen-label="One reservation"]' },
  {
    id: "cancel",
    drive: async (p) => {
      await play(p, "outside-48");
      await press(p, "Cancel this reservation");
    },
    proof: '[aria-labelledby="cx-title"]',
    overlay: true,
    more: [PHONE_AR],
  },
  {
    id: "cancel-late",
    drive: async (p) => {
      await play(p, "inside-48");
      await press(p, "Cancel this reservation");
    },
    proof: '[aria-labelledby="cx-title"]',
    overlay: true,
  },
  { id: "change-dates", drive: shortcut("move-nadia"), proof: "[data-sheet]", overlay: true, more: [DARK, PHONE] },
  { id: "change-dates-closed", drive: shortcut("close-309"), proof: "[data-sheet]", overlay: true },

  // A gift card's balance, and a code that is no card.
  { id: "giftcard", drive: (p) => go(p, "giftcard"), proof: "#gc-code" },
  { id: "giftcard-balance", drive: shortcut("card-balance"), proof: "main [role=status] *", more: [PHONE] },
  {
    id: "giftcard-refused",
    drive: async (p) => {
      await go(p, "giftcard");
      await p.locator("#gc-code").fill("GC-0000-0000-0000");
      await p.locator("main button[aria-busy]").click();
    },
    proof: "#gc-err",
  },

  // What no page is.
  { id: "not-found", drive: (p) => go(p, "404"), proof: "main h1", more: [PHONE_AR] },

  // The house's legal texts: the band after the footer (only the pages written), each page, the terms page with how
  // the contract is made; before the button, how the contract is made opened; and the line when the texts moved.
  { id: "legal-band", drive: async () => undefined, proof: "[data-kit-band]", at: "[data-kit-band]", more: [DARK, PHONE_AR] },
  { id: "legal-terms", drive: (p) => legal(p, "terms"), proof: '[data-legal="page"] [data-legal="contract-steps"]', more: [DARK, PHONE, PHONE_AR] },
  { id: "legal-terms-steps", drive: (p) => legal(p, "terms"), proof: '[data-legal="page"] [data-legal="contract-steps"]', at: '[data-legal="page"] [data-legal="contract-steps"]', more: [PHONE_DE] },
  { id: "legal-notice", drive: (p) => legal(p, "legal-notice"), proof: '[data-legal="page"] h1', more: [PHONE] },
  { id: "legal-privacy", drive: (p) => legal(p, "privacy"), proof: '[data-legal="page"] h1' },
  {
    id: "reserve-steps",
    drive: async (p) => {
      await reserveFilled(p);
      await p.locator('[data-legal="contract-steps"] summary').click();
      await expect(p.locator('[data-legal="contract-steps"]')).toHaveAttribute("open", "");
    },
    proof: '[data-legal="contract-steps"][open] ol',
    at: '[data-legal="contract-steps"]',
    more: [PHONE, PHONE_AR],
  },
  {
    id: "reserve-terms-moved",
    drive: async (p) => {
      await reserveFilled(p);
      await play(p, "terms-moved");
    },
    proof: "#rv-terms-moved",
    at: "#rv-terms-moved",
    more: [PHONE],
  },

  // The owner's theme over the skin: the accent held, the home page's sections in the owner's order (the rooms after
  // the hero, the morning hidden), the one-line announcement above the header with its link, the footer's own lines
  // and a page elsewhere; and the same line above a rules screen, drawn by the house whatever the skin.
  { id: "owner-theme", owner: true, drive: async () => undefined, proof: '[role="region"] p', more: [DARK, PHONE_AR] },
  { id: "owner-theme-footer", owner: true, drive: async () => undefined, proof: "footer", at: "footer" },
  { id: "owner-theme-rules", owner: true, drive: reserveFilled, proof: BOOK, at: '[data-legal="before-book"]' },

  // The desk's Skin pane (a manager's): the bar, the four skins in the owner's colours; a field the site can't take,
  // named by the bar, with a colour shown as one that reads; a pane changed; and its Preview on the demo's guest side.
  // The desk is staff: no skin reaches it, so these are shot in the house's own look only.
  { id: "skin-pane", drive: skinPane, proof: ".wh-sk-thumbs", more: [DARK, PHONE_AR] },
  { id: "skin-pane-invalid", drive: skinPaneInvalid, proof: "#wh-sk-c-accent-light-msg", at: "#wh-sk-c-surface-light" },
  { id: "skin-pane-changed", drive: skinPaneChanged, proof: "#wh-sk-ann-label", at: "#wh-sk-sec-h" },
  { id: "skin-preview", drive: skinPreview, proof: ".wh-preview", more: [PHONE] },

  // The house's Landing pages at /pages/<address> (the demo's `?pages=on`): "Our story" inside the site's header and
  // footer, the nav naming it as the page showing; and the draft's address, the site's own not-found page.
  { id: "owner-page", pages: true, drive: (p) => ownerPage(p, "our-story"), proof: "main .kit-page h1", more: [DARK, PHONE_AR] },
  { id: "owner-page-footer", pages: true, drive: (p) => ownerPage(p, "our-story"), proof: "main .kit-page h1", at: "footer" },
  { id: "owner-page-draft", pages: true, drive: (p) => ownerPage(p, "weddings"), proof: "main h1" },

  // The guests' reviews (skin contract 1.5, both rules screens): the full page with its filters and pages, light and
  // dark, at both widths, in English and Arabic; a room type's block under its page; and "How was your stay?" from a
  // review e-mail's link, four stars chosen in the mail.
  {
    id: "reviews",
    drive: (p) => go(p, "reviews"),
    proof: ".rv-page .rv-card",
    looks: [BASE, DARK, PHONE, PHONE_DARK, look("light", 1280, "ar-EG"), look("dark", 1280, "ar-EG"), PHONE_AR, look("dark", 390, "ar-EG")],
  },
  { id: "type-reviews", drive: (p) => go(p, "type"), proof: ".rv-block .rv-card", at: ".rv-block", more: [PHONE_AR, DARK, PHONE_DARK] },
  { id: "review-link", drive: reviewLink, proof: ".rv-review", looks: [BASE, DARK, PHONE, PHONE_DARK, PHONE_AR, look("dark", 390, "ar-EG")] },
  // Sent: the thanks, and the house's "review us elsewhere" link, whatever the stars. Checked first (as every house
  // starts), it says the review will be checked; where the house publishes at once, that it is on the site now.
  { id: "review-link-sent", drive: reviewSent, proof: ".rv-status", more: [DARK, PHONE_AR] },
  {
    id: "review-link-sent-now",
    drive: async (p) => {
      await houseSays(p, { reviews_publish: "hold" });
      await reviewSent(p);
    },
    proof: ".rv-status",
    more: [PHONE_AR],
  },
  // While the house asks for reviews: the line saying so above the button, and the guest's "Don't ask me to review this stay".
  { id: "reserve-no-review", drive: reserveAsking, proof: "#rv-no-review", at: "#rv-no-review", more: [DARK, PHONE, PHONE_AR] },
  // The desk's Reviews screen (a manager's): asking nobody yet, the note offering "publish at once", the switches and
  // how new reviews go out, the waiting reviews; what the filter found on one; Hide's reasons; Delete's; the hidden
  // tab ("Show it again"); the site switch off (nothing can be published); publishing at once, the note answered.
  { id: "desk-reviews", drive: (p) => deskReviews(p), proof: ".wh-rvp-card", more: [DARK, PHONE, PHONE_AR, PHONE_DARK] },
  { id: "desk-reviews-held", drive: (p) => deskReviews(p), proof: ".rv-st-held", at: ".wh-rvp-card:has(.rv-st-held)", more: [DARK, PHONE_AR] },
  {
    id: "desk-reviews-delete",
    drive: async (p) => {
      await deskReviews(p);
      await p.locator(".wh-rvp-card .wh-rvp-del-open button").first().click();
      await expect(p.locator(".rv-st-delete")).toBeVisible();
    },
    proof: ".rv-st-delete",
    at: ".wh-rvp-delete",
    more: [DARK, PHONE_AR],
  },
  {
    id: "desk-reviews-hold",
    drive: async (p) => {
      await houseSays(p, { reviews_on: true, reviews_publish: "hold", reviews_publish_asked: "2026-07-27T14:00:00.000Z" });
      await deskReviews(p);
    },
    proof: 'input[name="wh-rvp-mode"][value="hold"]:checked',
    at: 'section[aria-labelledby="wh-rvp-set-h"]',
    more: [DARK, PHONE_AR],
  },
  {
    id: "desk-reviews-hide",
    drive: async (p) => {
      await deskReviews(p);
      await p.locator(".wh-rvp-card .wh-rvp-moves button").filter({ has: p.locator("svg.lucide-eye-off") }).first().click();
      await expect(p.locator(".wh-rvp-card fieldset")).toBeVisible();
    },
    proof: ".wh-rvp-card fieldset",
    at: ".wh-rvp-card fieldset",
    more: [PHONE_AR],
  },
  { id: "desk-reviews-hidden", drive: (p) => deskReviews(p, "hidden"), proof: ".wh-rvp-card", at: ".wh-rvp-card", more: [PHONE_AR] },
  {
    id: "desk-reviews-site-off",
    drive: async (p) => {
      await houseSays(p, { reviews_on: true, reviews_public: false });
      await deskReviews(p);
      await expect(p.locator('.wh-sk-switch[aria-labelledby="wh-rvp-public"]')).toHaveAttribute("aria-checked", "false");
    },
    proof: ".wh-rvp-tabs",
    at: ".wh-rvp-tabs",
    more: [PHONE_AR],
  },
  // The desk taking a booking for a guest it knows, while the house asks: "Told about the review e-mail", ticked.
  { id: "newbooking-told", drive: deskTold, proof: "#nb-told-reviews:checked", at: "#nb-told-reviews", more: [DARK, PHONE, PHONE_AR] },

  // A customer surface's gate (the demo's `?surface=`): switched off, in place of every screen but the legal pages
  // (the terms open behind it); for signed-in guests, the site's own sign-in with a word of why; for invited guests,
  // someone else signed in, with a way to write to the house and to sign in with another address.
  { id: "gate-closed", surface: "closed", drive: async () => undefined, proof: ".wh-gate h1", more: [DARK, PHONE_AR] },
  { id: "gate-terms", surface: "closed", drive: (p) => legal(p, "terms"), proof: '[data-legal="page"] h1' },
  { id: "gate-sign-in", surface: "sign-in", drive: (p) => go(p, "rooms"), proof: ".wh-gate-why", more: [PHONE] },
  { id: "gate-not-member", surface: "invited", drive: async () => undefined, proof: ".wh-gate h1" },
];

/** The states on a free screen (the home page, the rooms, Find us, no page): every other is a rules screen. */
const FREE_STATES = new Set(["home", "home-saturday", "rooms", "rooms-eu", "find", "not-found", "legal-band", "owner-theme", "owner-theme-footer", "skin-pane", "skin-pane-invalid", "skin-pane-changed", "skin-preview", "owner-page", "owner-page-footer", "owner-page-draft", "desk-reviews", "desk-reviews-held", "desk-reviews-delete", "desk-reviews-hold", "desk-reviews-hide", "desk-reviews-hidden", "desk-reviews-site-off", "newbooking-told"]);

// ── axe ─────────────────────────────────────────────────────────────────────

/** The usual tags, with the two rules jsdom cannot run switched ON. */
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

interface Allowed {
  rule: string;
  /** The node's axe target, joined with a space; a pattern matches any part of it. */
  target: RegExp;
  /** Only in these states; every state when absent. */
  states?: string[];
  /** Only in this theme; both when absent. */
  theme?: Theme;
  why: string;
}

/**
 * TODAY'S VIOLATIONS, EACH ONE NAMED. Hotel 0.3.5 as it is; A0 fixes nothing.
 * Delete an entry when the app is fixed; never widen one to let a new element through.
 */
const ALLOWED: Allowed[] = [
  // Not a look: the change-of-dates sheet is an `<aside role="dialog" aria-modal="true">` (OverlaysView), and an aside
  // may not take the dialog role. The sheet is read as a dialog all the same.
  { rule: "aria-allowed-role", target: /^aside$/, states: ["change-dates", "change-dates-closed"], why: "the change-of-dates sheet is an <aside> with role=dialog (OverlaysView); not a look" },
  // Not a look: Find us goes from its h1 to the cards' h3 ("Getting here", …) with no h2 between.
  // (The card's class is the hover class `fx()` numbers in the order the page first draws one.)
  { rule: "heading-order", target: /^\.fx\d+:nth-child\(1\) > h3$/, states: ["find"], why: "Find us: the first card's h3 follows the page's h1 with no h2; not a look" },
];

/** The two rules this run exists for: each must have looked at something, or the run proves nothing about it. */
const MUST_RUN = ["color-contrast", "target-size"];

function allowed(rule: string, target: string, state: string, theme: Theme): boolean {
  return ALLOWED.some((a) => a.rule === rule && a.target.test(target) && (a.states === undefined || a.states.includes(state)) && (a.theme === undefined || a.theme === theme));
}

/** `VISUAL_AXE_DUMP=<dir>`: every state's violations written there too, to read the list from (never in CI). */
const DUMP = process.env["VISUAL_AXE_DUMP"];

// ── the run ─────────────────────────────────────────────────────────────────

/** One state in one look (in a built-in skin, or the house's own): its screenshot, its rules, axe. */
async function shoot(page: Page, info: TestInfo, state: State, l: Look, name: string, skin?: Skin): Promise<void> {
  const outside: string[] = [];
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    const url = new URL(r.url());
    if (url.protocol !== "data:" && url.protocol !== "blob:" && url.host !== new URL(info.project.use.baseURL!).host) outside.push(r.url());
  });

  await open(page, l, state.eu === true, skin, state.owner === true, state.pages === true, state.surface);
  await state.drive(page);
  await expect(page.locator(state.proof).first(), `never reached ${state.proof}`).toBeVisible({ timeout: 15_000 });
  await still(page, state.overlay === true ? "here" : (state.at ?? "top"));

  const whole = state.id === "home" && l.width === 1280;
  await expect(page).toHaveScreenshot(`${name}.png`, { fullPage: whole });

  // A rules screen carries no slot in its main: only the header and the footer are a look's there.
  if (!FREE_STATES.has(state.id)) expect(await page.locator("main [data-slot]").count(), "a slot inside a rules screen's main").toBe(0);

  // Every contract button on the screen is the kit's locked one: its class and mark, outside every slot, never the amount;
  // in the house's own face, and in a skin's accent while one is worn (the owner's rule).
  const contracts = await page.locator(BOOK).evaluateAll((els) =>
    els.map((e) => ({ kit: e.classList.contains("kit-contract"), inSlot: e.closest("[data-slot], [data-kit-slot]") !== null, words: (e.textContent ?? "").trim(), face: getComputedStyle(e).fontFamily, bg: getComputedStyle(e).backgroundColor, off: e.getAttribute("aria-disabled") === "true" })),
  );
  for (const c of contracts) {
    expect(c.kit, `${c.words}: the kit's class`).toBe(true);
    expect(c.inSlot, `${c.words}: inside a slot`).toBe(false);
    expect(contractLabelProblem(c.words), c.words).toBeNull();
    expect(c.face, `${c.words}: the house's own face`).toMatch(/^"?Manrope/);
    if (skin !== undefined && !c.off && state.owner !== true) expect(c.bg, `${c.words}: the skin's accent`).toBe(rgb(SKIN_ACCENT[skin][l.theme]));
  }

  const result = await new AxeBuilder({ page })
    .withTags(TAGS)
    .options({ rules: { "color-contrast": { enabled: true }, "target-size": { enabled: true } } })
    .analyze();
  const nodes = (rules: typeof result.violations) => rules.flatMap((v) => v.nodes.map((n) => ({ rule: v.id, impact: v.impact ?? "?", target: n.target.join(" "), summary: n.failureSummary ?? "" })));
  const found = nodes(result.violations);
  if (DUMP !== undefined) {
    mkdirSync(DUMP, { recursive: true });
    writeFileSync(join(DUMP, `${name}.json`), JSON.stringify(found, null, 1));
  }
  // What axe could not decide (text over a picture, a gradient) is kept for a reader, not failed on.
  await info.attach("axe.json", { body: JSON.stringify({ violations: found, incomplete: nodes(result.incomplete) }, null, 2), contentType: "application/json" });
  expect(result.passes.length, "axe examined nothing").toBeGreaterThan(0);
  const looked = new Set([...result.passes, ...result.violations, ...result.incomplete].map((r) => r.id));
  for (const rule of MUST_RUN) expect(looked.has(rule), `${rule} never ran`).toBe(true);
  expect(
    found.filter((f) => !allowed(f.rule, f.target, state.id, l.theme)).map((f) => `${f.rule} (${f.impact}): ${f.target}`),
    `${name}: axe found violations not in ALLOWED`,
  ).toEqual([]);

  expect(outside, "the page reached outside the static server").toEqual([]);
  expect(errors, "the page threw").toEqual([]);
}

for (const state of STATES) {
  test.describe(state.id, () => {
    for (const l of state.looks ?? [BASE, ...(state.more ?? [])]) {
      const name = `${state.id}--${l.theme}-${String(l.width)}-${l.lang}`;
      test(name, async ({ page }, info) => shoot(page, info, state, l, name));
    }
  });
}

// ── the built-in skins: the reduced table ─────────────────────────────────

/**
 * Each built-in skin over the states it dresses or colours, about 34 a skin: its free screens (the home page whole at
 * 1280, the rooms, Find us, no page) light and dark at 1280 and 390, the home page in Arabic at 390 (standing in for
 * the phone menu: the guest header has none, its nav wraps); the rules screens and a legal page at 1280 light and
 * 390 dark (the postmark beside the stay's card is Postcard's); two overlays once; the German contract button at 390
 * with the EU parts on. The same checks as the house's table: no slot in a rules screen's main, every contract button
 * the kit's (and here in the skin's accent), axe with contrast and target size on.
 */
const SKIN_TABLE: Record<string, Look[]> = {
  home: [BASE, DARK, PHONE, PHONE_DARK, PHONE_AR],
  rooms: [BASE, DARK, PHONE, PHONE_DARK],
  find: [BASE, PHONE],
  "not-found": [BASE],
  results: [BASE, PHONE_DARK],
  type: [BASE, PHONE_DARK],
  "reserve-book": [BASE, PHONE_DARK],
  "reserve-book-eu": [PHONE_DE],
  "reserve-price-moved": [BASE],
  conf: [BASE, PHONE_DARK],
  signin: [BASE, PHONE_DARK],
  list: [BASE, PHONE_DARK],
  one: [BASE, PHONE_DARK],
  cancel: [BASE],
  "change-dates": [BASE],
  giftcard: [BASE],
  "legal-terms": [BASE, PHONE_DARK],
  "legal-band": [BASE],
  "owner-theme": [BASE],
  "owner-page": [BASE],
};

for (const skin of SKINS) {
  test.describe(skin, () => {
    for (const [id, looks] of Object.entries(SKIN_TABLE)) {
      const state = STATES.find((s) => s.id === id)!;
      for (const l of looks) {
        const name = `${skin}-${id}--${l.theme}-${String(l.width)}-${l.lang}`;
        test(name, async ({ page }, info) => shoot(page, info, state, l, name, skin));
      }
    }
  });
}

// ── words on the house's pictures ───────────────────────────────────────────

/**
 * Axe cannot measure words over a gradient (it reports them as incomplete), so
 * this does. Every element with words of its own that sits on one of the
 * house's pictures (the hero, the map, a room type's tint: a gradient met
 * before any opaque ground, through any glass between) has its words hidden,
 * is screenshotted, and its words' own colour is laid over every pixel of what
 * was under them. The lightest (or darkest) pixel decides: 4.5:1, or 3:1 for
 * large words (24px, or 18.66px bold). The screens that draw pictures, at 1280
 * and 390, light (the pictures are the same paint in dark). Words another part
 * covers (the hero's "est." mark, under the search card) are not seen, so not
 * measured.
 *
 * `PICTURE_ALLOWED`: what may read under AA, each with its measured ratio as a
 * floor (a change that makes it worse fails) and why. Empty: the three this
 * test found (the hero's line over the bird at 390, Find us's label on the map,
 * an unavailable room's chip on its faded tile) were fixed in the default look
 * by darkening the picture under the words (`--wh-hero-scrim`,
 * `--wh-find-scrim`, the faded tile's own ground and its chip's darker glass):
 * every word on a picture reads at AA now. Never add one to let a new failure
 * through.
 */
interface PictureAllowed {
  shot: string;
  width?: 390 | 1280;
  words: RegExp;
  /** The ratio measured in A1, rounded down: never let it get worse. */
  floor: number;
  why: string;
}
const PICTURE_ALLOWED: PictureAllowed[] = [];
const PICTURED: { id: string; drive: (page: Page) => Promise<void>; proof: string }[] = [
  { id: "home", drive: async () => undefined, proof: "#s-arrive" },
  { id: "rooms", drive: (p) => go(p, "rooms"), proof: "main article" },
  { id: "find", drive: (p) => go(p, "find"), proof: "main h1" },
  { id: "results", drive: (p) => go(p, "results"), proof: "main article" },
  { id: "type", drive: (p) => go(p, "type"), proof: "#rt-arrive" },
];

for (const shot of PICTURED) {
  for (const l of [BASE, PHONE]) {
    test(`words on pictures read at AA--${shot.id}-${String(l.width)}`, async ({ page }) => {
      await open(page, l, false);
      await shot.drive(page);
      await expect(page.locator(shot.proof).first()).toBeVisible({ timeout: 15_000 });
      await still(page, "top");
      const count = await page.evaluate(() => {
        let n = 0;
        const painted = (el: Element): boolean => {
          for (let at: Element | null = el; at !== null; at = at.parentElement) {
            const cs = getComputedStyle(at);
            if (cs.backgroundImage.includes("gradient")) return true;
            const m = /rgba?\(([^)]+)\)/.exec(cs.backgroundColor);
            const alpha = m === null ? 0 : Number(m[1]!.split(",")[3] ?? 1);
            if (alpha >= 1) return false;
          }
          return false;
        };
        for (const el of Array.from(document.querySelectorAll("main *, header *"))) {
          const own = Array.from(el.childNodes).some((c) => c.nodeType === Node.TEXT_NODE && (c.textContent ?? "").trim() !== "");
          if (!own || (el as HTMLElement).offsetParent === null || !painted(el)) continue;
          el.setAttribute("data-visual-pic", String(n));
          n += 1;
        }
        return n;
      });
      expect(count, "no words on a picture").toBeGreaterThan(0);
      const low: string[] = [];
      for (let i = 0; i < count; i += 1) {
        const el = page.locator(`[data-visual-pic="${String(i)}"]`);
        await el.scrollIntoViewIfNeeded();
        const seen = await el.evaluate((n) => {
          const r = n.getBoundingClientRect();
          const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          return hit !== null && (hit === n || n.contains(hit));
        });
        if (!seen) continue;
        const { colour, large } = await el.evaluate((n) => {
          // Read before the words are hidden: a computed style is live.
          const cs = getComputedStyle(n as HTMLElement);
          const [colour, px, bold] = [cs.color, parseFloat(cs.fontSize), Number(cs.fontWeight) >= 700];
          (n as HTMLElement).style.setProperty("color", "transparent", "important");
          return { colour, large: px >= 24 || (bold && px >= 18.66) };
        });
        const box = (await el.boundingBox())!;
        const png = await page.screenshot({ clip: box });
        if (process.env["VISUAL_PIC_DUMP"] !== undefined) writeFileSync(join(process.env["VISUAL_PIC_DUMP"], `${shot.id}-${String(l.width)}-${String(i)}.png`), png);
        await el.evaluate((n) => (n as HTMLElement).style.removeProperty("color"));
        const worst = await page.evaluate(
          async ([png, colour]) => {
            const img = new Image();
            img.src = `data:image/png;base64,${png}`;
            await img.decode();
            const canvas = document.createElement("canvas");
            [canvas.width, canvas.height] = [img.width, img.height];
            const ctx = canvas.getContext("2d")!;
            ctx.drawImage(img, 0, 0);
            const px = ctx.getImageData(0, 0, img.width, img.height).data;
            // The words' colour as the browser computed it, in whatever syntax: painted once on a clear pixel and read back.
            const probe = document.createElement("canvas").getContext("2d")!;
            probe.fillStyle = colour;
            probe.fillRect(0, 0, 1, 1);
            const [r, g, b, alpha] = probe.getImageData(0, 0, 1, 1).data;
            const a = alpha! / 255;
            const lum = (c: number[]) => {
              const f = (v: number) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
              return 0.2126 * f(c[0]!) + 0.7152 * f(c[1]!) + 0.0722 * f(c[2]!);
            };
            let low = 99;
            // The outer 2px are a chip's anti-aliased corners, not a ground its words sit on.
            for (let y = 2; y < img.height - 2; y++) {
              for (let x = 2; x < img.width - 2; x++) {
                const i = (y * img.width + x) * 4;
                const under = [px[i]!, px[i + 1]!, px[i + 2]!];
                const over = [r! * a + under[0]! * (1 - a), g! * a + under[1]! * (1 - a), b! * a + under[2]! * (1 - a)];
                const [hi, lo] = [lum(over), lum(under)].sort((p, q) => q - p);
                low = Math.min(low, (hi! + 0.05) / (lo! + 0.05));
              }
            }
            return low;
          },
          [png.toString("base64"), colour] as const,
        );
        const need = large ? 3 : 4.5;
        const words = ((await el.textContent()) ?? "").trim().slice(0, 40);
        const known = PICTURE_ALLOWED.find((a) => a.shot === shot.id && (a.width === undefined || a.width === l.width) && a.words.test(words));
        if (worst < need && (known === undefined || worst < known.floor)) low.push(`"${words}" ${worst.toFixed(2)} (needs ${String(need)})`);
        if (process.env["VISUAL_PIC_DUMP"] !== undefined) console.log(`${shot.id}-${String(l.width)} "${words}" ${worst.toFixed(2)} / ${String(need)} ${colour} ${JSON.stringify(box)}`);
      }
      expect(low, "words under AA on a picture").toEqual([]);
    });
  }
}
