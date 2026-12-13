// @vitest-environment happy-dom
/**
 * VISIT COUNTING on the guest site (Adminium 0.3.98, `visits.ts`):
 *
 *   - every screen the site draws is named by a key of the manifest's customer `routes`, or by nothing (the gate,
 *     the not-found page);
 *   - each screen the guest is shown is told to Adminium once, by that name, on each change; a render that changes no
 *     screen tells it nothing; a room type's page, a legal page and one of the house's pages are a new screen for each
 *     one they show; the screen told is the one drawn (the sign-in in place of a guest's stays, the gate's nothing);
 *   - a room type whose page is opened is read by its key once (a look at it);
 *   - the desk tells nothing, and the demo's door has neither.
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";

import { DemoAdminium } from "../demo/adminium.ts";
import { CUSTOMER_ROUTES } from "../manifest/build.ts";
import { GUEST_VIEWS } from "../surface-nav.ts";
import { setGate } from "./gate.ts";
import { HouseApp } from "./house.ts";
import { HouseRoot } from "./HouseRoot.tsx";
import { lookedType, SHOWN_SCREENS, shownScreen } from "./visits.ts";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | null = null;
let host: HTMLElement | null = null;

async function settle(): Promise<void> {
  for (let i = 0; i < 6; i += 1) {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
  }
}

/** The guest site over the demo, its door counting: what it was told, in order. */
async function load(persona: "guest" | "desk" = "guest") {
  const demo = new DemoAdminium();
  const told: string[] = [];
  Object.assign(demo.guest, {
    seen: (screen: string) => void told.push(`seen ${screen}`),
    looked: (id: string) => void told.push(`looked ${id}`),
  });
  const app = new HouseApp(persona === "guest" ? { guest: demo.guest } : { guest: demo.guest, desk: demo.desk }, persona, { lang: "en-US" });
  await app.start();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  await act(async () => {
    root!.render(<HouseRoot app={app} />);
  });
  await settle();
  const types = demo.world.all("room_types").map((t) => String(t["id"]));
  return { app, told, types };
}

async function go(change: () => void): Promise<void> {
  await act(async () => change());
  await settle();
}

afterEach(async () => {
  setGate(null);
  await act(async () => root?.unmount());
  root = null;
  host?.remove();
  host = null;
});

describe("the screens' names", () => {
  it("are the manifest's customer routes", () => {
    const routes = Object.keys(CUSTOMER_ROUTES);
    for (const [, name] of SHOWN_SCREENS) expect(routes, name).toContain(name);
    // Every guest screen but the gate and the not-found page has a name; those two have none.
    const named = new Set(SHOWN_SCREENS.map(([flag]) => flag.replace(/^show/, "").toLowerCase()));
    const views: Record<string, string> = { home: "home", rooms: "rooms", find: "find", results: "results", type: "type", reserve: "reserve", conf: "conf", signin: "signin", list: "list", one: "one", giftcard: "giftcard", legal: "legal", page: "page", reviews: "reviews", review: "review" };
    for (const view of GUEST_VIEWS) {
      if (view === "gate" || view === "404") continue;
      expect(named, view).toContain(views[view]);
    }
  });

  it("make a room type's page, a legal page and one of the house's pages a new screen for each one", () => {
    const v = { isGuest: true, loading: false };
    expect(shownScreen({ ...v, showType: true }, "3")).toBe("roomType\n3");
    expect(shownScreen({ ...v, showLegal: true, pageAddress: "terms" }, null)).toBe("legal\nterms");
    expect(shownScreen({ ...v, showPage: true, pageAddress: "our-story" }, null)).toBe("page\nour-story");
    expect(shownScreen({ ...v, showRooms: true }, "3")).toBe("rooms");
    for (const none of [{ ...v, showGate: true }, { ...v, show404: true }, { isGuest: true, loading: true, showHome: true }, { isGuest: false, showHome: true }, v]) expect(shownScreen(none, null), JSON.stringify(none)).toBeNull();
    expect(lookedType({ ...v, showType: true }, "3")).toBe("3");
    expect(lookedType({ ...v, showReserve: true }, "3")).toBeNull();
  });
});

describe("each screen the guest is shown", () => {
  it("is told once, by its name, on each change, and never again for a render that changes no screen", async () => {
    const { app, told } = await load();
    expect(told).toEqual(["seen home"]);
    await go(() => app.go("rooms"));
    await go(() => app.go("find"));
    expect(told).toEqual(["seen home", "seen rooms", "seen find"]);
    // Drawn again with nothing new to show: told nothing.
    await go(() => app.setState({ isNarrow: !app.state.isNarrow }));
    await go(() => app.toast("Saved"));
    expect(told).toEqual(["seen home", "seen rooms", "seen find"]);
  });

  it("reads a room type once when its page opens, and each other room type's page is a new screen", async () => {
    const { app, told, types } = await load();
    told.length = 0;
    await go(() => app.go("type", { pickedType: types[0]! }));
    expect([...told].sort()).toEqual([`looked ${types[0]!}`, "seen roomType"]);
    await go(() => app.setState({ isNarrow: !app.state.isNarrow }));
    expect(told.length).toBe(2);
    await go(() => app.go("type", { pickedType: types[1]! }));
    expect([...told].sort()).toEqual([`looked ${types[0]!}`, `looked ${types[1]!}`, "seen roomType", "seen roomType"]);
  });

  it("is the one drawn: the sign-in in place of a guest's stays, a legal page by its name, nothing for a page not here", async () => {
    const { app, told } = await load();
    told.length = 0;
    await go(() => app.go("list"));
    await go(() => app.go("legal", { page: "terms" }));
    await go(() => app.go("legal", { page: "privacy" }));
    await go(() => app.go("404"));
    await go(() => app.go("legal", { page: "nothing-here" }));
    expect(told).toEqual(["seen signIn", "seen legal", "seen legal"]);
  });

  it("is never the gate's", async () => {
    const { app, told } = await load();
    told.length = 0;
    await go(() => setGate("closed"));
    await go(() => app.go("rooms"));
    expect(told).toEqual([]);
    await go(() => app.go("legal", { page: "terms" }));
    expect(told).toEqual(["seen legal"]);
  });

  it("is never the desk's", async () => {
    const { told } = await load("desk");
    expect(told).toEqual([]);
  });

  it("is the demo door's to leave out: it has neither", () => {
    const demo = new DemoAdminium();
    expect("seen" in demo.guest).toBe(false);
    expect("looked" in demo.guest).toBe(false);
    expect("visits" in demo.guest).toBe(false);
  });
});
