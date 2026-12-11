// @vitest-environment happy-dom
/**
 * THE VISIT BANNER on the guest site (the skin kit's, Adminium 0.3.98):
 *
 *   - mounted once, outside every slot, and "Visit counting" in the legal band beside the legal pages, both on the
 *     guest door's public client, asked once, in the site's language;
 *   - with no legal page written there is no band, and the banner draws "Visit counting" under the page itself;
 *   - nothing at all where the server counts nothing here, where the read fails, in the demo (no client), or on the
 *     desk.
 */
import { visitBannerWords } from "@adminiumjs/legal-kit";
import type { VisitChoiceClient, VisitChoiceHere, VisitChoiceRead } from "@adminiumjs/skin-kit/visits";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";

import { NO_LEGAL, type LegalTexts } from "../data/wire.ts";
import { DemoAdminium } from "../demo/adminium.ts";
import { HouseApp } from "./house.ts";
import { HouseRoot } from "./HouseRoot.tsx";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const WORDS = visitBannerWords("en-US");
let root: Root | null = null;
let host: HTMLElement | null = null;

async function settle(): Promise<void> {
  for (let i = 0; i < 8; i += 1) {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
  }
}

/** A server that asks this visitor about measuring, and shows "Visit counting". */
const asking = (over: Partial<VisitChoiceHere> = {}): VisitChoiceHere => ({
  state: "ok",
  ask: ["measure"],
  groups: ["measure"],
  said: {},
  optOut: false,
  footer: true,
  notice: false,
  held: false,
  since: {},
  words: WORDS,
  privacyNotice: "https://wren.example/privacy",
  ...over,
});

/** A public client whose server holds `read`: what it was asked, by language. */
function fakeClient(read: VisitChoiceRead): VisitChoiceClient & { asked: string[] } {
  const fake = {
    asked: [] as string[],
    visitChoice: async (options?: { language?: string }) => {
      fake.asked.push(options?.language ?? "");
      return read;
    },
    answerVisitChoice: async () => read,
    dontMeasureMyVisits: async () => read,
    deleteMyHistory: async () => true,
  };
  return fake;
}

/** The house's legal texts, the terms written: the band has a page to link. */
const WRITTEN: LegalTexts = { version: 1, texts: { terms: "# Terms\n\nStay well." }, business: null };

async function load(client: VisitChoiceClient | null, options: { persona?: "guest" | "desk"; written?: boolean } = {}): Promise<void> {
  const demo = new DemoAdminium();
  if (client !== null) Object.assign(demo.guest, { visits: client });
  Object.assign(demo.guest, { legal: async () => (options.written === true ? WRITTEN : NO_LEGAL) });
  const persona = options.persona ?? "guest";
  const app = new HouseApp(persona === "guest" ? { guest: demo.guest } : { guest: demo.guest, desk: demo.desk }, persona, { lang: "en-US" });
  await app.start();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  await act(async () => {
    root!.render(<HouseRoot app={app} />);
  });
  await settle();
}

const bands = () => document.querySelectorAll('[data-kit-visits="band"]');

afterEach(async () => {
  await act(async () => root?.unmount());
  root = null;
  host?.remove();
  host = null;
});

describe("the visit banner", () => {
  it("is drawn once where the server asks, outside every slot, with \"Visit counting\" in the legal band", async () => {
    const client = fakeClient(asking());
    await load(client, { written: true });
    expect(bands().length).toBe(1);
    const band = bands()[0]!;
    expect(band.querySelector("h2")?.textContent).toBe(WORDS.title);
    expect([...band.querySelectorAll("button")].map((b) => b.textContent)).toEqual([WORDS.acceptAll, WORDS.rejectAll, WORDS.choose]);
    expect(band.closest("[data-slot], header, footer, [data-legal-band], main")).toBeNull();
    expect(band.closest("[data-wh-root]")).not.toBeNull();
    const link = document.querySelector("[data-legal-band] [data-kit-visits-link]");
    expect(link?.textContent).toBe(WORDS.footerLink);
    expect(link?.closest('[data-kit-visits="foot"]')?.classList.contains("wh-band-link")).toBe(true);
    expect(document.querySelectorAll("[data-kit-visits-link]").length).toBe(1);
    expect(client.asked).toEqual(["en-US"]);
  });

  it("draws \"Visit counting\" under the page itself where no legal page is written, so there is no band", async () => {
    await load(fakeClient(asking({ ask: [] })));
    expect(document.querySelector("[data-legal-band]")).toBeNull();
    expect(bands().length).toBe(0);
    const foot = document.querySelector('[data-kit-visits="foot"]');
    expect(foot?.hasAttribute("data-own")).toBe(true);
    expect(foot?.querySelector("[data-kit-visits-link]")?.textContent).toBe(WORDS.footerLink);
  });

  it("draws nothing at all where the server counts nothing here, where the read fails, or where nothing is to be said", async () => {
    for (const read of [{ state: "not-counted", reason: "no-door" } as const, { state: "not-counted", reason: "not-served" } as const, { state: "failed" } as const, asking({ ask: [], footer: false, held: false, notice: false })]) {
      const client = fakeClient(read);
      await load(client, { written: true });
      expect(client.asked, JSON.stringify(read)).toEqual(["en-US"]);
      expect(document.querySelector("[data-kit-visits]"), JSON.stringify(read)).toBeNull();
      await act(async () => root?.unmount());
      host?.remove();
    }
  });

  it("draws nothing in the demo, which has no public client", async () => {
    await load(null, { written: true });
    expect(document.querySelector("[data-kit-visits]")).toBeNull();
  });

  it("draws nothing on the desk", async () => {
    const client = fakeClient(asking());
    await load(client, { persona: "desk" });
    expect(document.querySelector("[data-kit-visits]")).toBeNull();
    expect(client.asked).toEqual([]);
  });
});
