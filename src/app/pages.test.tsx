/**
 * The house's Landing pages on the guest site: the config's `pages` taken only
 * as two paths on this site (the list's may name the site format, `?v=2`), the
 * read asking for each page in that format (`?v=2`) and taking its answers
 * only as a one-page site document or the kit's version 1 document, a page's
 * route id, and the site drawing a live page at `/pages/<address>` inside its
 * header and footer (in the site format, or in version 1 from a server that
 * still sends it), naming it in the nav and the footer, and answering a draft
 * (or an address nobody made, or an install with no Landing pages) with its
 * own not-found page.
 */
import { readShopPage } from "@adminiumjs/skin-kit";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { DemoAdminium } from "../demo/adminium.ts";
import { demoPage, demoPageList } from "../demo/pages.ts";
import { GuestView } from "../view/GuestView.tsx";
import { pathOfRoute } from "../view/skin/kit.tsx";
import { routeOf } from "../view/skin/routes.ts";
import { HouseApp } from "./house.ts";
import { ownerPages, pageEntry, pagesOf, readPages, servedPage, type ServedPage } from "./pages.ts";
import { renderVals } from "./vals/base.ts";

const tick = async (times = 8) => {
  for (let i = 0; i < times; i += 1) await new Promise((resolve) => setTimeout(resolve, 0));
};

/** "Our story" as a server without sites (or an Adminium before 0.3.96) serves it: version 1. */
const STORY_V1: ServedPage = {
  v: 1,
  title: "Our story",
  description: "How a harbour master's house on Quay Steps became a house of thirty-four rooms.",
  language: "en-US",
  blocks: [
    { id: "hero", kind: "hero", heading: "Our story", text: "How a harbour master's house on Quay Steps became thirty-four rooms above the water." },
    { id: "start", kind: "heading", text: "It started with one room" },
    { id: "start-text", kind: "text", text: "In 1974 the Tremaynes let the top room of the old harbour master's house to a sailor waiting out a storm." },
    { id: "how", kind: "features", title: "How we keep house", items: [{ icon: "clock", heading: "No rush", text: "Breakfast when you want it." }] },
  ],
};

/** The demo's guest site on a page's address, with its Landing pages served or not (`read` the page each address answers). */
async function site(address: string, served: boolean, read: (at: string) => ServedPage | null = demoPage): Promise<{ html: string; app: HouseApp }> {
  const demo = new DemoAdminium();
  if (served) {
    demo.guest.landingPages = async () => demoPageList();
    demo.guest.landingPage = async (at: string) => read(at);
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
  it("takes the config's pages only as two paths on this site, the list's in the site format or as before", () => {
    const mine = { base: "/apps/hotel/customer/_pages/", list: "/apps/hotel/customer/_pages/index.json?v=2" };
    expect(pagesOf(mine)).toEqual(mine);
    // A server without sites names the list as it always did.
    const before = { base: "/apps/hotel/customer/_pages/", list: "/apps/hotel/customer/_pages/index.json" };
    expect(pagesOf(before)).toEqual(before);
    for (const bad of [null, "x", [], { base: "https://evil.example/_pages/", list: "/x" }, { base: "//evil.example/", list: "/x" }, { base: "/_pages", list: "/x" }, { base: "/_pages/", list: 3 }, { base: "/_pages/", list: "/x?v=3" }, { base: "/_pages/?v=2", list: "/x" }]) expect(pagesOf(bad), JSON.stringify(bad)).toBeNull();
  });

  it("takes a list's entries, and a page only as a one-page site document or the kit's version 1 document", () => {
    expect([{ address: "our-story", title: " Our story ", language: "en-US" }, { address: "Not Ok", title: "x" }, { address: "x", title: "" }, null].flatMap(pageEntry)).toEqual([{ address: "our-story", title: "Our story", language: "en-US" }]);
    const site = demoPage("our-story")!;
    expect(servedPage(site)).toBe(site);
    expect(servedPage(STORY_V1)).toBe(STORY_V1);
    const doc = site as unknown as Record<string, unknown>;
    for (const bad of [{ ...doc, v: 3 }, { ...doc, pages: [] }, { ...doc, pages: [{}, {}] }, { ...doc, words: [] }, { ...doc, words: null }, { ...doc, defaultLanguage: 1 }, { ...doc, languages: "en-US" }]) expect(servedPage(bad), JSON.stringify(bad).slice(0, 80)).toBeNull();
    for (const bad of [{ ...STORY_V1, v: 2 }, { v: 1, title: "x", description: "", blocks: "no" }, { ...STORY_V1, language: 3 }, { title: "no blocks" }, null, []]) expect(servedPage(bad), JSON.stringify(bad)).toBeNull();
  });

  it("has a demo page the kit reads as a served site-format page, and a version 1 one it still reads", () => {
    expect(readShopPage(demoPage("our-story"), { kind: "served" })).toMatchObject({ ok: true, format: 2 });
    expect(readShopPage(STORY_V1, { kind: "served" })).toMatchObject({ ok: true, format: 1 });
  });

  it("reads with the site's own cookies, never cached, and any failure as none", async () => {
    const asked: [string, RequestInit | undefined][] = [];
    const fetchImpl = (async (url: string, init?: RequestInit) => {
      asked.push([url, init]);
      if (url.endsWith("index.json?v=2")) return new Response(JSON.stringify({ pages: demoPageList() }));
      if (url.endsWith("/our-story?v=2")) return new Response(JSON.stringify(demoPage("our-story")));
      if (url.endsWith("/as-before?v=2")) return new Response(JSON.stringify(STORY_V1));
      if (url.endsWith("/old-shape?v=2")) return new Response(JSON.stringify({ address: "old-shape", title: "Old", description: "x", blocks: [] }));
      return new Response("", { status: 404 });
    }) as typeof fetch;
    const read = readPages({ base: "/c/_pages/", list: "/c/_pages/index.json?v=2" }, fetchImpl);
    expect(await read.list()).toEqual(demoPageList());
    expect(await read.page("our-story")).toEqual(demoPage("our-story"));
    // A server without sites sends version 1 to the same ask: read as before.
    expect(await read.page("as-before")).toEqual(STORY_V1);
    expect(await read.page("old-shape")).toBeNull();
    expect(await read.page("weddings")).toBeNull();
    expect(await read.page("../x")).toBeNull();
    expect(asked.every(([, init]) => init?.credentials === "same-origin" && init.cache === "no-store")).toBe(true);
    expect(asked.map(([url]) => url)).toEqual(["/c/_pages/index.json?v=2", "/c/_pages/our-story?v=2", "/c/_pages/as-before?v=2", "/c/_pages/old-shape?v=2", "/c/_pages/weddings?v=2"]);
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
    expect(html).toMatch(/<article class="kit-page kit-page-site"[^>]*data-format="2"/);
    expect(html).toContain('data-slot="header"');
    expect(html).toContain('data-slot="footer"');
    expect(html).toMatch(/aria-current="page" class="wh-nav-link">Our story</);
    expect(html).not.toContain("That page is not here");
  });

  it("draws a version 1 page as before, from a server that still sends one", async () => {
    const { html } = await site("our-story", true, (at) => (at === "our-story" ? structuredClone(STORY_V1) : null));
    expect(html).toMatch(/data-format="1"/);
    expect(html).toContain("It started with one room");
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
