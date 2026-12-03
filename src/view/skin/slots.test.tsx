/**
 * The guest side's slots: where each is, what it is given, and what never is
 * one. Drawn by the server renderer from the demo's own Wren House, as the
 * guest site draws it, with no skin worn: each slot's wrapper (`data-slot`)
 * holds the house's own drawing. The browser run (`e2e/visual/guest.visual.ts`)
 * proves the drawing is the house's, pixel for pixel.
 */
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { HouseApp } from "../../app/house.ts";
import { renderVals } from "../../app/vals/base.ts";
import type { View } from "../../app/views.ts";
import { DemoAdminium } from "../../demo/adminium.ts";
import { GuestView } from "../GuestView.tsx";
import { HOST_DRAWERS } from "./hosts.tsx";
import { HOUSE } from "./house.tsx";
import { FREE_VIEWS, HOSTS, RULES_SLOTS, SLOT_HOSTS, type SlotId } from "./props.ts";
import { ROUTES, routeOf } from "./routes.ts";
import { WORDS } from "./slot.tsx";

const tick = async (times = 8) => {
  for (let i = 0; i < times; i += 1) await new Promise((resolve) => setTimeout(resolve, 0));
};

/** The demo's guest site on a view, after the house has answered. */
async function page(view: View, setup: (app: HouseApp, demo: DemoAdminium) => void = () => undefined): Promise<string> {
  const demo = new DemoAdminium();
  const app = new HouseApp({ guest: demo.guest }, "guest", { lang: "en-US" });
  await app.start();
  await tick();
  setup(app, demo);
  app.go(view);
  for (let i = 0; i < 6; i += 1) {
    renderVals(app);
    await tick();
  }
  return renderToString(<GuestView v={renderVals(app)} />);
}

const slotsIn = (html: string) => [...html.matchAll(/data-slot="([^"]+)"/g)].map((m) => m[1]!);
const mainOf = (html: string) => /<main[\s\S]*<\/main>/.exec(html)?.[0] ?? "";

describe("the slots", () => {
  it("cut the home page into the header, the hero, its three cards, a rooms section and the footer", async () => {
    const html = await page("home");
    expect(slotsIn(html)).toEqual(["header", "home.hero", "home.story", "home.morning", "home.visit", "home.rooms", "footer"]);
    // The house draws no rooms section of its own: the slot is there for a look.
    expect(html).toMatch(/<div class="wh-slot" data-slot="home.rooms"><\/div>/);
    // The search is the house's own form, between the hero and the cards, never in a slot.
    const search = html.indexOf('id="s-arrive"');
    expect(search).toBeGreaterThan(html.indexOf('data-slot="home.hero"'));
    expect(search).toBeLessThan(html.indexOf('data-slot="home.story"'));
  });

  it("draw a room type's card for each kind on the Rooms page", async () => {
    const html = await page("rooms");
    const cards = slotsIn(html).filter((s) => s === "room.card");
    expect(cards.length).toBeGreaterThan(2);
    expect(slotsIn(html).filter((s) => s !== "room.card")).toEqual(["header", "footer"]);
  });

  it("are only the header and the footer on a rules screen, and never inside its main", async () => {
    const html = await page("reserve", (app, demo) => {
      const garden = demo.world.all("room_types").find((t) => t["name"] === "Garden double")!;
      app.setState({ search: { arrive: "2026-08-03", depart: "2026-08-05", guests: 2 }, pickedType: String(garden.id) });
    });
    expect(html).toContain("data-kit-contract");
    expect(slotsIn(html)).toEqual([...RULES_SLOTS]);
    expect(mainOf(html)).not.toContain("data-slot");
    expect(mainOf(html)).toContain("data-kit-contract");
  });

  it("are the same list in the house's drawings, the words and the hosts", () => {
    const ids = Object.keys(HOUSE).sort();
    expect(Object.keys(WORDS).sort()).toEqual(ids);
    expect(Object.keys(SLOT_HOSTS).sort()).toEqual(ids);
    expect(Object.keys(HOST_DRAWERS).sort()).toEqual([...HOSTS].sort());
    for (const id of ids) for (const host of SLOT_HOSTS[id as SlotId]) expect(HOSTS).toContain(host);
    for (const id of RULES_SLOTS) expect(ids).toContain(id);
  });

  it("name the free screens; every other guest screen is a rules screen", () => {
    expect([...FREE_VIEWS]).toEqual(["home", "rooms", "find", "page", "404"]);
  });
});

describe("the house's own header", () => {
  const Header = HOUSE.header;
  it("draws the bird and the name while the house gives no logo or line", () => {
    const html = renderToString(<Header brand={{ name: "Wren House", logo: null, tagline: null }} t={{}} />);
    expect(html).toContain('data-icon="bird"');
    expect(html).not.toContain("<img");
    expect(html).not.toContain("wh-brand-tagline");
  });
  it("draws the owner's logo in the bird's place and the line under the name", () => {
    const html = renderToString(<Header brand={{ name: "Wren House", logo: { url: "https://example.test/logo.png", alt: "Wren House" }, tagline: "Rooms above the harbour" }} t={{}} />);
    expect(html).toContain('<img class="wh-brand-logo" src="https://example.test/logo.png" alt=""/>');
    expect(html).not.toContain('data-icon="bird"');
    expect(html).toContain('<span class="wh-brand-tagline">Rooms above the harbour</span>');
  });
});

describe("a slot's links", () => {
  it("go only where the house goes: its routes and a room type's page", () => {
    for (const to of ROUTES) expect(routeOf(to, false), to).not.toBeNull();
    expect(routeOf("account", false)?.view).toBe("signin");
    expect(routeOf("account", true)?.view).toBe("list");
    expect(routeOf("type:abc", false)).toEqual({ view: "type", patch: { pickedType: "abc" } });
    for (const to of ["type:", "https://example.com", "today", "reserve", "conf", ""]) expect(routeOf(to, false), to).toBeNull();
  });

  it("are the room cards' own pages", async () => {
    const demo = new DemoAdminium();
    const app = new HouseApp({ guest: demo.guest }, "guest", { lang: "en-US" });
    await app.start();
    await tick();
    app.go("rooms");
    for (let i = 0; i < 6; i += 1) {
      renderVals(app);
      await tick();
    }
    const items = renderVals(app)["roomItems"] as { to: string; color: string }[];
    expect(items.length).toBeGreaterThan(2);
    for (const item of items) {
      expect(item.to).toMatch(/^type:.+/);
      expect(item.color).toMatch(/^#[0-9a-f]{6}$/i);
    }
    (renderVals(app)["goRoute"] as (to: string) => void)(items[0]!.to);
    expect(app.state.view).toBe("type");
    expect(app.state.pickedType).toBe(items[0]!.to.slice("type:".length));
  });
});
