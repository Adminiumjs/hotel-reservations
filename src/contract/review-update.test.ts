/**
 * THE LAST RELEASE (0.3.11) UPDATED IN PLACE TO THE REVIEW REQUESTS.
 *
 * On SQLite, Postgres and MySQL, the released package (`CONTRACT_FROM_0311`: the bytes from downloads.adminium.dev,
 * checked against RELEASES.json) installed with its sample at 09:05 on Tuesday 28 July 2026 in Bellhaven. Before
 * the update, a guest in the house checked out by the desk; another still in the house. Then THIS build, as a house
 * updates it, Forms & surveys connected as it updates: refused until the manager's new rights on Forms' reviews are
 * allowed. After it:
 *
 *   - nothing is queued for a stay from before: no review e-mail at all;
 *   - the new settings read their defaults: asking nobody, showing reviews, shown since never set;
 *   - a stay from before is never asked (no `review_ask_from`), even checked out after the update with asking on;
 *   - 0.3.11 kept no reviews, and the update adds none;
 *   - a stay reserved after the update, with asking on, is asked once it is checked out.
 *
 * It runs with `ADMINIUM_CONTRACT=1` where a built Adminium, a built Forms & surveys and the released package are,
 * and says why it skipped otherwise. Its ports start at `CONTRACT_PORT_BASE` + 330, three an engine.
 */
import { readFileSync } from "node:fs";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import type { Row } from "../data/wire.ts";
import { addOnBundle, appBundle, earlierBundle, earlierMissing, ENGINES, missing, missingAddOn, ok, PORTS_PER_ENGINE, until, type Engine } from "../testing/contract-harness.ts";
import { standUp, type Stand } from "../testing/contract-stand.ts";

const base = missing() ?? missingAddOn("forms");
if (base !== null && process.env["ADMINIUM_REQUIRE_CONTRACT"] === "1") throw new Error(`the review update contract must run here, and cannot: ${base}`);
const why = base ?? earlierMissing("CONTRACT_FROM_0311");
if (why !== null && process.env["ADMINIUM_REQUIRE_CONTRACT"] === "1") throw new Error(`the review update contract must run here, and cannot: ${why}`);
const PORT_BASE = Number(process.env["CONTRACT_PORT_BASE"] ?? 8470) + 330;
const TODAY = "2026-07-28";

describe.skipIf(why !== null)(`0.3.11 updated to the review requests${why === null ? "" : ` — skipped: ${why}`}`, () => {
  ENGINES.forEach(([engine, available], index) => {
    describe.skipIf(!available)(`on ${engine}`, () => {
      let stand: Stand;
      const settings = async (): Promise<Row> => (await stand.rows("settings"))[0]!;
      const reviewMails = async (): Promise<Row[]> => (await stand.rows("messages")).filter((m) => String(m["kind"]).startsWith("review-"));
      /** Settled and checked out by the desk: the stay as it is after. */
      const checkedOut = async (stay: Row): Promise<Row> => {
        const { desk } = await stand.deskOf();
        const owing = await stand.one("stays", stay.id);
        if (Number(owing["balance"]) > 0) await desk.recordPayment(stay.id, { kind: "taken", amount: Number(owing["balance"]).toFixed(2), method: "card" });
        await desk.checkOut(stay.id);
        return stand.one("stays", stay.id);
      };

      let leftBefore: Row;
      let inHouse: Row;
      let from: string;

      beforeAll(async () => {
        const earlier = earlierBundle(process.env["CONTRACT_FROM_0311"]!);
        from = earlier.version;
        stand = await standUp(engine as Engine, PORT_BASE + index * PORTS_PER_ENGINE, `hotel_review_update_${engine}${process.env["CONTRACT_DB_SUFFIX"] ?? ""}`, { app: earlier });
        // On 0.3.11: two guests of the sample in the house; one settles and leaves, the other stays on.
        const [first, second] = (await stand.rows("stays")).filter((s) => s["status"] === "in_house" && s["customer_id"] !== null);
        leftBefore = await checkedOut(first!);
        expect(leftBefore["status"]).toBe("departed");
        inHouse = second!;

        // THIS build, as a house updates it, with Forms & surveys staged and connected as it updates.
        const forms = addOnBundle("forms");
        const stagedForms = await stand.staff.post(`/api/v1/add-ons/upload?expectedSha512=${encodeURIComponent(forms.integrity)}`, forms.buffer);
        expect([200, 201], JSON.stringify(stagedForms.body).slice(0, 800)).toContain(stagedForms.status);
        // This build as the next version a house would download: the same bytes, one patch number on.
        const manifest = JSON.parse(readFileSync(new URL("../../manifest.json", import.meta.url), "utf8")) as { version: string };
        const [major, minor, patch] = manifest.version.split(".").map(Number) as [number, number, number];
        const app = appBundle({ manifest: `${JSON.stringify({ ...manifest, version: `${String(major)}.${String(minor)}.${String(patch + 1)}` }, null, 2)}\n` });
        const staged = await stand.staff.post(`/api/v1/apps/upload?expectedSha512=${encodeURIComponent(app.integrity)}`, app.buffer);
        expect([200, 201], JSON.stringify(staged.body).slice(0, 800)).toContain(staged.status);
        const plan = ok(await stand.staff.post<{ plan: { checksum: string; installable: boolean; problems: unknown[] } }>("/api/v1/apps/plan", { key: app.key, version: app.version, connectionId: stand.connectionId })).plan;
        expect([plan.installable, plan.problems]).toEqual([true, []]);
        // Not allowed to let the manager read and answer Forms' reviews, the update is refused and changes nothing.
        const unasked = await stand.staff.post<{ error: { details?: { reason?: string } } }>("/api/v1/apps/hotel/update", { planChecksum: plan.checksum, publicAccess: true, publicWider: true, roleGrants: true, addOns: [{ key: forms.key, version: forms.version }] });
        expect([unasked.status, unasked.body.error.details?.reason], JSON.stringify(unasked.body).slice(0, 800)).toEqual([422, "ROLE_TABLES_WIDER"]);
        const reply = await stand.staff.post<{ from: string; to: string; app: { rules?: { skipped: unknown[] } } }>("/api/v1/apps/hotel/update", {
          planChecksum: plan.checksum,
          publicAccess: true,
          publicWider: true,
          roleGrants: true,
          roleTables: true,
          addOns: [{ key: forms.key, version: forms.version }],
        });
        expect(reply.status, JSON.stringify(reply.body).slice(0, 1500)).toBe(200);
        expect(JSON.stringify(reply.body.app.rules?.skipped ?? [])).toBe("[]");
        expect([reply.body.from, reply.body.to]).toEqual([from, app.version]);
      }, 900_000);

      afterAll(async () => {
        await stand?.server.stop();
      });

      it("queues nothing for a stay from before, and reads the new settings' defaults", async () => {
        expect(from).toBe("0.3.11");
        expect(await reviewMails()).toEqual([]);
        const row = await settings();
        expect([row["reviews_on"], row["reviews_public"], row["reviews_public_since"] ?? null]).toEqual([false, true, null]);
        for (const stay of [leftBefore, inHouse]) {
          const now = await stand.one("stays", stay.id);
          expect([now["review_ask_from"] ?? null, Number(now["review_ask"] ?? 0), now["reviewed_at"] ?? null]).toEqual([null, 0, null]);
        }
      });

      it("adds no review: 0.3.11 kept none", async () => {
        expect(await stand.rows("forms_reviews")).toEqual([]);
      });

      it("never asks a stay from before, even checked out after the update with asking on; asks one reserved after", async () => {
        ok(await stand.staff.patch(`${stand.data("settings")}/${String((await settings())["id"])}`, { values: { reviews_on: true } }));
        const leftAfter = await checkedOut(inHouse);
        expect([leftAfter["status"], Number(leftAfter["review_ask"])]).toEqual(["departed", 0]);
        const garden = (await stand.rows("room_types")).find((t) => t["name"] === "Garden double")!;
        const made = await (await stand.guestOf()).reserve(
          { values: { room_type_id: garden.id, arrive: TODAY, depart: "2026-07-29", guests: 1, first_name: "Cy", last_name: "Marsh", email: `cy.update.${engine}@wrenhouse.dev`, language: "en-US" }, children: { stay_extras: [] } },
          `cy${engine}update`.padEnd(43, "u").slice(0, 64),
        );
        const { desk } = await stand.deskOf();
        const busy = new Set((await stand.rows("stays")).filter((s) => s["status"] === "in_house").map((s) => s["room_id"]));
        const closed = new Set((await stand.rows("room_closures")).filter((c) => c["active"] !== false && c["active"] !== 0).map((c) => c["room_id"]));
        const free = (await stand.rows("rooms")).filter((r) => r["room_type_id"] === garden.id && !busy.has(r.id) && !closed.has(r.id));
        const room = free.find((r) => r["status"] === "ready") ?? free[0]!;
        if (room["status"] !== "ready") await desk.setRoom(room.id, { status: "ready" });
        await desk.checkIn(made.data.id, room.id);
        const after = await checkedOut(await stand.one("stays", made.data.id));
        expect([after["channel"], Number(after["review_ask"])]).toEqual(["online", 1]);
        const queued = await until(async () => {
          const found = (await reviewMails()).filter((m) => m["stay_id"] === after.id);
          return found.length === 2 ? found : undefined;
        }, "the new stay's review request and reminder", 60_000);
        expect(queued.map((m) => m["kind"]).sort()).toEqual(["review-reminder", "review-request"]);
        expect((await reviewMails()).filter((m) => m["stay_id"] !== after.id)).toEqual([]);
      }, 300_000);
    });
  });
});
