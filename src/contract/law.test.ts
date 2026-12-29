/**
 * THE LAW IN FORCE, ON A BUILT ADMINIUM (SQLite, Postgres, MySQL).
 *
 * A house set up fresh in Germany, on this build:
 *   - its settings say the EU parts show and its prices include VAT; a price it
 *     types is marked so; a guest's stay costs the prices typed, the VAT
 *     inside the total, and its confirmation says there is no right of
 *     withdrawal and the VAT it holds — in English and in German;
 *   - answered "tax added on top", a stay adds the tax as every stay before;
 *   - converted to prices with VAT: a stay made before keeps its figures; moved
 *     to other nights, or given a charge at a converted price, it never pays
 *     the tax twice; a stay made now costs the prices typed;
 *   - outside the EU, the confirmation carries no such line.
 *
 * The update from 0.3.4 (packed from its release commit), on the same Adminium:
 *   - THIS checkout's guest site books on the 0.3.4 install, sending nothing
 *     it cannot take (one page for every install of the app);
 *   - updated, every stay's money is the cents 0.3.4 stored, each stay reads
 *     its prices with tax added on top, the house's answer is still to give,
 *     and the same stay booked again costs what it cost before.
 */
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { AdminiumGuest } from "../data/adminiumGuest.ts";
import { DEMO_START } from "../demo/world.ts";
import { NO_WITHDRAWAL } from "../legal/texts.ts";
import { appBundle, boot, Caller, ENGINES, missing, ok, PORTS_PER_ENGINE, until, type Engine, type Server } from "../testing/contract-harness.ts";

type Row = Record<string, unknown> & { id: number };

const why = missing();
const REQUIRED = process.env["ADMINIUM_REQUIRE_CONTRACT"] === "1";
if (why !== null && REQUIRED) throw new Error(`the law contract must run here, and cannot: ${why}`);
const PORT_BASE = Number(process.env["CONTRACT_PORT_BASE"] ?? 8470) + 40;
const ADMIN = { email: process.env["E2E_ADMIN_EMAIL"] ?? "e2e@adminium.local", password: process.env["E2E_ADMIN_PASSWORD"] ?? "adminium-e2e-password" };
const REPO = fileURLToPath(new URL("../..", import.meta.url));
/** The release this one updates: 0.3.4's own commit (its ledger's). */
const FROM_COMMIT = process.env["CONTRACT_LAW_FROM_COMMIT"] ?? "a740b2e";
const cents = (value: unknown) => Math.round(Number(value ?? 0) * 100);
const money = (value: unknown) => Number(value).toFixed(2);

/** One house on one engine: its install, its tables, a guest's page and the mail sink. */
function house(engine: Engine, port: number, database: string) {
  const h = {
    server: undefined as unknown as Server,
    staff: undefined as unknown as Caller,
    connectionId: "",
    tableIds: {} as Record<string, string>,
    prefix: "",
  };
  const data = (ref: string) => `/api/v1/data/${h.connectionId}/${encodeURIComponent(h.tableIds[ref]!)}`;
  const rows = async (ref: string): Promise<Row[]> => {
    const out: Row[] = [];
    for (let offset = 0; ; offset += 200) {
      const page = ok(await h.staff.get<{ data: Row[] }>(`${data(ref)}?limit=200&offset=${String(offset)}`)).data;
      out.push(...page);
      if (page.length < 200) return out.sort((a, b) => Number(a.id) - Number(b.id));
    }
  };
  const one = async (ref: string, id: number) => ok(await h.staff.get<{ data: Row }>(`${data(ref)}/${String(id)}`)).data;
  const create = async (ref: string, values: Record<string, unknown>) => {
    const reply = await h.staff.post<{ data: Row }>(data(ref), { values });
    expect(reply.status, `${ref}: ${JSON.stringify(reply.body).slice(0, 600)}`).toBe(201);
    return reply.body.data;
  };
  const change = async (ref: string, id: number, values: Record<string, unknown>) => {
    const reply = await h.staff.patch<{ data: Row }>(`${data(ref)}/${String(id)}`, { values });
    expect(reply.status, `${ref} ${String(id)}: ${JSON.stringify(reply.body).slice(0, 600)}`).toBe(200);
    return reply.body.data;
  };
  const learnTables = async () => {
    const schema = ok(await h.staff.get<{ model: { tables: { id: string; name: string }[] } }>(`/api/v1/connections/${h.connectionId}/schema`));
    h.tableIds = Object.fromEntries(schema.model.tables.filter((t) => t.name.startsWith(h.prefix)).map((t) => [t.name.slice(h.prefix.length), t.id]));
  };
  const install = async (bundle: { buffer: Buffer; integrity: string; key: string; version: string }) => {
    const staged = await h.staff.post(`/api/v1/apps/upload?expectedSha512=${encodeURIComponent(bundle.integrity)}`, bundle.buffer);
    expect([200, 201], JSON.stringify(staged.body).slice(0, 800)).toContain(staged.status);
    const body = { key: bundle.key, version: bundle.version, connectionId: h.connectionId };
    const plan = ok(await h.staff.post<{ plan: { installable: boolean; checksum: string } }>("/api/v1/apps/plan", body)).plan;
    expect(plan.installable).toBe(true);
    const installed = ok(await h.staff.post<{ schema: { created: string[] }; rules: { skipped: unknown[] } }>("/api/v1/apps/install", { ...body, planChecksum: plan.checksum }));
    expect(JSON.stringify(installed.rules.skipped)).toBe("[]");
    const stays = installed.schema.created.find((name) => name.endsWith("stay_extras"))!;
    h.prefix = stays.slice(0, -"stay_extras".length);
    await learnTables();
    ok(await h.staff.put("/api/v1/settings/email", { publicOrigin: h.server.base }));
    ok(await h.staff.put("/api/v1/public-api", { enabled: true }));
  };
  /** A guest's page of THIS checkout: the house's keys from its own surface config. */
  const guest = async () => {
    const c = ok(await new Caller(h.server.base).get<{ publishableKey: string; publicKeys?: Record<string, string>; tables: Record<string, string> }>("/apps/hotel/customer/surface-config.json"));
    const fetchIn: typeof fetch = (input, init) => {
      const headers = new Headers(init?.headers);
      headers.set("origin", h.server.base);
      return fetch(new URL(String(input), h.server.base), { ...init, headers });
    };
    return new AdminiumGuest({ baseUrl: h.server.base, publishableKey: c.publishableKey, publicKeys: c.publicKeys ?? {}, tables: c.tables }, { fetch: fetchIn, storage: null });
  };
  /** A reservation through the guest's page, priced by its quote; the stay as the desk reads it, and its confirmation. */
  const reserve = async (values: Record<string, unknown>, key: string, mail = true) => {
    const page = await guest();
    const body = { values, children: { stay_extras: [] } };
    const quote = await page.quote(body);
    const sinkBefore = ((await (await fetch(`${h.server.sink}/messages`)).json()) as unknown[]).length;
    const made = await page.reserve({ ...body, expect: { total: Number(quote.data["total"]).toFixed(2) } }, key.padEnd(43, "k"));
    const stay = await one("stays", Number(made.data.id));
    if (mail) {
      // The confirmation as the outbox left it: a failure says why no e-mail came.
      const message = await until(async () => (await rows("messages")).find((m) => Number(m["stay_id"]) === Number(made.data.id) && String(m["kind"]).startsWith("stay-made") && m["status"] !== "queued"), `the confirmation's message for ${String(values["email"])}`, 150_000);
      expect([message["status"], message["skip_reason"] ?? null, message["error"] ?? null]).toEqual(["sent", null, null]);
    }
    const text = mail
      ? (
          await until(async () => {
            const all = (await (await fetch(`${h.server.sink}/messages`)).json()) as { to: string[]; subject: string; text: string }[];
            return all.slice(sinkBefore).find((m) => m.to.includes(String(values["email"])));
          }, `the confirmation to ${String(values["email"])}`, 150_000)
        ).text
      : "";
    return { quote: quote.data, reply: made.data, stay, text };
  };
  const up = async () => {
    h.server = await boot(engine, port, DEMO_START, { database });
    h.staff = new Caller(h.server.base, { origin: h.server.base });
    await h.staff.signIn(ADMIN.email, ADMIN.password);
    const connections = ok(await h.staff.get<{ connections: { id: string; name: string }[] }>("/api/v1/connections"));
    h.connectionId = connections.connections.find((c) => c.name === "northwind")!.id;
    ok(await h.staff.patch(`/api/v1/connections/${h.connectionId}`, { timezone: "Europe/Berlin", currency: "EUR" }));
  };
  return { h, data, rows, one, create, change, install, guest, reserve, up, learnTables };
}

describe.skipIf(why !== null)(`the law in force on a built Adminium${why === null ? "" : ` — skipped: ${why}`}`, () => {
  ENGINES.forEach(([engine, available], index) => {
    describe.skipIf(!available)(`a house set up fresh in Germany, on ${engine}`, () => {
      const H = house(engine as Engine, PORT_BASE + index * PORTS_PER_ENGINE, `hotel_law_${engine}${process.env["CONTRACT_DB_SUFFIX"] ?? ""}`);
      const made = { settings: 0, type: 0, item: 0, before: 0 };

      beforeAll(async () => {
        await H.up();
        await H.install(appBundle());
      }, 240_000);
      afterAll(async () => {
        await H.h.server?.stop();
      });

      it("works out from its settings that the EU parts show and its prices include VAT, and marks a price typed then", async () => {
        const settings = await H.create("settings", { name: "Haus am See", address: "Seestraße 4, Plau", phone: "+49 38735 5550", email: "haus@seehotel.dev", tax_rate: 7, tax_label: "MwSt.", home_country: "de" });
        made.settings = settings.id;
        const read = await H.one("settings", settings.id);
        expect([read["home_country"], Number(read["eu_on"]), Number(read["vat_in_prices"]), read["tax_mode"] ?? null, read["set_up_at"] === null]).toEqual(["DE", 1, 1, null, false]);
        const type = await H.create("room_types", { code: "DZ", name: "Doppelzimmer", sleeps: 2, base_rate: 107, active: true });
        made.type = type.id;
        await H.create("rooms", { number: "1", room_type_id: type.id, floor: 1 });
        await H.create("rooms", { number: "2", room_type_id: type.id, floor: 1 });
        const item = await H.create("charge_items", { label: "Limonade", amount: 5.35, active: true });
        made.item = item.id;
        expect([Number((await H.one("room_types", type.id))["vat_in"]), Number((await H.one("charge_items", item.id))["vat_in"])]).toEqual([1, 1]);
      }, 60_000);

      it("charges a guest the prices typed, the VAT inside the total, and says so — and no right of withdrawal — in the confirmation", async () => {
        const en = await H.reserve({ room_type_id: made.type, arrive: "2026-08-03", depart: "2026-08-05", guests: 2, first_name: "Elin", last_name: "Marsh", email: `elin.${engine}@lawhotel.dev`, language: "en-US" }, `en${engine}`);
        expect([money(en.quote["total"]), money(en.stay["subtotal"]), money(en.stay["tax"]), money(en.stay["total"]), String(en.stay["vat_in_prices"]), cents(en.stay["vat_fix"])]).toEqual(["214.00", "214.00", "14.00", "214.00", "1", 0]);
        // What an invoice prints above its tax: before tax, so the two add up to the total.
        expect(cents(en.stay["net_subtotal"]) + cents(en.stay["tax"])).toBe(cents(en.stay["total"]));
        expect(en.text).toContain(NO_WITHDRAWAL["en-US"]);
        expect(en.text).toContain("incl. MwSt.");
        const de = await H.reserve({ room_type_id: made.type, arrive: "2026-08-10", depart: "2026-08-11", guests: 1, first_name: "Jonas", last_name: "Weber", email: `jonas.${engine}@lawhotel.dev`, language: "de-DE" }, `de${engine}`);
        expect(money(de.stay["total"])).toBe("107.00");
        expect(de.text).toContain(NO_WITHDRAWAL["de-DE"]);
        expect(de.text).toContain("inkl. MwSt.");
      }, 300_000);

      it("adds the tax on top, as every stay before, once the owner says the prices are before tax", async () => {
        // As Today writes it: the answer first, then each price unmarked.
        await H.change("settings", made.settings, { tax_mode: "added" });
        await H.change("room_types", made.type, { vat_in: 0 });
        await H.change("charge_items", made.item, { vat_in: 0 });
        expect(Number((await H.one("settings", made.settings))["vat_in_prices"])).toBe(0);
        const net = await H.reserve({ room_type_id: made.type, arrive: "2026-09-01", depart: "2026-09-03", guests: 2, first_name: "Vera", last_name: "Lind", email: `vera.${engine}@lawhotel.dev`, language: "en-US" }, `net${engine}`);
        expect([money(net.stay["subtotal"]), money(net.stay["tax"]), money(net.stay["total"]), String(net.stay["vat_in_prices"])]).toEqual(["214.00", "14.98", "228.98", "0"]);
        expect(net.text).toContain("MwSt. (");
        expect(net.text).not.toContain("incl. MwSt.");
        made.before = net.stay.id;
      }, 300_000);

      it("converts the prices to include VAT: a stay made before keeps its figures, and never pays the tax twice when moved or charged", async () => {
        // As Today writes it: the answer and the plan first, then each price with its mark in one write.
        await H.change("settings", made.settings, { tax_mode: "included", vat_convert: { rate: 7, rows: [] } });
        await H.change("room_types", made.type, { base_rate: 114.49, vat_in: 1 });
        await H.change("charge_items", made.item, { amount: 5.72, vat_in: 1 });
        await H.change("settings", made.settings, { vat_convert: null });
        const kept = await H.one("stays", made.before);
        expect([money(kept["total"]), money(kept["tax"])]).toEqual(["228.98", "14.98"]);
        // Moved a night on: priced again at the converted rate, the VAT taken out first, the tax added on top as it was made.
        const moved = await H.change("stays", made.before, { arrive: "2026-09-02", depart: "2026-09-04" });
        expect([money(moved["room_total"]), String(moved["room_basis"]), money(moved["vat_fix"]), money(moved["subtotal"]), money(moved["tax"]), money(moved["total"])]).toEqual([
          "228.98",
          "1",
          "-14.98",
          "214.00",
          "14.98",
          "228.98",
        ]);
        // A charge at the converted price: the guest pays that price, not the price and the tax again.
        const charge = await H.create("charges", { stay_id: made.before, charge_item_id: made.item });
        expect([money(charge["amount"]), String(charge["vat_in"])]).toEqual(["5.72", "1"]);
        const charged = await H.one("stays", made.before);
        expect(money(charged["total"])).toBe("234.70");
        // A stay made now: the prices as typed.
        const now = await H.reserve({ room_type_id: made.type, arrive: "2026-09-10", depart: "2026-09-12", guests: 2, first_name: "Ida", last_name: "Berg", email: `ida.${engine}@lawhotel.dev`, language: "en-US" }, `now${engine}`, false);
        expect([money(now.stay["total"]), money(now.stay["tax"]), String(now.stay["vat_in_prices"])]).toEqual(["228.98", "14.98", "1"]);
      }, 300_000);

      it("carries no withdrawal line outside the EU", async () => {
        await H.change("settings", made.settings, { home_country: "US" });
        expect((await H.one("settings", made.settings))["eu_on"] ?? null).toBeNull();
        const us = await H.reserve({ room_type_id: made.type, arrive: "2026-10-05", depart: "2026-10-06", guests: 1, first_name: "Mae", last_name: "Hart", email: `mae.${engine}@lawhotel.dev`, language: "en-US" }, `us${engine}`);
        expect(us.text).not.toContain("No right of withdrawal");
        // The owner's answer holds: the prices still include VAT.
        expect(money(us.stay["total"])).toBe("114.49");
      }, 300_000);
    });

    describe.skipIf(!available)(`the update from 0.3.4, on ${engine}`, () => {
      const H = house(engine as Engine, PORT_BASE + (ENGINES.length + index) * PORTS_PER_ENGINE, `hotel_law_update_${engine}${process.env["CONTRACT_DB_SUFFIX"] ?? ""}`);
      const git = (path: string) => execFileSync("git", ["show", `${FROM_COMMIT}:${path}`], { cwd: REPO, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
      let before: Row[] = [];
      let quoted = "";
      const MONEY = ["room_total", "extras_total", "charges_total", "credits_total", "subtotal", "tax", "total", "deposit", "paid", "balance"];
      const figures = (stay: Row) => [stay["ref"], ...MONEY.map((c) => cents(stay[c]))];
      const body = (email: string) => ({ arrive: "2026-09-21", depart: "2026-09-23", guests: 2, first_name: "Nora", last_name: "Vik", email, language: "en-US" });

      beforeAll(async () => {
        await H.up();
        const manifest = git("manifest.json");
        expect((JSON.parse(manifest) as { version: string }).version).toBe("0.3.4");
        await H.install(appBundle({ manifest, sample: git("seeds/hotel.sample.json") }));
        await H.h.server.setClock(DEMO_START, true);
        expect((await H.h.staff.post("/api/v1/apps/hotel/sample-data")).status).toBeLessThan(300);
        await until(async () => (ok(await H.h.staff.get<{ loaded: boolean }>("/api/v1/apps/hotel/sample-data")).loaded ? true : undefined), "the sample to be added");
        await H.h.server.setClock(DEMO_START);
      }, 300_000);
      afterAll(async () => {
        await H.h.server?.stop();
      });

      it("books on the 0.3.4 install from THIS checkout's guest site: it sends nothing the install cannot take", async () => {
        const garden = (await H.rows("room_types")).find((t) => t["name"] === "Garden double")!;
        const page = await H.guest();
        // What the page reads of the house: no EU parts, no VAT, figures told as before.
        const settings = (await page.house()).settings;
        expect(["eu_on" in settings, "vat_in_prices" in settings]).toEqual([false, false]);
        const made = await H.reserve({ room_type_id: garden.id, ...body(`old.${engine}@lawhotel.dev`) }, `old${engine}`, false);
        quoted = money(made.quote["total"]);
        expect(cents(made.stay["total"])).toBe(cents(made.stay["subtotal"]) + cents(made.stay["tax"]));
        before = await H.rows("stays");
        expect(before.length).toBeGreaterThan(40);
      }, 300_000);

      it("updates to this build, and every stay's money is the cents 0.3.4 stored, each read with tax added on top", async () => {
        const app = appBundle();
        const staged = await H.h.staff.post(`/api/v1/apps/upload?expectedSha512=${encodeURIComponent(app.integrity)}`, app.buffer);
        expect([200, 201]).toContain(staged.status);
        const plan = ok(await H.h.staff.post<{ plan: { installable: boolean; checksum: string; problems: unknown[] } }>("/api/v1/apps/plan", { key: app.key, version: app.version, connectionId: H.h.connectionId })).plan;
        expect([plan.installable, plan.problems]).toEqual([true, []]);
        const reply = await H.h.staff.post<{ from: string; to: string }>("/api/v1/apps/hotel/update", { planChecksum: plan.checksum, publicAccess: true, publicWider: true, roleGrants: true, roleTables: true });
        expect(reply.status, JSON.stringify(reply.body).slice(0, 1500)).toBe(200);
        expect([reply.body.from, reply.body.to]).toEqual(["0.3.4", app.version]);
        await H.learnTables();
        const after = await H.rows("stays");
        expect(after.map(figures)).toEqual(before.map(figures));
        for (const stay of after) expect([stay["ref"], String(stay["vat_in_prices"]), cents(stay["vat_fix"])]).toEqual([stay["ref"], "0", 0]);
        const settings = (await H.rows("settings"))[0]!;
        expect([settings["tax_mode"] ?? null, settings["set_up_at"] ?? null, Number(settings["vat_in_prices"] ?? 0)]).toEqual([null, null, 0]);
        // What the update itself works out on the rows that were there (before any of them is written again).
        const filled = (column: string) => after.filter((stay) => stay[column] !== null && stay[column] !== undefined).length;
        console.info(
          `[law update, ${engine}] settings eu_on=${String(settings["eu_on"])} vat_in_prices=${String(settings["vat_in_prices"])}; stays ${String(after.length)}: net_subtotal ${String(filled("net_subtotal"))}, money_net ${String(filled("money_net"))}, vat_fix ${String(filled("vat_fix"))}, room_in_basis ${String(filled("room_in_basis"))}`,
        );
        // The update works them out on every row that was there: the EU parts show for a house with no country, and every
        // stay's folio has its amount before tax and its e-mails their totals.
        expect(Number(settings["eu_on"])).toBe(1);
        expect([filled("net_subtotal"), filled("money_net")]).toEqual([after.length, after.length]);
        for (const stay of after) expect([stay["ref"], cents(stay["net_subtotal"])]).toEqual([stay["ref"], cents(stay["subtotal"])]);
        for (const ref of ["room_types", "rate_rules", "extras", "charge_items"]) for (const row of await H.rows(ref)) expect([ref, row.id, String(row["vat_in"])]).toEqual([ref, row.id, "0"]);
      }, 300_000);

      it("prices the same stay again as it did before: tax added on top, as the house set up before 0.3.5 has not said otherwise", async () => {
        const garden = (await H.rows("room_types")).find((t) => t["name"] === "Garden double")!;
        const again = await H.reserve({ room_type_id: garden.id, ...body(`again.${engine}@lawhotel.dev`) }, `again${engine}`, false);
        expect(money(again.quote["total"])).toBe(quoted);
        expect([String(again.stay["vat_in_prices"]), cents(again.stay["total"])]).toEqual(["0", cents(again.stay["subtotal"]) + cents(again.stay["tax"])]);
        // The house with no country: the EU parts show, and Today asks for the country and the answer on VAT.
        const settings = (await H.rows("settings"))[0]!;
        const touched = await H.change("settings", settings.id, { about: String(settings["about"] ?? "") });
        expect([Number(touched["eu_on"]), Number(touched["vat_in_prices"])]).toEqual([1, 0]);
      }, 300_000);
    });
  });
});
