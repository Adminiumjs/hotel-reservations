/**
 * THE HOUSE'S LEGAL TEXTS, KEPT BY ADMINIUM, ON A BUILT ADMINIUM (SQLite, Postgres, MySQL).
 *
 * A house on this build, with Wren House's sample, in Germany:
 *   - its config names the column each reserving door takes the version in; while nothing is published the guest
 *     reads no texts, a reservation is taken with no version, and Studio says the three texts are missing (its
 *     business is named from the house's own settings);
 *   - published in Studio, version 1 is what the guest reads (the texts, the business) and a reservation through this
 *     build's door keeps it, accepted now; its confirmation prints that version's terms, its number, when it was
 *     accepted, and that a stay on set dates carries no right of withdrawal;
 *   - published again: the version before is taken for two hours (a tab left open), then refused with the newest
 *     (`LEGAL_VERSION_MOVED`, read through public-client), as a number never published is; a reservation sent with none
 *     takes the newest, marked assumed; one the desk makes takes the newest, never accepted;
 *   - a confirmation prints the texts of its stay's version, never one published since.
 *
 * The update from 0.3.5 (packed from its release commit), on the same Adminium:
 *   - THIS checkout's guest site reserves on the 0.3.5 install and sends no version: its config has no legal part;
 *   - updated, the install says which texts it shows, takes a version on every reserving door, and has none yet:
 *     0.3.5 kept no legal text of its own, so nothing is imported, and Studio says what is missing; every stay made
 *     before keeps no version; the next reservation is taken as before, and once texts are published, keeps them.
 */

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { AdminiumGuest } from "../data/adminiumGuest.ts";
import { DEMO_START } from "../demo/world.ts";
import { NO_WITHDRAWAL } from "../legal/texts.ts";
import { appBundle, boot, Caller, commitBundle, ENGINES, missing, ok, PORTS_PER_ENGINE, until, type Engine, type Server } from "../testing/contract-harness.ts";
import { ADMIN } from "../testing/contract-stand.ts";

type Row = Record<string, unknown> & { id: number };

const why = missing();
if (why !== null && process.env["ADMINIUM_REQUIRE_CONTRACT"] === "1") throw new Error(`the legal texts contract must run here, and cannot: ${why}`);
// Past every other file's ports (and never 5000, which a Mac's AirPlay receiver holds).
const PORT_BASE = Number(process.env["CONTRACT_PORT_BASE"] ?? 8470) + 150;
const SUFFIX = process.env["CONTRACT_DB_SUFFIX"] ?? "";
const HOURS = 3_600_000;

/** The last release, packed from the commit its tag names. */
const RELEASED = "0.3.5";
const RELEASE_COMMIT = "51b4c8a";
/** The last release (0.3.6, its ledger commit): a house a release behind this build. */
const LAST = "0.3.6";
const LAST_COMMIT = "a95bf0e";
/** This build, at the version its manifest names (the release that ships it). */
const thisBuild = (): ReturnType<typeof appBundle> => appBundle();

const TERMS_1 = "## Your stay\nA reservation is made when we confirm it by e-mail. Version one of the house terms.";
const TERMS_2 = "## Your stay\nVersion two of the house terms.";
const TERMS_3 = "## Your stay\nVersion three, published after the stay was shown version two.";
const NOTICE = "Wren House\nFour Quay Steps, Bellhaven";
const PRIVACY = "We keep your name and e-mail to hold your room.";

/** One house on one engine: its install, its rows, Studio's legal texts, this build's guest door and the mail sink. */
function house(engine: Engine, port: number, database: string) {
  const h = { server: undefined as unknown as Server, staff: undefined as unknown as Caller, connectionId: "", tableIds: {} as Record<string, string>, prefix: "" };
  const one = () => `?connectionId=${encodeURIComponent(h.connectionId)}`;
  const data = (ref: string) => `/api/v1/data/${h.connectionId}/${encodeURIComponent(h.tableIds[ref]!)}`;
  const rows = async (ref: string): Promise<Row[]> => {
    const out: Row[] = [];
    for (let offset = 0; ; offset += 200) {
      const page = ok(await h.staff.get<{ data: Row[] }>(`${data(ref)}?limit=200&offset=${String(offset)}`)).data;
      out.push(...page);
      if (page.length < 200) return out.sort((a, b) => Number(a.id) - Number(b.id));
    }
  };
  const row = async (ref: string, id: unknown) => ok(await h.staff.get<{ data: Row }>(`${data(ref)}/${String(id)}`)).data;
  const learnTables = async () => {
    const schema = ok(await h.staff.get<{ model: { tables: { id: string; name: string }[] } }>(`/api/v1/connections/${h.connectionId}/schema`));
    h.tableIds = Object.fromEntries(schema.model.tables.filter((t) => t.name.startsWith(h.prefix)).map((t) => [t.name.slice(h.prefix.length), t.id]));
  };
  const up = async () => {
    h.server = await boot(engine, port, DEMO_START, { database });
    h.staff = new Caller(h.server.base, { origin: h.server.base });
    await h.staff.signIn(ADMIN.email, ADMIN.password);
    h.connectionId = ok(await h.staff.get<{ connections: { id: string; name: string }[] }>("/api/v1/connections")).connections.find((c) => c.name === "northwind")!.id;
    ok(await h.staff.patch(`/api/v1/connections/${h.connectionId}`, { timezone: "Europe/Berlin", currency: "EUR" }));
  };
  /** An app installed with its own sample (Wren House), the public API on, mail going to the sink. */
  const install = async (bundle: { buffer: Buffer; integrity: string; key: string; version: string }) => {
    ok(await h.staff.post(`/api/v1/apps/upload?expectedSha512=${encodeURIComponent(bundle.integrity)}`, bundle.buffer));
    const body = { key: bundle.key, version: bundle.version, connectionId: h.connectionId };
    const plan = ok(await h.staff.post<{ plan: { installable: boolean; checksum: string } }>("/api/v1/apps/plan", body)).plan;
    expect(plan.installable).toBe(true);
    const installed = ok(await h.staff.post<{ schema: { created: string[] } }>("/api/v1/apps/install", { ...body, planChecksum: plan.checksum }));
    h.prefix = installed.schema.created.find((name) => name.endsWith("stay_extras"))!.slice(0, -"stay_extras".length);
    await learnTables();
    ok(await h.staff.put("/api/v1/settings/email", { publicOrigin: h.server.base }));
    ok(await h.staff.put("/api/v1/public-api", { enabled: true }));
    await h.server.setClock(DEMO_START, true);
    expect((await h.staff.post("/api/v1/apps/hotel/sample-data")).status).toBeLessThan(300);
    await until(async () => (ok(await h.staff.get<{ loaded: boolean }>("/api/v1/apps/hotel/sample-data")).loaded ? true : undefined), "the sample to be added", 300_000);
    await h.server.setClock(DEMO_START);
  };
  /** What a guest's page of THIS checkout is handed: the install's served config. */
  const served = async () => ok(await new Caller(h.server.base).get<{ publishableKey: string; publicKeys?: Record<string, string>; tables?: Record<string, string>; legal?: { version: number | null; legalVersion?: Record<string, string> } }>("/apps/hotel/customer/surface-config.json"));
  /** The install's public config, by the guest key: its refs and its legal part. */
  const publicConfig = async () => {
    const c = await served();
    return ok(await new Caller(h.server.base, { origin: h.server.base, authorization: `Bearer ${c.publishableKey}` }).get<{ data: { refs: Record<string, { writable?: string[] }>; legal?: { scope: string; version: number | null; legalVersion?: Record<string, string> } } }>("/api/v1/public/config")).data;
  };
  /** A guest's page of THIS checkout, as a fresh tab boots it; what each create sent is kept. */
  const sent: Row[] = [];
  const guest = async () => {
    const c = await served();
    const fetchIn: typeof fetch = (input, init) => {
      const headers = new Headers(init?.headers);
      headers.set("origin", h.server.base);
      const url = new URL(String(input), h.server.base);
      if (init?.method === "POST" && typeof init.body === "string" && /\/public\/records\/hotel_stays/.test(url.pathname)) sent.push((JSON.parse(init.body) as { values: Row }).values);
      return fetch(url, { ...init, headers });
    };
    return new AdminiumGuest({ baseUrl: h.server.base, publishableKey: c.publishableKey, publicKeys: c.publicKeys ?? {}, ...(c.tables === undefined ? {} : { tables: c.tables }) }, { fetch: fetchIn, storage: null });
  };
  /** A stay reserved through the guest's page, as the page showed `version` (none: a page that showed none); its row and its confirmation's text. */
  let nth = 0;
  const reserve = async (version: number | null, email: string, mail = false) => {
    const page = await guest();
    const garden = (await page.house()).types.find((t) => t["name"] === "Garden double")!;
    // Each stay on nights of its own (a Tuesday on), so no two ask for the same room.
    const arrive = new Date(Date.UTC(2026, 8, 1) + 7 * 86_400_000 * nth++).toISOString().slice(0, 10);
    const depart = new Date(Date.parse(`${arrive}T00:00:00Z`) + 2 * 86_400_000).toISOString().slice(0, 10);
    const body = { values: { room_type_id: garden.id, arrive, depart, guests: 2, first_name: "Elin", last_name: "Marsh", email, language: "en-US" }, children: { stay_extras: [] } };
    const quote = await page.quote(body);
    const sinkBefore = ((await (await fetch(`${h.server.sink}/messages`)).json()) as unknown[]).length;
    const made = await page.reserve({ ...body, expect: { total: Number(quote.data["total"]).toFixed(2) }, ...(version === null ? {} : { legalVersion: version }) }, email.replace(/[^a-z0-9]/gi, "").padEnd(43, "k")).catch((e: unknown) => {
      // A refusal with what Adminium said, so a failure shows it (the code and its params stay on the error).
      const refusal = e as Error & { code?: string; params?: unknown };
      refusal.message = `${refusal.message} ${String(refusal.code)} ${JSON.stringify(refusal.params)}`;
      throw refusal;
    });
    const stay = await row("stays", made.data.id);
    let text = "";
    if (mail) {
      const message = await until(async () => (await rows("messages")).find((m) => Number(m["stay_id"]) === Number(made.data.id) && String(m["kind"]).startsWith("stay-made") && m["status"] !== "queued"), `the confirmation's message for ${email}`, 150_000);
      expect([message["status"], message["skip_reason"] ?? null, message["error"] ?? null]).toEqual(["sent", null, null]);
      text = (
        await until(async () => {
          const all = (await (await fetch(`${h.server.sink}/messages`)).json()) as { to: string[]; text: string }[];
          return all.slice(sinkBefore).find((m) => m.to.includes(email));
        }, `the confirmation to ${email}`, 150_000)
      ).text;
    }
    return { stay, text };
  };
  /** The same press, refused: its code and the newest number the client hands on. */
  const refused = async (version: number, email: string) => {
    const error = await reserve(version, email).then(() => null, (e: unknown) => e as { code?: string; params?: { latest?: unknown } });
    return { code: error?.code ?? null, latest: error?.params?.latest ?? null };
  };
  /** The owner writes texts in Studio › Legal texts and publishes the install's next version. */
  const publish = async (texts: Record<string, string>): Promise<number> => {
    for (const [kind, body] of Object.entries(texts)) ok(await h.staff.put(`/api/v1/legal/apps/hotel/drafts/${kind}${one()}`, { body }));
    return ok(await h.staff.post<{ data: { number: number } }>(`/api/v1/legal/apps/hotel/publish${one()}`, {})).data.number;
  };
  /** What Studio says this install still needs. */
  const needs = async () => ok(await h.staff.get<{ data: { reads?: boolean; needs?: { missing?: string[]; identityMissing?: boolean; importFailed?: boolean } | null } }>(`/api/v1/legal/apps/hotel${one()}`)).data;
  const versions = async () => ok(await h.staff.get<{ data: { versions: { number: number; cause?: string }[] } }>(`/api/v1/legal/apps/hotel/versions${one()}`)).data.versions;
  return { h, data, rows, row, learnTables, up, install, served, publicConfig, guest, reserve, refused, publish, needs, versions, sent };
}

/** A version's own id, as Adminium keeps it on a row. */
const LGV = /^lgv_[0-9a-z]{26}$/i;
const yes = (value: unknown) => [true, 1, "1", "true"].includes(value as never);
const no = (value: unknown) => value === null || value === undefined || [false, 0, "0", "false"].includes(value as never);

describe.skipIf(why !== null)(`the house's legal texts, kept by Adminium${why === null ? "" : ` — skipped: ${why}`}`, () => {
  ENGINES.forEach(([engine, available], index) => {
    describe.skipIf(!available)(`a house on this build, on ${engine}`, () => {
      const H = house(engine as Engine, PORT_BASE + index * PORTS_PER_ENGINE, `hotel_legal_${engine}${SUFFIX}`);
      const kept: { v2?: string } = {};

      beforeAll(async () => {
        await H.up();
        await H.install(thisBuild());
        // In Germany: the EU parts show, so the confirmation says there is no right of withdrawal.
        const settings = (await H.rows("settings"))[0]!;
        ok(await H.h.staff.patch(`${H.data("settings")}/${String(settings.id)}`, { values: { home_country: "DE" } }));
      }, 600_000);
      afterAll(async () => {
        await H.h.server?.stop();
      });

      it("names the column each reserving door takes the version in, reads no texts while none is published, and takes a stay with none", async () => {
        const config = await H.publicConfig();
        const doors = Object.entries(config.refs).filter(([ref, e]) => ref.startsWith("hotel_stays") && (e.writable ?? []).includes("room_type_id")).map(([ref]) => ref);
        expect(doors.length).toBeGreaterThan(0);
        expect(config.legal).toMatchObject({ version: null });
        for (const ref of doors) expect(config.legal?.legalVersion?.[ref], ref).toBe("legal_version");
        expect((await H.served()).legal).toMatchObject({ version: null, legalVersion: { stays: "legal_version" } });
        const page = await H.guest();
        expect(await page.legal()).toMatchObject({ version: null, texts: {} });
        const { stay } = await H.reserve(null, `none.${engine}@legal.dev`);
        expect([stay["legal_version"] ?? null, stay["terms_accepted_at"] ?? null]).toEqual([null, null]);
        // Studio says what the house still needs: each text; the business is named from the house's own settings.
        const said = await H.needs();
        expect(said.reads).toBe(true);
        expect([...(said.needs?.missing ?? [])].sort()).toEqual(["legal_notice", "privacy", "terms"]);
        expect(said.needs?.identityMissing ?? false).toBe(false);
        expect(await H.versions()).toEqual([]);
      }, 300_000);

      it("reads version 1 once published, keeps it on a stay reserved under it, and prints its terms, number and acceptance in the confirmation", async () => {
        expect(await H.publish({ legal_notice: NOTICE, privacy: PRIVACY, terms: TERMS_1 })).toBe(1);
        const page = await H.guest();
        const read = await page.legal();
        expect(read).toMatchObject({ version: 1, texts: { legal_notice: NOTICE, privacy: PRIVACY, terms: TERMS_1 } });
        expect(read.business?.name).toBe("Wren House");
        expect((await H.publicConfig()).legal?.version).toBe(1);
        expect((await H.needs()).needs?.missing ?? []).toEqual([]);
        const { stay, text } = await H.reserve(1, `one.${engine}@legal.dev`, true);
        expect(String(stay["legal_version"])).toMatch(LGV);
        expect(stay["terms_accepted_at"]).toBeTruthy();
        expect(no(stay["legal_assumed"])).toBe(true);
        expect(H.sent[H.sent.length - 1]!["legal_version"]).toBe("1");
        expect(text).toContain("Version one of the house terms.");
        expect(text).toContain("The legal texts that apply are version 1.");
        expect(text).toContain("You accepted them on");
        expect(text).toContain(NO_WITHDRAWAL["en-US"]);
        // The house as Adminium keeps it for this install, in every e-mail's foot.
        expect(text).toContain("Wren House");
      }, 300_000);

      it("takes the version before a publish for two hours, then refuses it with the newest, as a number never published", async () => {
        expect(await H.publish({ terms: TERMS_2 })).toBe(2);
        const grace = await H.reserve(1, `grace.${engine}@legal.dev`);
        expect(String(grace.stay["legal_version"])).toMatch(LGV);
        expect(await H.refused(99, `unknown.${engine}@legal.dev`)).toEqual({ code: "LEGAL_VERSION_MOVED", latest: 2 });
        await H.h.server.setClock(DEMO_START + 3 * HOURS);
        expect(await H.refused(1, `stale.${engine}@legal.dev`)).toEqual({ code: "LEGAL_VERSION_MOVED", latest: 2 });
        // Nothing reserved by a refused press.
        expect((await H.rows("stays")).some((s) => String(s["email"]).startsWith(`stale.${engine}`))).toBe(false);
        // Read again, as the page does on that refusal: the newest is shown and taken.
        expect((await (await H.guest()).legal()).version).toBe(2);
        const fresh = await H.reserve(2, `fresh.${engine}@legal.dev`);
        expect(String(fresh.stay["legal_version"])).not.toBe(String(grace.stay["legal_version"]));
        kept.v2 = String(fresh.stay["legal_version"]);
      }, 300_000);

      it("gives a stay sent with none the newest version, marked assumed; and one the desk makes the newest, never accepted", async () => {
        const assumed = await H.reserve(null, `assumed.${engine}@legal.dev`);
        expect([String(assumed.stay["legal_version"]), yes(assumed.stay["legal_assumed"])]).toEqual([kept.v2, true]);
        const garden = (await H.rows("room_types")).find((t) => t["name"] === "Garden double")!;
        const desk = await H.h.staff.post<{ data: Row }>(H.data("stays"), { values: { room_type_id: garden.id, arrive: "2026-10-05", depart: "2026-10-06", guests: 1, first_name: "Desk", last_name: "Made", channel: "desk" } });
        expect(desk.status, JSON.stringify(desk.body).slice(0, 600)).toBe(201);
        const made = await H.row("stays", desk.body.data.id);
        expect([String(made["legal_version"]), made["terms_accepted_at"] ?? null, no(made["legal_assumed"])]).toEqual([kept.v2, null, true]);
      }, 300_000);

      it("confirms a stay with the terms of its own version, never one published since", async () => {
        // Version 3 published a moment ago: the tab still showing version 2 is taken, and its mail prints version 2.
        expect(await H.publish({ terms: TERMS_3 })).toBe(3);
        const { stay, text } = await H.reserve(2, `two.${engine}@legal.dev`, true);
        expect(String(stay["legal_version"])).toBe(kept.v2);
        expect(text).toContain("Version two of the house terms.");
        expect(text).not.toContain("Version three");
        expect(text).toContain("The legal texts that apply are version 2.");
      }, 300_000);

      it("accepts a guest's new dates under the texts their page shows, never older ones, and never from the desk", async () => {
        const email = `dates.${engine}@legal.dev`;
        const { stay } = await H.reserve(3, email);
        const three = String(stay["legal_version"]);
        expect(three).toMatch(LGV);
        // The date door takes the version on this build (Adminium 0.3.89): the install's config names its column.
        const config = await H.publicConfig();
        const dateDoor = Object.entries(config.refs).find(([ref, e]) => ref.startsWith("hotel_stays") && (e.writable ?? []).includes("arrive") && !(e.writable ?? []).includes("room_type_id"));
        expect(dateDoor, "the date door").toBeDefined();
        expect(config.legal?.legalVersion?.[dateDoor![0]]).toBe("legal_version");
        expect(await H.publish({ terms: "## Stays\n\nVersion four of the house terms." })).toBe(4);
        // The guest signs in with the code their e-mail carries.
        const page = await H.guest();
        const sinkBefore = ((await (await fetch(`${H.h.server.sink}/messages`)).json()) as unknown[]).length;
        await page.requestSignIn(email, "en-US");
        const signIn = await until(async () => {
          const all = (await (await fetch(`${H.h.server.sink}/messages`)).json()) as { to: string[]; text: string }[];
          return all.slice(sinkBefore).find((m) => m.to.includes(email));
        }, `the sign-in code to ${email}`, 150_000);
        await page.verifyCode(email, /\b(\d{6})\b/.exec(signIn.text)?.[1] ?? "");
        const day = (iso: unknown, plus: number) => new Date(Date.parse(`${String(iso).slice(0, 10)}T00:00:00Z`) + plus * 86_400_000).toISOString().slice(0, 10);
        const arrive = day(stay["arrive"], 1);
        const depart = day(stay["depart"], 1);
        const total = Number((await page.quoteDates(stay.id, arrive, depart)).data["total"]).toFixed(2);
        // Under version 4, the version the page now shows: kept on the stay, accepted again, never assumed.
        await page.moveDates(stay.id, arrive, depart, total, 4);
        const moved = await H.row("stays", stay.id);
        expect(String(moved["arrive"]).slice(0, 10)).toBe(arrive);
        expect(String(moved["legal_version"])).toMatch(LGV);
        expect(String(moved["legal_version"])).not.toBe(three);
        expect(moved["terms_accepted_at"]).toBeTruthy();
        expect(no(moved["legal_assumed"])).toBe(true);
        // Back to version 3, though still taken for a new stay for two hours: refused, the dates stay as they are.
        const back = await page.moveDates(stay.id, day(arrive, 1), day(depart, 1), total, 3).then(() => null, (e: { code?: string }) => e.code ?? "?");
        expect(back).toBe("LEGAL_VERSION_FIXED");
        expect(String((await H.row("stays", stay.id))["arrive"]).slice(0, 10)).toBe(arrive);
        // The desk never accepts for the guest.
        const desk = await H.h.staff.patch(`${H.data("stays")}/${String(stay.id)}`, { values: { legal_version: three } });
        expect(desk.status).toBe(409);
        expect(String((await H.row("stays", stay.id))["legal_version"])).toBe(String(moved["legal_version"]));
      }, 300_000);
    });

    describe.skipIf(!available)(`the update from 0.3.5, on ${engine}`, () => {
      const H = house(engine as Engine, PORT_BASE + (ENGINES.length + index) * PORTS_PER_ENGINE, `hotel_legal_update_${engine}${SUFFIX}`);
      let before: Row[] = [];

      beforeAll(async () => {
        await H.up();
        const released = commitBundle(RELEASE_COMMIT);
        expect(released.version).toBe(RELEASED);
        await H.install(released);
      }, 600_000);
      afterAll(async () => {
        await H.h.server?.stop();
      });

      it("reserves on the 0.3.5 install from THIS checkout's site, which sends no version: the install's config has no legal part", async () => {
        const config = await H.publicConfig();
        expect(config.legal).toBeUndefined();
        expect((await (await H.guest()).legal()).version).toBeNull();
        // A page that did show a version (another install's) still sends none here.
        const { stay } = await H.reserve(4, `old.${engine}@legal.dev`);
        expect("legal_version" in stay).toBe(false);
        expect(H.sent[H.sent.length - 1]!).not.toHaveProperty("legal_version");
        before = await H.rows("stays");
      }, 300_000);

      it("updates to this build: the texts it shows are named, nothing is imported, the stays made before keep none", async () => {
        const bundle = thisBuild();
        expect(bundle.version).not.toBe(RELEASED);
        ok(await H.h.staff.post(`/api/v1/apps/upload?expectedSha512=${encodeURIComponent(bundle.integrity)}`, bundle.buffer));
        const plan = ok(await H.h.staff.post<{ plan: { installable: boolean; checksum: string; problems: unknown[] } }>("/api/v1/apps/plan", { key: bundle.key, version: bundle.version, connectionId: H.h.connectionId })).plan;
        expect([plan.installable, plan.problems]).toEqual([true, []]);
        const reply = await H.h.staff.post<{ from: string; to: string }>("/api/v1/apps/hotel/update", { planChecksum: plan.checksum, publicAccess: true, publicWider: true, roleGrants: true, roleTables: true });
        expect(reply.status, JSON.stringify(reply.body).slice(0, 1500)).toBe(200);
        expect([reply.body.from, reply.body.to]).toEqual([RELEASED, bundle.version]);
        await H.learnTables();
        // 0.3.5 kept no legal text: no version is made, and Studio says what is missing; the business is the house's own.
        // Wren House's sample stands in the US, so its terms are not needed (they are only while the EU parts show).
        expect(await H.versions()).toEqual([]);
        const said = await H.needs();
        expect([said.reads, [...(said.needs?.missing ?? [])].sort(), said.needs?.identityMissing ?? false, said.needs?.importFailed ?? false]).toEqual([true, ["legal_notice", "privacy"], false, false]);
        expect((await H.publicConfig()).legal).toMatchObject({ version: null });
        const after = await H.rows("stays");
        expect(after.map((s) => s.id)).toEqual(before.map((s) => s.id));
        for (const stay of after) expect([stay["ref"], stay["legal_version"] ?? null, stay["terms_accepted_at"] ?? null]).toEqual([stay["ref"], null, null]);
      }, 300_000);

      it("needs the terms only while the guest site shows the EU's parts: a house outside the EU is told of two texts", async () => {
        const settings = (await H.rows("settings"))[0]!;
        ok(await H.h.staff.patch(`${H.data("settings")}/${String(settings.id)}`, { values: { home_country: "US" } }));
        expect([...((await H.needs()).needs?.missing ?? [])].sort()).toEqual(["legal_notice", "privacy"]);
        ok(await H.h.staff.patch(`${H.data("settings")}/${String(settings.id)}`, { values: { home_country: "DE" } }));
        expect([...((await H.needs()).needs?.missing ?? [])].sort()).toEqual(["legal_notice", "privacy", "terms"]);
      }, 300_000);

      it("takes the next stay as before, and once texts are published keeps their version on it", async () => {
        const none = await H.reserve(null, `after.${engine}@legal.dev`);
        expect(none.stay["legal_version"] ?? null).toBeNull();
        expect(await H.publish({ legal_notice: NOTICE, privacy: PRIVACY, terms: TERMS_1 })).toBe(1);
        const read = await (await H.guest()).legal();
        expect(read.version).toBe(1);
        const kept = await H.reserve(read.version, `kept.${engine}@legal.dev`, true);
        expect(String(kept.stay["legal_version"])).toMatch(LGV);
        expect(kept.stay["terms_accepted_at"]).toBeTruthy();
        expect(kept.text).toContain("The legal texts that apply are version 1.");
      }, 300_000);
    });
    describe.skipIf(!available)(`a house a release behind (0.3.6), served this build's site, on ${engine}`, () => {
      // Ports of its own past every other file's (`+150` holds this file's first two legs, `+170` the next file).
      const H = house(engine as Engine, Number(process.env["CONTRACT_PORT_BASE"] ?? 8470) + 230 + index * PORTS_PER_ENGINE, `hotel_legal_036_${engine}${SUFFIX}`);
      const dateDoorOf = (refs: Record<string, { writable?: string[] }>) =>
        Object.entries(refs).find(([ref, e]) => ref.startsWith("hotel_stays") && (e.writable ?? []).includes("arrive") && !(e.writable ?? []).includes("room_type_id"))?.[0];

      beforeAll(async () => {
        await H.up();
        const released = commitBundle(LAST_COMMIT);
        expect(released.version).toBe(LAST);
        await H.install(released);
      }, 600_000);
      afterAll(async () => {
        await H.h.server?.stop();
      });

      it("names the version's column for reserving only, never for the date door, until it is updated to this build", async () => {
        const before = await H.publicConfig();
        const door = dateDoorOf(before.refs);
        expect(door, "the date door").toBeDefined();
        expect(Object.values(before.legal?.legalVersion ?? {})).toContain("legal_version");
        expect(before.legal?.legalVersion?.[door!]).toBeUndefined();
        const bundle = thisBuild();
        ok(await H.h.staff.post(`/api/v1/apps/upload?expectedSha512=${encodeURIComponent(bundle.integrity)}`, bundle.buffer));
        const plan = ok(await H.h.staff.post<{ plan: { installable: boolean; checksum: string; problems: unknown[] } }>("/api/v1/apps/plan", { key: bundle.key, version: bundle.version, connectionId: H.h.connectionId })).plan;
        expect([plan.installable, plan.problems]).toEqual([true, []]);
        const reply = await H.h.staff.post<{ from: string; to: string }>("/api/v1/apps/hotel/update", { planChecksum: plan.checksum, publicAccess: true, publicWider: true, roleGrants: true, roleTables: true });
        expect(reply.status, JSON.stringify(reply.body).slice(0, 1500)).toBe(200);
        expect([reply.body.from, reply.body.to]).toEqual([LAST, bundle.version]);
        const after = await H.publicConfig();
        expect(after.legal?.legalVersion?.[dateDoorOf(after.refs)!]).toBe("legal_version");
      }, 300_000);
    });
  });
});

