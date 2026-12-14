/**
 * Hotel's own nav, as the kit's `surface.json` writer reads it: both sides
 * build in every language the app ships, and the settings rows are offered
 * only to who may write the settings. The writer itself is the kit's, and
 * tested there; `surfaceBuild.test.ts` greps the real build's output.
 */
import { paramForPath, pathForParam, type SurfaceParamEntry } from "@adminiumjs/app-kit/url";
import { buildSurfaceJson } from "@adminiumjs/app-kit/vite";
import { describe, expect, it } from "vitest";

import { LEGAL_PAGE_RE } from "./app/legal.ts";
import { MESSAGES } from "./i18n/messages/index.ts";
import { APP_KEY, APP_LABEL_KEY, LEGAL_PAGE, PAGE_ADDRESS, SURFACE_NAV, SURFACE_PARAMS } from "./surface-nav.ts";

const OPTS = { appKey: APP_KEY, appLabelKey: APP_LABEL_KEY, nav: SURFACE_NAV, messages: MESSAGES };

describe("Hotel's surface.json", () => {
  it("builds both sides, every row labelled in every language the app ships", () => {
    for (const side of ["staff", "customer"] as const) {
      const doc = buildSurfaceJson(side, OPTS);
      expect(doc.appKey).toBe("hotel");
      expect(doc.nav.length).toBeGreaterThan(0);
      for (const row of doc.nav) expect(Object.keys(row.labels).sort()).toEqual(Object.keys(MESSAGES).sort());
    }
  });

  it("offers Hotel's Skin and Reviews rows only to who may write the settings, as the manager may", async () => {
    const rows = SURFACE_NAV.filter((entry) => entry.side === "staff" && "requires" in entry);
    expect(rows.map((entry) => [entry.id, (entry as { requires?: string }).requires])).toEqual([
      ["skin", "table:@settings:update"],
      // The guests' reviews, a manager's as the settings are.
      ["deskreviews", "table:@settings:update"],
    ]);
    const { default: manifest } = await import("../manifest.json", { with: { type: "json" } });
    const grants = Object.fromEntries(manifest.roles.map((role: { key: string; permissions: string[] }) => [role.key, role.permissions.includes("table:@settings:update")]));
    expect(grants).toEqual({ "front-desk": false, housekeeping: false, manager: true });
  });
});

describe("a path with one parameter: the house's pages at pages/<address>, its legal pages at legal/<page>", () => {
  const PARAMS: SurfaceParamEntry<"page" | "home">[] = [{ id: "page", path: "pages", view: "page", side: "customer", rest: PAGE_ADDRESS }];

  it("reads the address as the screen's own value, one segment held to the slug rule", () => {
    expect(paramForPath(PARAMS, "pages/our-story")).toEqual({ entry: PARAMS[0], rest: "our-story" });
    for (const bad of ["pages", "pages/", "pages/Our-Story", "pages/our_story", "pages/a/b", "pages/..", "pages/%2e%2e", "pages/-x", "pages/%E0%A4%A", "rooms/our-story"]) {
      expect(paramForPath(PARAMS, bad), bad).toBeNull();
    }
    expect(pathForParam(PARAMS, "page", "our-story")).toBe("pages/our-story");
    expect(pathForParam(PARAMS, "page", null)).toBeNull();
    expect(pathForParam(PARAMS, "home", "our-story")).toBeNull();
  });

  it("is one of the guest side's two parameter entries (with the legal pages), with no sidebar row, and shadows no screen's path", () => {
    expect(SURFACE_PARAMS.map((p) => [p.path, p.side])).toEqual([["pages", "customer"], ["legal", "customer"]]);
    const paths: readonly string[] = SURFACE_NAV.map((e) => e.path);
    for (const path of paths) expect(["pages", "legal"].some((p) => path === p || path.startsWith(`${p}/`)), path).toBe(false);
    // The rule is the Landing pages' slug rule, as the skin kit writes it.
    expect(PAGE_ADDRESS.source).toBe("^[a-z0-9](?:[a-z0-9-]{0,78}[a-z0-9])?$");
  });

  it("reaches a legal page at legal/<page>, only the three the house shows", () => {
    expect(paramForPath(SURFACE_PARAMS, "legal/terms")).toMatchObject({ entry: { view: "legal" }, rest: "terms" });
    expect(paramForPath(SURFACE_PARAMS, "legal/legal-notice")?.rest).toBe("legal-notice");
    for (const bad of ["legal/withdrawal", "legal/Terms", "legal/terms/x", "legal/"]) expect(paramForPath(SURFACE_PARAMS, bad), bad).toBeNull();
    expect(pathForParam(SURFACE_PARAMS, "legal", "privacy")).toBe("legal/privacy");
    expect(LEGAL_PAGE.source).toBe(LEGAL_PAGE_RE.source);
  });
});
