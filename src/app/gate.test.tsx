/**
 * The customer surface's gate: the config's surface read as text only, the
 * site's fetch hearing each refusal for the surface's own reason and a
 * sign-in link for another surface, what opens behind each gate (the legal
 * pages; the sign-in where the visitor may yet sign in), the way to another
 * surface's home, and the site drawn behind each gate: no nav, no
 * announcement, no pages, the footer linking nothing the gate keeps shut.
 */
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DemoAdminium } from "../demo/adminium.ts";
import { demoPage, demoPageList } from "../demo/pages.ts";
import { GuestView } from "../view/GuestView.tsx";
import { drawnView, EARS, gateNow, leaveForHome, leaving, listenForSurface, OPEN_PAST_GATE, setGate, surfaceOf, type Gate } from "./gate.ts";
import { HouseApp } from "./house.ts";
import type { View } from "./views.ts";
import { renderVals } from "./vals/base.ts";

const tick = async (times = 8) => {
  for (let i = 0; i < times; i += 1) await new Promise((resolve) => setTimeout(resolve, 0));
};

afterEach(() => setGate(null));

describe("the surface the page was served for", () => {
  it("is read as text only, and one the site cannot read is none", () => {
    expect(surfaceOf({ id: "members", name: " Members ", audience: "group", open: true, primary: "members.wren.example" })).toEqual({ id: "members", name: "Members", audience: "group", open: true, primary: "members.wren.example" });
    expect(surfaceOf({ id: "main", name: "", audience: "open", open: false, primary: null })).toEqual({ id: "main", name: null, audience: "open", open: false, primary: null });
    for (const bad of [null, [], { id: "Main", audience: "open", open: true }, { id: "main", audience: "everyone", open: true }, { id: "main", audience: "open", open: "yes" }]) expect(surfaceOf(bad)).toBeNull();
  });
});

describe("the site's fetch", () => {
  const answer = (status: number, body: unknown) => vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;

  it("hears each refusal for the surface's own reason, and passes the answer on untouched", async () => {
    const heard: Gate[] = [];
    const ears = { refused: (g: Gate) => heard.push(g), elsewhere: () => undefined };
    for (const [status, code] of [[401, "SURFACE_SIGN_IN_REQUIRED"], [403, "SURFACE_NOT_MEMBER"], [403, "SURFACE_CLOSED"], [403, "FORBIDDEN"], [404, "SURFACE_CLOSED"]] as const) {
      const res = await listenForSurface(answer(status, { error: { code } }), ears)("/api/v1/public/records/x");
      expect(res.status).toBe(status);
      expect(((await res.json()) as { error: { code: string } }).error.code).toBe(code);
    }
    expect(heard).toEqual(["sign-in", "not-member", "closed"]);
  });

  it("hears another surface's home only on a sign-in link's verify", async () => {
    const homes: string[] = [];
    const ears = { refused: () => undefined, elsewhere: (h: string) => homes.push(h) };
    const body = { error: { code: "SURFACE_ELSEWHERE", params: { home: "https://members.wren.example/" } } };
    await listenForSurface(answer(409, body), ears)("https://api.example/api/v1/public/claim/link/verify");
    await listenForSurface(answer(409, body), ears)("https://api.example/api/v1/public/records/x");
    expect(homes).toEqual(["https://members.wren.example/"]);
  });

  it("keeps a closed site closed whatever is refused after", () => {
    EARS.refused("closed");
    EARS.refused("sign-in");
    expect(gateNow()).toBe("closed");
  });
});

describe("what opens behind a gate", () => {
  it("is the legal pages everywhere, and the sign-in where the visitor may yet sign in", () => {
    expect(OPEN_PAST_GATE).toEqual({ closed: ["legal"], "sign-in": ["legal", "signin"], "not-member": ["legal", "signin"] });
    const asked: View[] = ["home", "rooms", "reserve", "page", "legal", "signin", "list"];
    expect(asked.map((v) => drawnView(v, null))).toEqual(asked);
    expect(asked.map((v) => drawnView(v, "closed"))).toEqual(["gate", "gate", "gate", "gate", "legal", "gate", "gate"]);
    expect(asked.map((v) => drawnView(v, "sign-in"))).toEqual(["signin", "signin", "signin", "signin", "legal", "signin", "signin"]);
    expect(asked.map((v) => drawnView(v, "not-member"))).toEqual(["gate", "gate", "gate", "gate", "legal", "signin", "gate"]);
  });
});

describe("leaving for another surface's home", () => {
  it("goes only to an http(s) address with no credentials, never to where the site already is", () => {
    const went: string[] = [];
    const was = leaving.to;
    leaving.to = (url) => went.push(url);
    try {
      const here = { origin: "https://wren.example", pathname: "/apps/hotel/customer/" };
      expect(leaveForHome("https://members.wren.example", "c#tok", here)).toBe(true);
      expect(leaveForHome("https://wren.example/apps/hotel/customer/", "c#tok", here)).toBe(false);
      for (const bad of ["javascript:alert(1)", "https://u:p@evil.example/", "not an address", "", null]) expect(leaveForHome(bad, "c", here)).toBe(false);
      expect(went).toEqual(["https://members.wren.example/c#tok"]);
    } finally {
      leaving.to = was;
    }
  });
});

describe("the site behind a gate", () => {
  async function site(gate: Gate, view: View, setup: (app: HouseApp) => void = () => undefined): Promise<string> {
    const demo = new DemoAdminium();
    demo.guest.landingPages = async () => demoPageList();
    demo.guest.landingPage = async (at: string) => demoPage(at);
    demo.engine.write(() => demo.world.update("settings", demo.world.settings().id, { announcement_text: "The garden rooms open in August." }));
    const app = new HouseApp({ guest: demo.guest }, "guest", { lang: "en-US" });
    await app.start();
    await tick();
    setup(app);
    setGate(gate);
    app.go(view);
    for (let i = 0; i < 6; i += 1) {
      renderVals(app);
      await tick();
    }
    return renderToString(<GuestView v={renderVals(app)} />);
  }

  it("closed: says so, names none of its places, and keeps the legal pages open", async () => {
    const html = await site("closed", "rooms");
    expect(html).toContain("This site is closed");
    expect(html).toContain("Wren House is not taking reservations here just now.");
    expect(html).not.toContain('class="wh-nav-link"');
    expect(html).not.toContain("The garden rooms open in August.");
    expect(html).not.toContain("Our story");
    expect(await site("closed", "legal", (app) => app.setState({ page: "terms" }))).not.toContain("This site is closed");
  });

  it("sign-in: the site's own sign-in, with a word of why", async () => {
    const html = await site("sign-in", "home");
    expect(html).toContain('data-screen-label="Sign in"');
    expect(html).toContain("Wren House keeps this site for its guests.");
  });

  it("not invited: who is signed in, a way to write to the house and to sign in with another address", async () => {
    const html = await site("not-member", "home", (app) => app.setState({ signedIn: "sam.reed@example.com" }));
    expect(html).toContain("This site is for invited guests");
    expect(html).toContain("You are signed in as sam.reed@example.com, which is not on Wren House&#x27;s list.");
    expect(html).toMatch(/href="mailto:[^"]+"/);
    expect(html).toContain("Sign in with another address");
  });
});
