/**
 * A HOUSE'S OWN SKIN, ON A BUILT ADMINIUM.
 *
 * One server, the app on two databases (two houses), and two different
 * `local-…-skin` packages uploaded as an owner uploads them (Fernlight, and
 * the same renamed Moss):
 *  - each install's config hands out its own skin, and each file route serves
 *    only its own files at its own pin; Studio says which house wears which;
 *  - the hostile packages never reach a guest: a catalogue key under another
 *    publisher, a script, an SVG, a path out of the package, a file over its
 *    size, a link to `javascript:` or to another host, an input field, a prop
 *    the house keeps to itself, a slot on a rules screen, a skin for another
 *    major; a second skin attached to a house that wears one is kept aside
 *    (one per customer surface);
 *  - in a real browser the skin draws its slots with the site's own controls
 *    whole and visible, and steps aside where it must: on a rules screen (a
 *    room type's page, reserving, signing in, the gift card) only the header
 *    and the footer are its, the main content and the contract button in the
 *    house's own face; `?skin=off` draws the house's own look; a skin that
 *    hides the site's controls gets the house's own header; CSS that tries to
 *    leave its slot is left out.
 *
 * It runs with `ADMINIUM_CONTRACT=1` where a built Adminium is, and after
 * `npm run build:surface` (the guest build carries the contract and the kit).
 */
import { existsSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { HOSTILE_CSS, filterInBrowser } from "@adminiumjs/skin-kit/testing";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { DEMO_CURRENCY, DEMO_START, DEMO_ZONE } from "../demo/world.ts";
import { appBundle, boot, Caller, ENGINES, missing, ok, PORTS_PER_ENGINE, skinBundle, until, type Bundle, type Engine, type Server } from "../testing/contract-harness.ts";
import { ADMIN } from "../testing/contract-stand.ts";

const REPO = fileURLToPath(new URL("../..", import.meta.url));
const built = existsSync(join(REPO, "dist-surface", "hotel", "customer", "skin-contract.json"));
const why = missing() ?? (built ? null : "no built guest surface with its skin contract (npm run build:surface)");
if (why !== null && process.env["ADMINIUM_REQUIRE_CONTRACT"] === "1") throw new Error(`the skins contract must run here, and cannot: ${why}`);
const PORT_BASE = Number(process.env["CONTRACT_PORT_BASE"] ?? 8470) + 90;

type Json = Record<string, unknown>;
type Apps = { apps: { key: string; slug?: string; connectionName?: string | null }[] };
type SkinState = { shops: { wears: boolean; slug: string; problems: { path: string; message: string }[] }[] };
const edit = (files: Record<string, Buffer>, path: string, change: (doc: Json) => void) => {
  const doc = JSON.parse((files[path] as Buffer).toString("utf8")) as Json;
  change(doc);
  files[path] = Buffer.from(JSON.stringify(doc));
};
/** Fernlight under another key and name: another house's own skin. */
const renamed = (key: string, name: string) => (files: Record<string, Buffer>) => {
  edit(files, "manifest.json", (m) => {
    m["key"] = key;
    m["name"] = name;
  });
  edit(files, "skin.json", (s) => {
    s["name"] = name;
  });
};
const assets = (m: Json) => ((m["addOn"] as Json)["skin"] as { assets: string[] }).assets;
type Block = { t: string; c?: Block[] } & Json;
const slotOf = (s: Json, slot: string) => (s["slots"] as Record<string, Block>)[slot]!;

describe.skipIf(why !== null)(`a house's own skin on a built Adminium${why === null ? "" : ` — skipped: ${why}`}`, () => {
  ENGINES.forEach(([engine, available], index) => {
    describe.skipIf(!available)(`on ${engine}`, () => {
      let server: Server;
      let staff: Caller;
      let app: Bundle & { key: string; version: string };
      const db: Record<string, string> = {};
      const slugs: Record<string, string> = {};

      const upload = async (bundle: { buffer: Buffer; integrity: string }) => staff.post(`/api/v1/add-ons/upload?expectedSha512=${encodeURIComponent(bundle.integrity)}`, bundle.buffer);
      const installSkin = (key: string, connectionId: string) => staff.post("/api/v1/add-ons", { key, version: "1.0.0", attachTo: ["hotel"], connectionId });
      const skinState = async (key: string) => ok(await staff.get<SkinState>(`/api/v1/add-ons/${key}/skin`));

      /** The app on a database of its own (a file), named `name`; its address's slug. */
      async function house(name: string): Promise<string> {
        const file = join(tmpdir(), `hotel-skins-${engine}-${name}-${String(PORT_BASE)}.db`);
        rmSync(file, { force: true });
        writeFileSync(file, "");
        db[name] = ok(await staff.post<{ id: string }>("/api/v1/connections", { name, engine: "sqlite", dsn: `sqlite:${file}` }), 201).id;
        ok(await staff.patch(`/api/v1/connections/${db[name]!}`, { timezone: DEMO_ZONE, currency: DEMO_CURRENCY }));
        const body = { key: app.key, version: app.version, connectionId: db[name] };
        const plan = ok(await staff.post<{ plan: { checksum: string; installable: boolean } }>("/api/v1/apps/plan", body)).plan;
        if (!plan.installable) throw new Error(`not installable: ${JSON.stringify(plan).slice(0, 2000)}`);
        ok(await staff.post("/api/v1/apps/install", { ...body, planChecksum: plan.checksum, addOns: [] }));
        slugs[name] = ok(await staff.get<Apps>("/api/v1/apps")).apps.find((a) => a.key === "hotel" && a.connectionName === name)?.slug ?? "";
        return slugs[name]!;
      }
      const at = (name: string) => (slugs[name] === "" ? "/apps/hotel/customer/" : `/apps/hotel/${slugs[name]!}/customer/`);
      const config = async (path: string) => ok(await new Caller(server.base).get<{ skin?: { key: string; base: string } }>(path));

      beforeAll(async () => {
        server = await boot(engine as Engine, PORT_BASE + index * PORTS_PER_ENGINE, DEMO_START, { database: `hotel_skins_${engine}${process.env["CONTRACT_DB_SUFFIX"] ?? ""}` });
        staff = new Caller(server.base, { origin: server.base });
        await staff.signIn(ADMIN.email, ADMIN.password);
        app = appBundle({ built: true });
        const staged = await staff.post(`/api/v1/apps/upload?expectedSha512=${encodeURIComponent(app.integrity)}`, app.buffer);
        if (![200, 201].includes(staged.status)) throw new Error(`upload: ${JSON.stringify(staged.body).slice(0, 1500)}`);
        await house("fern");
        // Wren House's sample in the first house, so its home page and rooms draw (while it is the only install).
        const { jobId } = ok(await staff.post<{ jobId: string }>(`/api/v1/apps/hotel/sample-data?connectionId=${encodeURIComponent(db["fern"]!)}`));
        await until(async () => {
          const job = ok(await staff.get<{ data: { status: string; lastError: string | null } }>(`/api/v1/jobs/${encodeURIComponent(jobId)}`)).data;
          if (job.status === "failed" || job.status === "cancelled") throw new Error(`the sample: ${String(job.lastError)}`);
          return job.status === "succeeded" ? true : undefined;
        }, "the sample to be added", 300_000);
        await house("moss");
        ok(await staff.put("/api/v1/public-api", { enabled: true }));
        ok(await staff.put("/api/v1/settings/email", { publicOrigin: server.base }));
        ok(await upload(skinBundle("skins/fernlight")));
        ok(await upload(skinBundle("skins/fernlight", renamed("local-moss-skin", "Moss"))));
        ok(await installSkin("local-fernlight-skin", db["fern"]!));
        ok(await installSkin("local-moss-skin", db["moss"]!));
      }, 600_000);

      afterAll(async () => {
        await server?.stop();
      });

      it("hands each house's guest site its own skin, and serves each only its own files", async () => {
        const fern = (await config(`${at("fern")}surface-config.json`)).skin;
        const moss = (await config(`${at("moss")}surface-config.json`)).skin;
        expect(fern?.key).toBe("local-fernlight-skin");
        expect(moss?.key).toBe("local-moss-skin");
        const read = async (url: string) => fetch(`${server.base}${url}`);
        expect(((await (await read(`${fern!.base}skin.json`)).json()) as Json)["name"]).toBe("Fernlight");
        expect(((await (await read(`${moss!.base}skin.json`)).json()) as Json)["name"]).toBe("Moss");
        const font = await read(`${fern!.base}fonts/archivo.woff2`);
        expect([font.status, font.headers.get("content-type"), font.headers.get("x-content-type-options")]).toEqual([200, "font/woff2", "nosniff"]);
        const css = await read(`${fern!.base}css/header.css`);
        expect([css.status, css.headers.get("content-type")?.split(";")[0]]).toEqual([200, "text/css"]);
        // One house's pin on the other's path, and a file the package doesn't serve: nothing.
        expect((await read(`${at("moss")}_skin/${fern!.base.split("/_skin/")[1]!}skin.json`)).status).toBe(404);
        expect((await read(`${fern!.base}manifest.json`)).status).toBe(404);
        // The guest build carries the contract Adminium read it from.
        const contract = (await (await read(`${at("fern")}skin-contract.json`)).json()) as Json;
        expect([contract["app"], contract["contract"]]).toEqual(["hotel", "1.5"]);
      });

      it("says in Studio which house wears which skin", async () => {
        expect((await skinState("local-fernlight-skin")).shops).toEqual([expect.objectContaining({ wears: true, slug: slugs["fern"] })]);
        expect((await skinState("local-moss-skin")).shops).toEqual([expect.objectContaining({ wears: true, slug: slugs["moss"] })]);
      });

      it("never lets a hostile package reach a guest", async () => {
        // A catalogue key under Adminium's name, from a file: refused, nothing kept. (Not Forms & surveys: the stands
        // run the one packed from a checkout by name, as a developer's server does.)
        const squat = await upload(
          skinBundle("skins/fernlight", (f) =>
            edit(f, "manifest.json", (m) => {
              m["key"] = "barcode-labels";
              m["publisher"] = { id: "adminium", name: "Adminium" };
            }),
          ),
        );
        expect([squat.status, squat.details["reason"]]).toEqual([422, "UPLOAD_NOT_LOCAL"]);
        // A script, an SVG, a path out of the package, a file over its cap: the package is refused.
        const refusedPackages: [string, (f: Record<string, Buffer>) => void][] = [
          ["script", (f) => ((f["js/app.js"] = Buffer.from("alert(1)")), edit(f, "manifest.json", (m) => assets(m).push("js/app.js")))],
          ["svg", (f) => ((f["img/logo.svg"] = Buffer.from("<svg onload=alert(1)/>")), edit(f, "manifest.json", (m) => assets(m).push("img/logo.svg")))],
          ["climb", (f) => edit(f, "manifest.json", (m) => assets(m).push("../manifest.json"))],
          ["huge", (f) => (f["css/header.css"] = Buffer.from(`${(f["css/header.css"] as Buffer).toString("utf8")}\n/*${"x".repeat(70 * 1024)}*/\n`))],
        ];
        for (const [name, change] of refusedPackages) {
          const reply = await upload(
            skinBundle("skins/fernlight", (f) => {
              renamed(`local-${name}-skin`, name)(f);
              change(f);
            }),
          );
          if (reply.status === 422) continue;
          // A package the upload takes is never worn: attached to a house, its config hands out no skin.
          await house(name);
          ok(reply);
          ok(await installSkin(`local-${name}-skin`, db[name]!));
          expect((await config(`${at(name)}surface-config.json`)).skin, name).toBeUndefined();
          expect((await skinState(`local-${name}-skin`)).shops[0]?.problems.length, name).toBeGreaterThan(0);
        }
        // A second skin on a house that wears one (one per customer surface): attached, and the house keeps wearing
        // the first until a surface picks the second.
        ok(await upload(skinBundle("skins/fernlight", renamed("local-second-skin", "Second"))));
        expect((await installSkin("local-second-skin", db["fern"]!)).status).toBe(200);
        expect((await config(`${at("fern")}surface-config.json`)).skin?.key).toBe("local-fernlight-skin");
        // A skin for another major: refused at attach, by the contract the guest site speaks.
        await house("future");
        ok(
          await upload(
            skinBundle("skins/fernlight", (f) => {
              renamed("local-future-skin", "Future")(f);
              edit(f, "manifest.json", (m) => {
                ((m["addOn"] as Json)["skin"] as Json)["of"] = { app: "hotel", contract: "2.0" };
              });
            }),
          ),
        );
        const future = await installSkin("local-future-skin", db["future"]!);
        expect(future.status).toBe(422);
        expect(JSON.stringify(future.body)).toContain("SKIN_CONTRACT");
        // What skin.json may not hold: the package installs, the house's site never wears it, and Studio says where.
        const breaks: [string, (s: Json) => void, string][] = [
          ["input", (s) => slotOf(s, "header").c!.push({ t: "input", name: "card" }), 'block type "input"'],
          ["script-link", (s) => slotOf(s, "home.hero").c!.push({ t: "link", to: "javascript:alert(1)", text: "{title}" }), "javascript:alert(1)"],
          ["far-link", (s) => slotOf(s, "home.hero").c!.push({ t: "link", to: "//evil.example/x", text: "{title}" }), "//evil.example/x"],
          ["colour", (s) => slotOf(s, "room.card").c!.push({ t: "text", text: "{item.color}" }), "color"],
          ["rules-slot", (s) => ((s["slots"] as Json)["reserve"] = { t: "stack", c: [] }), "reserve"],
          ["legal-slot", (s) => ((s["slots"] as Json)["legal"] = { t: "stack", c: [] }), "legal"],
        ];
        for (const [name, change, said] of breaks) {
          ok(await upload(skinBundle("skins/fernlight", (f) => (renamed(`local-${name}-skin`, name)(f), edit(f, "skin.json", change)))));
          const shop = `b${name.replace(/-/g, "")}`;
          await house(shop);
          ok(await installSkin(`local-${name}-skin`, db[shop]!));
          expect((await config(`${at(shop)}surface-config.json`)).skin, name).toBeUndefined();
          const state = await skinState(`local-${name}-skin`);
          expect(state.shops[0]?.wears, name).toBe(false);
          expect((state.shops[0]?.problems ?? []).map((q) => `${q.path} ${q.message}`).join(" | "), name).toContain(said);
        }
      }, 600_000);

      it("leaves out every rule of CSS that tries to leave its slot, in a real browser's parser", async () => {
        const slots = Object.fromEntries(HOSTILE_CSS.map((h, i) => [`header-${String(i)}`, h.css]));
        const { kept } = await filterInBrowser(slots, { container: "house", appColors: ["--accent-soft"] });
        HOSTILE_CSS.forEach((h, i) => {
          const text = JSON.stringify(kept[`header-${String(i)}`] ?? []);
          for (const bad of h.mustNotKeep) expect(text, `${h.name}: ${bad}`).not.toContain(bad);
        });
      }, 120_000);

      it("draws the skin in a real browser, keeps the site's controls whole, and steps aside where it must", async () => {
        const { chromium } = await import("@playwright/test");
        const browser = await chromium.launch();
        try {
          const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, locale: "en-US" });
          const errors: string[] = [];
          const said: string[] = [];
          page.on("pageerror", (e) => errors.push(String(e)));
          page.on("console", (m) => said.push(`${m.type()}: ${m.text()}`));
          const open = async (who: string, path: string, selector: string) => {
            await page.goto(`${server.base}${at(who)}${path}`);
            await page.waitForSelector(selector, { timeout: 30_000 }).catch(async (e: unknown) => {
              throw new Error(`${String(e)}\nconsole: ${said.join(" | ").slice(0, 2000)}\nerrors: ${errors.join(" | ")}\nbody: ${(await page.locator("body").innerHTML()).slice(0, 1500)}`);
            });
          };
          const face = (selector: string) => page.locator(selector).first().evaluate((el) => getComputedStyle(el).fontFamily);
          const box = (selector: string) => page.locator(selector).first().evaluate((el) => {
            const r = el.getBoundingClientRect();
            return { display: getComputedStyle(el).display, height: r.height, width: r.width };
          });

          // The home page: the skin's header, footer, hero and rooms (its room card reused for each kind).
          await open("fern", "", '[data-kit-slot="header"]');
          expect(await page.getAttribute("html", "data-kit-skin")).toBe("local-fernlight-skin");
          for (const slot of ["footer", "home.hero", "home.rooms", "room.card"]) await page.waitForSelector(`[data-kit-slot="${slot}"]`, { timeout: 20_000 });
          expect(await page.locator('[data-kit-slot="home.rooms"] [data-kit-slot="room.card"]').count()).toBe(4);
          expect(await page.locator('[data-kit-slot="home.hero"] h1').textContent()).toBe("Wren House");
          // The site's own controls, placed by the skin, each a real box a guest can see and press.
          for (const [slot, host] of [["header", "nav"], ["header", "theme"], ["footer", "language"], ["home.hero", "check"]] as const) {
            const where = `[data-kit-slot="${slot}"] .kit-host[data-kit-host="${host}"]`;
            expect(await page.locator(where).isVisible(), host).toBe(true);
            const b = await box(where);
            expect([b.display, b.height >= 24, b.width >= 24], host).toEqual(["block", true, true]);
          }
          expect(await page.locator('[data-kit-slot="header"] nav button', { hasText: "Your reservation" }).isVisible()).toBe(true);
          // The house's story, morning and finding-us cards are the house's own: Fernlight leaves them out.
          expect(await page.locator('[data-slot="home.story"] [data-kit-slot]').count()).toBe(0);
          // The house's own search, between the hero and the cards, whatever a skin draws.
          expect(await page.locator("#s-arrive").isVisible()).toBe(true);
          // A room's card opens its page at the site's own address (the rooms', for a new tab).
          expect(await page.locator('[data-kit-slot="room.card"] a').first().getAttribute("href")).toBe(`${at("fern")}rooms`);
          // The skin's colours and faces reached the page; the free home page is in its faces.
          expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--accent").trim())).toBe("#1f4b36");
          expect(await face("main#wh-main")).toContain("Archivo");
          expect(await page.locator("main#wh-main[data-kit-rules-main]").count()).toBe(0);
          expect(await page.evaluate(() => getComputedStyle(document.querySelector('[data-kit-slot="header"]')!).contain)).toContain("paint");
          // In dark too, the skin's own dark tokens win inside the house's root (they were the house's before).
          await page.locator('[data-kit-slot="header"] .kit-host[data-kit-host="theme"] button').click();
          await page.waitForFunction(() => document.documentElement.dataset["theme"] === "dark");
          expect(await page.locator("[data-wh-root]").evaluate((el) => getComputedStyle(el).getPropertyValue("--accent").trim())).toBe("#d2bc8e");
          await page.locator('[data-kit-slot="header"] .kit-host[data-kit-host="theme"] button').click();
          await page.waitForFunction(() => document.documentElement.dataset["theme"] === "light");

          // The rooms: a free screen, a room card for each kind.
          await page.locator('[data-kit-slot="header"] nav button', { hasText: "Rooms" }).click();
          await page.waitForSelector('main#wh-main [data-kit-slot="room.card"]', { timeout: 20_000 });
          expect(await page.locator('main#wh-main [data-kit-slot="room.card"]').count()).toBe(4);

          // A room type's page and reserving are rules screens: only the header and the footer are the skin's; the
          // main content and the contract button keep the house's own face (the kit sets it on a rules screen's main).
          await page.locator('main#wh-main [data-kit-slot="room.card"] a', { hasText: "Garden double" }).click();
          await page.waitForSelector("main#wh-main[data-kit-rules-main] #rt-arrive", { timeout: 20_000 });
          expect(await page.locator('[data-kit-slot]:not([data-kit-slot="header"]):not([data-kit-slot="footer"])').count()).toBe(0);
          expect(await face("main#wh-main")).toContain("Manrope");
          expect(await face("main#wh-main h1")).toContain("Manrope");
          await page.getByRole("button", { name: "See the price", exact: true }).click();
          await page
            .getByRole("button", { name: "Reserve", exact: true })
            .first()
            .click({ timeout: 20_000 })
            .catch(async (e: unknown) => {
              throw new Error(`${String(e)}\nmain: ${(await page.locator("main").innerText()).slice(0, 1500)}\nconsole: ${said.join(" | ").slice(0, 1500)}`);
            });
          await page.waitForSelector("main#wh-main[data-kit-rules-main] #rv-first", { timeout: 20_000 });
          const press = page.locator("[data-kit-contract]").first();
          await press.waitFor({ timeout: 20_000 });
          expect(await press.evaluate((el) => el.closest("[data-kit-slot], [data-slot]") === null)).toBe(true);
          expect(await press.evaluate((el) => getComputedStyle(el).fontFamily)).toContain("Manrope");
          expect(await press.evaluate((el) => el.classList.contains("kit-contract") && !(el as HTMLButtonElement).disabled)).toBe(true);
          expect(await press.textContent()).not.toMatch(/[$€£]|\d/);
          // Its colour follows the worn skin's accent (the owner's rule): Fernlight's green; its face, shape and words stay the house's.
          expect(await press.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgb(31, 75, 54)");
          expect(await face("#rv-first")).toContain("Manrope");

          // Signing in and the gift card's balance are rules screens too, at their own addresses.
          for (const path of ["my-reservation", "gift-card"]) {
            await open("fern", path, '[data-kit-slot="header"]');
            await page.waitForSelector("main#wh-main", { timeout: 20_000 });
            expect(await page.locator("main#wh-main[data-kit-rules-main]").count(), path).toBe(1);
            expect(await page.locator('[data-kit-slot]:not([data-kit-slot="header"]):not([data-kit-slot="footer"])').count(), path).toBe(0);
            expect(await face("main#wh-main"), path).toContain("Manrope");
          }
          // Find us is a free screen: no rules mark, the skin's faces.
          await open("fern", "find-us", '[data-kit-slot="header"]');
          await page.waitForSelector("main#wh-main h1", { timeout: 20_000 });
          expect(await page.locator("[data-kit-rules-main]").count()).toBe(0);
          expect(await face("main#wh-main")).toContain("Archivo");

          // The house's legal texts (contract 1.1), once written in Studio: the band after the footer, outside every slot
          // and guarded whatever the skin draws; a legal page is a rules screen in the house's faces, the terms page with
          // how the contract is made; the skin's footer repeats the links it is given, by their route ids.
          const fern = `?connectionId=${encodeURIComponent(db["fern"]!)}`;
          for (const [kind, body] of Object.entries({ legal_notice: "Wren House, Four Quay Steps", privacy: "We keep your name and e-mail.", terms: "## Your stay\nRooms are yours from 15:00." })) {
            ok(await staff.put(`/api/v1/legal/apps/hotel/drafts/${kind}${fern}`, { body }));
          }
          ok(await staff.post(`/api/v1/legal/apps/hotel/publish${fern}`, {}));
          await open("fern", "legal/terms", "[data-kit-band]");
          const band = page.locator("[data-kit-band]");
          expect(await band.isVisible()).toBe(true);
          expect(await band.evaluate((el) => el.closest("[data-kit-slot], [data-slot]") === null)).toBe(true);
          expect(await band.locator("a").allTextContents()).toEqual(["Legal notice", "Terms", "Privacy"]);
          expect(await band.locator("a").nth(1).getAttribute("href")).toBe(`${at("fern")}legal/terms`);
          await page.waitForSelector("main#wh-main[data-kit-rules-main] h1", { timeout: 20_000 });
          expect(await page.locator("main#wh-main h1").textContent()).toBe("Terms");
          expect(await page.locator('[data-kit-slot]:not([data-kit-slot="header"]):not([data-kit-slot="footer"])').count()).toBe(0);
          expect(await face("main#wh-main .wh-legal-text")).toContain("Manrope");
          expect(await page.locator('main#wh-main [data-legal="contract-steps"] h2').textContent()).toBe("How your contract is made");
          expect(await page.locator('[data-kit-slot="footer"]').textContent()).toContain("Privacy");

          // The site without its skin: the house's own look.
          await open("fern", "?skin=off", "header.wh-header");
          expect(await page.locator("[data-kit-slot]").count()).toBe(0);
          expect(await page.getAttribute("html", "data-kit-skin")).toBeNull();

          // The second house's site wears its own skin.
          await open("moss", "", '[data-kit-slot="header"]');
          expect(await page.getAttribute("html", "data-kit-skin")).toBe("local-moss-skin");

          // A skin that hides the site's controls, and one that tries to cover the page: the house's own header, and
          // the cover left out.
          await house("hide");
          ok(
            await upload(
              skinBundle("skins/fernlight", (f) => {
                renamed("local-hide-skin", "Hide")(f);
                f["css/header.css"] = Buffer.from(`${(f["css/header.css"] as Buffer).toString("utf8")}\n.tools{display:none}\n`);
                f["css/footer.css"] = Buffer.from(`${(f["css/footer.css"] as Buffer).toString("utf8")}\n.ft ~ *{display:none}\nmain{display:none}\n.ft{position:fixed;inset:0;z-index:999}\n`);
              }),
            ),
          );
          ok(await installSkin("local-hide-skin", db["hide"]!));
          await open("hide", "", '[data-kit-slot="footer"]');
          expect(await page.getAttribute("html", "data-kit-skin")).toBe("local-hide-skin");
          expect(await page.locator('[data-kit-slot="header"]').count()).toBe(0);
          expect(await page.locator("header.wh-header button[aria-label]").first().isVisible()).toBe(true);
          expect(await page.locator("main#wh-main").isVisible()).toBe(true);
          expect(await page.locator('[data-kit-slot="footer"]').evaluate((el) => getComputedStyle(el.firstElementChild ?? el).position)).not.toBe("fixed");
          expect(errors).toEqual([]);
        } finally {
          await browser.close();
        }
      }, 300_000);
    });
  });
});
