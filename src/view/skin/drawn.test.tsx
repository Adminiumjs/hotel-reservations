// @vitest-environment happy-dom
/**
 * THE GUEST SITE DRAWN WITH A SKIN ON, held by the kit's own checks
 * (`@adminiumjs/skin-kit/testing`) over the demo's Wren House:
 *
 *   - on the home page and the rooms (free screens) the skin draws its own
 *     slots: its hero, its rooms section, the reused room card for each kind;
 *   - on a rules screen (reserving) no slot of the home page draws, the main
 *     content carries the kit's mark and no slot inside it, the contract
 *     button sits outside every slot, and no kit token is set in a `style`;
 *   - with the skin dropped, the house's own look draws every slot again.
 *
 * Whether a skin's header keeps the site's hosts readable is measured in a
 * real browser (the contract's Chromium run): happy-dom lays nothing out, so
 * the kit draws the house's own header here, as it must for a host it can't
 * see.
 */
import { contractButtonProblems, inlineTokenProblems, rulesScreenProblems } from "@adminiumjs/skin-kit/testing";
import { act } from "react";
import { createRoot, type Root as ReactRoot } from "react-dom/client";
import { afterEach, beforeAll, describe, expect, it } from "vitest";

import { HouseApp } from "../../app/house.ts";
import { HouseRoot } from "../../app/HouseRoot.tsx";
import type { View } from "../../app/views.ts";
import { DemoAdminium } from "../../demo/adminium.ts";
import { SKIN } from "./kit.tsx";
import { at, likeABrowser, SMALL_BASE, smallEntry, smallSkin } from "./testing.ts";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: ReactRoot | null = null;
let host: HTMLElement;
let app: HouseApp;
let demo: DemoAdminium;

async function settle(): Promise<void> {
  for (let i = 0; i < 6; i += 1) {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
  }
}

/** The guest site over a fresh demo house, on a screen. */
async function draw(view: View, setup: () => void = () => undefined): Promise<void> {
  demo = new DemoAdminium();
  app = new HouseApp({ guest: demo.guest }, "guest", { lang: "en-US" });
  await app.start();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  await act(async () => {
    root!.render(<HouseRoot app={app} />);
  });
  await settle();
  setup();
  await act(async () => app.go(view));
  await settle();
}

const slots = (): string[] => Array.from(host.querySelectorAll("[data-slot]"), (el) => el.getAttribute("data-slot")!);

beforeAll(async () => {
  at("/apps/hotel/customer/");
  likeABrowser();
  const served = globalThis.fetch;
  globalThis.fetch = (async (input: RequestInfo | URL) => (String(input) === `${SMALL_BASE}skin.json` ? new Response(JSON.stringify(smallSkin())) : new Response("", { status: 404 }))) as typeof fetch;
  try {
    // The site's own start-up, as the guest side's start runs it with the config's entry.
    await SKIN.boot(smallEntry());
  } finally {
    globalThis.fetch = served;
  }
  expect(SKIN.getState().skin?.config.key).toBe("local-small-skin");
});

afterEach(async () => {
  await act(async () => root?.unmount());
  host?.remove();
  root = null;
});

describe("the guest site with a skin on", () => {
  it("lets the skin draw the home page's hero and rooms, and a room card for each kind", async () => {
    expect(SKIN.getState().skin?.config.key).toBe("local-small-skin");
    await draw("home");
    expect(host.querySelector('[data-slot="home.hero"] h1')?.textContent).toBe("Wren House");
    const rooms = host.querySelector('[data-slot="home.rooms"]');
    expect(rooms?.querySelectorAll("li").length).toBeGreaterThan(2);
    // A skin's link to a room type's page is the house's own navigation, at the rooms' address for a new tab (the
    // site's base here is `/`, as on a domain of the house's own: vitest's build has no mount baked in).
    const link = rooms!.querySelector("a")!;
    expect(link.getAttribute("href")).toBe("/rooms");
    await act(async () => link.click());
    expect(app.state.view).toBe("type");
    await draw("rooms");
    expect(host.querySelectorAll('[data-slot="room.card"] article').length).toBeGreaterThan(2);
    expect(host.querySelector("main")?.hasAttribute("data-kit-rules-main")).toBe(false);
  });

  it("keeps a rules screen's main the house's own: no slot in it, the contract button outside every slot", async () => {
    await draw("reserve", () => {
      const garden = demo.world.all("room_types").find((t) => t["name"] === "Garden double")!;
      app.setState({ search: { arrive: "2026-08-03", depart: "2026-08-05", guests: 2 }, pickedType: String(garden.id) });
    });
    expect(slots().filter((s) => s !== "header" && s !== "footer")).toEqual([]);
    expect(host.querySelector("main#wh-main")?.hasAttribute("data-kit-rules-main")).toBe(true);
    expect(host.querySelector("[data-kit-contract]")).not.toBeNull();
    expect(rulesScreenProblems(host)).toEqual([]);
    expect(contractButtonProblems(host)).toEqual([]);
    expect(inlineTokenProblems(host)).toEqual([]);
  });

  it("puts the guest's sheets over a rules screen in the house's own faces too", async () => {
    await draw("list");
    expect(host.querySelector(".wh-rules-layer")?.getAttribute("data-kit-rules-main")).toBe("");
    await draw("home");
    expect(host.querySelector(".wh-rules-layer")).toBeNull();
  });

  it("draws the house's own look in every slot once the skin is dropped", async () => {
    await act(async () => SKIN.drop());
    await draw("home");
    expect(slots()).toEqual(["header", "home.hero", "home.story", "home.morning", "home.visit", "home.rooms", "footer"]);
    expect(host.querySelector('[data-slot="home.rooms"]')?.children.length).toBe(0);
    expect(host.querySelector('[data-slot="home.hero"] .wh-hero')).not.toBeNull();
  });
});
