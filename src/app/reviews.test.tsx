/**
 * The guests' reviews as the app holds them: the desk's "told them" tick, said only as a stay is made for a guest the
 * house knows and while it asks; the demo's review link, read and taken once; the counted words; and the manager's
 * Publish, held back for a review sent while reviews were not shown.
 */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { DemoAdminium } from "../demo/adminium.ts";
import { isolated } from "../reviews-module/index.ts";
import { DEMO_REVIEW_LINK, demoDeskReviews, readDemoLink, takeDemoLink } from "../demo/reviews.ts";
import { setLocale, trCount } from "../i18n/tr.ts";
import { mayPublish, okReviewLink, tabOf } from "../view/ReviewsPane.tsx";
import { howChecked, RoomTypeReviews, rvWords, type RvVals } from "../view/reviews.tsx";
import { blankNb, saveNb, toldReviews } from "./desk.ts";
import { HouseApp } from "./house.ts";
import { houseOf } from "./world.ts";

const demoSettings = () => ({ ...new DemoAdminium().world.settings() });

const tick = async (times = 8) => {
  for (let i = 0; i < times; i += 1) await new Promise((resolve) => setTimeout(resolve, 0));
};

async function deskHouse(asks: boolean) {
  const demo = new DemoAdminium();
  const settings = demo.world.settings();
  demo.world.update("settings", settings.id, { reviews_on: asks });
  const app = new HouseApp({ guest: demo.guest, desk: demo.desk }, "desk");
  await app.start();
  // The house and its stays are read on the first ask: asked until they are in.
  for (let i = 0; i < 200 && app.world() === null; i += 1) await new Promise((resolve) => setTimeout(resolve, 5));
  expect(app.world()).not.toBeNull();
  return { demo, app };
}

describe("the desk's tick: told the guest about the review e-mail", () => {
  it("counts only for a new stay, linked to a guest the house knows, while the house asks", async () => {
    const { app } = await deskHouse(true);
    const known = { customerId: 1 };
    app.go("newbooking", { editId: null, nb: { ...blankNb(app), told: true, link: "yes" } });
    expect(toldReviews(app, app.state.nb!, known)).toBe(true);
    expect(toldReviews(app, app.state.nb!, null)).toBe(false);
    expect(toldReviews(app, { ...app.state.nb!, link: "no" }, known)).toBe(false);
    expect(toldReviews(app, { ...app.state.nb!, told: false }, known)).toBe(false);
    // An edit never says it: the tick belongs to the stay's making.
    app.setState({ editId: 3 });
    expect(toldReviews(app, app.state.nb!, known)).toBe(false);
  });

  it("counts for nothing while the house asks nobody", async () => {
    const { app } = await deskHouse(false);
    app.go("newbooking", { editId: null, nb: { ...blankNb(app), told: true, link: "yes" } });
    expect(toldReviews(app, app.state.nb!, { customerId: 1 })).toBe(false);
  });

  it("starts unticked, and the booking sends told_reviews only when it counts", async () => {
    const { demo, app } = await deskHouse(true);
    expect(blankNb(app).told).toBe(false);
    const book = vi.spyOn(demo.desk, "book");
    const guest = demo.world.all("customers")[0]!;
    const type = demo.world.all("room_types")[0]!;
    const nb = { ...blankNb(app), first: String(guest["first_name"] ?? "Ada"), last: String(guest["last_name"] ?? "Marsh"), email: String(guest["email"]), type: String(type.id), told: true, link: "yes" as const };
    app.go("newbooking", { editId: null, nb });
    await saveNb(app, false, { customerId: guest.id }, undefined).catch(() => undefined);
    await tick();
    expect(book).toHaveBeenCalledTimes(1);
    expect(book.mock.calls[0]![0].values).toMatchObject({ told_reviews: true, customer_id: guest.id });
    book.mockClear();
    app.go("newbooking", { editId: null, nb: { ...nb, key: blankNb(app).key, told: false } });
    await saveNb(app, false, { customerId: guest.id }, undefined).catch(() => undefined);
    await tick();
    expect(book).toHaveBeenCalledTimes(1);
    expect(book.mock.calls[0]![0].values).not.toHaveProperty("told_reviews");
  });
});

describe("the demo's review link", () => {
  it("reads a departed stay's room type, takes one review waiting, and refuses a second", () => {
    const demo = new DemoAdminium();
    const stay = demo.world.all("stays").find((s) => s["status"] === "departed" && s["customer_id"] !== null && s["customer_id"] !== undefined)!;
    expect(stay).toBeDefined();
    const token = `${DEMO_REVIEW_LINK}${String(stay["ref"])}`;
    const type = demo.world.get("room_types", stay["room_type_id"] as number)!;
    expect(readDemoLink(demo.world, token)).toMatchObject({ open: true, reviewedAt: null, about: type["name"] });
    takeDemoLink(demo.world, token, { stars: 4, title: "Quiet", body: "Slept well." });
    expect(readDemoLink(demo.world, token).open).toBe(false);
    expect(() => takeDemoLink(demo.world, token, { stars: 1, title: null, body: null })).toThrow();
    const mine = demoDeskReviews(demo.world).reviews.find((r) => r["subject_key"] === String(stay.id))!;
    expect([mine["state"], mine["stars"], mine["about_key"]]).toEqual(["waiting", 4, String(stay["room_type_id"])]);
    expect(() => readDemoLink(demo.world, `${DEMO_REVIEW_LINK}nope`)).toThrow();
  });

  it("takes it as the house's mode says, and says where it went: on the site at once, or waiting", () => {
    const demo = new DemoAdminium();
    const stay = demo.world.all("stays").find((s) => s["status"] === "departed" && s["customer_id"] !== null && s["customer_id"] !== undefined)!;
    const settings = demo.world.settings();
    // One stay, its stamp cleared before each send, as three stays would be.
    const send = () => {
      demo.world.update("stays", stay.id, { reviewed_at: null });
      return takeDemoLink(demo.world, `${DEMO_REVIEW_LINK}${String(stay["ref"])}`, { stars: 5, title: null, body: "Lovely." });
    };
    demo.world.update("settings", settings.id, { reviews_public: true, reviews_publish: "hold" });
    expect(send()).toEqual({ state: "published" });
    // Checked first, or while the site shows no reviews: it waits, whatever the mode.
    demo.world.update("settings", settings.id, { reviews_publish: "check" });
    expect(send()).toEqual({ state: "waiting" });
    demo.world.update("settings", settings.id, { reviews_public: false, reviews_publish: "open" });
    expect(send()).toEqual({ state: "waiting" });
  });
});

describe("the reviews' words", () => {
  it("count in each language's own forms", () => {
    setLocale("en-US");
    expect([trCount("{n} review|{n} reviews", 1, { n: "1" }), trCount("{n} review|{n} reviews", 3, { n: "3" })]).toEqual(["1 review", "3 reviews"]);
    // The count picks the form, whatever digits fill it in.
    expect(rvWords("block.count", { n: "٢" }, 2)).toBe("٢ reviews");
    expect(howChecked()).toBe("Every review is from a guest who stayed with us, sent from their own booking's e-mail or account.");
  });

  it("keep a guest's name apart from the sentence around it, so an Arabic one keeps the name's full stop in place", () => {
    // The module isolates the name itself; the house's words set it in once, as given.
    setLocale("ar-EG");
    const said = rvWords("form.promiseChecked", { name: isolated("Agnes P.") });
    setLocale("en-US");
    expect(said).toContain("“⁨Agnes P.⁩”");
    expect(said).not.toContain("⁨⁨");
    // Nothing else is touched: a count stays as it was given.
    expect(rvWords("block.count", { n: "3" }, 3)).toBe("3 reviews");
  });

  it("show a room type's block with its totals and the link to all of them", async () => {
    setLocale("en-US");
    const demo = new DemoAdminium();
    const type = demo.world.all("room_types")[0]!;
    const rv = { source: demo.guest.reviews(), locale: "en-US", blockOn: true, allHref: "/reviews", goAll: () => undefined } as unknown as RvVals;
    expect(() => renderToStaticMarkup(<RoomTypeReviews rv={rv} typeId={String(type.id)} />)).not.toThrow();
  });
});

describe("the manager's reviews", () => {
  const review = (at: string) => ({ id: 1, state: "waiting", submitted_at: at });
  it("may publish only while the site shows reviews, and only one sent since they were shown", () => {
    expect(mayPublish(null, review("2026-07-01T00:00:00Z"))).toBe(false);
    expect(mayPublish({ reviews_public: false }, review("2026-07-01T00:00:00Z"))).toBe(false);
    expect(mayPublish({ reviews_public: true, reviews_public_since: null }, review("2026-07-01T00:00:00Z"))).toBe(true);
    expect(mayPublish({ reviews_public: true, reviews_public_since: "2026-07-10T00:00:00Z" }, review("2026-07-01T00:00:00Z"))).toBe(false);
    expect(mayPublish({ reviews_public: true, reviews_public_since: "2026-07-10T00:00:00Z" }, review("2026-07-11T00:00:00Z"))).toBe(true);
  });

  it("reads the switches as SQLite and MySQL answer them, 1 and 0", () => {
    expect(mayPublish({ reviews_public: 0 }, review("2026-07-01T00:00:00Z"))).toBe(false);
    expect(mayPublish({ reviews_public: 1, reviews_public_since: null }, review("2026-07-01T00:00:00Z"))).toBe(true);
    const base = demoSettings();
    expect(houseOf({ ...base, reviews_on: 1, reviews_public: 0 }).reviews).toMatchObject({ asks: true, shown: false });
    expect(houseOf({ ...base, reviews_on: 0, reviews_public: 1 }).reviews).toMatchObject({ asks: false, shown: true });
    // A row from before the reviews: asks nobody, shows what Forms serves.
    const { reviews_on: _on, reviews_public: _public, ...before } = base;
    expect(houseOf(before).reviews).toMatchObject({ asks: false, shown: true });
  });

  it("sorts a review onto Forms' own tab, and offers guests only an https link", () => {
    expect([tabOf({ id: 1, state: "published" }), tabOf({ id: 1, state: "hidden" }), tabOf({ id: 1, state: "waiting" })]).toEqual(["published", "hidden", "waiting"]);
    expect([okReviewLink(""), okReviewLink("https://g.page/r/wren"), okReviewLink("http://g.page/r/wren"), okReviewLink("javascript:alert(1)")]).toEqual([true, true, false, false]);
  });
});
