/**
 * TWO HOUSES ON ONE SERVER, ONE A RELEASE BEHIND.
 *
 * On each engine: the app installed twice, on two databases of that engine,
 * both from the last release (0.3.5, packed from its own commit) with Wren
 * House's sample; then one of them updated in place to this build (packed as
 * the release that ships it), the other left on 0.3.5. What a page may offer
 * each one is what that install's own served config says it can take:
 *
 *   - each install keeps its own version, and both are handed this build's
 *     guest site (a server serves the newest build of an app's pages): so the
 *     site asks each install's config what it may send;
 *   - the updated install's settings carry the house's logo, line and accent
 *     (this build's new columns, added empty); the other's don't, and this
 *     build's site reads that house as its own look, with nothing missing;
 *   - this build's site reserves a stay on both, sending only the columns
 *     each install's door takes: the version of the legal texts it showed
 *     only to the updated one, whose config names the column (the one on
 *     0.3.5 keeps no legal texts and reserves as it always did);
 *   - a house's own skin is worn only by the install whose build speaks the
 *     contract it was written for: attached to the one on 0.3.5, it is never
 *     handed out;
 *   - in a real browser both draw with no error: the house a release behind in
 *     its own look, the updated one in its skin with the line its owner set.
 *
 * It runs with `ADMINIUM_CONTRACT=1` where a built Adminium is, and after
 * `npm run build:surface`.
 */
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { brandCss } from "../app/brand.ts";
import { surfaceOf } from "../app/gate.ts";
import { draftOf, saveOf, takes, withSkin } from "../app/skinDraft.ts";
import { announcementOf, footerLinksOf, ownerThemeOf, shownSections, THEME_COLUMNS } from "../app/theme.ts";
import { houseOf } from "../app/world.ts";
import { LOOKS } from "../view/skins/looks.ts";
import { AdminiumGuest } from "../data/adminiumGuest.ts";
import { DEMO_CURRENCY, DEMO_START, DEMO_ZONE } from "../demo/world.ts";
import { ADMINIUM_REPO, appBundle, boot, Caller, commitBundle, ENGINES, missing, ok, PORTS_PER_ENGINE, skinBundle, until, type Engine, type Server } from "../testing/contract-harness.ts";
import { ADMIN } from "../testing/contract-stand.ts";

const REPO = fileURLToPath(new URL("../..", import.meta.url));
const built = existsSync(join(REPO, "dist-surface", "hotel", "customer", "skin-contract.json"));
const why = missing() ?? (built ? null : "no built guest surface (npm run build:surface)");
if (why !== null && process.env["ADMINIUM_REQUIRE_CONTRACT"] === "1") throw new Error(`the two-install contract must run here, and cannot: ${why}`);
const PORT_BASE = Number(process.env["CONTRACT_PORT_BASE"] ?? 8470) + 110;
const SUFFIX = process.env["CONTRACT_DB_SUFFIX"] ?? "";

/** The last release, as it shipped: the commit its tag `v0.3.5` names (a clone without tags has it too). */
const RELEASED = "0.3.5";
const RELEASE_COMMIT = "51b4c8a";
const MANIFEST_TEXT = readFileSync(join(REPO, "manifest.json"), "utf8");
/** This build, at the version its manifest names (the release that ships it). */
const thisBuild = (): { text: string; version: string } => ({ text: MANIFEST_TEXT, version: (JSON.parse(MANIFEST_TEXT) as { version: string }).version });
const NEXT = thisBuild().version;
/** The settings' columns this build adds (the house's own look and the built-in skin it wears): the release behind has none of them. */
const BRAND_COLUMNS = ["logo", "tagline", "accent", "accent_dark", "skin", "accent_2", "accent_2_dark", "page_bg", "page_bg_dark", "surface_bg", "surface_bg_dark", "heading_face", "text_face", "shape", "home_sections", "announcement_on", "announcement_text", "announcement_link", "announcement_link_label", "footer_contact", "footer_links"];

type Row = Record<string, unknown> & { id: number };
type Which = "next" | "last";

/** A database of its own on the engine's server, for the second house (Postgres and MySQL; SQLite takes a file). */
async function makeDatabase(engine: Engine, name: string): Promise<string> {
  const load = createRequire(join(ADMINIUM_REPO, "apps", "e2e", "package.json"));
  const url = new URL(engine === "postgres" ? process.env["TEST_POSTGRES_URL"]! : process.env["TEST_MYSQL_URL"]!);
  if (engine === "postgres") {
    const pg = load("pg") as { Client: new (o: { connectionString: string }) => { connect(): Promise<void>; query(sql: string): Promise<unknown>; end(): Promise<void> } };
    const admin = new pg.Client({ connectionString: url.toString() });
    await admin.connect();
    try {
      await admin.query(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`);
      await admin.query(`CREATE DATABASE ${name}`);
    } finally {
      await admin.end();
    }
  } else {
    const mysql = load("mysql2/promise") as { createConnection(o: { uri: string }): Promise<{ query(sql: string): Promise<unknown>; end(): Promise<void> }> };
    const admin = await mysql.createConnection({ uri: url.toString() });
    try {
      await admin.query(`DROP DATABASE IF EXISTS \`${name}\``);
      await admin.query(`CREATE DATABASE \`${name}\``);
    } finally {
      await admin.end();
    }
  }
  url.pathname = `/${name}`;
  return url.toString();
}

describe.skipIf(why !== null)(`two houses on one server, one a release behind${why === null ? "" : ` — skipped: ${why}`}`, () => {
  ENGINES.forEach(([engine, available], index) => {
    describe.skipIf(!available)(`on ${engine}`, () => {
      let server: Server;
      let staff: Caller;
      const db: Record<Which, string> = { next: "", last: "" };
      /** Each house's database, by name: the server's own (Postgres, MySQL) or a file (SQLite), and one more. */
      const named: Record<Which, string> = { next: engine === "sqlite" ? "house-next" : "northwind", last: "house-last" };
      const mount: Record<Which, string> = { next: "", last: "" };
      /** What each create sent, by the door's ref: what this build's site offered the install. */
      const sent: { which: Which; ref: string; values: Row }[] = [];

      /** An install's config as this build's site asks for it (`?pages=2`: its Landing pages in the site format). */
      const served = async (which: Which) => ok(await new Caller(server.base).get<{ publishableKey: string; publicKeys?: Record<string, string>; tables?: Record<string, string>; skin?: { key: string } }>(`${mount[which]}surface-config.json?pages=2`));
      /** This build's guest door on an install, as a fresh tab boots it from that install's own config. */
      const doorOn = async (which: Which) => {
        const doc = await served(which);
        const fetcher: typeof fetch = (input, init) => {
          const headers = new Headers(init?.headers);
          headers.set("origin", server.base);
          const url = new URL(String(input), server.base);
          if (init?.method === "POST" && typeof init.body === "string" && /\/public\/records\/[^/]+$/.test(url.pathname)) {
            const body = JSON.parse(init.body) as { values?: Row };
            if (body.values !== undefined) sent.push({ which, ref: url.pathname.split("/").pop()!, values: body.values });
          }
          return fetch(url, { ...init, headers });
        };
        return new AdminiumGuest({ baseUrl: server.base, publishableKey: doc.publishableKey, publicKeys: doc.publicKeys ?? {}, ...(doc.tables === undefined ? {} : { tables: doc.tables }) }, { fetch: fetcher, storage: null });
      };
      const tableId = async (which: Which, ref: string) => {
        const schema = ok(await staff.get<{ model: { tables: { id: string; name: string }[] } }>(`/api/v1/connections/${db[which]}/schema`));
        return schema.model.tables.find((t) => t.name === `hotel_${ref}`)!.id;
      };
      const data = async (which: Which, ref: string) => `/api/v1/data/${db[which]}/${encodeURIComponent(await tableId(which, ref))}`;

      beforeAll(async () => {
        server = await boot(engine as Engine, PORT_BASE + index * PORTS_PER_ENGINE, DEMO_START, { database: `hotel_multi_${engine}${SUFFIX}` });
        staff = new Caller(server.base, { origin: server.base });
        await staff.signIn(ADMIN.email, ADMIN.password);
        // Two databases of this engine: the server's own and one more (SQLite: two files).
        const connect = async (name: string, dsn: string) => ok(await staff.post<{ id: string }>("/api/v1/connections", { name, engine, dsn }), 201).id;
        if (engine === "sqlite") {
          for (const which of ["next", "last"] as const) {
            const file = join(tmpdir(), `hotel_multi_${which}_${engine}${SUFFIX}-${String(PORT_BASE)}.db`);
            rmSync(file, { force: true });
            writeFileSync(file, "");
            db[which] = await connect(named[which], `sqlite:${file}`);
          }
        } else {
          db.next = ok(await staff.get<{ connections: { id: string; name: string }[] }>("/api/v1/connections")).connections.find((c) => c.name === "northwind")!.id;
          db.last = await connect(named.last, await makeDatabase(engine as Engine, `hotel_multi_last_${engine}${SUFFIX}`));
        }
        // Both houses on the last release, each with Wren House's sample.
        const released = commitBundle(RELEASE_COMMIT);
        expect(released.version).toBe(RELEASED);
        ok(await staff.post(`/api/v1/apps/upload?expectedSha512=${encodeURIComponent(released.integrity)}`, released.buffer));
        for (const which of ["next", "last"] as const) {
          ok(await staff.patch(`/api/v1/connections/${db[which]}`, { timezone: DEMO_ZONE, currency: DEMO_CURRENCY }));
          const body = { key: "hotel", version: RELEASED, connectionId: db[which] };
          const plan = ok(await staff.post<{ plan: { checksum: string; installable: boolean } }>("/api/v1/apps/plan", body)).plan;
          if (!plan.installable) throw new Error(`not installable: ${JSON.stringify(plan).slice(0, 2000)}`);
          ok(await staff.post("/api/v1/apps/install", { ...body, planChecksum: plan.checksum, addOns: [] }));
          const { jobId } = ok(await staff.post<{ jobId: string }>(`/api/v1/apps/hotel/sample-data?connectionId=${encodeURIComponent(db[which])}`));
          await until(async () => {
            const job = ok(await staff.get<{ data: { status: string; lastError: string | null } }>(`/api/v1/jobs/${encodeURIComponent(jobId)}`)).data;
            if (job.status === "failed" || job.status === "cancelled") throw new Error(`the sample: ${String(job.lastError)}`);
            return job.status === "succeeded" ? true : undefined;
          }, `the sample to be added to ${which}`, 300_000);
        }
        ok(await staff.put("/api/v1/public-api", { enabled: true }));
        ok(await staff.put("/api/v1/settings/email", { publicOrigin: server.base }));
        const apps = ok(await staff.get<{ apps: { key: string; slug?: string; connectionName?: string | null }[] }>("/api/v1/apps")).apps.filter((a) => a.key === "hotel");
        for (const which of ["next", "last"] as const) {
          const slug = apps.find((a) => a.connectionName === named[which])?.slug ?? "";
          mount[which] = slug === "" ? "/apps/hotel/customer/" : `/apps/hotel/${slug}/customer/`;
        }
        expect(mount.next).not.toBe(mount.last);
        // One house takes this build; the other stays on the release.
        const next = appBundle({ manifest: thisBuild().text, built: true });
        expect(next.version).toBe(NEXT);
        ok(await staff.post(`/api/v1/apps/upload?expectedSha512=${encodeURIComponent(next.integrity)}`, next.buffer));
        const plan = ok(await staff.post<{ plan: { checksum: string; installable: boolean } }>("/api/v1/apps/plan", { key: "hotel", version: NEXT, connectionId: db.next })).plan;
        expect(plan.installable, JSON.stringify(plan).slice(0, 2000)).toBe(true);
        const updated = ok(
          await staff.post<{ from: string; to: string }>(`/api/v1/apps/hotel/update?connectionId=${encodeURIComponent(db.next)}`, { planChecksum: plan.checksum, publicAccess: true, publicWider: true, roleGrants: true, roleTables: true }),
        );
        expect([updated.from, updated.to]).toEqual([RELEASED, NEXT]);
      }, 900_000);

      afterAll(async () => {
        await server?.stop();
      });

      it("keeps each house on its own version, and hands both this build's guest site: why the site asks each config", async () => {
        const apps = ok(await staff.get<{ apps: { key: string; version: string; connectionName?: string | null }[] }>("/api/v1/apps")).apps.filter((a) => a.key === "hotel");
        expect(apps.map((a) => [a.connectionName, a.version]).sort()).toEqual(
          [
            [named.next, NEXT],
            [named.last, RELEASED],
          ].sort(),
        );
        // The server keeps one build of an app's pages, the newest it has: the house a release behind is handed this
        // build's site and its skin contract too (the release here was packed with a stand-in page). So the site may
        // send only what each install's own config says its doors take.
        const page = async (which: Which, path: string) => (await fetch(`${server.base}${mount[which]}${path}`)).text();
        for (const which of ["next", "last"] as const) {
          expect(await page(which, ""), which).not.toContain('data-app="hotel-customer"');
          expect((JSON.parse(await page(which, "skin-contract.json")) as Row)["contract"], which).toBe("1.5");
        }
      });

      it("offers each house's site only what its own install can take, and reads the one behind as its own look", async () => {
        const columnsOf = async (which: Which) => {
          const doc = await served(which);
          const config = ok(await new Caller(server.base, { origin: server.base, authorization: `Bearer ${doc.publishableKey}` }).get<{ data?: { refs?: Record<string, unknown> } }>("/api/v1/public/config"));
          // The columns each settings ref exposes, as words (`"shape"` is also a key of the ref's own response options).
          return JSON.stringify(Object.entries(config.data?.refs ?? {}).filter(([ref]) => ref.startsWith("hotel_settings")).map(([, r]) => (r as { expose?: string[] }).expose ?? []));
        };
        const [next, last] = [await columnsOf("next"), await columnsOf("last")];
        for (const column of BRAND_COLUMNS) {
          expect(next, column).toContain(`"${column}"`);
          expect(last, column).not.toContain(`"${column}"`);
        }
        // The updated house's owner sets a line and an accent: its site reads them.
        const settings = await data("next", "settings");
        const row = ok(await staff.get<{ data: Row[] }>(`${settings}?limit=1`)).data[0]!;
        ok(await staff.patch(`${settings}/${String(row.id)}`, { values: { tagline: "Rooms above the harbour", accent: "#7a2e1f" } }));
        const fresh = await (await doorOn("next")).house();
        expect([houseOf(fresh.settings, fresh.logoUrl).tagline, houseOf(fresh.settings, fresh.logoUrl).accent, houseOf(fresh.settings, fresh.logoUrl).logo]).toEqual(["Rooms above the harbour", "#7a2e1f", null]);
        // This build's site reads the house a release behind as its own look, with nothing missing.
        const behind = await (await doorOn("last")).house();
        expect(behind.settings["name"]).toBe("Wren House");
        for (const column of BRAND_COLUMNS) expect(column in behind.settings, column).toBe(false);
        const look = houseOf(behind.settings, behind.logoUrl);
        expect([look.logo, look.tagline, look.accent, look.accentDark, look.skin]).toEqual([null, null, null, null, null]);
        expect(behind.types.length).toBe(4);
        expect(fresh.types.length).toBe(4);
      });

      it("reserves a stay through this build's site on both, sending only what each door takes", async () => {
        // The updated house's owner publishes its legal texts in Studio: only its config names a version column.
        for (const [kind, body] of Object.entries({ legal_notice: "Wren House, Four Quay Steps", privacy: "We keep your name.", terms: "Rooms are yours from 15:00." })) {
          ok(await staff.put(`/api/v1/legal/apps/hotel/drafts/${kind}?connectionId=${encodeURIComponent(db.next)}`, { body }));
        }
        expect(ok(await staff.post<{ data: { number: number } }>(`/api/v1/legal/apps/hotel/publish?connectionId=${encodeURIComponent(db.next)}`, {})).data.number).toBe(1);
        const legalOf = async (which: Which) => {
          const doc = await served(which);
          return ok(await new Caller(server.base, { origin: server.base, authorization: `Bearer ${doc.publishableKey}` }).get<{ data: { legal?: { version: number | null; legalVersion?: Record<string, string> } } }>("/api/v1/public/config")).data.legal;
        };
        expect((await legalOf("next"))?.version).toBe(1);
        expect(Object.values((await legalOf("next"))?.legalVersion ?? {})).toContain("legal_version");
        expect(await legalOf("last")).toBeUndefined();
        for (const which of ["next", "last"] as const) {
          const door = await doorOn(which);
          const shown = (await door.legal()).version;
          expect(shown, which).toBe(which === "next" ? 1 : null);
          const garden = (await door.house()).types.find((t) => t["name"] === "Garden double")!;
          // A page that showed version 1 (one build serves both): the install on 0.3.5 is still sent none.
          const made = await door.reserve(
            { values: { room_type_id: garden.id, arrive: "2026-09-14", depart: "2026-09-16", guests: 2, first_name: "Two", last_name: which === "next" ? "Next" : "Last", email: `two.${which}.${engine}@wrenhouse.test` }, children: { stay_extras: [] }, legalVersion: shown ?? 1 },
            `two${which}${engine}`.padEnd(43, "k"),
          );
          const row = ok(await staff.get<{ data: Row }>(`${await data(which, "stays")}/${String(made.data.id)}`)).data;
          expect([row["last_name"], row["arrive"]], which).toEqual([which === "next" ? "Next" : "Last", "2026-09-14"]);
          if (which === "next") {
            expect(String(row["legal_version"])).toMatch(/^lgv_[0-9a-z]{26}$/i);
            expect(row["terms_accepted_at"]).toBeTruthy();
          } else expect("legal_version" in row).toBe(false);
        }
        // Every create the updated house was sent (a door the house's setting keeps shut is tried, then the next) said 1.
        const toNext = sent.filter((s) => s.which === "next").map((s) => s.values["legal_version"]);
        expect(toNext.length).toBeGreaterThan(0);
        expect(new Set(toNext)).toEqual(new Set(["1"]));
        expect(sent.filter((s) => s.which === "last").some((s) => "legal_version" in s.values)).toBe(false);
        // What the site sent each install is what that install's own door lets a browser write.
        for (const which of ["next", "last"] as const) {
          const doc = await served(which);
          const refs = ok(await new Caller(server.base, { origin: server.base, authorization: `Bearer ${doc.publishableKey}` }).get<{ data: { refs: Record<string, { writable: string[] }> } }>("/api/v1/public/config")).data.refs;
          const mine = sent.filter((s) => s.which === which);
          expect(mine.length, which).toBeGreaterThan(0);
          for (const create of mine) for (const column of Object.keys(create.values)) expect(refs[create.ref]?.writable ?? [], `${which} ${create.ref} ${column}`).toContain(column);
        }
        // Each house's stay is in its own database only.
        const names = async (which: Which) => ok(await staff.get<{ data: Row[] }>(`${await data(which, "stays")}?limit=200`)).data.map((s) => s["last_name"]);
        expect(await names("next")).not.toContain("Last");
        expect(await names("last")).not.toContain("Next");
      }, 180_000);

      it("hands a house's own skin only to the install whose build speaks its contract", async () => {
        const rename = (key: string, name: string) => (files: Record<string, Buffer>) => {
          for (const [path, field] of [["manifest.json", "key"], ["skin.json", "name"]] as const) {
            const doc = JSON.parse((files[path] as Buffer).toString("utf8")) as Row;
            doc[field] = field === "key" ? key : name;
            if (path === "manifest.json") doc["name"] = name;
            files[path] = Buffer.from(JSON.stringify(doc));
          }
        };
        for (const [which, key] of [
          ["next", "local-next-skin"],
          ["last", "local-last-skin"],
        ] as const) {
          const skin = skinBundle("skins/fernlight", rename(key, which));
          ok(await staff.post(`/api/v1/add-ons/upload?expectedSha512=${encodeURIComponent(skin.integrity)}`, skin.buffer));
          const attached = await staff.post("/api/v1/add-ons", { key, version: "1.0.0", attachTo: ["hotel"], connectionId: db[which] });
          if (which === "next") ok(attached);
          // The release speaks no contract: refused at attach, or attached and never handed out.
          if (which === "last" && attached.status === 422) {
            expect(JSON.stringify(attached.body)).toContain("SKIN_CONTRACT");
            continue;
          }
          const state = ok(await staff.get<{ shops: { wears: boolean }[] }>(`/api/v1/add-ons/${key}/skin`));
          expect(state.shops[0]?.wears, which).toBe(which === "next");
        }
        expect((await served("next")).skin?.key).toBe("local-next-skin");
        expect((await served("last")).skin).toBeUndefined();
      }, 120_000);

      it("draws both in a real browser with no error: the one behind in its own look, the updated one in its skin", async () => {
        const { chromium } = await import("@playwright/test");
        const browser = await chromium.launch();
        try {
          const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, locale: "en-US" });
          const errors: string[] = [];
          page.on("pageerror", (e) => errors.push(String(e)));
          await page.goto(`${server.base}${mount.last}`);
          await page.waitForSelector("header.wh-header .wh-brand-name", { timeout: 30_000 });
          expect(await page.locator("header.wh-header .wh-brand-name").textContent()).toBe("Wren House");
          expect(await page.locator(".wh-brand-tagline").count()).toBe(0);
          expect(await page.getAttribute("html", "data-kit-skin")).toBeNull();
          await page.goto(`${server.base}${mount.next}`);
          await page.waitForSelector('[data-kit-slot="header"]', { timeout: 30_000 });
          expect(await page.getAttribute("html", "data-kit-skin")).toBe("local-next-skin");
          // The header slot draws its nav at once and the house's name and tagline when its settings arrive (a few ms
          // to a few hundred on a slow runner): wait for them rather than read the slot the moment it exists.
          await page.locator('[data-kit-slot="header"]', { hasText: "Rooms above the harbour" }).waitFor({ timeout: 30_000 });
          expect(await page.locator('[data-kit-slot="header"]').textContent()).toContain("Rooms above the harbour");
          expect(errors).toEqual([]);
        } finally {
          await browser.close();
        }
      }, 120_000);

      it("hands the updated house's site the owner's theme over its skin, held and checked; the one behind none", async () => {
        const settings = await data("next", "settings");
        const row = ok(await staff.get<{ data: Row[] }>(`${settings}?limit=1`)).data[0]!;
        // The owner's theme over a built-in skin (the desk's Skin pane writes these columns): it reaches the updated
        // house's site through its door held and checked: a grey page moved until it reads, a `javascript:` link never
        // shown, the sections in the owner's order, the announcement with its link.
        ok(
          await staff.patch(`${settings}/${String(row.id)}`, {
            values: { skin: "postcard", page_bg: "#777777", home_sections: "rooms,hero,-morning", announcement_text: "Garden rooms open again", announcement_link: "rooms", announcement_link_label: "See the rooms", footer_links: "Instagram https://instagram.com/wren\nFacebook javascript:alert(1)" },
          }),
        );
        const themed = houseOf((await (await doorOn("next")).house()).settings);
        expect(themed.skin).toBe("postcard");
        expect(shownSections(themed.look["home_sections"])).toEqual(["rooms", "hero", "story", "visit"]);
        expect(announcementOf(themed.look)).toEqual({ text: "Garden rooms open again", link: { label: "See the rooms", to: "rooms" } });
        expect(footerLinksOf(themed.look["footer_links"])).toEqual([{ network: "Instagram", to: "https://instagram.com/wren" }]);
        const sheet = brandCss(ownerThemeOf(themed.look), LOOKS.postcard)!;
        expect(sheet).toMatch(/--bg: #[0-9a-f]{6};/);
        expect(sheet).not.toContain("#777777");
        const behind = houseOf((await (await doorOn("last")).house()).settings);
        expect([behind.skin, Object.keys(behind.look)]).toEqual([null, []]);
      });

      it("serves neither house any Landing pages nor a gate: no pages add-on, one surface open to all", async () => {
        for (const which of ["next", "last"] as const) {
          const doc = (await served(which)) as { pages?: unknown; surface?: unknown };
          expect(doc.pages, which).toBeUndefined();
          // An install on this Adminium is served its one surface, open to all; the site draws no gate.
          expect(surfaceOf(doc.surface) ?? { open: true, audience: "open" }, which).toMatchObject({ open: true, audience: "open" });
          for (const ask of ["", "?v=2"]) expect((await fetch(`${server.base}${mount[which]}_pages/our-story${ask}`)).status, `${which}${ask}`).toBe(404);
        }
      });

      it("gives the desk's Skin pane only the columns each install's row has, the one behind told to update", async () => {
        const rowOf = async (which: Which) => {
          const settings = await data(which, "settings");
          return { settings, row: ok(await staff.get<{ data: Row[] }>(`${settings}?limit=1`)).data[0]! };
        };
        const next = await rowOf("next");
        const last = await rowOf("last");
        // What the pane edits is what the row has: every look column on the updated house, none on the one behind
        // (the pane says "Update Hotel Reservations…" there and writes nothing).
        const columns = takes(next.row);
        expect([...columns].sort()).toEqual(["skin", ...THEME_COLUMNS].sort());
        expect(takes(last.row).size).toBe(0);
        // The pane's own save: only what changed, through the settings row, and the site reads it.
        const base = draftOf(next.row);
        const values = saveOf({ ...withSkin(base, "editorial"), annText: "Breakfast on the quay" }, base, columns);
        expect(values).toEqual({ skin: "editorial", announcement_text: "Breakfast on the quay" });
        ok(await staff.patch(`${next.settings}/${String(next.row.id)}`, { values }));
        const saved = houseOf((await (await doorOn("next")).house()).settings);
        expect([saved.skin, announcementOf(saved.look)?.text]).toEqual(["editorial", "Breakfast on the quay"]);
        // The one behind has no such column: a write of one is refused, and its site reads as its own.
        const refused = await staff.patch(`${last.settings}/${String(last.row.id)}`, { values: { skin: "editorial" } });
        expect(refused.status).toBeGreaterThanOrEqual(400);
        expect(houseOf((await (await doorOn("last")).house()).settings).skin).toBeNull();
      });
    });
  });
});
