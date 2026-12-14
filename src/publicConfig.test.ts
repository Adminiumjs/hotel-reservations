/**
 * Hotel's own part of the guest side's config: it asks for its pages in the
 * site format, reads its looks and pages, and hands the install's skin entry
 * on. The resolution order and every way a reply degrades to null are the
 * public client's, and tested there.
 */
import { afterEach, describe, expect, it, vi } from "vitest";

import { appName, setAppName } from "./i18n/ambient.ts";
import { resolveSurfaceConfig, type SurfaceConfig } from "./publicConfig.ts";

const CONFIG = { baseUrl: "", publishableKey: "adm_pub_livekey0.secret" };

const jsonRes = (status: number, body: unknown): Response =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

const read = async (doc: unknown) =>
  resolveSurfaceConfig({ baked: {}, hostedCustomer: true, base: "/apps/hotel/customer/", origin: "https://h.example", fetchImpl: vi.fn().mockResolvedValue(jsonRes(200, doc)) as unknown as typeof fetch });

afterEach(() => setAppName(null));

describe("resolveSurfaceConfig", () => {
  it("asks for the base-derived path, uncached, with its pages in the site format", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(jsonRes(200, CONFIG));
    const config = await resolveSurfaceConfig({ baked: {}, hostedCustomer: true, base: "/apps/hotel/customer/", origin: "https://h.example", fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(fetchImpl).toHaveBeenCalledWith("/apps/hotel/customer/surface-config.json?pages=2", { cache: "no-store" });
    expect(config).toEqual({ baseUrl: "https://h.example", publishableKey: "adm_pub_livekey0.secret" });
  });

  it("reads a look only when it is one of the site's skins", async () => {
    expect(((await read({ ...CONFIG, look: "postcard" })) as SurfaceConfig).look).toBe("postcard");
    for (const look of ["no-such-skin", "", 7, null]) expect(await read({ ...CONFIG, look })).not.toHaveProperty("look");
  });

  it("hands the install's skin entry on as it came, and none when the config names none", async () => {
    const entry = { key: "local-fernlight-skin", base: "/apps/hotel/customer/_skin/abc/", integrity: "sha512-x" };
    expect(((await read({ ...CONFIG, skin: entry })) as SurfaceConfig | null)?.skin).toEqual(entry);
    expect(await read(CONFIG)).not.toHaveProperty("skin");
    expect(await read({ ...CONFIG, skin: null })).not.toHaveProperty("skin");
  });

  it("says a surface Adminium closed, and reads the surface the page was served for", async () => {
    const closed = await resolveSurfaceConfig({ baked: {}, hostedCustomer: true, base: "/apps/hotel/customer/", fetchImpl: vi.fn().mockResolvedValue(jsonRes(503, { error: { code: "SURFACE_CLOSED" } })) as unknown as typeof fetch });
    expect(closed).toBe("closed");
    const surface = { id: "members", name: "Members", audience: "group", open: true, primary: "members.wren.example" };
    expect(((await read({ ...CONFIG, surface })) as SurfaceConfig).surface).toEqual(surface);
  });

  it("takes the operator's name for the site from the document", async () => {
    await read({ ...CONFIG, appName: "Harbour Rooms" });
    expect(appName()).toBe("Harbour Rooms");
  });

  it("anything but a hosted customer build never fetches", async () => {
    const fetchImpl = vi.fn();
    expect(await resolveSurfaceConfig({ baked: {}, hostedCustomer: false, fetchImpl: fetchImpl as unknown as typeof fetch })).toBeNull();
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});
