/**
 * The law in the guest site and the desk's card, on the demo's Adminium: the
 * contract button's words in every language and never with the amount, the
 * total above it, the no-withdrawal line while the EU parts show, prices with
 * VAT inside told as such (the server's figures, labelled), the conversion's
 * arithmetic, and a page given an Adminium that serves none of it (an install
 * still on 0.3.4) reading as it always did.
 */
import { renderToString } from "react-dom/server";
import { BUTTON_WORDS, NO_WITHDRAWAL as KIT_NO_WITHDRAWAL } from "@adminiumjs/legal-kit";
import { contractLabelProblem } from "@adminiumjs/skin-kit";
import { afterEach, describe, expect, it } from "vitest";

import { HouseApp } from "../app/house.ts";
import { lawAsks, lawCard, priceRows, withVat } from "../app/law.ts";
import { renderVals } from "../app/vals/base.ts";
import { priceNote, vatInside } from "../app/vat.ts";
import { houseOf } from "../app/world.ts";
import { DemoAdminium } from "../demo/adminium.ts";
import { PEOPLE } from "../demo/desk.ts";
import { LOCALE_TAGS } from "../i18n/locales.ts";
import { setLocale } from "../i18n/tr.ts";
import { ContractButton } from "../view/ContractButton.tsx";
import { GuestView } from "../view/GuestView.tsx";
import { BOOK_AND_PAY, euOn, NO_WITHDRAWAL } from "./texts.ts";

const tick = async (times = 8) => {
  for (let i = 0; i < times; i += 1) await new Promise((resolve) => setTimeout(resolve, 0));
};
type V = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

afterEach(() => setLocale("en-US"));

/** The demo's guest site on the reserve card: a Garden double, Mon 3 → Wed 5 Aug, two people, the form filled. */
async function reserving(settings: Record<string, unknown> = {}, lang = "en-US") {
  const demo = new DemoAdminium();
  const s = demo.world.settings();
  demo.world.update("settings", s.id, settings);
  // What Adminium works out of the settings row on its write: whether the EU parts show, whether prices include VAT.
  demo.world.settle();
  const app = new HouseApp({ guest: demo.guest }, "guest", { lang });
  await app.start();
  await tick();
  const garden = demo.world.all("room_types").find((t) => t["name"] === "Garden double")!;
  app.setState({ search: { arrive: "2026-08-03", depart: "2026-08-05", guests: 2 }, pickedType: String(garden.id), form: { ...app.state.form, first: "Elin", last: "Marsh", email: "elin.marsh@example.com" } });
  app.go("reserve");
  for (let i = 0; i < 6; i += 1) {
    renderVals(app);
    await tick();
  }
  const html = () => renderToString(<GuestView v={renderVals(app)} />);
  return { demo, app, rv: () => renderVals(app)["rv"] as V, html };
}

/** The contract button's own markup, out of the page. */
const button = (html: string) => /<button[^>]*data-kit-contract[^>]*>(.*?)<\/button>/s.exec(html)?.[1] ?? "";
const text = (html: string) => html.replace(/<[^>]+>/g, "").replace(/[⁦-⁩]/g, "");

describe("the contract button", () => {
  it("says the law's words in all eight languages, never a figure or a placeholder", () => {
    expect(Object.keys(BOOK_AND_PAY).sort()).toEqual([...LOCALE_TAGS].sort());
    expect(BOOK_AND_PAY["de-DE"]).toBe("Zahlungspflichtig buchen");
    expect(BOOK_AND_PAY["en-US"]).toBe("Book and pay");
    for (const words of Object.values(BOOK_AND_PAY)) expect(words).not.toMatch(/[\d{}$€£]/);
  });

  it("takes the button's words and the no-withdrawal line from legal-kit, the words 0.3.5 showed", () => {
    for (const tag of LOCALE_TAGS) {
      expect(BOOK_AND_PAY[tag]).toBe(BUTTON_WORDS[tag].book);
      expect(NO_WITHDRAWAL[tag]).toBe(KIT_NO_WITHDRAWAL[tag].lodgingSetDates);
    }
    // 0.3.5's own copy, held here so a kit release cannot move what a guest reads unseen.
    expect(NO_WITHDRAWAL["en-US"]).toBe("No right of withdrawal: a stay on set dates");
    expect(NO_WITHDRAWAL["de-DE"]).toBe("Kein Widerrufsrecht: ein Aufenthalt zu festen Daten");
    expect(BOOK_AND_PAY["fr-FR"]).toBe("Réservation avec obligation de paiement");
  });

  it("draws the words in the page's language, and while busy says what is happening", () => {
    setLocale("de-DE");
    expect(text(renderToString(<ContractButton onClick={() => undefined} size="full" />))).toBe("Zahlungspflichtig buchen");
    setLocale("ar-EG");
    expect(text(renderToString(<ContractButton onClick={() => undefined} size="full" />))).toBe("احجز مع الالتزام بالدفع");
    expect(text(renderToString(<ContractButton onClick={() => undefined} busy busyLabel="…" size="full" />))).toBe("…");
  });

  it("is the skin kit's locked button: its class and mark, the house's classes for layout, never the amount, never natively disabled", () => {
    const idle = renderToString(<ContractButton onClick={() => undefined} size="full" icon={<span data-icon="lock" />} />);
    expect(idle).toMatch(/^<button type="button" class="kit-contract wh-contract wh-contract--full" data-kit-contract="">/);
    expect(idle).toContain('<span class="kit-contract-icon" aria-hidden="true"><span data-icon="lock"></span></span>');
    expect(contractLabelProblem(text(idle))).toBeNull();
    // While a press runs it keeps focus and says so: aria, not the native disabled that drops focus to the page.
    const busy = renderToString(<ContractButton onClick={() => undefined} busy busyLabel="Reserving…" size="small" icon={<span data-icon="lock" />} />);
    expect(busy).toContain('aria-disabled="true"');
    expect(busy).toContain('aria-busy="true"');
    expect(busy).not.toMatch(/\sdisabled=""/);
    expect(busy).not.toContain("kit-contract-icon");
    expect(text(busy)).toBe("Reserving…");
  });

  it("is the reserve card's button, paid at the desk too, with the total in mono directly above and no amount on it", async () => {
    const { html } = await reserving({ pay_at_booking: "none" });
    const page = html();
    expect(text(button(page))).toBe("Book and pay");
    const before = /<div data-legal="before-book".*?<\/div><\/div>/s.exec(page)?.[0] ?? "";
    expect(text(before)).toContain("Total$370.60");
    expect(page.indexOf('data-legal="before-book"')).toBeLessThan(page.indexOf("data-kit-contract"));
  });

  it("reads Zahlungspflichtig buchen on a German page, whatever the way of paying", async () => {
    for (const pay of ["none", "optional", "required"]) {
      const { html } = await reserving({ pay_at_booking: pay }, "de-DE");
      expect(text(button(html()))).toBe("Zahlungspflichtig buchen");
    }
  });
});

describe("the no-withdrawal line", () => {
  it("stays away outside the EU (the sample house is in Maine)", async () => {
    const { html, rv } = await reserving();
    expect(rv()["noWdOn"]).toBe(false);
    expect(html()).not.toContain('data-legal="no-withdrawal"');
  });

  it("stands above the button in the EU, and with no country set", async () => {
    for (const country of ["DE", null]) {
      const { html } = await reserving({ home_country: country }, "de-DE");
      const page = html();
      expect(text(/<p data-legal="no-withdrawal".*?<\/p>/s.exec(page)?.[0] ?? "")).toBe(NO_WITHDRAWAL["de-DE"]);
      expect(page.indexOf('data-legal="no-withdrawal"')).toBeLessThan(page.indexOf("data-kit-contract"));
    }
  });

  it("follows the owner's switch over the country, as legal-kit decides it", () => {
    expect([euOn(null, null), euOn(null, "de"), euOn(null, "US"), euOn(false, "DE"), euOn(true, "US")]).toEqual([true, true, false, false, true]);
  });
});

describe("prices with VAT inside", () => {
  it("are the server's figures, told: the total, then the VAT inside it, never added", async () => {
    const { rv, html } = await reserving({ tax_mode: "included", home_country: "DE" });
    // 340.00 of room at a typed price, 9% inside: the total is what was typed.
    expect([rv()["vatIn"], text(String(rv()["total"])), text(String(rv()["tax"]))]).toEqual([true, "$340.00", "$28.07"]);
    expect(text(String(rv()["inclLabel"]))).toBe("incl. Taxes and city levy (9%)");
    const page = html();
    expect(page).toContain('data-legal="vat-inside"');
  });

  it("are marked once a list: incl. in a house whose prices include it, before tax in the EU while they do not", () => {
    const h = (s: Record<string, unknown>) => houseOf({ id: 1, tax_label: "MwSt.", ...s });
    expect(priceNote(h({ eu_on: 1, vat_in_prices: 1 }))).toBe("Prices incl. MwSt.");
    expect(priceNote(h({ eu_on: 1, vat_in_prices: 0 }))).toBe("Prices before MwSt.");
    expect(priceNote(h({ eu_on: null, vat_in_prices: 0 }))).toBe("");
    // Read by the same rule as Adminium's, from the switch and the country: a row not written since the update reads right.
    expect(priceNote(h({ home_country: null, sells_eu: null, eu_on: null, vat_in_prices: 0 }))).toBe("Prices before MwSt.");
    expect(priceNote(h({ home_country: "US", sells_eu: null, eu_on: 1, vat_in_prices: 0 }))).toBe("");
    // An Adminium that serves neither (an install still on 0.3.4): nothing, as before.
    expect(priceNote(h({}))).toBe("");
    expect([vatInside({ vat_in_prices: 1 }), vatInside({ vat_in_prices: "1" }), vatInside({ vat_in_prices: 0 }), vatInside({})]).toEqual([true, true, false, false]);
  });

  it("a page given an Adminium that serves none of it reads as it always did: tax added on top, no EU parts", async () => {
    const { rv } = await reserving();
    expect([rv()["vatIn"], rv()["noWdOn"], text(String(rv()["total"])), text(String(rv()["tax"]))]).toEqual([false, false, "$370.60", "$30.60"]);
  });
});

describe("converting the prices", () => {
  it("puts the house's rate inside each price, to the cent, half away from zero, in exact integers", () => {
    expect(withVat("100", 19)).toBe("119.00");
    expect(withVat("99.99", 7)).toBe("106.99");
    expect(withVat("12.5000", 9)).toBe("13.63");
    expect(withVat("0.05", 10)).toBe("0.06");
    expect(withVat("-10", 7)).toBe("-10.70");
    expect(withVat("170", 8.875)).toBe("185.09");
  });

  it("lists every price of the house's lists, offered or not, marking those already typed with VAT inside", () => {
    const rows = priceRows(
      {
        settings: { id: 1 },
        types: [{ id: 1, name: "Garden double", base_rate: "170.00", active: false, vat_in: 0 }],
        rates: [{ id: 2, name: "Weekend", amount: "-15.00", vat_in: 1 }],
        extras: [{ id: 3, label: "Breakfast", amount: "18" }],
        items: [{ id: 4, label: "Picnic basket", amount: "32.00" }],
        features: [],
        rooms: [],
        notes: [],
        closures: [],
      },
      10,
    );
    expect(rows.map((r) => [r.table, r.name, r.from, r.to, r.done])).toEqual([
      ["room_types", "Garden double", "170.00", "187.00", false],
      ["rate_rules", "Weekend", "-15.00", "-16.50", true],
      ["extras", "Breakfast", "18.00", "19.80", false],
      ["charge_items", "Picnic basket", "32.00", "35.20", false],
    ]);
  });

  it("is asked of a manager only, and never of a house whose Adminium serves none of it", async () => {
    const demo = new DemoAdminium();
    Object.assign(demo.desk, { saveSettings: async () => ({ id: 1 }), savePrice: async () => ({ id: 1 }) });
    demo.desk.person = PEOPLE.desk;
    const desk = new HouseApp({ guest: demo.guest, desk: demo.desk }, "desk");
    await desk.start();
    await tick();
    desk.world();
    desk.isManager();
    desk.deskHouse();
    await tick();
    // The front desk is never asked: the settings and the prices are a manager's.
    expect(lawAsks(desk, { ...desk.world()!, H: houseOf({ ...demo.world.settings(), home_country: null, tax_mode: null, set_up_at: null, eu_on: 1 }) })).toEqual({ country: false, vat: "none" });
    demo.desk.person = PEOPLE.manager;
    const app = new HouseApp({ guest: demo.guest, desk: demo.desk }, "desk");
    await app.start();
    await tick();
    app.world();
    app.isManager();
    await tick();
    const w = app.world()!;
    const as = (settings: Record<string, unknown>) => lawAsks(app, { ...w, H: houseOf({ ...demo.world.settings(), ...settings }) });
    expect(app.isManager()).toBe(true);
    expect(as({ home_country: "DE", tax_mode: null, set_up_at: null, eu_on: 1 })).toEqual({ country: false, vat: "updated" });
    expect(as({ home_country: "US", tax_mode: null, set_up_at: null, eu_on: null })).toEqual({ country: false, vat: "none" });
    expect(as({ home_country: null, tax_mode: null, set_up_at: "2026-12-02T10:00:00Z", eu_on: 1 })).toEqual({ country: true, vat: "fresh" });
    expect(as({ home_country: "DE", tax_mode: "included", vat_convert: { rate: 7, rows: [] } })).toEqual({ country: false, vat: "finish" });
    expect(as({ home_country: "DE", tax_mode: "added" })).toEqual({ country: false, vat: "none" });
    const old = { ...demo.world.settings() };
    for (const key of ["tax_mode", "home_country", "eu_on", "vat_in_prices", "set_up_at", "sells_eu", "vat_convert"]) delete old[key];
    expect(lawAsks(app, { ...w, H: houseOf(old) })).toEqual({ country: false, vat: "none" });
  });
});

describe("the conversion's writes", () => {
  /** A manager's desk on the demo, its writes recorded instead of made. */
  async function managerDesk() {
    const demo = new DemoAdminium();
    const calls: [string, string, number | string, Record<string, unknown>][] = [];
    Object.assign(demo.desk, {
      saveSettings: async (id: number, values: Record<string, unknown>) => {
        calls.push(["settings", "settings", id, values]);
        return { id };
      },
      savePrice: async (table: string, id: number, values: Record<string, unknown>) => {
        calls.push(["price", table, id, values]);
        return { id };
      },
    });
    demo.desk.person = PEOPLE.manager;
    const app = new HouseApp({ guest: demo.guest, desk: demo.desk }, "desk");
    await app.start();
    await tick();
    app.world();
    app.isManager();
    app.deskHouse();
    await tick();
    const w = app.world()!;
    const H = (more: Record<string, unknown>) => ({ ...w, H: houseOf({ ...demo.world.settings(), home_country: "DE", tax_mode: null, set_up_at: null, eu_on: 1, vat_convert: null, ...more }) });
    return { demo, app, calls, H };
  }

  it("writes the answer and the plan first, the room rates before their rules, each price with its mark, the plan cleared last", async () => {
    const { app, calls, H } = await managerDesk();
    (lawCard(app, H({})) as { confirm: () => void }).confirm();
    await tick(20);
    expect(calls[0]![0]).toBe("settings");
    expect(calls[0]![3]).toMatchObject({ tax_mode: "included" });
    expect((calls[0]![3]["vat_convert"] as { rate: number }).rate).toBe(9);
    expect(calls.at(-1)).toEqual(["settings", "settings", expect.anything(), { vat_convert: null }]);
    const prices = calls.filter((c) => c[0] === "price");
    expect(prices.length).toBeGreaterThan(10);
    for (const [, , , values] of prices) expect(values["vat_in"]).toBe(1);
    const firstRule = prices.findIndex((c) => c[1] === "rate_rules");
    const lastType = prices.map((c) => c[1]).lastIndexOf("room_types");
    expect(firstRule).toBeGreaterThan(lastType);
    // A Garden double at 150.00, 9% inside: 163.50.
    const garden = app.deskHouse()!.types.find((t) => t["name"] === "Garden double")!;
    expect(prices.find((c) => c[1] === "room_types" && c[2] === garden.id)![3]).toEqual({ base_rate: "163.50", vat_in: 1 });
  });

  it("finishes a conversion that stopped from its plan: a price changed by hand since, and the rules over its rate, are left", async () => {
    const { app, calls, H } = await managerDesk();
    const house = app.deskHouse()!;
    const rows = priceRows(house, 9).filter((r) => !r.done);
    const changed = rows.find((r) => r.table === "room_types")!;
    // The plan as it was written, with one room rate's "from" no longer what the desk now reads.
    const plan = { rate: 9, rows: rows.map((r) => ({ table: r.table, id: r.id, column: r.column, from: r === changed ? "1.00" : r.from, to: r.to })) };
    (lawCard(app, H({ tax_mode: "included", vat_convert: plan })) as { finish: () => void }).finish();
    await tick(20);
    // No answer written again: it was written with the plan.
    expect(calls.filter((c) => c[0] === "settings")).toEqual([["settings", "settings", expect.anything(), { vat_convert: null }]]);
    const prices = calls.filter((c) => c[0] === "price");
    expect(prices.some((c) => c[1] === "room_types" && c[2] === changed.id)).toBe(false);
    const ruleOver = (house.rates as Record<string, unknown>[]).filter((r) => r["room_type_id"] === changed.id || r["room_type_id"] === null || r["room_type_id"] === undefined);
    for (const rule of ruleOver) expect(prices.some((c) => c[1] === "rate_rules" && c[2] === rule["id"])).toBe(false);
  });
});
