/**
 * The house's legal texts on the guest site, on the demo's Adminium: the band links only the pages written, after the
 * footer and outside every slot; a legal page draws the house's small Markdown as text; "How your contract is made"
 * stands before the contract button and on the terms page, from the house's facts only; the version shown goes with
 * the reservation; a version that moved while the guest reserved is said, read again, and the next press takes the new
 * one. And Today warns the manager of what the texts still need.
 */
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";

import { DemoAdminium } from "../demo/adminium.ts";
import { PEOPLE } from "../demo/desk.ts";
import { Scenes } from "../demo/scenes.ts";
import { OverlaysView } from "../view/OverlaysView.tsx";
import { setLocale } from "../i18n/tr.ts";
import { GuestView } from "../view/GuestView.tsx";
import { HouseApp } from "./house.ts";
import { legalNeeds, lawCard } from "./law.ts";
import { stepsFor } from "./legal.ts";
import { renderVals } from "./vals/base.ts";

type V = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

const tick = async (times = 8) => {
  for (let i = 0; i < times; i += 1) await new Promise((resolve) => setTimeout(resolve, 0));
};
const text = (html: string) => html.replace(/<[^>]+>/g, "").replace(/[⁦-⁩]/g, "");

afterEach(() => setLocale("en-US"));

/** The demo's guest site, its legal texts as `texts` (null: Wren House's samples, version 1). */
async function site(texts: Record<string, string> | null = null, lang = "en-US") {
  const demo = new DemoAdminium();
  if (texts !== null) demo.engine.legal.publish({ legal_notice: "", privacy: "", terms: "", ...texts }, demo.world.now - 3 * 3_600_000);
  const app = new HouseApp({ guest: demo.guest }, "guest", { lang });
  await app.start();
  const settle = async () => {
    for (let i = 0; i < 6; i += 1) {
      renderVals(app);
      await tick();
    }
  };
  await settle();
  const html = () => renderToString(<GuestView v={renderVals(app)} />);
  return { demo, app, settle, html, v: () => renderVals(app) as V };
}

/** The reserve card, a Garden double, Mon 3 → Wed 5 Aug, two people, the form filled. */
async function reserving(texts: Record<string, string> | null = null) {
  const s = await site(texts);
  const garden = s.demo.world.all("room_types").find((t) => t["name"] === "Garden double")!;
  s.app.setState({ search: { arrive: "2026-08-03", depart: "2026-08-05", guests: 2 }, pickedType: String(garden.id), form: { ...s.app.state.form, first: "Elin", last: "Marsh", email: "elin.marsh@example.com" } });
  s.app.go("reserve");
  await s.settle();
  return s;
}

describe("the legal band", () => {
  it("links each page the house has written, after the footer, outside every slot", async () => {
    const { html } = await site();
    const page = html();
    const band = /<nav class="wh-band"[^>]*>.*?<\/nav>/s.exec(page)?.[0] ?? "";
    expect(band).toContain('data-kit-band=""');
    expect(text(band)).toBe("Legal noticeTermsPrivacy");
    expect(band).not.toContain("data-slot");
    expect(page.indexOf('data-slot="footer"')).toBeLessThan(page.indexOf("data-kit-band"));
    // A real link: its own address in a browser (`legal/terms` under the mount), a plain click the house's navigation.
    expect(band).toMatch(/<a href="[^"]*"[^>]*class="wh-band-link"/);
  });

  it("never links a page the house has not written, and is not there at all with none written", async () => {
    const some = await site({ terms: "## Rooms\nOurs." });
    expect(text(/<nav class="wh-band"[^>]*>.*?<\/nav>/s.exec(some.html())?.[0] ?? "")).toBe("Terms");
    expect(some.v()["footLegal"]).toEqual([{ label: "Terms", to: "terms" }]);
    const none = await site({});
    expect(none.html()).not.toContain("data-kit-band");
    expect(none.v()["footLegal"]).toEqual([]);
  });

  it("names the pages in the page's language", async () => {
    const { html } = await site(null, "de-DE");
    expect(text(/<nav class="wh-band"[^>]*>.*?<\/nav>/s.exec(html())?.[0] ?? "")).toBe("ImpressumAGBDatenschutz");
  });
});

describe("a legal page", () => {
  it("draws the house's own text as text: its headings under the page's title, its lists and safe links, never markup", async () => {
    const s = await site({ privacy: "## What we keep\n- Your name\n- <script>alert(1)</script>\n\n[Write to us](mailto:stay@wrenhouse.example) or [here](javascript:alert(1))" });
    s.app.openLegal("privacy");
    await s.settle();
    const page = s.html();
    const main = /<section class="wh-legal-page".*?<\/section>/s.exec(page)?.[0] ?? "";
    expect(main).toContain('<h1 class="wh-legal-title">Privacy</h1>');
    expect(main).toContain('<h2 class="wh-legal-h">What we keep</h2>');
    expect(main).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(main).not.toContain("<script");
    expect(main).toContain('href="mailto:stay@wrenhouse.example"');
    expect(main).not.toContain(`href="javascript:`);
    // A rules screen: the house's faces, only the header and footer slots.
    expect(page).toContain("data-kit-rules-main");
  });

  it("is reached at legal/<page>, says so when a page is not written, and shows how the contract is made on the terms page", async () => {
    const s = await site({ privacy: "Kept." });
    s.app.openLegal("terms");
    await s.settle();
    const v = s.v();
    expect([v["showLegal"], v["lg"].writtenOn, v["lg"].stepsOn]).toEqual([true, false, true]);
    const page = s.html();
    expect(page).toContain("Wren House has not written this page yet.");
    expect(text(/<section class="wh-steps".*?<\/section>/s.exec(page)?.[0] ?? "")).toContain("How your contract is made");
    s.app.openLegal("withdrawal");
    await s.settle();
    expect([s.v()["showLegal"], s.v()["show404"]]).toEqual([false, true]);
  });
});

describe("how the contract is made", () => {
  it("says only what the house's facts hold: a booking, kept, the e-mail while the house sends one, the site's languages", () => {
    const facts = { emailsOn: true, page: { name: "Your reservation" } };
    const steps = stepsFor(facts);
    expect(steps.missing).toEqual([]);
    expect(steps.title).toBe("How your contract is made");
    expect(steps.steps).toContain("Press “Book and pay”. This makes your booking binding.");
    expect(steps.steps[steps.steps.length - 1]).toBe("We confirm your booking by e-mail.");
    expect(steps.stored).toContain("We keep the text of your contract after it is made.");
    expect(steps.stored).toContain("“Your reservation”");
    expect(steps.codes).toBeNull();
    // A house that sends no e-mails never says the e-mail carries the contract.
    const quiet = stepsFor({ emailsOn: false, page: { name: "Your reservation" } });
    expect(quiet.steps.join(" ")).not.toContain("by e-mail");
    expect(quiet.stored).not.toContain("e-mail");
  });

  it("stands before the contract button on the reserve card, folded to its title, with the terms and privacy linked", async () => {
    const { html } = await reserving();
    const page = html();
    expect(page).toMatch(/<details class="wh-steps wh-steps--fold" data-legal="contract-steps"><summary class="wh-steps-sum">How your contract is made<\/summary>/);
    expect(page.indexOf('data-legal="contract-steps"')).toBeLessThan(page.indexOf("data-kit-contract"));
    expect(text(/<p class="wh-accept".*?<\/p>/s.exec(page)?.[0] ?? "")).toBe("Read our Terms and Privacy before you book.");
    expect(page.indexOf('data-legal="accept"')).toBeLessThan(page.indexOf("data-kit-contract"));
  });

  it("reads in German on a German page", () => {
    setLocale("de-DE");
    expect(stepsFor({ emailsOn: true, page: { name: "Ihre Reservierung" } }).title).toBe("So kommt Ihr Vertrag zustande");
  });
});

describe("the version a reservation was made under", () => {
  it("goes with the reservation: the version shown, accepted now, not assumed", async () => {
    const s = await reserving();
    expect(s.app.legalTexts().version).toBe(1);
    await s.app.reserve(false);
    const stay = s.demo.world.all("stays").find((row) => row["email"] === "elin.marsh@example.com")!;
    expect(stay["legal_version"]).toMatch(/^lgv_/);
    expect(stay["terms_accepted_at"]).toEqual(new Date(s.demo.world.now).toISOString());
    expect(stay["legal_assumed"]).toBeNull();
  });

  it("is refused once it moved: nothing reserved, the texts read again, the line said, and the next press takes the new one", async () => {
    const s = await reserving();
    // Published three hours ago, while this tab still shows version 1: past the two hours a replaced version is taken.
    s.demo.engine.legal.publish({ terms: "## Rooms\nNew words." }, s.demo.world.now - 3 * 3_600_000);
    await s.app.reserve(false);
    expect(s.demo.world.all("stays").some((row) => row["email"] === "elin.marsh@example.com")).toBe(false);
    expect([s.app.state.rvAnswer?.kind, s.app.state.rvBusy, s.app.legalTexts().version]).toEqual(["terms", false, 2]);
    await s.settle();
    const alert = /<div id="rv-terms-moved" role="alert"[^>]*>.*?<\/div>/s.exec(s.html())?.[0] ?? "";
    expect(text(alert)).toContain("Our legal texts changed while you were reserving. Nothing is reserved yet");
    expect(text(alert)).toContain("“Book and pay”");
    await s.app.reserve(false);
    const stay = s.demo.world.all("stays").find((row) => row["email"] === "elin.marsh@example.com")!;
    expect(stay["legal_version"]).toBe(s.demo.engine.legal.newest()!.id);
  });

  it("is taken for two hours after the version it showed was replaced (a tab left open)", async () => {
    const s = await reserving();
    s.demo.engine.legal.publish({ terms: "New." }, s.demo.world.now - 30 * 60_000);
    await s.app.reserve(false);
    const stay = s.demo.world.all("stays").find((row) => row["email"] === "elin.marsh@example.com")!;
    expect([stay["legal_version"], s.app.state.rvAnswer]).toEqual(["lgv_demo0000000000000000000001", null]);
  });

  it("is not sent while nothing is published, and the reservation is made as before", async () => {
    const demo = new DemoAdminium();
    expect(demo.engine.legal.stamp(undefined)).toMatchObject({ legal_assumed: true });
    const empty = new (demo.engine.legal.constructor as new (w: unknown, t: null) => typeof demo.engine.legal)(demo.world, null);
    expect(empty.read()).toMatchObject({ version: null, texts: {} });
    expect(empty.stamp(undefined)).toEqual({});
  });
});

describe("Today's legal needs", () => {
  it("lists what the house's texts still lack for the manager, and where they are written; nothing for the front desk", async () => {
    const demo = new DemoAdminium();
    demo.engine.legal.publish({ legal_notice: "", privacy: "" });
    demo.desk.person = PEOPLE.manager;
    const app = new HouseApp({ desk: demo.desk }, "desk", { lang: "en-US" });
    await app.start();
    for (let i = 0; i < 4; i += 1) {
      legalNeeds(app);
      await tick();
    }
    expect(legalNeeds(app)).toEqual(["legalNotice", "privacy"]);
    // lawCard reads the house; give it the world it needs.
    const w = app.world();
    if (w !== null) {
      const card = lawCard(app, w) as V;
      expect([card["lawOn"], card["needsOn"]]).toEqual([true, true]);
      expect(card["needs"].map((n: V) => n.text)).toEqual(["Your guest site has no legal notice yet.", "Your guest site has no privacy notice yet."]);
      expect(card["needsWhere"]).toBe("Write them in Adminium: Studio › Legal texts.");
    }
    demo.desk.person = PEOPLE.desk;
    const desk = new HouseApp({ desk: demo.desk }, "desk", { lang: "en-US" });
    await desk.start();
    for (let i = 0; i < 4; i += 1) {
      legalNeeds(desk);
      await tick();
    }
    expect(legalNeeds(desk)).toEqual([]);
  });
});

describe("changing the dates of a reservation", () => {
  it("is a contract press: the kit's button in the law's words, never the amount, the new total beside it, unavailable until priced", async () => {
    const s = await site();
    await new Scenes(s.app, s.demo).shortcuts["move-nadia"]!();
    for (let i = 0; i < 8; i += 1) {
      renderVals(s.app);
      await tick();
    }
    const html = renderToString(<OverlaysView v={renderVals(s.app)} />);
    const button = /<button[^>]*data-kit-contract[^>]*>(.*?)<\/button>/s.exec(html);
    expect(button?.[0]).toContain("wh-contract--sheet");
    expect(text(button?.[1] ?? "")).toBe("Book and pay");
    expect(button?.[0]).not.toContain('aria-disabled="true"');
    expect(text(/<div data-legal="contract-total"[^>]*>.*?<\/div>/s.exec(html)?.[0] ?? "")).toMatch(/^New total\$[\d,]+\.\d{2}$/);
    expect(html.indexOf('data-legal="contract-total"')).toBeLessThan(html.indexOf("data-kit-contract"));
    // The same dates as booked: nothing to price, the button says so without being natively disabled.
    s.app.setState({ chg: { ...s.app.state.chg!, arrive: s.app.stay(s.app.state.chg!.id)!.arrive, depart: s.app.stay(s.app.state.chg!.id)!.depart } });
    const same = renderToString(<OverlaysView v={renderVals(s.app)} />);
    const idle = /<button[^>]*data-kit-contract[^>]*>/.exec(same)?.[0] ?? "";
    expect(idle).toContain('aria-disabled="true"');
    expect(idle).not.toMatch(/\sdisabled=""/);
  });
});
