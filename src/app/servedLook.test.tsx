// @vitest-environment happy-dom
/**
 * A SERVED LOOK: a preview or throwaway server names one of the
 * site's built-in skins in the customer `surface-config.json` (`look`), and
 * the guest site wears it for that page load instead of the house's choice:
 *
 *   - each of the site's skin ids is read from the config and worn (the
 *     page's `data-skin`, none for the house's own);
 *   - an unknown id, a non-string or "" is ignored: the house's choice stays;
 *   - nothing is stored: no setting written, nothing in local or session
 *     storage, and the next page load (nothing served) wears the choice again;
 *   - a preview tab's unsaved skin still wins over it; the served skin wins
 *     over the saved choice.
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { DemoAdminium } from "../demo/adminium.ts";
import { resolveSurfaceConfig } from "../publicConfig.ts";
import { SKIN_IDS, type SkinId } from "../view/skins/looks.ts";
import { HouseApp } from "./house.ts";
import { HouseRoot } from "./HouseRoot.tsx";
import { lookNow, servedLook, showPreview, stopPreview, takeServedLook } from "./preview.ts";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | null = null;
let host: HTMLElement | null = null;
let demo: DemoAdminium;

/** The customer config as a preview server serves it, with `look` as given. */
async function served(look: unknown) {
  const fetchImpl = (async (url: string) => {
    if (String(url) !== "/apps/hotel/customer/surface-config.json?pages=2") return new Response(null, { status: 404 });
    return Response.json({ publishableKey: "pk_test", baseUrl: "https://hotel.example.test", look });
  }) as typeof fetch;
  const read = await resolveSurfaceConfig({ baked: {}, hostedCustomer: true, base: "/apps/hotel/customer/", origin: "https://hotel.example.test", fetchImpl });
  if (read === null || read === "closed") throw new Error("no config read");
  return read;
}

async function settle(): Promise<void> {
  for (let i = 0; i < 6; i += 1) {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
  }
}

/** The page loading as the guest side's start does it: the config's look taken, then the site drawn over the house's choice. */
async function load(look: unknown, chosen: SkinId | null): Promise<void> {
  takeServedLook((await served(look)).look);
  demo = new DemoAdminium();
  const settings = demo.world.all("settings")[0]!;
  demo.engine.write(() => demo.world.update("settings", settings.id, { skin: chosen }));
  const app = new HouseApp({ guest: demo.guest }, "guest", { lang: "en-US" });
  await app.start();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  await act(async () => {
    root!.render(<HouseRoot app={app} />);
  });
  await settle();
}

async function unload(): Promise<void> {
  await act(async () => root?.unmount());
  root = null;
  host?.remove();
  host = null;
}

const worn = () => document.documentElement.dataset["skin"] ?? "house";
const savedSkin = () => demo.world.all("settings")[0]!["skin"] ?? null;

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

afterEach(async () => {
  await unload();
  takeServedLook(undefined);
  stopPreview();
  localStorage.clear();
  sessionStorage.clear();
  delete document.documentElement.dataset["skin"];
});

describe("the served config's look", () => {
  for (const id of SKIN_IDS) {
    it(`wears ${id} when the config names it, over the house's choice`, async () => {
      // The house chose another skin, so wearing the served one shows.
      const chosen: SkinId = id === "postcard" ? "soft" : "postcard";
      expect((await served(id)).look).toBe(id);
      await load(id, chosen);
      expect(worn()).toBe(id);
      expect(savedSkin()).toBe(chosen);
    });
  }

  it("ignores an unknown id, a non-string and an empty string: the house's choice stays", async () => {
    for (const look of ["poster", "Soft", " soft", 3, true, "", null, ["soft"], { id: "soft" }]) {
      expect((await served(look)).look, JSON.stringify(look)).toBeUndefined();
    }
    await load("poster", "editorial");
    expect(servedLook()).toBeNull();
    expect(worn()).toBe("editorial");
  });

  it("stores nothing: no setting, no storage, and the next load wears the choice again", async () => {
    await load("postcard", "soft");
    expect(worn()).toBe("postcard");
    // The house's choice is untouched.
    expect(savedSkin()).toBe("soft");
    // Nothing the page kept for the tab or the browser names the served look.
    for (const store of [localStorage, sessionStorage]) {
      for (let i = 0; i < store.length; i += 1) {
        const key = store.key(i)!;
        expect(`${key}=${store.getItem(key)}`).not.toMatch(/postcard/i);
      }
    }
    // The next page load: a config with no look leaves nothing behind, and the choice is worn.
    await unload();
    await load(undefined, "soft");
    expect(servedLook()).toBeNull();
    expect(worn()).toBe("soft");
  });

  it("stands in for the saved choice only: a preview tab's unsaved skin still wins", async () => {
    const saved = { skin: "soft", accent: "#7a2e1f" };
    takeServedLook("postcard");
    expect(lookNow(saved)).toEqual({ skin: "postcard", accent: "#7a2e1f" });
    // A preview that leaves the skin as saved: the served one stays.
    showPreview({ accent: "#1f3a5f" });
    expect(lookNow(saved)["skin"]).toBe("postcard");
    // A preview of an unsaved skin (the house's own too): it wins.
    showPreview({ skin: "editorial" });
    expect(lookNow(saved)["skin"]).toBe("editorial");
    showPreview({ skin: null });
    expect(lookNow(saved)["skin"]).toBeNull();
    stopPreview();

    // Drawn: the preview tab's skin is the one on the page.
    await load("postcard", "soft");
    expect(worn()).toBe("postcard");
    await act(async () => showPreview({ skin: "editorial" }));
    await settle();
    expect(worn()).toBe("editorial");
  });
});
