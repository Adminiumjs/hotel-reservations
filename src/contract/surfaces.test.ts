/**
 * SEVERAL CUSTOMER SURFACES, ON A BUILT ADMINIUM (0.3.83+).
 *
 * Hotel installed with its sample and its built guest site, with the manifest
 * that ships, whose settings read is `everySurface`. The owner adds two
 * surfaces beside the house's own, each on a domain of its own: "Members",
 * open to the guests the house invited, and "Shut", switched off. Driven
 * through the site's own door (`AdminiumGuest`, its fetch listening for the
 * surface) and its own config read, as a browser on each domain asks:
 *
 * - the config names each surface (`surfaceOf`), and serves the switched-off
 *   one, so the site can say closed beside its legal pages;
 * - a stranger on Members is refused the rooms with
 *   `401 SURFACE_SIGN_IN_REQUIRED`, heard as the sign-in gate, and still reads
 *   the settings (the house's name and address); the house's own address is
 *   open to all, as it always was;
 * - on Shut the rooms are refused `403 SURFACE_CLOSED`, heard as closed; the
 *   settings still read;
 * - in a real browser on each domain: Shut draws "This site is closed" in place
 *   of the home page, and a legal page opens behind it; Members asks a
 *   stranger to sign in, saying why;
 * - last, the house's key taken back: its config answers `503 SURFACE_CLOSED`,
 *   which the site reads as closed with nothing else to read.
 *
 * It runs where a built Adminium and a built add-ons checkout are, after
 * `npm run build:surface`, and says why it skipped otherwise.
 */
import { existsSync, readFileSync } from "node:fs";
import { request } from "node:http";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { surfaceOf, type Gate } from "../app/gate.ts";
import { AdminiumGuest } from "../data/adminiumGuest.ts";
import { resolveSurfaceConfig } from "../publicConfig.ts";
import { Caller, ENGINES, missing, newer, ok, PORTS_PER_ENGINE, serverVersion, type Engine } from "../testing/contract-harness.ts";
import { standUp, type Stand } from "../testing/contract-stand.ts";

const REPO = fileURLToPath(new URL("../..", import.meta.url));
const built = existsSync(join(REPO, "dist-surface", "hotel", "customer", "index.html"));
const why = missing() ?? (built ? null : "no built guest surface (npm run build:surface)");
if (why !== null && process.env["ADMINIUM_REQUIRE_CONTRACT"] === "1") throw new Error(`the surfaces contract must run here, and cannot: ${why}`);
vi.setConfig({ testTimeout: 240_000 });
// +200, not +190: from the usual base that would put SQLite on 5060, a port fetch refuses to dial (SIP, the spec's "bad ports").
const PORT_BASE = Number(process.env["CONTRACT_PORT_BASE"] ?? 8470) + 200;

/** The surfaces' own domains: made up, never resolved (the request names each as its `Host`). */
const MEMBERS = "members.wren-house-guests.dev";
const SHUT = "closed.wren-house-guests.dev";
const MOUNT = "/apps/hotel/customer/";
const CONFIG = `${MOUNT}surface-config.json`;

/**
 * A browser on one of the house's domains: Node's fetch always says the address it dials as the `Host`, so this one
 * dials the server and says the domain, as a request that came through the domain's DNS does.
 */
function on(base: string, host: string): typeof fetch {
  const origin = `https://${host}`;
  return ((input: RequestInfo | URL, init?: RequestInit) =>
    new Promise<Response>((resolve, reject) => {
      const url = new URL(String(input), base);
      const headers = Object.fromEntries(new Headers(init?.headers).entries());
      const req = request({ hostname: url.hostname, port: url.port, path: `${url.pathname}${url.search}`, method: init?.method ?? "GET", headers: { ...headers, host, origin } }, (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (chunk: Buffer) => chunks.push(chunk));
        res.on("end", () => {
          const status = res.statusCode ?? 500;
          const body = status === 204 || status === 304 ? null : Buffer.concat(chunks);
          const out = new Headers();
          for (const [name, value] of Object.entries(res.headers)) if (typeof value === "string") out.set(name, value);
          resolve(new Response(body, { status, headers: out }));
        });
      });
      req.on("error", reject);
      if (init?.body !== undefined && init.body !== null) req.write(typeof init.body === "string" ? init.body : Buffer.from(init.body as ArrayBuffer));
      req.end();
    })) as typeof fetch;
}

describe.skipIf(why !== null)(`several customer surfaces, on a built Adminium${why === null ? "" : ` — skipped: ${why}`}`, () => {
  ENGINES.forEach(([engine, available], index) => {
    describe.skipIf(!available)(`on ${engine}`, () => {
      let stand: Stand;

      /** The site as a browser on `host` opens it: its config read there, its door speaking there, what it heard. */
      async function siteOn(host: string): Promise<{ guest: AdminiumGuest; doc: Record<string, unknown>; heard: Gate[] }> {
        const fetchImpl = on(stand.server.base, host);
        const doc = (await (await fetchImpl(`${stand.server.base}${CONFIG}`)).json()) as Record<string, unknown>;
        const heard: Gate[] = [];
        const guest = new AdminiumGuest(
          { baseUrl: stand.server.base, publishableKey: String(doc["publishableKey"]), publicKeys: (doc["publicKeys"] ?? {}) as Record<string, string>, tables: doc["tables"] as Record<string, string> },
          { fetch: fetchImpl, storage: null, ears: { refused: (gate) => heard.push(gate), elsewhere: () => undefined } },
        );
        return { guest, doc, heard };
      }

      beforeAll(async () => {
        stand = await standUp(engine as Engine, PORT_BASE + index * PORTS_PER_ENGINE, `hotel_surfaces_${engine}${process.env["CONTRACT_DB_SUFFIX"] ?? ""}`, { built: true });
        // The owner's surfaces beside the house's own, each on a domain of its own.
        ok(await stand.staff.put("/api/v1/surfaces/hotel/customer-surfaces", { surfaces: [{ id: "main" }, { id: "members", name: "Members", audience: "group" }, { id: "shut", name: "Shut", open: false }] }));
        ok(await stand.staff.put("/api/v1/surfaces/domains", { domains: { [MEMBERS]: { appKey: "hotel", side: "customer", surface: "members" }, [SHUT]: { appKey: "hotel", side: "customer", surface: "shut" } } }));
      }, 900_000);

      afterAll(async () => {
        await stand?.server.stop();
      });

      // Adminium 0.3.89 reads a staff row's `requires`: the Skin screen writes the settings, so only who may write them is
      // offered its row in Adminium's sidebar. The desk's own roles open the app's screens alone (`screensOnly`), so the
      // dashboard readers compared are the manager and a dashboard role made as a copy of the front desk's rights.
      it.skipIf(newer("0.3.89", serverVersion()))("offers the Skin and Reviews rows in Adminium's sidebar to who may write the settings, every other desk row to both", async () => {
        const roles = ok(await stand.staff.get<{ roles?: { id: string; slug: string }[] }>("/api/v1/roles")).roles ?? [];
        const roleId = (slug: string) => roles.find((r) => r.slug === slug)!.id;
        const reception = ok(await stand.staff.post<{ id: string }>("/api/v1/roles", { name: `Reception ${engine}`, cloneFromRoleId: roleId("hotel-front-desk") }), 201);
        const rowsOf = async (id: string, who: string): Promise<string[]> => {
          const email = `${who}.${engine}@sidebar.test`;
          const password = `contract-${who}-sidebar`;
          const invited = ok(await stand.staff.post<{ invite: { token: string } }>("/api/v1/users", { email, name: who, roleIds: [id] }), 201);
          ok(await new Caller(stand.server.base, { origin: stand.server.base }).post("/api/v1/auth/password/reset", { token: invited.invite.token, newPassword: password }));
          const caller = new Caller(stand.server.base, { origin: stand.server.base });
          await caller.signIn(email, password);
          const boot = ok(await caller.get<{ data: { appSections?: { appKey: string; staff?: { items?: { id: string }[] } | null }[] } }>("/api/v1/bootstrap")).data;
          return (boot.appSections ?? []).find((section) => section.appKey === "hotel")?.staff?.items?.map((item) => item.id) ?? [];
        };
        const manager = await rowsOf(roleId("hotel-manager"), "manager");
        const desk = await rowsOf(reception.id, "reception");
        // The Skin row and the guests' reviews are the manager's, as the house's settings are.
        const managers = ["skin", "deskreviews"];
        expect(manager).toEqual(expect.arrayContaining(managers));
        for (const id of managers) expect(desk).not.toContain(id);
        expect(desk.length).toBeGreaterThan(0);
        expect(manager.filter((id) => !managers.includes(id))).toEqual(desk);
      }, 300_000);

      it("installs the manifest that keeps the settings read open on every surface, and nothing else", () => {
        const manifest = JSON.parse(readFileSync(join(REPO, "manifest.json"), "utf8")) as { publicAccess: { table: string; methods: string[]; everySurface?: true }[] };
        expect(manifest.publicAccess.filter((e) => e.everySurface === true).map((e) => `${e.methods.join()} ${e.table}`)).toEqual(["GET settings"]);
      });

      it("names each surface in its config, and serves the switched-off one", async () => {
        expect(surfaceOf((await siteOn(MEMBERS)).doc["surface"])).toEqual({ id: "members", name: "Members", audience: "group", open: true, primary: MEMBERS });
        // Adminium serves a switched-off surface only to an app that keeps something open on every surface.
        expect(surfaceOf((await siteOn(SHUT)).doc["surface"])).toMatchObject({ id: "shut", open: false });
        const own = ok(await new Caller(stand.server.base).get<Record<string, unknown>>(CONFIG));
        expect(surfaceOf(own["surface"])).toMatchObject({ id: "main", audience: "open", open: true });
      });

      it("refuses a stranger on Members the rooms, heard as the sign-in gate, and still reads the house's settings", async () => {
        const { guest, heard } = await siteOn(MEMBERS);
        const house = await guest.house();
        expect(house.settings["name"]).toBe("Wren House");
        expect(house.types).toEqual([]);
        expect(heard).toContain("sign-in");
        // The house's own address is open to all, as it always was.
        const own = await siteOn("127.0.0.1");
        expect((await own.guest.house()).types.length).toBeGreaterThan(0);
        expect(own.heard).toEqual([]);
      });

      it("keeps the settings on the switched-off surface, and nothing else", async () => {
        const { guest, heard } = await siteOn(SHUT);
        const house = await guest.house();
        expect(house.settings["name"]).toBe("Wren House");
        expect([house.types, house.rooms, house.extras]).toEqual([[], [], []]);
        expect(heard).toContain("closed");
        expect(heard).not.toContain("sign-in");
      });

      it("draws the gate in a real browser on each domain, a legal page open behind it", async () => {
        const { chromium } = await import("@playwright/test");
        const browser = await chromium.launch();
        try {
          const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, locale: "en-US" });
          // The site as a browser on `host` asks for it: every request goes to this server naming the domain as its
          // `Host` (a browser always names the port it dials, so the request goes through Node, as `on` sends it).
          let host = SHUT;
          await page.route("**/*", async (route) => {
            const asked = route.request();
            const res = await on(stand.server.base, host)(asked.url(), { method: asked.method(), headers: await asked.allHeaders(), ...(asked.postData() === null ? {} : { body: asked.postData()! }) });
            await route.fulfill({ status: res.status, headers: Object.fromEntries(res.headers.entries()), body: Buffer.from(await res.arrayBuffer()) });
          });
          const errors: string[] = [];
          page.on("pageerror", (e) => errors.push(String(e)));
          const drawn = (selector: string) =>
            page.waitForSelector(selector, { timeout: 30_000 }).catch(async (error: unknown) => {
              throw new Error(`${String(error)}\nthe page at ${page.url()} drew: ${(await page.locator("body").innerText()).slice(0, 1500)}\nerrors: ${errors.join("; ")}`);
            });
          await page.goto(`${stand.server.base}/`);
          await drawn('main#wh-main h1:has-text("This site is closed")');
          expect(await page.locator(".wh-nav-link").count()).toBe(0);
          // A legal page opens behind the closed gate, as on any surface.
          await page.goto(`${stand.server.base}/legal/terms`);
          await drawn('main#wh-main [data-legal="page"] h1');
          expect(await page.locator('main#wh-main h1:has-text("This site is closed")').count()).toBe(0);
          host = MEMBERS;
          await page.goto(`${stand.server.base}/rooms`);
          await drawn('main#wh-main [data-screen-label="Sign in"]');
          expect(await page.locator(".wh-gate-why").textContent()).toContain("Wren House keeps this site for its guests.");
          expect(errors).toEqual([]);
        } finally {
          await browser.close();
        }
      });

      // Last: it closes every surface of the install.
      it("answers the config 503 SURFACE_CLOSED once the house's key is taken back, read as closed", async () => {
        const doc = ok(await new Caller(stand.server.base).get<{ publishableKey: string }>(CONFIG));
        const keys = ok(await stand.staff.get<{ keys: { id: string; prefix: string; revokedAt: string | null }[] }>("/api/v1/public-keys")).keys;
        const key = keys.find((k) => k.revokedAt === null && k.prefix !== "" && doc.publishableKey.startsWith(k.prefix));
        expect(key, JSON.stringify(keys.map((k) => k.prefix))).toBeDefined();
        ok(await stand.staff.send("DELETE", `/api/v1/public-keys/${key!.id}`));
        for (const host of ["127.0.0.1", MEMBERS]) {
          const res = await on(stand.server.base, host)(`${stand.server.base}${CONFIG}`);
          const body = (await res.json()) as { error?: { code?: string } };
          expect([host, res.status, body.error?.code]).toEqual([host, 503, "SURFACE_CLOSED"]);
        }
        // The site's own config read says closed, with nothing else to read.
        const read = await resolveSurfaceConfig({ baked: {}, hostedCustomer: true, base: MOUNT, origin: stand.server.base, fetchImpl: ((url: string, init?: RequestInit) => fetch(new URL(url, stand.server.base), init)) as typeof fetch });
        expect(read).toBe("closed");
      });
    });
  });
});
