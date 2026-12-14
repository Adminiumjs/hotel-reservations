/**
 * THE LAST RELEASE (0.3.12) UPDATED IN PLACE TO HOW NEW REVIEWS GO OUT.
 *
 * On SQLite, Postgres and MySQL, the released package (`CONTRACT_FROM_0312`: the bytes from downloads.adminium.dev,
 * checked against RELEASES.json) installed with Forms & surveys and its sample at 09:05 on Tuesday 28 July 2026 in
 * Bellhaven, asking guests for a review. Before the update a guest reserved on the guest site stayed a night and
 * sent their review (waiting, as 0.3.12 takes every one); another guest reserved and is in the house. Then THIS
 * build, as a house updates it. After it:
 *
 *   - the new settings read their defaults: an updated house checks each new review first, the note offering
 *     "publish at once" not yet answered; asking and showing are as the owner left them;
 *   - the review from before keeps its state and its words, and Adminium keeps no reason of its filter's for it;
 *   - nothing new is queued for the reviewed stay;
 *   - the stay in flight, checked out after the update, is asked as before, and its review waits (checked first),
 *     the guest told so, with Adminium's note of how it was taken.
 *
 * It runs with `ADMINIUM_CONTRACT=1` where a built Adminium, a built Forms & surveys and the released package are,
 * and says why it skipped otherwise. Its ports start at `CONTRACT_PORT_BASE` + 330, three an engine.
 */
import { readFileSync } from "node:fs";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import type { Row } from "../data/wire.ts";
import { appBundle, earlierBundle, earlierMissing, ENGINES, missing, missingAddOn, ok, PORTS_PER_ENGINE, until, type Engine } from "../testing/contract-harness.ts";
import { ADMIN, standUp, type Mail, type Stand } from "../testing/contract-stand.ts";

const base = missing() ?? missingAddOn("forms");
if (base !== null && process.env["ADMINIUM_REQUIRE_CONTRACT"] === "1") throw new Error(`the review update contract must run here, and cannot: ${base}`);
const why = base ?? earlierMissing("CONTRACT_FROM_0312");
if (why !== null && process.env["ADMINIUM_REQUIRE_CONTRACT"] === "1") throw new Error(`the review update contract must run here, and cannot: ${why}`);
const PORT_BASE = Number(process.env["CONTRACT_PORT_BASE"] ?? 8470) + 330;
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const TODAY = "2026-07-28";
/** 10:00 in Bellhaven in summer (UTC-4), `days` after a day. */
const tenAfter = (day: string, days: number) => Date.parse(`${day}T14:00:00Z`) + days * DAY;
const REQUEST = /How was your stay at/;
/** A live house's public https address: the only kind Adminium makes a review mail's stop link on. */
const PUBLIC_ORIGIN = "https://wrenhouse.example";

describe.skipIf(why !== null)(`0.3.12 updated to how new reviews go out${why === null ? "" : ` — skipped: ${why}`}`, () => {
  ENGINES.forEach(([engine, available], index) => {
    describe.skipIf(!available)(`on ${engine}`, () => {
      let stand: Stand;
      const mail = (who: string) => `${who}.update.${engine}@wrenhouse.dev`;
      const settings = async (): Promise<Row> => (await stand.rows("settings"))[0]!;
      const reviewMails = async (stay: Row): Promise<Row[]> => (await stand.rows("messages")).filter((m) => m["stay_id"] === stay.id && String(m["kind"]).startsWith("review-"));
      const inbox = async () => (await (await fetch(`${stand.server.sink}/messages`)).json()) as Mail[];
      const reviewOf = async (stay: Row): Promise<Row> => until(async () => (await stand.rows("forms_reviews")).find((r) => String(r["subject_key"]) === String(stay.id)), `the review of stay ${String(stay.id)}`, 30_000);

      /** A stay for tonight, reserved on the guest site through its own door. */
      const reserved = async (who: string): Promise<Row> => {
        const garden = (await stand.rows("room_types")).find((t) => t["name"] === "Garden double")!;
        const made = await (await stand.guestOf()).reserve(
          { values: { room_type_id: garden.id, arrive: TODAY, depart: "2026-07-29", guests: 1, first_name: who.replace(/^./, (c) => c.toUpperCase()), last_name: "Marsh", email: mail(who), language: "en-US" }, children: { stay_extras: [] } },
          `${who}${engine}update`.padEnd(43, "u").slice(0, 64),
        );
        return stand.one("stays", made.data.id);
      };
      /** Checked in to a free room of its type (made ready first). */
      const checkedIn = async (stay: Row): Promise<Row> => {
        const { desk } = await stand.deskOf();
        const busy = new Set((await stand.rows("stays")).filter((s) => s["status"] === "in_house").map((s) => s["room_id"]));
        const closed = new Set((await stand.rows("room_closures")).filter((c) => c["active"] !== false && c["active"] !== 0).map((c) => c["room_id"]));
        const free = (await stand.rows("rooms")).filter((r) => r["room_type_id"] === stay["room_type_id"] && !busy.has(r.id) && !closed.has(r.id));
        const room = free.find((r) => r["status"] === "ready") ?? free[0]!;
        if (room["status"] !== "ready") await desk.setRoom(room.id, { status: "ready" });
        await desk.checkIn(stay.id, room.id);
        return stand.one("stays", stay.id);
      };
      /** Settled and checked out by the desk: the stay as it is after. */
      const checkedOut = async (stay: Row): Promise<Row> => {
        const { desk } = await stand.deskOf();
        const owing = await stand.one("stays", stay.id);
        if (Number(owing["balance"]) > 0) await desk.recordPayment(stay.id, { kind: "taken", amount: Number(owing["balance"]).toFixed(2), method: "card" });
        await desk.checkOut(stay.id);
        return stand.one("stays", stay.id);
      };
      /** At the hour a stay's request is due: the link in it, as the guest got it. */
      const linkAt = async (who: string, at: number): Promise<string> => {
        // Adminium sends a review mail only with a stop link, made only on a public https address, as a live house's
        // is: set before the hour comes (the sender may run at once, and skips a mail it can't give one for good); the
        // stand's own address comes back once the request is out.
        ok(await stand.staff.put("/api/v1/settings/email", { publicOrigin: PUBLIC_ORIGIN }));
        let sent: Mail;
        try {
          await stand.server.setClock(at + 60_000);
          // A day on: the staff session has run out, as a person's would; signed in again.
          await stand.staff.signIn(ADMIN.email, ADMIN.password);
          sent = await until(async () => (await inbox()).find((m) => m.to.includes(mail(who)) && REQUEST.test(m.subject)), `${who}'s review request in the sink`, 180_000);
        } finally {
          ok(await stand.staff.put("/api/v1/settings/email", { publicOrigin: stand.server.base }));
        }
        const link = /\/review#([A-Za-z0-9_.-]{40,})/.exec(sent.html)?.[1] ?? "";
        expect(link, sent.html.slice(0, 1000)).not.toBe("");
        return link;
      };

      let reviewedBefore: Row;
      let before: Row;
      let inFlight: Row;
      let from: string;

      beforeAll(async () => {
        const earlier = earlierBundle(process.env["CONTRACT_FROM_0312"]!);
        from = earlier.version;
        stand = await standUp(engine as Engine, PORT_BASE + index * PORTS_PER_ENGINE, `hotel_review_update_${engine}${process.env["CONTRACT_DB_SUFFIX"] ?? ""}`, { app: earlier, addOns: ["forms"] });
        // On 0.3.12, asking: Ada stays a night and reviews it (waiting); Cy arrives and is still in the house.
        ok(await stand.staff.patch(`${stand.data("settings")}/${String((await settings())["id"])}`, { values: { reviews_on: true } }));
        reviewedBefore = await checkedOut(await checkedIn(await reserved("ada")));
        inFlight = await checkedIn(await reserved("cy"));
        const token = await linkAt("ada", tenAfter(TODAY, 1));
        await (await stand.guestOf()).sendReviewLink(token, { stars: 4, title: "Before the update", body: "Quiet room, kind people." });
        before = await reviewOf(reviewedBefore);
        expect(before["state"]).toBe("waiting");

        // THIS build as the next version a house would download: the same bytes, one patch number on.
        const manifest = JSON.parse(readFileSync(new URL("../../manifest.json", import.meta.url), "utf8")) as { version: string };
        const [major, minor, patch] = manifest.version.split(".").map(Number) as [number, number, number];
        const app = appBundle({ manifest: `${JSON.stringify({ ...manifest, version: `${String(major)}.${String(minor)}.${String(patch + 1)}` }, null, 2)}\n` });
        const staged = await stand.staff.post(`/api/v1/apps/upload?expectedSha512=${encodeURIComponent(app.integrity)}`, app.buffer);
        expect([200, 201], JSON.stringify(staged.body).slice(0, 800)).toContain(staged.status);
        const plan = ok(await stand.staff.post<{ plan: { checksum: string; installable: boolean; problems: unknown[] } }>("/api/v1/apps/plan", { key: app.key, version: app.version, connectionId: stand.connectionId })).plan;
        expect([plan.installable, plan.problems]).toEqual([true, []]);
        const reply = await stand.staff.post<{ from: string; to: string; app: { rules?: { skipped: unknown[] } } }>("/api/v1/apps/hotel/update", { planChecksum: plan.checksum, publicAccess: true, publicWider: true, roleGrants: true, roleTables: true });
        expect(reply.status, JSON.stringify(reply.body).slice(0, 1500)).toBe(200);
        expect(JSON.stringify(reply.body.app.rules?.skipped ?? [])).toBe("[]");
        expect([reply.body.from, reply.body.to]).toEqual([from, app.version]);
      }, 900_000);

      afterAll(async () => {
        await stand?.server.stop();
      });

      it("reads the new settings' defaults: checks each first, the note not yet answered; asking and showing as they were", async () => {
        expect(from).toBe("0.3.12");
        const row = await settings();
        expect([row["reviews_on"], row["reviews_public"], row["reviews_publish"], row["reviews_publish_asked"] ?? null]).toEqual([true, true, "check", null]);
      });

      it("keeps the review from before as it was, with no reason of the filter's, and queues nothing new for its stay", async () => {
        const now = await reviewOf(reviewedBefore);
        for (const column of ["state", "stars", "title", "body", "shown_name", "about_key", "submitted_at", "hide_reason", "reply"]) expect(now[column], column).toEqual(before[column]);
        const { desk } = await stand.deskOf();
        // Adminium may keep a note of how it was taken (a review sent on this engine before the update); never a reason.
        const hold = (await desk.reviewHolds([String(now.id)])).get(String(now.id));
        expect(hold === undefined ? null : [hold.reasons, hold.private]).toEqual(hold === undefined ? null : [[], null]);
        expect((await reviewMails(reviewedBefore)).map((m) => m["kind"]).sort()).toEqual(["review-reminder", "review-request"]);
      });

      it("asks the stay in flight as before; its review waits, checked first, and the guest is told so", async () => {
        const left = await checkedOut(inFlight);
        expect([left["status"], Number(left["review_ask"])]).toEqual(["departed", 1]);
        const token = await linkAt("cy", tenAfter(TODAY, 2));
        expect(await (await stand.guestOf()).sendReviewLink(token, { stars: 5, title: null, body: "Lovely garden." })).toEqual({ state: "waiting" });
        const taken = await reviewOf(left);
        expect(taken["state"]).toBe("waiting");
        const { desk } = await stand.deskOf();
        expect((await desk.reviewHolds([String(taken.id)])).get(String(taken.id))).toMatchObject({ private: null, mode: "check", held: false });
      }, 300_000);
    });
  });
});
