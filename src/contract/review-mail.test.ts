/**
 * THE HOUSE ASKS A GUEST HOW THEIR STAY WAS.
 *
 * On each engine, the house installed with Forms & surveys and its sample at 09:05 on Tuesday 28 July 2026 in
 * Bellhaven. Stays reserved through the guest site's own door (and one taken at the desk), checked in and out by the
 * desk on the day. Then:
 *
 *   - the sample adds no review, so none can reach a live total;
 *   - a new install asks nobody (the settings row is the owner's own: no seed may fill it), and shows reviews;
 *   - while it asks nobody, a stay checked out queues no review e-mail;
 *   - asking, a stay checked out queues the request at 10:00 the day after its check-out and the reminder four days
 *     after that, both about its room type;
 *   - a stay whose box said "Don't ask me to review this stay" queues none;
 *   - a stay taken at the desk queues none, unless the desk ticked "Told about the review e-mail" for a known guest;
 *   - at the request's hour the e-mail goes out with its review link, "we publish good reviews and bad alike" (the
 *     site shows reviews) and Adminium's stop link (made only on a public https address, which the house is given
 *     while the requests go out: with none, Adminium sends no review mail at all); the guest site's own door reads it (the room
 *     type's name), takes one review (with a title) into Forms & surveys, waiting, and stamps the stay; a second is
 *     refused; published, the guest site's reviews read it, and the desk's Reviews screen lists it;
 *   - once the stay is reviewed, the reminder is never sent;
 *   - how new reviews go out: a new install checks each one first (taken, it waits, and the page is told so); in
 *     "publish at once, hold flagged ones" a review goes up at once and into the totals, and one the filter flags
 *     waits with the filter's reason, which the desk's door reads;
 *   - Delete, with a reason, is Adminium's Admin's: the house's manager is not offered it and is refused; deleted, a
 *     review leaves the totals, and its stay can't be reviewed again;
 *   - while the site shows no reviews the guest site's key reads none, a review taken then stays private, and nobody
 *     can publish it, not even once the site shows reviews again.
 *
 * It runs with `ADMINIUM_CONTRACT=1` where a built Adminium and a built Forms & surveys are, and says why it skipped
 * otherwise. Its ports start at `CONTRACT_PORT_BASE` + 300, three an engine.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import type { Row } from "../data/wire.ts";
import { ENGINES, missing, missingAddOn, ok, PORTS_PER_ENGINE, until, type Engine } from "../testing/contract-harness.ts";
import { ADMIN, standUp, type Mail, type Stand } from "../testing/contract-stand.ts";

const why = missing() ?? missingAddOn("forms");
if (why !== null && process.env["ADMINIUM_REQUIRE_CONTRACT"] === "1") throw new Error(`the review mail contract must run here, and cannot: ${why}`);
const PORT_BASE = Number(process.env["CONTRACT_PORT_BASE"] ?? 8470) + 300;
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const TODAY = "2026-07-28";
/** 10:00 in Bellhaven in summer (UTC-4), `days` after a day. */
const tenAfter = (day: string, days: number) => Date.parse(`${day}T14:00:00Z`) + days * DAY;
const REQUEST = /How was your stay at/;
const REMINDER = /One last question about your stay at/;
/** A live house's public https address: the only kind Adminium makes a review mail's stop link on. */
const PUBLIC_ORIGIN = "https://wrenhouse.example";
const plain = (html: string) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/&#0*39;|&#x0*27;|&apos;/gi, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ");

describe.skipIf(why !== null)(`the review e-mail${why === null ? "" : ` — skipped: ${why}`}`, () => {
  ENGINES.forEach(([engine, available], index) => {
    describe.skipIf(!available)(`on ${engine}`, () => {
      let stand: Stand;
      const mail = (who: string) => `${who}.review.${engine}@wrenhouse.dev`;
      const settings = async (): Promise<Row> => (await stand.rows("settings"))[0]!;
      const patch = async (ref: string, id: unknown, values: Record<string, unknown>) => ok(await stand.staff.patch(`${stand.data(ref)}/${String(id)}`, { values }));
      const reviewMails = async (stay: Row): Promise<Row[]> => (await stand.rows("messages")).filter((m) => m["stay_id"] === stay.id && String(m["kind"]).startsWith("review-"));
      const inbox = async () => (await (await fetch(`${stand.server.sink}/messages`)).json()) as Mail[];
      const garden = async (): Promise<Row> => (await stand.rows("room_types")).find((t) => t["name"] === "Garden double")!;

      /** A stay for tonight, reserved on the guest site through its own door (a guest the address makes). */
      const reserved = async (who: string, more: Record<string, unknown> = {}): Promise<Row> => {
        const guest = await stand.guestOf();
        const made = await guest.reserve(
          { values: { room_type_id: (await garden()).id, arrive: TODAY, depart: "2026-07-29", guests: 1, first_name: who.replace(/^./, (c) => c.toUpperCase()), last_name: "Marsh", email: mail(who), language: "en-US", ...more }, children: { stay_extras: [] } },
          `${who}-${engine}-review`.replace(/[^A-Za-z0-9]/g, "").padEnd(43, "r").slice(0, 64),
        );
        return stand.one("stays", made.data.id);
      };
      /** Checked in to a ready room of its type, settled and checked out by the desk: the stay as it is after. */
      const stayed = async (stay: Row): Promise<Row> => {
        const { desk } = await stand.deskOf();
        const closed = new Set((await stand.rows("room_closures")).filter((c) => c["active"] !== false && c["active"] !== 0).map((c) => c["room_id"]));
        const busy = new Set((await stand.rows("stays")).filter((s) => s["status"] === "in_house").map((s) => s["room_id"]));
        // A room of its type that is free: made ready first if the last guest left it to be cleaned.
        const free = (await stand.rows("rooms")).filter((r) => r["room_type_id"] === stay["room_type_id"] && !closed.has(r.id) && !busy.has(r.id));
        const room = free.find((r) => r["status"] === "ready") ?? free[0]!;
        if (room["status"] !== "ready") await desk.setRoom(room.id, { status: "ready" });
        await desk.checkIn(stay.id, room.id);
        const owing = await stand.one("stays", stay.id);
        if (Number(owing["balance"]) > 0) await desk.recordPayment(stay.id, { kind: "taken", amount: Number(owing["balance"]).toFixed(2), method: "card" });
        await desk.checkOut(stay.id);
        return stand.one("stays", stay.id);
      };

      beforeAll(async () => {
        stand = await standUp(engine as Engine, PORT_BASE + index * PORTS_PER_ENGINE, `hotel_review_mail_${engine}${process.env["CONTRACT_DB_SUFFIX"] ?? ""}`, { addOns: ["forms"] });
      }, 900_000);

      afterAll(async () => {
        await stand?.server.stop();
      });

      it("adds no review with the sample, so no sample review ever counts in a live total", async () => {
        // Only the website's demo shows sample reviews (`src/demo/reviews.ts`); an install's sample has none.
        expect(await stand.rows("forms_reviews")).toEqual([]);
        expect(await stand.rows("forms_review_totals")).toEqual([]);
      });

      it("starts asking nobody and showing reviews, and queues nothing for a stay checked out while it asks nobody", async () => {
        const row = await settings();
        expect([row["reviews_on"], row["reviews_public"], row["reviews_public_since"] ?? null]).toEqual([false, true, null]);
        // How new reviews go out: checked first, on every install (no seed can write the settings row), not yet answered.
        expect([row["reviews_publish"], row["reviews_publish_asked"] ?? null]).toEqual(["check", null]);
        const stay = await stayed(await reserved("ada"));
        expect([stay["status"], stay["channel"]]).toEqual(["departed", "online"]);
        await new Promise((resolve) => setTimeout(resolve, 3_000));
        expect(await reviewMails(stay)).toEqual([]);
      }, 300_000);

      let asked: Row;
      it("asking, queues the request and the reminder about the stay's room type, at the hours they are due", async () => {
        await patch("settings", (await settings())["id"], { reviews_on: true });
        // The e-mails' "alike" mark, worked out by the save that turned asking on (the site shows reviews).
        expect(Number((await settings())["reviews_shown"])).toBe(1);
        asked = await stayed(await reserved("bea"));
        expect([asked["status"], asked["channel"], Number(asked["review_ask"]), asked["review_ask_from"] === null]).toEqual(["departed", "online", 1, false]);
        const queued = await until(async () => {
          const found = await reviewMails(asked);
          return found.length === 2 ? found : undefined;
        }, "the review request and its reminder queued", 60_000);
        expect(queued.map((m) => [m["kind"], Date.parse(String(m["due"])), m["status"]]).sort()).toEqual(
          [
            ["review-reminder", tenAfter(TODAY, 5), "queued"],
            ["review-request", tenAfter(TODAY, 1), "queued"],
          ].sort(),
        );
      }, 300_000);

      /** Three more, checked out today: their requests go out with Bea's, and each is answered under another setting. */
      const later = {} as Record<"fay" | "gus" | "hal", Row>;
      it("asks three more guests, whose reviews come under the other settings", async () => {
        for (const who of ["fay", "gus", "hal"] as const) {
          later[who] = await stayed(await reserved(who));
          await until(async () => ((await reviewMails(later[who])).length === 2 ? true : undefined), `${who}'s review request and reminder`, 60_000);
        }
      }, 300_000);

      it("queues none for a stay whose box said no", async () => {
        const stay = await stayed(await reserved("cy", { no_review_request: true }));
        expect([stay["no_review_request"] === true || stay["no_review_request"] === 1, Number(stay["review_ask"])]).toEqual([true, 0]);
        // Long enough for a producer to have queued one, if it would.
        await new Promise((resolve) => setTimeout(resolve, 5_000));
        expect(await reviewMails(stay)).toEqual([]);
      }, 300_000);

      it("queues none for a stay taken at the desk, unless the desk told a known guest about the review e-mail", async () => {
        const { desk } = await stand.deskOf();
        const type = await garden();
        const book = async (who: string, more: Record<string, unknown>) => {
          const body = { values: { room_type_id: type.id, arrive: TODAY, depart: "2026-07-29", guests: 1, first_name: who, last_name: "Desk", email: mail(who.toLowerCase()), language: "en-US", ...more }, children: { stay_extras: [] } };
          const quote = await desk.quote(body);
          const made = await desk.book({ ...body, expect: { total: Number(quote.data["total"]).toFixed(2) }, clientKey: `${who}${engine}desk`.padEnd(43, "d").slice(0, 64) });
          return stand.one("stays", made.data.id);
        };
        const plainDesk = await stayed(await book("Dot", {}));
        expect([plainDesk["channel"], Number(plainDesk["review_ask"])]).toEqual(["desk", 0]);
        // A guest the house knows (an earlier stay made their account), linked and told, as the desk's tick sends it.
        const known = (await stand.rows("customers")).find((c) => c["email"] === mail("ada"))!;
        const told = await stayed(await book("Ada", { email: mail("ada"), customer_id: known.id, told_reviews: true }));
        expect([told["channel"], told["customer_id"], told["told_reviews"] === true || told["told_reviews"] === 1, Number(told["review_ask"])]).toEqual(["desk", known.id, true, 1]);
        await until(async () => ((await reviewMails(told)).length === 2 ? true : undefined), "the told stay's review request and reminder", 60_000);
        await new Promise((resolve) => setTimeout(resolve, 3_000));
        expect(await reviewMails(plainDesk)).toEqual([]);
      }, 300_000);

      it("sends the request at its hour; the guest site's door reads its link, takes one review, waiting, with its title", async () => {
        const before = await stand.mailCount();
        // Adminium sends a review mail only with a stop link, and makes one only on a public https address, as a live
        // house's is: set before the hour comes (the sender may run at once, and skips a mail it can't give one for
        // good); the stand's own address comes back once the requests are out (fay's, gus's and hal's too).
        ok(await stand.staff.put("/api/v1/settings/email", { publicOrigin: PUBLIC_ORIGIN }));
        let sent: Mail;
        try {
          await stand.server.setClock(tenAfter(TODAY, 1) + 60_000);
          // A day on: the staff session has run out, as a person's would; signed in again.
          await stand.staff.signIn(ADMIN.email, ADMIN.password);
          sent = await until(async () => (await inbox()).find((m) => m.to.includes(mail("bea")) && REQUEST.test(m.subject)), "the review request in the sink", 180_000);
          for (const who of ["fay", "gus", "hal"]) await until(async () => (await inbox()).find((m) => m.to.includes(mail(who)) && REQUEST.test(m.subject)), `${who}'s review request`, 180_000);
        } finally {
          ok(await stand.staff.put("/api/v1/settings/email", { publicOrigin: stand.server.base }));
        }
        expect(await stand.mailCount()).toBeGreaterThan(before);
        expect(plain(sent.html)).toContain("Garden double");
        // The stop link, and never the line to write instead: a mail that could carry none is not sent at all.
        expect(plain(sent.html)).toContain("Stop review requests");
        expect(plain(sent.html)).not.toContain("Don't want these?");
        // The site shows reviews, so the e-mail says the house publishes good and bad alike.
        expect(plain(sent.html)).toContain("We publish good reviews and bad alike.");
        const token = /\/review#([A-Za-z0-9_.-]{40,})/.exec(sent.html)?.[1];
        expect(token, sent.html.slice(0, 2000)).toBeDefined();
        const guest = await stand.guestOf();
        const open = await guest.readReviewLink!(token!);
        expect([open.open, open.reviewedAt, open.about]).toEqual([true, null, "Garden double"]);
        // Checked first: it waits, and the page is told so.
        expect(await guest.sendReviewLink!(token!, { stars: 5, title: "Birdsong all night", body: "Quiet, and the garden door is lovely." })).toEqual({ state: "waiting" });
        await expect(guest.sendReviewLink!(token!, { stars: 1, title: null, body: null })).rejects.toBeTruthy();
        const review = await until(async () => (await stand.rows("forms_reviews")).find((r) => String(r["subject_key"]) === String(asked.id)), "the review in Forms", 30_000);
        expect([review["state"], Number(review["stars"]), review["title"], review["about_name"], String(review["about_key"])]).toEqual(["waiting", 5, "Birdsong all night", "Garden double", String(asked["room_type_id"])]);
        expect((await stand.one("stays", asked.id))["reviewed_at"]).not.toBeNull();
        // Published, the guest site's door reads it and its room type's totals, and the desk's Reviews screen lists it.
        await patch("forms_reviews", review["id"], { state: "published" });
        const about = String(asked["room_type_id"]);
        expect(await guest.reviews!().totals(about)).toEqual(expect.objectContaining({ count: 1, sum: 5 }));
        const { publishableKey } = (await (await fetch(`${stand.server.base}/apps/hotel/customer/surface-config.json`)).json()) as { publishableKey: string };
        const where = encodeURIComponent(JSON.stringify({ column: "about_key", op: "eq", value: about }));
        const read = await fetch(`${stand.server.base}/api/v1/public/records/forms_reviews?where=${where}&order=submitted_at.desc&limit=10`, { headers: { authorization: `Bearer ${publishableKey}`, origin: stand.server.base } });
        expect(read.status).toBe(200);
        const published = ((await read.json()) as { data: Row[] }).data;
        expect(published.map((r) => [Number(r["stars"]), r["title"], r["body"]])).toEqual([[5, "Birdsong all night", "Quiet, and the garden door is lovely."]]);
        const { desk } = await stand.deskOf();
        const listed = await desk.reviews();
        expect(listed?.reviews.map((r) => [r["state"], r["title"]])).toEqual([["published", "Birdsong all night"]]);
      }, 300_000);

      it("never sends the reminder once the stay is reviewed", async () => {
        await stand.server.setClock(tenAfter(TODAY, 5) + 60_000);
        await stand.staff.signIn(ADMIN.email, ADMIN.password);
        const reminder = await until(async () => {
          const found = (await reviewMails(asked)).find((m) => m["kind"] === "review-reminder");
          return found !== undefined && found["status"] !== "queued" ? found : undefined;
        }, "the reminder to leave the queue", 180_000);
        expect(reminder["status"], JSON.stringify(reminder)).not.toBe("sent");
        expect((await inbox()).filter((m) => m.to.includes(mail("bea")) && REMINDER.test(m.subject))).toEqual([]);
      }, 300_000);

      /** The link in the request e-mail one of the three got (it went out with Bea's). */
      const linkOf = async (who: "fay" | "gus" | "hal"): Promise<string> => {
        const sent = (await inbox()).find((m) => m.to.includes(mail(who)) && REQUEST.test(m.subject));
        const link = /\/review#([A-Za-z0-9_.-]{40,})/.exec(sent?.html ?? "")?.[1] ?? "";
        expect(link, `${who}'s request`).not.toBe("");
        return link;
      };
      const reviewOf = async (stay: Row): Promise<Row> => until(async () => (await stand.rows("forms_reviews")).find((r) => String(r["subject_key"]) === String(stay.id)), `the review of stay ${String(stay.id)}`, 30_000);
      const setHouse = async (values: Record<string, unknown>) => patch("settings", (await settings())["id"], values);
      const totals = async (count: number) =>
        until(async () => {
          const now = await (await stand.guestOf()).reviews().totals(null);
          return (now?.count ?? 0) === count ? (now ?? { count: 0, sum: 0 }) : undefined;
        }, `the house's totals at ${String(count)}`, 30_000);

      let flagged: Row;
      it("publishes at once where the house says so, into the totals, and holds one the filter flags, saying why", async () => {
        await setHouse({ reviews_publish: "hold" });
        const guest = await stand.guestOf();
        expect(await guest.sendReviewLink(await linkOf("fay"), { stars: 4, title: null, body: "Warm room, and breakfast was early enough for the ferry." })).toEqual({ state: "published" });
        expect((await reviewOf(later.fay))["state"]).toBe("published");
        expect([(await totals(2)).count, (await totals(2)).sum]).toEqual([2, 9]);
        expect(await guest.sendReviewLink(await linkOf("gus"), { stars: 5, title: null, body: "BEST HOTEL ON THE WHOLE HARBOUR, EVERY SINGLE TIME" })).toEqual({ state: "waiting" });
        flagged = await reviewOf(later.gus);
        expect(flagged["state"]).toBe("waiting");
        const { desk } = await stand.deskOf();
        const fay = String((await reviewOf(later.fay)).id);
        const holds = await desk.reviewHolds([String(flagged.id), fay]);
        expect(holds.get(String(flagged.id))).toEqual({ id: String(flagged.id), reasons: ["shouting"], private: null, mode: "hold", held: true });
        expect(holds.get(fay)).toMatchObject({ private: null, mode: "hold", held: false });
      }, 300_000);

      it("deletes a review for good with a reason: Adminium's Admin's to do, never the house's manager's", async () => {
        const manager = await stand.person("hotel-manager", mail("lea"), "Lea M.");
        expect(await manager.desk.mayDeleteReviews()).toBe(false);
        await expect(manager.desk.deleteReview(flagged.id, "looks-fake")).rejects.toMatchObject({ status: 403 });
        expect((await stand.rows("forms_reviews")).some((r) => String(r.id) === String(flagged.id))).toBe(true);
        expect(await (await stand.deskOf()).desk.mayDeleteReviews()).toBe(true);
        // A fresh page whose first call is the Delete: the door takes the session's write token itself.
        const { desk } = await stand.deskOf(undefined, { fresh: true });
        await desk.deleteReview(flagged.id, "looks-fake");
        expect((await stand.rows("forms_reviews")).some((r) => String(r.id) === String(flagged.id))).toBe(false);
        // A published one leaves the totals with it, and its stay can't be reviewed again.
        const fay = await reviewOf(later.fay);
        await desk.deleteReview(fay.id, "author-asked");
        expect([(await totals(1)).count, (await totals(1)).sum]).toEqual([1, 5]);
        await expect((await stand.guestOf()).sendReviewLink(await linkOf("fay"), { stars: 2, title: null, body: "Again." })).rejects.toBeTruthy();
        expect((await stand.rows("forms_reviews")).some((r) => String(r["subject_key"]) === String(later.fay.id))).toBe(false);
      }, 300_000);

      it("while the site shows none: the key reads none, a review taken then stays private, for good", async () => {
        await setHouse({ reviews_public: false });
        const guest = await stand.guestOf();
        expect(await guest.reviews().totals(null)).toBeNull();
        expect(await guest.sendReviewLink(await linkOf("hal"), { stars: 3, title: null, body: "Fine, the lift was slow." })).toEqual({ state: "waiting" });
        const kept = await reviewOf(later.hal);
        const { desk } = await stand.deskOf();
        expect((await desk.reviewHolds([String(kept.id)])).get(String(kept.id))).toMatchObject({ private: "site-off", held: false });
        const publish = () => stand.staff.patch(`${stand.data("forms_reviews")}/${String(kept.id)}`, { values: { state: "published" } });
        expect((await publish()).status).toBe(403);
        await setHouse({ reviews_public: true });
        expect((await publish()).status).toBe(403);
        expect((await reviewOf(later.hal))["state"]).toBe("waiting");
      }, 300_000);
    });
  });
});
