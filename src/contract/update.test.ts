/**
 * THE HOTEL'S UPDATE CONTRACT: THE RELEASED 0.3.0, UPDATED IN PLACE.
 *
 * On SQLite, Postgres and MySQL, along the path a house takes:
 *
 *   1. install the RELEASED 0.3.0 — the published package's own bytes
 *      (`CONTRACT_FROM_TARBALL`), refused unless they hash to what
 *      RELEASES.json recorded — on the Adminium it was released for
 *      (`CONTRACT_FROM_ADMINIUM`, 0.3.20);
 *   2. its own sample, added at the demo's moment (09:05 on 28 July);
 *   3. a desk at work in 0.3.0, through 0.3.0's own doors: a guest checked in
 *      and a payment taken from them; another guest settled and checked out;
 *   4. ADMINIUM UPGRADED IN PLACE: that Adminium stopped, and the one this
 *      build needs (`ADMINIUM_REPO`) started on the same data directory,
 *      secret and database — the app still 0.3.0, and nothing in its tables
 *      moved by the upgrade;
 *   5. ENGINE FIRST: a guest's address put on the do-not-email list, and
 *      0.3.0's confirmation of a reservation made online still reaches them
 *      (an app that says no class is read as service mail);
 *   6. every table of the app read straight from the database (each value as
 *      the engine spells it, each column as the engine declares it) and over
 *      HTTP: the snapshot;
 *   7. THIS build uploaded: the plan is exactly the new columns of a guest
 *      (their whole name, their language, the newsletter's yes), of a stay
 *      (the tick it was made with, and what is paid and given back online),
 *      of the settings (what a guest is asked to pay as they book) and of a
 *      payment (Adminium's reference, the service, a refund's link and
 *      state), and the new values of three lists (a stay waiting for its
 *      payment, a stay not paid in time, a payment made online) — nothing
 *      dropped, renamed or rewritten — and, once refused while the manager
 *      may not yet read and answer Forms & surveys' reviews (0.3.12), it
 *      applies with that allowed;
 *   8. every row that was there is unchanged, byte for byte: every stay's
 *      tax, total and balance are the cents 0.3.0 stored; every column
 *      declaration too; the new columns hold what a row that was there
 *      holds: a guest's whole name worked out from the two they have, no
 *      language, and no to the news; a stay never asked for a review, asking
 *      off; nothing written in the consent log;
 *   9. THE APP NEXT: the confirmation still reaches the guest on the
 *      do-not-email list (every kind is service mail);
 *  10. ONE WRITE ON AN OLD ROW: the guest checked in under 0.3.0 pays some
 *      more in cash, exactly as a 0.3.0 desk sends it, and the stay's money
 *      is what it was but for what was paid; the stay checked out under 0.3.0
 *      is closed and stays as it was;
 *  11. THE SAMPLE ON UPDATE: the update adds no sample rows; removing the
 *      sample afterwards keeps what the desk itself moved.
 *
 * It runs twice on each engine: as above, and once more with Offers & gift
 * cards and Inventory installed BEFORE the update and connected by it. Then
 * the same must hold — connecting an add-on writes nothing into the house's
 * rows — and a guest checked in under 0.3.0 pays with a gift card.
 *
 * It runs where the plain contract runs, with the published package of the
 * release it updates and a built checkout of the Adminium that release was
 * made for; `ADMINIUM_REQUIRE_CONTRACT=1` makes a missing one a failure. Its
 * servers take ports from `CONTRACT_UPDATE_PORT_BASE`.
 */
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { DEMO_CURRENCY, DEMO_START, DEMO_ZONE } from "../demo/world.ts";
import { TABLES } from "../manifest/tables.ts";
import { addOnBundle, appBundle, boot, Caller, ENGINES, FROM_ADMINIUM, missing, missingAddOn, ok, PORTS_PER_ENGINE, rawTables, releasedBundle, releasedMissing, solve, until, type Engine, type RawTable, type Server } from "../testing/contract-harness.ts";

type Row = Record<string, unknown> & { id: number };

const REQUIRED = ["1", "true"].includes(process.env["ADMINIUM_REQUIRE_CONTRACT"] ?? "");
const why = missing() ?? releasedMissing();
if (why !== null && REQUIRED) throw new Error(`the update contract must run here, and cannot: ${why}`);
const PORT_BASE = Number(process.env["CONTRACT_UPDATE_PORT_BASE"] ?? Number(process.env["CONTRACT_PORT_BASE"] ?? 4870) + 65);
const ADMIN = { email: process.env["E2E_ADMIN_EMAIL"] ?? "e2e@adminium.local", password: process.env["E2E_ADMIN_PASSWORD"] ?? "adminium-e2e-password" };
const PREFIX = "hotel_";

/** What 0.3.1 to 0.3.12 add to 0.3.0's tables, from the manifest: the update's plan must be exactly this. */
const NEW_TABLES: string[] = [];
/** Paying online (0.3.3): the settings that ask it, what a stay paid and gave back online, and what a payment taken online carries. */
const PAY_COLUMNS: Record<string, string[]> = {
  settings: ["auto_refund", "auto_refund_stop_hours", "pay_at_booking", "pay_hold_minutes", "pay_how_much"],
  stays: ["deposit", "online_back", "online_full", "online_kept", "online_part", "paid_online", "pay_due", "pay_lapsed", "pay_now", "pay_part", "pay_pending", "refunded_online", "settle_desk", "taken_online"],
  payments: ["automatic", "online_back", "online_taken", "payment_last4", "payment_ref", "provider", "refund_of", "refund_ref", "refund_state", "refunded_elsewhere"],
};
/** Texts (0.3.4): the house's switch and lead, a room type's own lead, a stay's box and its room-ready moment, a guest's number. */
const TEXT_COLUMNS: Record<string, string[]> = {
  settings: ["arrival_hours", "guest_texts_on"],
  room_types: ["arrival_hours"],
  stays: ["arrive_at", "offers_ok", "texts_ok"],
  customers: ["mobile"],
  messages: ["text_reason"],
};
/**
 * The law in force (0.3.5): the house's country, the EU switch and what it works out, the answer on VAT, its setup
 * stamp and a conversion's plan; each price's mark (typed with VAT inside); a stay's mark, its room's, and the figures
 * that take the VAT out of prices typed with it on a stay that adds tax on top; the e-mails' marks.
 */
const LAW_COLUMNS: Record<string, string[]> = {
  settings: ["eu_on", "home_country", "sells_eu", "set_up_at", "tax_mode", "vat_convert", "vat_in_prices"],
  room_types: ["vat_in"],
  rate_rules: ["vat_in"],
  extras: ["vat_in"],
  charge_items: ["vat_in"],
  stays: ["charges_gross", "credits_gross", "extras_gross", "gross_lines", "money_net", "money_vat", "net_subtotal", "room_basis", "room_in_basis", "room_vat_in", "vat_fix", "vat_in_prices"],
  stay_extras: ["gross_part", "vat_in"],
  charges: ["gross_part", "vat_in"],
  stay_credits: ["gross_part", "vat_in"],
};
/** The house's own look on its guest site (0.3.6): its logo, tagline and accent pair, the skin it wears and the owner's theme over it. */
const THEME_COLUMNS = ["accent_2", "accent_2_dark", "page_bg", "page_bg_dark", "surface_bg", "surface_bg_dark", "heading_face", "text_face", "shape", "home_sections", "announcement_on", "announcement_text", "announcement_link", "announcement_link_label", "footer_contact", "footer_links"];
const BRAND_COLUMNS: Record<string, string[]> = {
  settings: ["accent", "accent_dark", "logo", "skin", "tagline", ...THEME_COLUMNS],
};
/** The legal texts (0.3.6, Adminium 0.3.86+): the version a stay was made under, when it was accepted, and whether it was assumed. */
const LEGAL_COLUMNS: Record<string, string[]> = {
  stays: ["legal_assumed", "legal_version", "terms_accepted_at"],
};
/**
 * Reviews (0.3.12): the house's two switches, when the site began showing them, the flag the e-mails read and its link
 * on a review site; a stay's moment from which it may be asked, the desk's tick, the guest's no, whether it is asked
 * and when the review came; and (0.3.13) how new reviews go out, and when the owner answered the note about it.
 */
const REVIEW_COLUMNS: Record<string, string[]> = {
  settings: ["review_link", "reviews_on", "reviews_public", "reviews_public_since", "reviews_publish", "reviews_publish_asked", "reviews_shown"],
  stays: ["no_review_request", "review_ask", "review_ask_from", "reviewed_at", "told_reviews"],
};
/** The company and address the desk writes on a folio; when the dates were last set, and the emails' marks on what a cancellation costs (0.3.17). */
const FOLIO_COLUMNS = ["bill_to", "cancel_open", "cancel_over", "cancel_plain", "dates_set_at", "to_come"];
const NEW_COLUMNS: Record<string, string[]> = {
  customers: ["full_name", "language", "opt_in", ...TEXT_COLUMNS["customers"]!].sort(),
  stays: ["opt_in", ...FOLIO_COLUMNS, ...PAY_COLUMNS["stays"]!, ...TEXT_COLUMNS["stays"]!, ...LAW_COLUMNS["stays"]!, ...LEGAL_COLUMNS["stays"]!, ...REVIEW_COLUMNS["stays"]!].sort(),
  settings: [...PAY_COLUMNS["settings"]!, ...TEXT_COLUMNS["settings"]!, ...LAW_COLUMNS["settings"]!, ...BRAND_COLUMNS["settings"]!, ...REVIEW_COLUMNS["settings"]!].sort(),
  payments: PAY_COLUMNS["payments"]!,
  room_types: [...TEXT_COLUMNS["room_types"]!, ...LAW_COLUMNS["room_types"]!].sort(),
  messages: TEXT_COLUMNS["messages"]!,
  rate_rules: LAW_COLUMNS["rate_rules"]!,
  extras: LAW_COLUMNS["extras"]!,
  charge_items: LAW_COLUMNS["charge_items"]!,
  stay_extras: LAW_COLUMNS["stay_extras"]!,
  charges: LAW_COLUMNS["charges"]!,
  stay_credits: LAW_COLUMNS["stay_credits"]!,
};
const NEW_ENUM_VALUES: Record<string, Record<string, string[]>> = {
  stays: { status: ["pending_payment"], cancel_code: ["unpaid"] },
  payments: { method: ["online"] },
  // The two emails sent only while the house takes payments online; the arrival message, and the two texts; the
  // review request and its reminder (0.3.12).
  messages: { kind: ["stay-made-pay", "stay-folio-owing-pay", "stay-arriving", "stay-arriving-text", "stay-dates-changed-text", "review-request", "review-reminder"] },
};
/**
 * What a paying column holds on a row that was there: a setting's own default (nothing asked of a guest who books;
 * refunds in time automatic), no on a yes/no, and nothing else written — except what Adminium works out from the
 * row (a stay's figures, a payment's share of them), which is checked over HTTP below.
 */
const PAY_DEFAULTS: Record<string, Record<string, unknown[]>> = {
  settings: {
    pay_at_booking: ["none"],
    pay_how_much: ["one_night"],
    pay_hold_minutes: [15, "15"],
    auto_refund: [true, 1, "1", "true", "t"],
    auto_refund_stop_hours: [0, "0"],
    // Texts (0.3.4): the house's switch on, and the arrival message a day ahead. A stay's box is a no; its room-ready
    // moment, a room type's lead and a guest's number for texts are empty on a row that was there.
    guest_texts_on: [true, 1, "1", "true", "t"],
    arrival_hours: [24, "24"],
    // The law (0.3.5): the owner has said nothing of the EU (empty), and the house reads its prices as it always did.
    sells_eu: [null],
    // Reviews (0.3.12): asking is off (a no, as every yes/no) and the guest site would show them once published: its
    // own default, a yes. Nothing is published, and nobody asked, until the owner turns asking on.
    reviews_public: [true, 1, "1", "true", "t"],
    // (0.3.13) Every review checked first, as before; the note about it not yet answered (empty).
    reviews_publish: ["check"],
  },
  // Every price, stay and line that was there: 0, typed (and read) with tax added on top, as it always was.
  room_types: { vat_in: [0, "0"] },
  rate_rules: { vat_in: [0, "0"] },
  extras: { vat_in: [0, "0"] },
  charge_items: { vat_in: [0, "0"] },
  // A stay that was there is never asked for a review: it has no moment from which it may be (0.3.12).
  stays: { vat_in_prices: [0, "0"], review_ask: [0, "0", null] },
  stay_extras: { vat_in: [0, "0"] },
  charges: { vat_in: [0, "0"] },
  stay_credits: { vat_in: [0, "0"] },
};
const WORKED_OUT: Record<string, string[]> = {
  stays: [
    "deposit", "online_back", "online_full", "online_kept", "online_part", "paid_online", "pay_due", "pay_pending", "refunded_online", "settle_desk", "taken_online",
    // The law (0.3.5): checked over HTTP below — on a row that was there, never a figure that moves its total.
    "charges_gross", "credits_gross", "extras_gross", "gross_lines", "money_net", "money_vat", "net_subtotal", "room_basis", "room_in_basis", "room_vat_in", "vat_fix",
    "cancel_open", "cancel_over", "cancel_plain", "to_come",
  ],
  payments: ["online_back", "online_taken"],
  settings: ["eu_on", "vat_in_prices"],
  stay_extras: ["gross_part"],
  charges: ["gross_part"],
  stay_credits: ["gross_part"],
};
/** A no as each engine spells a yes/no column's value read straight from the database. */
const NO = ["0", "false", "f"];
/** A whole name as Adminium joins it: the parts that have a value, one space between. */
const joined = (...parts: unknown[]) => parts.map((p) => (typeof p === "string" ? p.trim() : "")).filter((p) => p !== "").join(" ") || null;

/** The yes/no columns with a default (a row there before reads no); one with none (whether a stay's legal texts version was assumed) is left empty. */
const yesNoColumns = (ref: string): string[] => (TABLES.find((t) => t.ref === ref)?.columns ?? []).filter((c) => c.type === "bool" && (c as { default?: unknown }).default !== undefined).map((c) => c.ref);
const realNow = () => performance.timeOrigin + performance.now();

const released = why === null ? releasedBundle() : null;
const FROM = released?.version ?? "0.3.0";
const TO = why === null ? appBundle().version : "0.3.1";
const addOnsWhy = missingAddOn("offers") ?? missingAddOn("inventory");

const RUNS = [
  { id: "plain", addOns: false, title: "" },
  { id: "addons", addOns: true, title: ", with Offers & gift cards and Inventory installed before the update" },
] as const;

describe.skipIf(why !== null)(`the update of a live ${FROM} house to ${TO}${why === null ? "" : ` — skipped: ${why}`}`, () => {
  ENGINES.forEach(([engine, available], index) => {
    RUNS.forEach((run, r) => {
      describe.skipIf(!available || (run.addOns && addOnsWhy !== null))(`on ${engine}${run.title}`, () => {
        const port = PORT_BASE + (index * RUNS.length + r) * PORTS_PER_ENGINE;
        const database = `hotel_update_${run.id}_${engine}${process.env["CONTRACT_DB_SUFFIX"] ?? ""}`;
        let server: Server;
        let staff: Caller;
        let connectionId = "";
        let tableIds: Record<string, string> = {};
        let before: Record<string, RawTable> = {};
        let beforeHttp: Record<string, Row[]> = {};
        let sampleBefore = { loaded: false, total: 0 };
        /** What the desk did in 0.3.0: the stays the later steps come back to. */
        const made = { inHouse: 0, left: 0 };
        const startedAt = realNow();
        const house = mkdtempSync(join(tmpdir(), `hotel-update-${run.id}-${engine}-`));
        const ran = { from: "", to: "" };

        const signIn = async () => {
          staff = new Caller(server.base, { origin: server.base });
          await staff.signIn(ADMIN.email, ADMIN.password);
          const connections = ok(await staff.get<{ connections: { id: string; name: string }[] }>("/api/v1/connections"));
          connectionId = connections.connections.find((c) => c.name === "northwind")!.id;
          return ok(await staff.get<{ version: string }>("/api/v1/healthz")).version;
        };
        const learnTables = async () => {
          const schema = ok(await staff.get<{ model: { tables: { id: string; name: string }[] } }>(`/api/v1/connections/${connectionId}/schema`));
          tableIds = Object.fromEntries(schema.model.tables.map((t) => [t.name, t.id]));
        };
        const dataOf = (table: string) => `/api/v1/data/${connectionId}/${encodeURIComponent(tableIds[table]!)}`;
        const data = (ref: string) => dataOf(`${PREFIX}${ref}`);
        const rowsOf = async (table: string): Promise<Row[]> => {
          const out: Row[] = [];
          for (let offset = 0; ; offset += 200) {
            const page = ok(await staff.get<{ data: Row[] }>(`${dataOf(table)}?limit=200&offset=${String(offset)}`)).data;
            out.push(...page);
            if (page.length < 200) return out.sort((a, b) => Number(a.id) - Number(b.id));
          }
        };
        const rows = (ref: string) => rowsOf(`${PREFIX}${ref}`);
        const row = async (ref: string, id: number) => (await rows(ref)).find((found) => Number(found.id) === id)!;
        const appRefs = () => Object.keys(tableIds).filter((name) => name.startsWith(PREFIX) && name !== `${PREFIX}sample_data`).map((name) => name.slice(PREFIX.length));
        const all = async () => Object.fromEntries(await Promise.all(appRefs().map(async (ref) => [ref, await rows(ref)] as const)));
        const raw = () => rawTables(engine as Engine, port, database, PREFIX);
        const sample = async () => ok(await staff.get<{ loaded: boolean; total: number }>("/api/v1/apps/hotel/sample-data"));
        const upload = async (kind: "add-ons" | "apps", bundle: { buffer: Buffer; integrity: string }) => {
          const reply = await staff.post(`/api/v1/${kind}/upload?expectedSha512=${encodeURIComponent(bundle.integrity)}`, bundle.buffer);
          expect([200, 201], JSON.stringify(reply.body).slice(0, 800)).toContain(reply.status);
        };
        const move = async (id: number, values: Record<string, unknown>) => {
          const reply = await staff.patch(`${data("stays")}/${String(id)}`, { values });
          expect(reply.status, JSON.stringify(reply.body).slice(0, 800)).toBe(200);
        };
        const pay = async (stayId: number, values: Record<string, unknown>) => {
          const reply = await staff.post<{ data: Row }>(data("payments"), { values: { stay_id: stayId, kind: "taken", ...values } });
          expect(reply.status, JSON.stringify(reply.body).slice(0, 800)).toBe(201);
          return reply.body.data;
        };
        const cents = (value: unknown) => Math.round(Number(value) * 100);
        /** The money of a stay, as Adminium keeps it, in cents. */
        const money = (stay: Row) => ["room_total", "extras_total", "charges_total", "credits_total", "subtotal", "tax", "total"].map((column) => cents(stay[column] ?? 0));
        /** A guest on the do-not-email list, who reserves online before the update and after it. */
        const stopped = `stop.${run.id}.${engine}@wrenhouse.dev`;
        /**
         * A reservation made on the guest site, through the public API as the installed version's page sends it (no
         * tick: 0.3.0 has none); its confirmation once the outbox is done with it, and the email if one went.
         */
        const reserveOnline = async (email: string, arrive: string, depart: string) => {
          const config = ok(await new Caller(server.base).get<{ publishableKey: string }>("/apps/hotel/customer/surface-config.json"));
          const guest = new Caller(server.base, { authorization: `Bearer ${config.publishableKey}`, origin: server.base });
          const refs = ok(await guest.get<{ data: { refs: Record<string, { actions: string[] }> } }>("/api/v1/public/config")).data.refs;
          const door = Object.entries(refs).find(([ref, r]) => ref.startsWith(`${PREFIX}stays`) && r.actions.includes("create"))![0];
          const garden = (await rows("room_types")).find((t) => t["name"] === "Garden double")!;
          const body = { values: { room_type_id: garden.id, arrive, depart, guests: 2, first_name: "Vera", last_name: "Lind", email, client_key: `${run.id}${engine}${arrive}`.replace(/[^A-Za-z0-9]/g, "").padEnd(43, "v") } };
          const quote = ok(await guest.post<{ data: Row }>(`/api/v1/public/records/${door}/dry-run`, body)).data;
          const challenge = ok(await guest.get<{ data: { id: string; salt: string; difficulty: number } }>("/api/v1/public/challenge?purpose=write")).data;
          const sinkBefore = ((await (await fetch(`${server.sink}/messages`)).json()) as unknown[]).length;
          const made = ok(
            await guest.post<{ data: Row }>(`/api/v1/public/records/${door}`, { ...body, expect: { total: Number(quote["total"]).toFixed(2) } }, { "x-adminium-proof": `${challenge.id}.${solve(challenge.salt, challenge.difficulty)}` }),
            201,
          ).data;
          const message = await until(async () => (await rows("messages")).find((m) => m["stay_id"] === made.id && m["kind"] === "stay-made" && m["status"] !== "queued"), `the confirmation to ${email}`, 150_000);
          const status = `${String(message["status"])}${message["skip_reason"] ? `: ${String(message["skip_reason"])}` : ""}${message["error"] ? `: ${String(message["error"])}` : ""}`;
          const mail = message["status"] === "sent" ? await until(async () => ((await (await fetch(`${server.sink}/messages`)).json()) as { to: string[]; subject: string }[]).slice(sinkBefore).find((m) => m.to.includes(email)), `the mail to ${email}`, 60_000) : undefined;
          return { status, subject: mail?.subject ?? null, ref: String(made["ref"]) };
        };

        beforeAll(async () => {
          server = await boot(engine as Engine, port, DEMO_START - 60_000, { database, adminium: FROM_ADMINIUM, keep: house });
          ran.from = await signIn();
          ok(await staff.patch(`/api/v1/connections/${connectionId}`, { timezone: DEMO_ZONE, currency: DEMO_CURRENCY }));
        }, 240_000);

        afterAll(async () => {
          await server?.stop();
          rmSync(house, { recursive: true, force: true });
          rmSync(join(tmpdir(), `adminium-e2e-source-sqlite-${String(port)}.db`), { force: true });
        });

        // ── 0.3.0, released, at work ──────────────────────────────────────────

        it(`installs the RELEASED ${FROM} — the published package, byte for byte — on the Adminium it was released for`, async () => {
          const app = released!;
          await upload("apps", app);
          const body = { key: app.key, version: app.version, connectionId };
          const plan = ok(await staff.post<{ plan: { installable: boolean; checksum: string } }>("/api/v1/apps/plan", body)).plan;
          expect(plan.installable).toBe(true);
          ok(await staff.post("/api/v1/apps/install", { ...body, planChecksum: plan.checksum }));
          await learnTables();
          expect(appRefs().sort()).toEqual(TABLES.map((t) => t.ref).filter((ref) => !NEW_TABLES.includes(ref)).sort());
        }, 180_000);

        it(`adds ${FROM}'s own sample at the demo's moment`, async () => {
          await server.setClock(DEMO_START, true);
          expect((await staff.post("/api/v1/apps/hotel/sample-data")).status).toBeLessThan(300);
          await until(async () => ((await sample()).loaded ? true : undefined), "the sample to be added");
          await server.setClock(DEMO_START);
          expect((await rows("stays")).length).toBeGreaterThan(40);
        }, 240_000);

        it(`lets the desk work in ${FROM}, through its own doors: a guest checked in and a payment taken, another settled and checked out`, async () => {
          const stays = await rows("stays");
          const rooms = await rows("rooms");
          const arriving = stays.find((stay) => stay["ref"] === "WH-S3304")!;
          const room = rooms.find((found) => found["number"] === "304")!;
          await move(Number(arriving.id), { room_id: room.id, status: "in_house" });
          await pay(Number(arriving.id), { amount: 50, method: "cash" });
          made.inHouse = Number(arriving.id);
          // A guest in the house who still owes settles in cash and leaves: a closed stay.
          const leaving = stays.find((stay) => stay["ref"] === "WH-S3283")!;
          expect(cents(leaving["balance"])).toBeGreaterThan(0);
          await pay(Number(leaving.id), { amount: Number(leaving["balance"]), method: "cash" });
          await move(Number(leaving.id), { status: "departed" });
          made.left = Number(leaving.id);
          const now = await row("stays", made.inHouse);
          expect([now["status"], cents(now["paid"])]).toEqual(["in_house", 5000]);
          const gone = await row("stays", made.left);
          expect([gone["status"], cents(gone["balance"])]).toEqual(["departed", 0]);
        }, 120_000);

        // ── Adminium upgraded ─────────────────────────────────────────────────

        it("upgrades Adminium in place to the one this build needs, on the same data, the app still at its release", async () => {
          const rawUnder = await raw();
          await server.stop();
          server = await boot(engine as Engine, port, Math.round(DEMO_START + (realNow() - startedAt)), { database, keep: house });
          ran.to = await signIn();
          console.info(`[upgrade, ${engine}${run.title}] Adminium ${ran.from} → ${ran.to}`);
          expect(ran.to).not.toBe(ran.from);
          const apps = ok(await staff.get<{ apps: { key: string; version: string; connectionId: string }[] }>("/api/v1/apps"));
          expect(apps.apps.filter((a) => a.key === "hotel").map((a) => [a.version, a.connectionId])).toEqual([[FROM, connectionId]]);
          // The upgrade itself writes nothing into the app's tables.
          expect(await raw()).toEqual(rawUnder);
        }, 300_000);

        it(`still sends ${FROM}'s confirmation to a guest on the do-not-email list: an app that says no class sends service mail`, async () => {
          // Where emailed links point, and the guest site open: what a house had set up before.
          ok(await staff.put("/api/v1/settings/email", { publicOrigin: server.base }));
          ok(await staff.put("/api/v1/public-api", { enabled: true }));
          const added = ok(await staff.post<{ data: { added: number } }>("/api/v1/consent/stop-list", { addresses: [stopped] })).data;
          expect(added.added).toBe(1);
          const sent = await reserveOnline(stopped, "2026-09-07", "2026-09-09");
          expect(sent).toEqual({ status: "sent", subject: expect.stringContaining(sent.ref), ref: sent.ref });
        }, 300_000);

        it.skipIf(!run.addOns)("installs Offers & gift cards and Inventory beside the house, and writes nothing into the house's rows", async () => {
          const rawUnder = await raw();
          for (const key of ["inventory", "offers"]) {
            const addOn = addOnBundle(key);
            await upload("add-ons", addOn);
            const installed = await staff.post("/api/v1/add-ons", { key, version: addOn.version, attachTo: [] });
            expect(installed.status, JSON.stringify(installed.body).slice(0, 1200)).toBeLessThan(300);
          }
          expect(await raw()).toEqual(rawUnder);
        }, 300_000);

        it("reads every table of the app, straight from the database and over HTTP, once nothing is moving", async () => {
          await until(
            async () => {
              const a = await raw();
              await new Promise((resolve) => setTimeout(resolve, 3_000));
              const b = await raw();
              return JSON.stringify(a) === JSON.stringify(b) ? (before = b) : undefined;
            },
            "the database to be still",
            120_000,
          );
          await learnTables();
          beforeHttp = await all();
          expect(Object.keys(beforeHttp).sort()).toEqual(TABLES.map((t) => t.ref).filter((ref) => !NEW_TABLES.includes(ref)).sort());
          sampleBefore = await sample();
          expect(sampleBefore.loaded).toBe(true);
        }, 180_000);

        // ── the update ────────────────────────────────────────────────────────

        let plan: {
          installable: boolean;
          checksum: string;
          problems: unknown[];
          tables: { ref: string; table: string; class: string; action: string; edits: { kind: string; column: string; values?: string[] }[]; blocked: unknown[]; renameExistingTo?: string }[];
          addOns?: { key: string; need: string; action: string | null }[];
        };

        it(`plans the update to ${TO}: a guest's and a stay's new columns, nothing dropped, renamed or rewritten`, async () => {
          const app = appBundle();
          await upload("apps", app);
          plan = ok(await staff.post<{ plan: typeof plan }>("/api/v1/apps/plan", { key: app.key, version: app.version, connectionId })).plan;
          console.info(
            `[update plan, ${engine}${run.title}] ` +
              JSON.stringify({
                installable: plan.installable,
                problems: plan.problems,
                changed: plan.tables.filter((t) => t.action !== "reuse" || t.edits.length > 0 || t.blocked.length > 0).map((t) => ({ ref: t.ref, action: t.action, edits: t.edits, blocked: t.blocked })),
                addOns: plan.addOns?.map((a) => ({ key: a.key, need: a.need, action: a.action })),
              }),
          );
          expect([plan.installable, plan.problems]).toEqual([true, []]);
          const byRef = Object.fromEntries(plan.tables.map((t) => [t.ref, t]));
          expect(Object.keys(byRef).sort()).toEqual(TABLES.map((t) => t.ref).sort());
          for (const ref of NEW_TABLES) expect([ref, byRef[ref]!.action, byRef[ref]!.table, byRef[ref]!.class]).toEqual([ref, "create", `${PREFIX}${ref}`, "new"]);
          for (const ref of Object.keys(beforeHttp)) {
            const planned = byRef[ref]!;
            // The app's own table, kept where it is, under its name.
            expect([ref, planned.action, planned.class, planned.table, planned.renameExistingTo, planned.blocked]).toEqual([ref, "reuse", "own-leftover", `${PREFIX}${ref}`, undefined, []]);
            // Only additions: a column, a value of a list. Never a column changed in type or width.
            expect([ref, planned.edits.filter((e) => e.kind === "add-column").map((e) => e.column).sort()]).toEqual([ref, NEW_COLUMNS[ref] ?? []]);
            expect([ref, Object.fromEntries(planned.edits.filter((e) => e.kind === "enum-values").map((e) => [e.column, e.values]))]).toEqual([ref, NEW_ENUM_VALUES[ref] ?? {}]);
            expect([ref, planned.edits.filter((e) => !["add-column", "enum-values"].includes(e.kind))]).toEqual([ref, []]);
          }
        }, 120_000);

        it(`updates in place to ${TO}, as planned`, async () => {
          const addOns = run.addOns ? { addOns: ["inventory", "offers"].map((key) => ({ key, version: addOnBundle(key).version })) } : {};
          // Not allowed to let the manager read and answer the reviews Forms & surveys keeps (0.3.12), the update is
          // refused and changes nothing.
          const unasked = await staff.post<{ error: { details?: { reason?: string } } }>("/api/v1/apps/hotel/update", { planChecksum: plan.checksum, publicAccess: true, publicWider: true, roleGrants: true, ...addOns });
          expect([unasked.status, unasked.body.error.details?.reason], JSON.stringify(unasked.body).slice(0, 800)).toEqual([422, "ROLE_TABLES_WIDER"]);
          const reply = await staff.post<{ from: string; to: string; app: { version: string; schema?: { created: string[] }; rules?: { skipped: unknown[] } } }>("/api/v1/apps/hotel/update", {
            planChecksum: plan.checksum,
            // What the new version lets a guest's page do (a code on a reservation; reading what was paid online on their
            // own stay, and reserving paid as they book) is the operator's to allow.
            publicAccess: true,
            publicWider: true,
            // The manager may now give back what a guest paid online: a right the review shows, allowed here.
            roleGrants: true,
            // And may read, publish, hide and answer the guests' reviews Forms & surveys keeps: allowed here too.
            roleTables: true,
            // The house that set the add-ons up first connects them as it updates.
            ...addOns,
          });
          expect(reply.status, JSON.stringify(reply.body).slice(0, 1500)).toBe(200);
          const updated = reply.body;
          console.info(`[update reply, ${engine}${run.title}] ${JSON.stringify({ from: updated.from, to: updated.to, schema: updated.app.schema, rulesSkipped: updated.app.rules?.skipped })}`);
          expect([updated.from, updated.to, updated.app.version]).toEqual([FROM, TO, TO]);
          expect([...(updated.app.schema?.created ?? [])].sort()).toEqual(NEW_TABLES.map((t) => `${PREFIX}${t}`).sort());
          expect(JSON.stringify(updated.app.rules?.skipped ?? [])).toBe("[]");
          await learnTables();
          const staffConfig = ok(await staff.get<{ addOns?: Record<string, unknown> }>("/apps/hotel/staff/surface-config.json"));
          expect(Object.keys(staffConfig.addOns ?? {}).sort()).toEqual(run.addOns ? ["inventory", "offers"] : []);
        }, 240_000);

        it("keeps every row that was there, byte for byte — every stay's tax, total and balance the cents it stored — and every column as it was; the new ones hold a whole name and a no", async () => {
          const after = await raw();
          const added: Record<string, string[]> = {};
          const redeclared: string[] = [];
          for (const [name, was] of Object.entries(before)) {
            const now = after[name];
            expect(now, `${name} is still there`).toBeDefined();
            expect([name, now!.key]).toEqual([name, was.key]);
            added[name] = Object.keys(now!.columns).filter((c) => !(c in was.columns)).sort();
            const widened = Object.keys(NEW_ENUM_VALUES[name.slice(PREFIX.length)] ?? {});
            for (const [column, declared] of Object.entries(was.columns)) {
              expect(now!.columns[column], `${name}.${column} is still there`).toBeDefined();
              // A list that gained values is declared with them (MySQL's enum, a check elsewhere): that is the addition.
              if (now!.columns[column] !== declared && !widened.includes(column)) redeclared.push(`${name}.${column}: ${declared} → ${now!.columns[column]!}`);
            }
            expect([name, now!.rows.length]).toEqual([name, was.rows.length]);
            // Adminium's own list of the sample's rows notes anew what each row reads once the update has filled its
            // new columns: which rows are the sample's must stay, not those notes.
            const noted = name === `${PREFIX}sample_data` ? ["col_hashes", "row_hash"] : [];
            const plain = (row: Record<string, unknown>) => Object.fromEntries(Object.keys(was.columns).filter((c) => !noted.includes(c)).map((c) => [c, row[c]]));
            expect(now!.rows.map(plain), `the rows of ${name}`).toEqual(was.rows.map(plain));
            // A column the update adds holds, on a row that was there: no to the news (its default), no language, and the whole name
            // Adminium works out from the two names the row has (checked over HTTP below); nothing else.
            const ref = name.slice(PREFIX.length);
            for (const column of added[name]!) {
              const values = [...new Set(now!.rows.map((found) => found[column] ?? null))];
              const defaults = PAY_DEFAULTS[ref]?.[column]?.flatMap((v) => (typeof v === "string" ? [v, `'${v}'`] : [v]));
              if (column === "opt_in" || yesNoColumns(ref).includes(column)) {
                if (defaults === undefined) expect([name, column, values.filter((v) => !NO.includes(String(v)))]).toEqual([name, column, []]);
                else expect([name, column, values.filter((v) => !defaults.includes(v as never))]).toEqual([name, column, []]);
              } else if (defaults !== undefined) expect([name, column, values.filter((v) => !defaults.includes(v as never))]).toEqual([name, column, []]);
              else if (column !== "full_name" && !(WORKED_OUT[ref] ?? []).includes(column)) expect([name, column, values]).toEqual([name, column, now!.rows.length === 0 ? [] : [null]]);
            }
          }
          console.info(`[redeclared, ${engine}${run.title}] ${JSON.stringify(redeclared)}`);
          expect(redeclared).toEqual([]);
          expect(Object.fromEntries(Object.entries(added).filter(([, list]) => list.length > 0))).toEqual(Object.fromEntries(Object.entries(NEW_COLUMNS).map(([ref, list]) => [`${PREFIX}${ref}`, list])));
          // And over HTTP: every row Adminium hands out is the one it handed out before.
          const nowHttp = await all();
          const guests = nowHttp["customers"]!;
          expect(guests.length).toBeGreaterThan(40);
          for (const guest of guests) expect([guest.id, guest["full_name"] ?? null]).toEqual([guest.id, joined(guest["first_name"], guest["last_name"])]);
          // A stay that was there was paid nothing online: nothing taken or given back online, and what is due online
          // is what it still owes (it was not paid as it was booked).
          for (const stay of nowHttp["stays"]!) {
            const owed = Math.max(0, cents(stay["total"]) - cents(stay["paid"] ?? 0));
            expect([stay.id, cents(stay["taken_online"] ?? 0), cents(stay["refunded_online"] ?? 0), cents(stay["pay_due"] ?? 0), stay["online_kept"] ?? null]).toEqual([stay.id, 0, 0, owed, null]);
          }
          expect(guests.filter((guest) => guest["full_name"] !== null).length).toBeGreaterThan(40);
          // The law (0.3.5): every stay that was there reads its prices with tax added on top, takes no VAT out of any
          // price (none was typed with it), and the house's own answer is still to give.
          for (const stay of nowHttp["stays"]!) {
            expect([stay.id, String(stay["vat_in_prices"]), cents(stay["vat_fix"] ?? 0), stay["money_vat"] ?? null]).toEqual([stay.id, "0", 0, null]);
          }
          const settingsNow = nowHttp["settings"]![0]!;
          expect([settingsNow["tax_mode"] ?? null, settingsNow["set_up_at"] ?? null, String(settingsNow["vat_in_prices"] ?? "0")]).toEqual([null, null, "0"]);
          for (const [ref, list] of Object.entries(beforeHttp)) {
            const extra = NEW_COLUMNS[ref] ?? [];
            const trimmed = nowHttp[ref]!.map((found) => Object.fromEntries(Object.entries(found).filter(([column]) => !extra.includes(column))));
            const bools = yesNoColumns(ref);
            const said = (list2: Record<string, unknown>[]) => list2.map((found) => Object.fromEntries(Object.entries(found).map(([column, value]) => [column, bools.includes(column) && (value === 1 || value === 0) ? value === 1 : value])));
            expect(said(trimmed), `${ref} over HTTP`).toEqual(said(list));
          }
          // The new tables, with the manifest's columns, and nothing in them.
          for (const ref of NEW_TABLES) {
            const table = after[`${PREFIX}${ref}`];
            expect(table, `${PREFIX}${ref} exists`).toBeDefined();
            expect([ref, Object.keys(table!.columns).sort()]).toEqual([ref, TABLES.find((t) => t.ref === ref)!.columns.map((c) => c.ref).sort()]);
            expect([ref, table!.rows.length]).toEqual([ref, 0]);
          }
        }, 120_000);

        it("writes nothing in the consent log for a guest who was there: no yes was ever given", async () => {
          for (const guest of (await rows("customers")).slice(0, 5)) {
            const panel = ok(await staff.post<{ data: { declared: boolean; history: unknown[] } }>("/api/v1/consent/panel", { connectionId, table: tableIds[`${PREFIX}customers`]!, recordId: String(guest.id) })).data;
            expect([guest.id, panel.declared, panel.history]).toEqual([guest.id, true, []]);
          }
        }, 60_000);

        it(`still sends the confirmation to the guest on the do-not-email list, now that ${TO} says every email is service mail`, async () => {
          const sent = await reserveOnline(stopped, "2026-09-14", "2026-09-16");
          expect(sent).toEqual({ status: "sent", subject: expect.stringContaining(sent.ref), ref: sent.ref });
        }, 300_000);

        // ── one write on an old row ───────────────────────────────────────────

        it("keeps a given-back payment's link to the payment it returns to with its foreign key", async () => {
          const payments = (await raw())[`${PREFIX}payments`]!;
          expect(payments.constraints.filter((c) => /against_id/.test(c) && /payments/.test(c)).length, JSON.stringify(payments.constraints)).toBeGreaterThan(0);
        }, 60_000);

        it(`takes $10.00 more in cash from the guest checked in under ${FROM}: as a ${FROM} desk sends it, and the stay's money is what it was`, async () => {
          const was = await row("stays", made.inHouse);
          const paid = await pay(made.inHouse, { amount: 10, method: "cash" });
          // Nothing of a gift card on a cash payment: the new columns stay empty, and it settles as it always did.
          expect([paid["card_id"], paid["card_last4"], paid["card_balance_after"], paid["against_id"], Number(paid["settle_as"])]).toEqual([null, null, null, null, 0]);
          const now = await row("stays", made.inHouse);
          expect(money(now)).toEqual(money(was));
          expect([cents(now["paid"]), cents(now["balance"])]).toEqual([cents(was["paid"]) + 1000, cents(was["balance"]) - 1000]);
          // No code was typed on it and none is: nothing was taken off, by anybody.
          expect([now["discount"], now["room_discount"]].map((v) => cents(v ?? 0))).toEqual([0, 0]);
        }, 120_000);

        it.skipIf(!run.addOns)(`lets the guest checked in under ${FROM} pay $40.00 with a gift card: the card is emptied, the stay owes $40.00 less`, async () => {
          await learnTables();
          const schema = ok(await staff.get<{ model: { relations: { id: string; from: { tableId: string; columns: string[] } }[] } }>(`/api/v1/connections/${connectionId}/schema`));
          const actions = schema.model.relations.find((relation) => relation.from.tableId === tableIds["offers_card_actions"] && relation.from.columns.join() === "card_id")!.id;
          const card = ok(await staff.post<{ data: Row }>(dataOf("offers_gift_cards"), { values: { kind: "card" }, children: { [actions]: [{ values: { action: "issue", amount: 40, reason: "Sold at the desk", paid_by: "cash" } }] } }), 201).data;
          const code = String(ok(await staff.get<{ data: Row }>(`${dataOf("offers_gift_cards")}/${String(card.id)}`)).data["code"]);
          const was = await row("stays", made.inHouse);
          const paid = await pay(made.inHouse, { amount: 40, asked: 40, method: "gift_card", card_code: code });
          expect([cents(paid["amount"]), cents(paid["card_balance_after"]), paid["card_last4"], Number(paid["card_id"])]).toEqual([4000, 0, code.replace(/[^A-Za-z0-9]/g, "").slice(-4), Number(card.id)]);
          const now = await row("stays", made.inHouse);
          expect(money(now)).toEqual(money(was));
          expect([cents(now["paid"]), cents(now["balance"])]).toEqual([cents(was["paid"]) + 4000, cents(was["balance"]) - 4000]);
          expect(cents(ok(await staff.get<{ data: Row }>(`${dataOf("offers_gift_cards")}/${String(card.id)}`)).data["balance"])).toBe(0);
        }, 120_000);

        it(`leaves the stay checked out under ${FROM} closed and as it was`, async () => {
          const before2 = before[`${PREFIX}stays`]!.rows.find((found) => Number(found["id"]) === made.left)!;
          const refused = await staff.patch(`${data("stays")}/${String(made.left)}`, { values: { guests: 1 } });
          expect(refused.status, JSON.stringify(refused.body).slice(0, 400)).toBe(409);
          const after = (await raw())[`${PREFIX}stays`]!.rows.find((found) => Number(found["id"]) === made.left)!;
          expect(Object.fromEntries(Object.keys(before2).map((column) => [column, after[column]]))).toEqual(before2);
        }, 60_000);

        // ── the sample on update ──────────────────────────────────────────────

        it(`leaves the sample as ${FROM} added it: what the update and the desk made of it since counts with it`, async () => {
          const now = await sample();
          // The update added none (its rows are the same above); Adminium counts what it made for a sample's rows since,
          // so that they go with the sample.
          expect(now.loaded).toBe(true);
          expect(now.total).toBeGreaterThanOrEqual(sampleBefore.total);
          expect(now.total - sampleBefore.total).toBeLessThanOrEqual(5);
        }, 60_000);

        it("removes the sample afterwards, keeping what the desk itself moved", async () => {
          const removed = await staff.post<{ removed: number; kept: number }>("/api/v1/apps/hotel/sample-data/remove", { keepChanged: true });
          expect(removed.status, JSON.stringify(removed.body).slice(0, 800)).toBe(200);
          expect(removed.body.removed).toBeGreaterThan(0);
          expect((await sample()).loaded).toBe(false);
          const stays = (await rows("stays")).map((stay) => Number(stay.id));
          expect(stays).toContain(made.inHouse);
          expect(stays).toContain(made.left);
        }, 180_000);
      });
    });
  });
});
