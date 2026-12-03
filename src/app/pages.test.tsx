/**
 * The house's Landing pages on the guest site: the config's `pages` taken only
 * as two paths on this site, the read's answers taken only in the kit's shape,
 * a page's route id, and the site drawing a live page at `/pages/<address>`
 * inside its header and footer, naming it in the nav and the footer, and
 * answering a draft (or an address nobody made, or an install with no Landing
 * pages) with its own not-found page.
 */
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { DemoAdminium } from "../demo/adminium.ts";
import { demoPage, demoPageList } from "../demo/pages.ts";
import { GuestView } from "../view/GuestView.tsx";
import { pathOfRoute } from "../view/skin/kit.tsx";
import { routeOf } from "../view/skin/routes.ts";
import { HouseApp } from "./house.ts";
import { ownerPages, pageEntry, pagesOf, readPages, servedPage } from "./pages.ts";
import { renderVals } from "./vals/base.ts";

const tick = async (times = 8) => {
  for (let i = 0; i < times; i += 1) await new Promise((resolve) => setTimeout(resolve, 0));
};

/** The demo's guest site on a page's address, with its Landing pages served or not. */
async function site(address: string, served: boolean): Promise<{ html: string; app: HouseApp }> {
  const demo = new DemoAdminium();
  if (served) {
    demo.guest.landingPages = async () => demoPageList();
    demo.guest.landingPage = async (at: string) => demoPage(at);
  }
  const app = new HouseApp({ guest: demo.guest }, "guest", { lang: "en-US" });
  await app.start();
  await tick();
  app.go("page", { page: address });
  for (let i = 0; i < 6; i += 1) {
    renderVals(app);
    await tick();
  }
  return { html: renderToString(<GuestView v={renderVals(app)} />), app };
}

describe("where the pages are read", () => {
  it("takes the config's pages only as two paths on this site", () => {
    expect(pagesOf({ base: "/apps/hotel/customer/_pages/", list: "/apps/hotel/customer/_pages/index.json" })).toEqual({ base: "/apps/hotel/customer/_pages/", list: "/apps/hotel/customer/_pages/index.json" });
    for (const bad of [null, "x", [], { base: "https://evil.example/_pages/", list: "/x" }, { base: "//evil.example/", list: "/x" }, { base: "/_pages", list: "/x" }, { base: "/_pages/", list: 3 }]) expect(pagesOf(bad)).toBeNull();
  });

  it("takes a list's entries and a page only in the kit's shape", () => {
    expect([{ address: "our-story", title: " Our story ", language: "en-US" }, { address: "Not Ok", title: "x" }, { address: "x", title: "" }, null].flatMap(pageEntry)).toEqual([{ address: "our-story", title: "Our story", language: "en-US" }]);
    expect(servedPage(demoPage("our-story"))?.title).toBe("Our story");
    expect(servedPage({ v: 2, title: "x", description: "", blocks: [] })).toBeNull();
    expect(servedPage({ v: 1, title: "x", description: "", blocks: "no" })).toBeNull();
  });

  it("reads with the site's own cookies, never cached, and any failure as none", async () => {
    const asked: [string, RequestInit | undefined][] = [];
    const fetchImpl = (async (url: string, init?: RequestInit) => {
      asked.push([url, init]);
      if (url.endsWith("index.json")) return new Response(JSON.stringify({ pages: demoPageList() }));
      if (url.endsWith("/our-story")) return new Response(JSON.stringify(demoPage("our-story")));
      return new Response("", { status: 404 });
    }) as typeof fetch;
    const read = readPages({ base: "/c/_pages/", list: "/c/_pages/index.json" }, fetchImpl);
    expect(await read.list()).toEqual(demoPageList());
    expect((await read.page("our-story"))?.title).toBe("Our story");
    expect(await read.page("weddings")).toBeNull();
    expect(await read.page("../x")).toBeNull();
    expect(asked.every(([, init]) => init?.credentials === "same-origin" && init.cache === "no-store")).toBe(true);
    expect(asked.map(([url]) => url)).toEqual(["/c/_pages/index.json", "/c/_pages/our-story", "/c/_pages/weddings"]);
    const down = readPages({ base: "/c/_pages/", list: "/c/_pages/index.json" }, (async () => Promise.reject(new Error("down"))) as typeof fetch);
    expect([await down.list(), await down.page("our-story")]).toEqual([[], null]);
  });

  it("names the Landing pages first, then a skin's own at another address", () => {
    expect(ownerPages(demoPageList(), [{ address: "our-story", title: "Skin's story" }, { address: "garden", title: "The garden" }])).toEqual([
      { address: "our-story", title: "Our story" },
      { address: "garden", title: "The garden" },
    ]);
  });
});

describe("a page's route", () => {
  it("opens the page screen at its own address", () => {
    expect(routeOf("page:our-story", false)).toEqual({ view: "page", patch: { page: "our-story" } });
    expect(routeOf("page:Not Ok", false)).toBeNull();
    expect(pathOfRoute("page:our-story")).toBe("pages/our-story");
  });
});

describe("the site at /pages/<address>", () => {
  it("draws a live page inside the header and the footer, and names it in the nav and the footer", async () => {
    const { html } = await site("our-story", true);
    expect(html).toContain("It started with one room");
    expect(html).toContain('data-slot="header"');
    expect(html).toContain('data-slot="footer"');
    expect(html).toMatch(/aria-current="page" class="wh-nav-link">Our story</);
    expect(html).not.toContain("That page is not here");
  });

  it("answers a draft, and an address nobody made, with the site's own not-found page", async () => {
    for (const address of ["weddings", "nobody-made-this"]) {
      const { html } = await site(address, true);
      expect(html).toContain("That page is not here");
      expect(html).not.toContain("It started with one room");
    }
  });

  it("shows no pages at all without the Landing pages add-on", async () => {
    const { html, app } = await site("our-story", false);
    expect(html).toContain("That page is not here");
    expect(html).not.toContain(">Our story<");
    expect(app.landingList()).toEqual([]);
  });
});
