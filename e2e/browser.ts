/**
 * What every screen of the browser pass does: the variant it is seen in, a
 * wait for the page to be still, a full-page screenshot, and an axe sweep
 * that fails on a serious or critical violation — and on a sweep that
 * analysed nothing, which would otherwise pass by silence.
 *
 * The browser sits in Berlin while the house is in New York: every date and
 * time on a page must still be the house's.
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";

import AxeBuilder from "@axe-core/playwright";
import { expect, type Browser, type BrowserContext, type Page } from "@playwright/test";

import { DEMO_BASE } from "../playwright.config.ts";

export type Variant = "light" | "dark" | "arabic" | "phone";
export const VARIANTS: readonly Variant[] = ["light", "dark", "arabic", "phone"];

/** Where the screenshots go: `<SHOTS>/<project>/<screen>-<variant>.png`. */
export const SHOTS = process.env["E2E_SHOTS"] ?? join(process.cwd(), "e2e-results", "shots");

export const DESKTOP = { width: 1280, height: 900 };
export const PHONE = { width: 390, height: 844 };

export function contextOptions(variant: Variant) {
  return {
    locale: variant === "arabic" ? "ar-EG" : "en-US",
    colorScheme: variant === "dark" ? ("dark" as const) : ("light" as const),
    viewport: variant === "phone" ? PHONE : DESKTOP,
    ...(variant === "phone" ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}),
    timezoneId: "Europe/Berlin",
  };
}

export async function newContext(browser: Browser, variant: Variant): Promise<BrowserContext> {
  return browser.newContext(contextOptions(variant));
}

/** The demo's address for a side in a variant — the language and theme the demo reads at start. */
export function demoUrl(side: "guest" | "desk", variant: Variant): string {
  const params = new URLSearchParams();
  if (side === "desk") params.set("side", "desk");
  params.set("lang", variant === "arabic" ? "ar-EG" : "en-US");
  params.set("theme", variant === "dark" ? "dark" : "light");
  return `${DEMO_BASE}?${params.toString()}`;
}

/** The demo's own handles (`main.tsx` puts them on the window in the demo build only). */
export interface HouseHandles {
  app: { persona: "guest" | "desk"; setPersona(p: "guest" | "desk"): void; state: { view: string } };
  scenes: { go(view: string): Promise<void>; shortcuts: Record<string, () => void | Promise<void>>; advance(step: string): Promise<void> };
}

/** Waits for the demo house to have started and drawn its first screen. */
export async function ready(page: Page): Promise<void> {
  await page.waitForFunction(() => (window as unknown as { __house?: unknown }).__house !== undefined);
  await expect(page.locator("main, [role=main]").first()).toBeVisible();
}

/** Puts the demo on a card screen: its side, then its view — as the card's `go` does. */
export async function goTo(page: Page, persona: "guest" | "desk", view: string): Promise<void> {
  await page.evaluate(
    async ([p, v]) => {
      const h = (window as unknown as { __house: HouseHandles }).__house;
      if (h.app.persona !== p) h.app.setPersona(p as "guest" | "desk");
      await h.scenes.go(v!);
    },
    [persona, view] as const,
  );
}

/**
 * Plays one of the card's shortcuts. The run is held on the window and waited for from here: a promise only
 * `evaluate` held was collected mid-shortcut ("Resulting promise was garbage collected"), as the visual run found.
 */
export async function play(page: Page, shortcut: string): Promise<void> {
  await page.evaluate((id) => {
    const w = window as unknown as { __house: HouseHandles; __e2ePlay?: { done: boolean; error: string | null; run: Promise<void> } };
    const run = w.__house.scenes.shortcuts[id];
    if (run === undefined) throw new Error(`no shortcut ${id}`);
    const held: { done: boolean; error: string | null; run: Promise<void> } = { done: false, error: null, run: Promise.resolve() };
    held.run = Promise.resolve()
      .then(() => run())
      .then(
        () => void (held.done = true),
        (e: unknown) => void (held.error = String(e)),
      );
    w.__e2ePlay = held;
  }, shortcut);
  await page.waitForFunction(() => {
    const held = (window as unknown as { __e2ePlay?: { done: boolean; error: string | null } }).__e2ePlay;
    return held !== undefined && (held.done || held.error !== null);
  }, undefined, { timeout: 15_000 });
  const error = await page.evaluate(() => (window as unknown as { __e2ePlay: { error: string | null } }).__e2ePlay.error);
  if (error !== null) throw new Error(`shortcut ${shortcut}: ${error}`);
}

/**
 * Wait until the page is still: fonts loaded, no request in flight for a
 * moment, and every entrance animation finished — infinite ones (a spinner, a
 * pulse) never finish and are left running.
 */
export async function settle(page: Page): Promise<void> {
  await page.waitForLoadState("networkidle").catch(() => undefined);
  await page.evaluate(async () => {
    await document.fonts.ready;
    const finite = document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations !== Infinity);
    await Promise.all(finite.map((a) => a.finished.catch(() => undefined)));
  });
  await page.waitForTimeout(150);
}

export interface Sweep {
  passes: number;
  violations: { id: string; impact: string | null | undefined; help: string; nodes: string[] }[];
}

/** Run axe (WCAG 2.0/2.1 A and AA) over the page. */
export async function sweep(page: Page): Promise<Sweep> {
  const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  return {
    passes: result.passes.length,
    violations: result.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.slice(0, 40).map((n) => `${n.target.join(" ")} — ${n.failureSummary?.split("\n").slice(1).join(" ").trim() ?? ""}`) })),
  };
}

/**
 * The check every screen gets, in every variant: settle, shoot the full page,
 * sweep it, and fail on a serious or critical violation, on a sweep with no
 * passes, and on a page wider than the window. The failures are soft — the
 * walk goes on and the test fails at its end with every finding — while the
 * page's direction, held to the variant, is hard.
 */
export async function check(page: Page, project: string, screen: string, variant: Variant): Promise<Sweep> {
  await page.evaluate(() => window.scrollTo(0, 0));
  await settle(page);
  if (variant === "arabic") await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  else await expect(page.locator("html")).not.toHaveAttribute("dir", "rtl");
  await expect(page.locator("[data-wh-root]")).toHaveAttribute("data-theme", variant === "dark" ? "dark" : "light");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect.soft(overflow, `${screen} (${variant}) is ${String(overflow)} px wider than the window`).toBeLessThanOrEqual(0);
  const dir = join(SHOTS, project);
  mkdirSync(dir, { recursive: true });
  await page.screenshot({ path: join(dir, `${screen}-${variant}.png`), fullPage: true });
  const result = await sweep(page);
  expect.soft(result.passes, `axe analysed nothing on ${screen} (${variant})`).toBeGreaterThan(0);
  const blocking = result.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect.soft(blocking, `${screen} (${variant}): ${JSON.stringify(blocking, null, 1)}`).toEqual([]);
  return result;
}
