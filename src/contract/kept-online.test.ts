/**
 * WHAT THE EMAILS SAY OF MONEY PAID ONLINE, AND WHAT A FINISHED STAY STILL TAKES.
 *
 * On SQLite, Postgres and MySQL, this build with Invoices & Receipts and its sample, on Tuesday 28 July 2026. The guests
 * are the house's own (Adminium mails nobody of a sample). Two days' notice: a stay from 20 August is cancelled at no
 * charge until 18 August, 15:00; one from 29 July was past that time as it was booked.
 *
 *   - nothing paid online: cancelling costs nothing, and a late cancellation charges nothing, money by transfer or not;
 *   - paid online: until when nothing, and what the house keeps after it; or that this time is over, when it was over as
 *     the dates were set: at the booking, or as they were changed;
 *   - late, or not come, with money held online: no "Nothing is charged", in the preview line neither;
 *   - a finished stay takes the company on its folio and the folio's e-mail, and nothing else; a cancelled one is never
 *     thanked for staying.
 *
 * It runs with `ADMINIUM_CONTRACT=1` where a built Adminium and a built Invoices & Receipts are, and says why it skipped
 * otherwise. Its ports start at `CONTRACT_PORT_BASE` + 390, three an engine.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import type { Row } from "../data/wire.ts";
import { ENGINES, missing, missingAddOn, PORTS_PER_ENGINE, until, type Engine } from "../testing/contract-harness.ts";
import { ADMIN, standUp, type Mail, type Stand } from "../testing/contract-stand.ts";

const why = missing() ?? missingAddOn("invoices");
if (why !== null && process.env["ADMINIUM_REQUIRE_CONTRACT"] === "1") throw new Error(`the contract of money kept online must run here, and cannot: ${why}`);
const PORT_BASE = Number(process.env["CONTRACT_PORT_BASE"] ?? 8470) + 390;
const FREE = "Cancelling costs nothing";
const OPEN = "You can cancel at no charge until";
const OVER = "That time is over";
const KEPT = "The hotel keeps what you paid online unless it refunds it";
const NOTHING = "Nothing is charged";
const MOVED = /dates have changed/i;
const OFF = /is cancelled/;

describe.skipIf(why !== null)(`money paid online, and kept${why === null ? "" : ` — skipped: ${why}`}`, () => {
  ENGINES.forEach(([engine, available], index) => {
    describe.skipIf(!available)(`on ${engine}`, { timeout: 300_000 }, () => {
      let stand: Stand;
      let n = 0;
      /** A stay of the house's own guest, in the first kind of room that has one left. */
      const book = async (arrive: string, depart: string): Promise<Row> => {
        const { desk } = await stand.deskOf();
        for (const type of await stand.rows("room_types")) {
          n += 1;
          const made = await desk
            .book({
              values: { room_type_id: type.id, arrive, depart, guests: 1, first_name: `Guest ${String(n)}`, last_name: "Marsh", email: `kept${String(n)}.${engine}@wrenhouse.dev`, language: "en-US" },
              children: { stay_extras: [] },
              clientKey: `kept-${engine}-${String(n)}-${"k".repeat(30)}`,
            })
            .catch((error: unknown) => {
              if (/no room/.test(String(error))) return null;
              throw error;
            });
          if (made !== null) return stand.one("stays", made.data.id);
        }
        throw new Error(`no room from ${arrive}`);
      };
      /** A payment as a payment service leaves it on the stay. */
      const online = async (id: unknown, amount: string) => {
        const made = await stand.staff.post(stand.data("payments"), { values: { stay_id: id, kind: "taken", method: "online", amount } });
        expect(made.status, JSON.stringify(made.body).slice(0, 400)).toBeLessThan(300);
      };
      /** The next e-mail with this subject to a guest, after what `act` does. */
      const after = async (stay: Row, subject: RegExp, act: () => Promise<unknown>): Promise<Mail> => {
        const theirs = async () => ((await (await fetch(`${stand.server.sink}/messages`)).json()) as Mail[]).filter((m) => m.to.includes(String(stay["email"])) && subject.test(m.subject));
        const had = (await theirs()).length;
        await act();
        return until(async () => (await theirs())[had], `an e-mail ${String(subject)} to ${String(stay["email"])}`, 150_000);
      };
      const marks = async (id: unknown) => {
        const row = await stand.one("stays", id);
        return ["cancel_plain", "cancel_open", "cancel_over", "to_come"].map((c) => (row[c] === null || row[c] === undefined ? null : Number(row[c])));
      };

      beforeAll(async () => {
        stand = await standUp(engine as Engine, PORT_BASE + index * PORTS_PER_ENGINE, `hotel_kept_online_${engine}${process.env["CONTRACT_DB_SUFFIX"] ?? ""}`, { addOns: ["invoices"] });
      }, 600_000);
      afterAll(async () => {
        await stand?.server.stop();
      });

      it("says cancelling costs nothing while nothing is paid online, and until when once something is", async () => {
        const { desk } = await stand.deskOf();
        const stay = await book("2026-08-20", "2026-08-24");
        expect(await marks(stay.id)).toEqual([1, null, null, 1]);
        const plain = await after(stay, MOVED, () => desk.edit(stay.id, { depart: "2026-08-23" }));
        expect([plain.html.includes(FREE), plain.html.includes(OPEN), plain.html.includes(OVER)]).toEqual([true, false, false]);
        await online(stay.id, "120.00");
        expect(await marks(stay.id)).toEqual([null, 1, null, 1]);
        const paid = await after(stay, MOVED, () => desk.edit(stay.id, { depart: "2026-08-22" }));
        expect([paid.html.includes(FREE), paid.html.includes(OPEN), paid.html.includes(OVER)]).toEqual([false, true, false]);
        expect(paid.html).toContain("we keep what you paid online");
      });

      it("says that the time is over where it was over as the stay was booked, and keeps the money of a late cancellation", async () => {
        const { desk } = await stand.deskOf();
        const stay = await book("2026-07-29", "2026-08-01");
        await online(stay.id, "100.00");
        expect(await marks(stay.id)).toEqual([null, null, 1, 1]);
        const moved = await after(stay, MOVED, () => desk.edit(stay.id, { depart: "2026-07-31" }));
        expect([moved.html.includes(FREE), moved.html.includes(OPEN), moved.html.includes(OVER)]).toEqual([false, false, true]);
        const off = await after(stay, OFF, () => desk.cancel(stay.id, "guest_asked"));
        expect([off.html.includes(KEPT), off.html.includes(NOTHING)]).toEqual([true, false]);
      });

      it("keeps only what came online: part by transfer says so, and a transfer alone is charged nothing", async () => {
        const { desk } = await stand.deskOf();
        const part = await book("2026-07-29", "2026-07-31");
        await online(part.id, "50.00");
        await desk.recordPayment(part.id, { kind: "taken", amount: "40.00", method: "transfer" });
        const mixed = await after(part, OFF, () => desk.cancel(part.id, "guest_asked"));
        expect([mixed.html.includes(KEPT), mixed.html.includes(NOTHING)]).toEqual([true, false]);
        const hand = await book("2026-07-29", "2026-07-31");
        await desk.recordPayment(hand.id, { kind: "taken", amount: "40.00", method: "transfer" });
        const plain = await after(hand, OFF, () => desk.cancel(hand.id, "guest_asked"));
        expect([plain.html.includes(KEPT), plain.html.includes(NOTHING)]).toEqual([false, true]);
      });

      it("takes the folio's e-mail and company on a stay that has left, and nothing else; a cancelled stay is never thanked", async () => {
        const front = await stand.person("hotel-front-desk", `kept.front.${engine}@wrenhouse.dev`, "Nell Marsh");
        const patch = (id: unknown, values: Record<string, unknown>) => front.caller.patch<Row>(`${stand.data("stays")}/${String(id)}`, { values });
        const left = (await stand.rows("stays")).find((s) => s["status"] === "departed")!;
        for (const values of [{ email: "other@wrenhouse.dev" }, { last_name: "Other" }, { arrive: "2026-07-01" }, { bill_to: "A Ltd", email: "other@wrenhouse.dev" }]) {
          expect((await patch(left.id, values)).status, JSON.stringify(values)).toBeGreaterThanOrEqual(400);
        }
        expect((await patch(left.id, { bill_to: "Brennan Boats Ltd" })).status).toBe(200);
        expect((await patch(left.id, { folio_sent_at: "2026-07-28T09:10:00Z" })).status).toBe(200);
        const off = await book("2026-08-24", "2026-08-26");
        expect((await patch(off.id, { folio_sent_at: "2026-07-28T09:10:00Z" })).status).toBe(403);
        await front.desk.cancel(off.id, "guest_asked");
        expect((await patch(off.id, { folio_sent_at: "2026-07-28T09:10:00Z" })).status).toBe(403);
        expect((await stand.one("stays", off.id))["folio_sent_at"]).toBeNull();
      });

      it("keeps the money of a guest who does not come, and never says that nothing is charged", async () => {
        const { desk } = await stand.deskOf();
        const stay = await book("2026-07-28", "2026-07-30");
        await online(stay.id, "70.00");
        await stand.server.setClock(Date.parse("2026-07-28T20:30:00Z"));
        const missed = await after(stay, /missed you/i, () => desk.noShow(stay.id));
        expect([missed.html.includes(KEPT), missed.html.includes(NOTHING)]).toEqual([true, false]);
      });

      it("says that the time is over when it ran out between the booking and a change of dates", async () => {
        const stay = await book("2026-08-20", "2026-08-23");
        await online(stay.id, "90.00");
        expect(await marks(stay.id)).toEqual([null, 1, null, 1]);
        await stand.server.setClock(Date.parse("2026-08-19T12:00:00Z"));
        await stand.staff.signIn(ADMIN.email, ADMIN.password);
        const { desk } = await stand.deskOf();
        const moved = await after(stay, MOVED, () => desk.edit(stay.id, { depart: "2026-08-22" }));
        expect([moved.html.includes(OPEN), moved.html.includes(OVER)]).toEqual([false, true]);
        expect(await marks(stay.id)).toEqual([null, null, 1, 1]);
      });
    });
  });
});
