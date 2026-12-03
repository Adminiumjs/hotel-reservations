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
 * frames it (`serve.mjs`), with no Adminium anywhere: Wren House lives in the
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
 * NOT IN THE APP TODAY (0.3.5), SO NOT SHOT: a legal band, legal text pages
 * (terms, privacy, legal notice, withdrawal information) and "Cancel a
 * contract": Hotel's phase 0 shipped the button words, the no-withdrawal line
 * and prices with VAT only; legal wiring (LW) adds the rest. A phone menu: the
 * guest header has none (its nav wraps at 390), so V24's "Arabic phone menu"
 * is the Arabic 390 home page and rooms instead.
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
import { expect, test, type Page } from "@playwright/test";

// ── the looks ───────────────────────────────────────────────────────────────

type Theme = "light" | "dark";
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

/** A fresh Wren House in a look, opened as the website opens it, with its EU parts on or off. */
async function open(page: Page, l: Look, eu: boolean): Promise<void> {
  await page.setViewportSize({ width: l.width, height: HEIGHT[l.width] });
  await page.emulateMedia({ colorScheme: l.theme, reducedMotion: "reduce" });
  await page.clock.setFixedTime(DEMO_START);
  const q = new URLSearchParams({ lang: l.lang, theme: l.theme });
  if (eu) q.set("eu", "on");
  await page.goto(`./?${q.toString()}`);
  await page.waitForFunction(() => (window as unknown as { __house?: unknown }).__house !== undefined);
  await expect(page.locator("[data-wh-root] main")).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-theme", l.theme);
  await expect(page.locator("html")).toHaveAttribute("lang", l.lang);
  await expect(page.locator("html")).toHaveAttribute("dir", l.lang === "ar-EG" ? "rtl" : "ltr");
  const euOn = await page.evaluate(() => (window as unknown as { __house: { app: { world(): { H: { euOn: boolean | null } } | null } } }).__house.app.world()?.H.euOn ?? null);
  expect(euOn, "the house's EU parts").toBe(eu);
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

const BOOK = '[data-legal="contract-button"]';

/** The house's own words for a key in the page's language (`src/i18n/strings/house/`), to press a button by its name. */
async function say(page: Page, key: string): Promise<string> {
  const lang = (await page.locator("html").getAttribute("lang")) ?? "en-US";
  if (lang === "en-US") return key;
  const words = JSON.parse(readFileSync(join(import.meta.dirname, `../../src/i18n/strings/house/${lang}.json`), "utf8")) as Record<string, string>;
  const said = words[key];
  if (said === undefined) throw new Error(`no ${lang} words for "${key}"`);
  return said;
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
  { id: "conf", drive: (p) => go(p, "conf"), proof: "main h1", more: [DARK, PHONE, PHONE_AR] },
  {
    id: "conf-paid",
    drive: async (p) => {
      await reserveFilled(p);
      await p.locator("#rv-pay-now").click();
      await p.locator(BOOK).click();
      await expect(p.locator("#rv-first")).toHaveCount(0, { timeout: 15_000 });
    },
    proof: "main h1",
    more: [PHONE],
  },
  { id: "conf-no-emails", drive: shortcut("no-emails"), proof: "main h1" },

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
];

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
  { rule: "heading-order", target: /^\.fx4:nth-child\(1\) > h3$/, states: ["find"], why: "Find us: the first card's h3 follows the page's h1 with no h2; not a look" },
];

/** The two rules this run exists for: each must have looked at something, or the run proves nothing about it. */
const MUST_RUN = ["color-contrast", "target-size"];

function allowed(rule: string, target: string, state: string, theme: Theme): boolean {
  return ALLOWED.some((a) => a.rule === rule && a.target.test(target) && (a.states === undefined || a.states.includes(state)) && (a.theme === undefined || a.theme === theme));
}

/** `VISUAL_AXE_DUMP=<dir>`: every state's violations written there too, to read the list from (never in CI). */
const DUMP = process.env["VISUAL_AXE_DUMP"];

// ── the run ─────────────────────────────────────────────────────────────────

for (const state of STATES) {
  test.describe(state.id, () => {
    for (const l of state.looks ?? [BASE, ...(state.more ?? [])]) {
      const name = `${state.id}--${l.theme}-${String(l.width)}-${l.lang}`;
      test(name, async ({ page }, info) => {
        const outside: string[] = [];
        const errors: string[] = [];
        page.on("pageerror", (e) => errors.push(e.message));
        page.on("request", (r) => {
          const url = new URL(r.url());
          if (url.protocol !== "data:" && url.protocol !== "blob:" && url.host !== new URL(info.project.use.baseURL!).host) outside.push(r.url());
        });

        await open(page, l, state.eu === true);
        await state.drive(page);
        await expect(page.locator(state.proof).first(), `never reached ${state.proof}`).toBeVisible({ timeout: 15_000 });
        await still(page, state.overlay === true ? "here" : (state.at ?? "top"));

        const whole = state.id === "home" && l.width === 1280;
        await expect(page).toHaveScreenshot(`${name}.png`, { fullPage: whole });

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
      });
    }
  });
}
