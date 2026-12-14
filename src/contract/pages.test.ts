/**
 * THE HOUSE'S LANDING PAGES INSIDE THE GUEST SITE, ON A BUILT ADMINIUM.
 *
 * Hotel installed with its sample and its built guest site; then the Landing
 * pages add-on installed on the same database and attached to it, the
 * privacy notice set (the pages door's rule), and two pages: "Our story"
 * live, "Weddings" a draft. On each engine, on a server with sites (the e2e
 * boot's `E2E_EXPERIMENTAL_SITES`), where the site asks for the site page
 * format:
 *  - before the add-on, the config names no pages: the site needs none, and
 *    `/pages/our-story` is its own not-found page;
 *  - with it, the config asked with `?pages=2` names the install's `_pages/`
 *    folder and a list in that format (`?v=2`), which names only the live
 *    page; asked as an older build asks, it names no pages at all;
 *  - a page read with `?v=2` is a one-page site document; read as an older
 *    build reads it, it is the one same 404; the draft's document is the same
 *    404 as an address nobody made;
 *  - the page's address carries its title in the document's own `<head>`
 *    (the skin contract's `pages.format: 2` asks for it);
 *  - in a real browser, `/pages/our-story` draws the site-format page inside
 *    the site's header and footer, its title in the tab, the nav naming it as
 *    the page showing and the footer linking it; the nav opens it; the draft's
 *    address is the site's own "That page is not here".
 * And on a server without sites, with a Landing pages that writes version 1
 * pages (skipped where the checkout's writes the site format, which needs
 * sites), the same site shows the same page from version 1, as before.
 *
 * It runs where a built Adminium (one that serves the site format, 0.3.96)
 * and a built add-ons checkout are, after `npm run build:surface`.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { readShopPage } from "@adminiumjs/skin-kit";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { servedPage } from "../app/pages.ts";
import { ADD_ONS_REPO, addOnBundle, Caller, ENGINES, missing, missingAddOn, newer, ok, PORTS_PER_ENGINE, serverVersion, type Engine } from "../testing/contract-harness.ts";
import { standUp, type Stand } from "../testing/contract-stand.ts";

type Row = Record<string, unknown>;
const REPO = fileURLToPath(new URL("../..", import.meta.url));
const built = existsSync(join(REPO, "dist-surface", "hotel", "customer", "index.html"));
/** Whether the Adminium under test is 0.3.96 or later, as its server's own package says: the first to serve the site format. */
const sitesServed = (() => {
  try {
    return !newer("0.3.96", serverVersion().split("-")[0]!);
  } catch {
    return false;
  }
})();
const why = missing() ?? missingAddOn("pages") ?? (built ? null : "no built guest surface (npm run build:surface)") ?? (sitesServed ? null : "an Adminium before the site page format (0.3.96)");
if (why !== null && process.env["ADMINIUM_REQUIRE_CONTRACT"] === "1") throw new Error(`the pages contract must run here, and cannot: ${why}`);
const PORT_BASE = Number(process.env["CONTRACT_PORT_BASE"] ?? 8470) + 170;
const MOUNT = "/apps/hotel/customer/";
/** Whether the checkout's Landing pages writes its pages in the site format (`addOn.landing.format: 2`), which needs sites. */
const pagesWritesSites = (() => {
  try {
    return (JSON.parse(readFileSync(join(ADD_ONS_REPO, "packages", "pages", "manifest.json"), "utf8")) as { addOn?: { landing?: { format?: unknown } } }).addOn?.landing?.format === 2;
  } catch {
    return false;
  }
})();

/** A Landing page's published document. */
const doc = (title: string, text: string) => ({
  v: 1,
  title,
  description: `${title}: how Wren House began.`,
  blocks: [
    { id: "h", kind: "hero", heading: title, text },
    { id: "t", kind: "text", text: "The Tremaynes let the top room to a sailor waiting out a storm.\n\nHe came back every summer." },
  ],
});

/** One server, with sites or without: the same house and pages on each. */
function onAServer(sites: boolean, slot: number) {
  ENGINES.forEach(([engine, available], index) => {
    describe.skipIf(!available || (!sites && pagesWritesSites))(`on ${engine}${!sites && pagesWritesSites ? " — skipped: the checkout's Landing pages writes the site format, which needs sites" : ""}`, () => {
      let stand: Stand;
      let before: { pages?: unknown } = {};

      beforeAll(async () => {
        stand = await standUp(engine as Engine, PORT_BASE + (slot * ENGINES.length + index) * PORTS_PER_ENGINE, `hotel_pages_${sites ? "sites" : "v1"}_${engine}${process.env["CONTRACT_DB_SUFFIX"] ?? ""}`, { built: true, env: { E2E_EXPERIMENTAL_SITES: sites ? "true" : "false" } });
        const staff = stand.staff;
        before = ok(await new Caller(stand.server.base).get<{ pages?: unknown }>(`${MOUNT}surface-config.json?pages=2`));
        // The Landing pages add-on, on the house's database and attached to Hotel; the privacy notice its pages need.
        const pages = addOnBundle("pages");
        const staged = await staff.post(`/api/v1/add-ons/upload?expectedSha512=${encodeURIComponent(pages.integrity)}`, pages.buffer);
        if (![200, 201].includes(staged.status)) throw new Error(`pages upload: ${JSON.stringify(staged.body).slice(0, 800)}`);
        ok(await staff.post("/api/v1/add-ons", { key: pages.key, version: pages.version, attachTo: ["hotel"], connectionId: stand.connectionId }));
        ok(await staff.put("/api/v1/privacy/notice", { businessName: "Wren House", noticeUrl: "https://wrenhouse.example/privacy" }));
        // Its pages table, as the database has it (never one of Hotel's own `hotel_` tables).
        const schema = JSON.stringify(ok(await staff.get<unknown>(`/api/v1/connections/${stand.connectionId}/schema`)));
        const table = [...new Set([...schema.matchAll(/"([a-z0-9_]*pages)"/g)].map((m) => m[1]!))].find((name) => !name.startsWith("hotel_") && !name.startsWith("adminium")) ?? "";
        if (table === "") throw new Error(`no pages table in ${schema.slice(0, 1500)}`);
        // A page starts as a draft; "Our story" is then published and switched live, as its editor does.
        const add = async (values: Row) => ok(await staff.post<{ data: Row }>(`/api/v1/data/${stand.connectionId}/${table}`, { values }), 201).data;
        const story = await add({ name: "Our story", slug: "our-story", language: "en-US", draft: JSON.stringify(doc("Our story", "How a harbour master's house became thirty-four rooms.")) });
        ok(await staff.patch(`/api/v1/data/${stand.connectionId}/${table}/${String(story["id"])}`, { values: { state: "live", published: JSON.stringify(doc("Our story", "How a harbour master's house became thirty-four rooms.")), published_at: "2026-07-14 09:00:00" }, from: "draft" }));
        await add({ name: "Weddings", slug: "weddings", language: "en-US", draft: JSON.stringify(doc("Weddings", "Still being written.")) });
      }, 600_000);

      afterAll(async () => {
        await stand?.server.stop();
      });

      it("names no pages before the add-on is attached: the site needs none", () => {
        expect(before.pages).toBeUndefined();
      });

      it("names its pages folder in the config once attached, and lists the live page only", async () => {
        const visitor = new Caller(stand.server.base);
        const config = ok(await visitor.get<{ pages?: { base: string; list: string } }>(`${MOUNT}surface-config.json?pages=2`));
        expect(config.pages).toEqual({ base: `${MOUNT}_pages/`, list: `${MOUNT}_pages/index.json${sites ? "?v=2" : ""}` });
        // A build that does not ask for the site format is named no pages on a server with sites.
        const older = ok(await visitor.get<{ pages?: unknown }>(`${MOUNT}surface-config.json`));
        if (sites) expect(older.pages).toBeUndefined();
        else expect(older.pages).toEqual(config.pages);
        const list = ok(await visitor.get<{ pages: { address: string; title: string }[] }>(config.pages!.list));
        expect(list.pages.map((p) => [p.address, p.title])).toEqual([["our-story", "Our story"]]);
        // The live page's document, as the site reads it (`?v=2`): the site format with sites, version 1 without.
        const live = await fetch(`${stand.server.base}${MOUNT}_pages/our-story?v=2`);
        const body = (await live.json()) as unknown;
        expect(live.status, JSON.stringify(body).slice(0, 1500)).toBe(200);
        const read = servedPage(body);
        expect(read, JSON.stringify(body).slice(0, 1500)).not.toBeNull();
        expect(read!.v, JSON.stringify(body).slice(0, 1500)).toBe(sites ? 2 : 1);
        expect(readShopPage(read, { kind: "served" }), JSON.stringify(body).slice(0, 1500)).toMatchObject({ ok: true, format: sites ? 2 : 1 });
        // Read as an older build reads it: the one same 404 on a server with sites.
        const asBefore = await fetch(`${stand.server.base}${MOUNT}_pages/our-story`);
        expect(asBefore.status).toBe(sites ? 404 : 200);
        const draft = await fetch(`${stand.server.base}${MOUNT}_pages/weddings?v=2`);
        const nobody = await fetch(`${stand.server.base}${MOUNT}_pages/nobody-made-this?v=2`);
        expect([draft.status, nobody.status]).toEqual([404, 404]);
        // The same answer either way, but for the request's own id.
        const bare = async (res: Response) => ({ ...((await res.json()) as { error: Row }).error, requestId: null });
        expect(await bare(draft)).toEqual(await bare(nobody));
      });

      it("draws the page's own head on its address, for a crawler that runs no script", async () => {
        const html = await (await fetch(`${stand.server.base}${MOUNT}pages/our-story`)).text();
        expect(html).toMatch(/<title>Our story(?: — [^<]*)?<\/title>/);
      });

      it("draws the live page at /pages/our-story inside the site, and the draft as the site's own 404", async () => {
        const { chromium } = await import("@playwright/test");
        const browser = await chromium.launch();
        try {
          const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, locale: "en-US" });
          const errors: string[] = [];
          page.on("pageerror", (e) => errors.push(String(e)));
          /** Wait for a part of the page; on a timeout, say what the page drew and what it said. */
          const drawn = (selector: string) =>
            page.waitForSelector(selector, { timeout: 30_000 }).catch(async (error: unknown) => {
              throw new Error(`${String(error)}\nthe page at ${page.url()} drew: ${(await page.locator("body").innerText()).slice(0, 1500)}\nerrors: ${errors.join("; ")}`);
            });
          await page.goto(`${stand.server.base}${MOUNT}pages/our-story`);
          await drawn("main#wh-main .kit-page h1");
          expect(await page.locator("main#wh-main .kit-page").getAttribute("data-format")).toBe(sites ? "2" : "1");
          expect(await page.locator("main#wh-main .kit-page h1").textContent()).toBe("Our story");
          expect(await page.locator("main#wh-main .kit-page").textContent()).toContain("He came back every summer.");
          expect(await page.locator("[data-slot='header']").count()).toBe(1);
          expect(await page.locator("[data-slot='footer']").textContent()).toContain("Our story");
          // The page's title, or the site's own announcement of the screen (its heading and the house's name), whichever
          // of the two lands last: the page's read and the announcement's short wait race.
          expect(await page.title()).toMatch(/^Our story(?: — Wren House)?$/);
          // The nav names it, and says it is the page showing; nothing of the page is markup or a script.
          expect(await page.locator(".wh-nav .wh-nav-link", { hasText: "Our story" }).getAttribute("aria-current")).toBe("page");
          expect(await page.locator("main .kit-page script, main .kit-page [onclick]").count()).toBe(0);
          // From the site's own nav, the same page, at its own address.
          await page.goto(`${stand.server.base}${MOUNT}`);
          await drawn(".wh-nav .wh-nav-link >> text=Our story");
          await page.locator(".wh-nav .wh-nav-link", { hasText: "Our story" }).click();
          await drawn("main#wh-main .kit-page h1");
          await page.waitForURL((url) => url.pathname === `${MOUNT}pages/our-story`, { timeout: 10_000 });
          // The draft: the site's own "That page is not here".
          await page.goto(`${stand.server.base}${MOUNT}pages/weddings`);
          await drawn('main#wh-main h1:has-text("That page is not here")');
          expect(await page.locator(".kit-page").count()).toBe(0);
          expect(errors).toEqual([]);
        } finally {
          await browser.close();
        }
      }, 180_000);
    });
  });
}

describe.skipIf(why !== null)(`the house's Landing pages inside the guest site on a built Adminium${why === null ? "" : ` — skipped: ${why}`}`, () => {
  describe("with sites, in the site page format", () => onAServer(true, 0));
  describe("without sites, in version 1 as before", () => onAServer(false, 1));
});
