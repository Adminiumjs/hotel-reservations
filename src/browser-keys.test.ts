/**
 * TWO HOUSES ON ONE HOST NEVER SHARE A GUEST'S SESSION OR A PAYMENT ON ITS WAY.
 *
 * Served for one install at `/apps/hotel/<name>/customer/`, every name the
 * guest site keeps in the browser carries `@<name>`; on the bare mount, a
 * domain of its own and the demo, the names stay as they always were. A scan
 * holds every module to the one list in `browser-keys.ts`.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

import { describe, expect, it } from "vitest";

import { browserKey, instanceOf, KEYS } from "./browser-keys.ts";

const MOUNT = "/apps/hotel/customer/";

describe("which install a page is for", () => {
  it("names the install on a shared host, and nothing on the bare mount, a domain, the demo or the desk", () => {
    expect(instanceOf("/apps/hotel/wren/customer/", MOUNT)).toBe("wren");
    expect(instanceOf("/apps/hotel/wren/customer/list", MOUNT)).toBe("wren");
    expect(instanceOf("/apps/hotel/wren/customer", MOUNT)).toBe("wren");
    expect(instanceOf("/apps/hotel/customer/", MOUNT)).toBeNull();
    expect(instanceOf("/apps/hotel/customer/rooms", MOUNT)).toBeNull();
    expect(instanceOf("/", "/")).toBeNull();
    expect(instanceOf("/demo/hotel-reservations/app/", "/demo/hotel-reservations/app/")).toBeNull();
    expect(instanceOf("/apps/hotel/wren/staff/", "/apps/hotel/staff/")).toBeNull();
  });

  it("keeps two installs' names apart, and the bare mount's as they were", () => {
    expect(browserKey(KEYS.customerSession, "wren")).toBe("wh.session.customer@wren");
    expect(browserKey(KEYS.customerSession, "harbour")).toBe("wh.session.customer@harbour");
    expect(browserKey(KEYS.paying, "wren")).toBe("wh.paying@wren");
    expect(browserKey(KEYS.linkSession, null)).toBe("wh.session.link");
    // In the test runner there is no page: the names are the bare mount's.
    expect(browserKey(KEYS.paying)).toBe("wh.paying");
  });
});

describe("the house's own code", () => {
  const SRC = join(__dirname);
  const files = (dir: string): string[] =>
    readdirSync(dir).flatMap((name) => {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) return name === "testing" ? [] : files(path);
      return /\.(ts|tsx)$/.test(name) && !/\.test\.tsx?$/.test(name) ? [path] : [];
    });

  it("names a browser key only through browser-keys.ts", () => {
    const literal = new RegExp(`${Object.values(KEYS).map((k) => k.replace(/\./g, "\\.")).join("|")}|wh\\.session\\.`);
    const stray = files(SRC)
      .filter((f) => !f.endsWith("browser-keys.ts"))
      .filter((f) => literal.test(readFileSync(f, "utf8")))
      .map((f) => relative(SRC, f));
    expect(stray).toEqual([]);
  });

  it("keeps nothing else in the browser's storage", () => {
    const stores = files(SRC)
      .filter((f) => /\b(localStorage|sessionStorage)\b/.test(readFileSync(f, "utf8")))
      .map((f) => relative(SRC, f))
      .sort();
    expect(stores).toEqual(["app/house.ts", "data/keptSession.ts"]);
  });
});
