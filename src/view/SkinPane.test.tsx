// @vitest-environment happy-dom
/**
 * The desk's Skin pane, drawn: the bar says what is live, every field marks
 * it changed, a field that can't be saved keeps "Make it live" off and the bar
 * names it, the save writes only what changed and only the columns the row
 * has, a row a release behind is told to update, someone who is no manager is
 * told whose it is, and a section's move keeps the focus on its button. A
 * skin package worn over the skin is named: the house's own (chosen in Studio ›
 * Skins), or the server admin's for every hotel, with the link to Studio's
 * Skins only for someone who may open them. Also
 * the desk's own screen: the demo's manager reaches it, the front desk does
 * not see it in the sidebar.
 */
import { act } from "react";
import { createRoot, type Root as ReactRoot } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";

import { HouseApp } from "../app/house.ts";
import { renderVals } from "../app/vals/base.ts";
import { THEME_COLUMNS } from "../app/theme.ts";
import { DemoAdminium } from "../demo/adminium.ts";
import { PEOPLE } from "../demo/desk.ts";
import { SkinPane, type SkinPaneProps } from "./SkinPane.tsx";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const ROW: Record<string, unknown> = { id: 1, name: "Wren House", skin: null, ...Object.fromEntries(THEME_COLUMNS.map((c) => [c, null])) };

let root: ReactRoot | null = null;
let host: HTMLElement;

afterEach(() => {
  act(() => root?.unmount());
  root = null;
  host?.remove();
});

async function draw(props: Partial<SkinPaneProps> = {}): Promise<{ saved: Record<string, unknown>[] }> {
  const saved: Record<string, unknown>[] = [];
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  const all: SkinPaneProps = {
    settings: ROW,
    mayEdit: true,
    save: (values) => {
      saved.push(values);
      return Promise.resolve(true);
    },
    customerAt: null,
    skinPackage: () => Promise.resolve(null),
    mayOpenStudioSkins: () => Promise.resolve(false),
    ...props,
  };
  await act(async () => root!.render(<SkinPane {...all} />));
  return { saved };
}

const q = <T extends Element = HTMLElement>(sel: string) => host.querySelector<T>(sel)!;
const bar = () => q("#wh-sk-bar-line").textContent ?? "";
const makeLive = () => [...host.querySelectorAll<HTMLButtonElement>(".wh-sk-bar button")].find((b) => b.textContent === "Make it live")!;

/** Types into a field as React hears it. */
async function type(el: HTMLInputElement, value: string): Promise<void> {
  const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
  await act(async () => {
    set.call(el, value);
    el.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

describe("the skin pane", () => {
  it("says everything is live, with four skins and the house's own chosen", async () => {
    await draw();
    expect(bar()).toBe("Everything here is live.");
    expect(makeLive().disabled).toBe(true);
    const names = [...host.querySelectorAll(".wh-sk-thumb-name")].map((n) => n.textContent);
    expect(names).toEqual(["House", "Editorial", "Soft", "Postcard"]);
    expect(host.querySelector<HTMLInputElement>('.wh-sk-thumb[data-checked] input')!.checked).toBe(true);
    expect(host.querySelector('.wh-sk-thumb[data-checked] .wh-sk-thumb-name')!.textContent).toBe("House");
  });

  it("marks a change, makes it live with only what changed", async () => {
    const { saved } = await draw();
    await act(async () => host.querySelectorAll<HTMLInputElement>(".wh-sk-thumb input")[3]!.click());
    expect(bar()).toBe("Not live yet: skin. Guests still see the live site.");
    await type(q<HTMLInputElement>("#wh-sk-ann-text"), "The garden rooms open in August");
    expect(bar()).toBe("Not live yet: skin, announcement. Guests still see the live site.");
    expect(makeLive().disabled).toBe(false);
    await act(async () => makeLive().click());
    expect(saved).toEqual([{ skin: "postcard", announcement_text: "The garden rooms open in August" }]);
    expect(bar()).toBe("Everything here is live.");
  });

  it("keeps an invalid field from going live, the bar naming it", async () => {
    await draw();
    await type(q<HTMLInputElement>("#wh-sk-c-accent-light"), "navy");
    expect(bar()).toBe("Can't be made live until these are fixed: Accent, light theme.");
    expect(makeLive().disabled).toBe(true);
    expect(q("#wh-sk-c-accent-light").getAttribute("aria-invalid")).toBe("true");
    await type(q<HTMLInputElement>("#wh-sk-c-accent-light"), "#7a2e1f");
    expect(bar()).toBe("Not live yet: colours. Guests still see the live site.");
  });

  it("says a colour that would not read is shown as one that does", async () => {
    await draw();
    await type(q<HTMLInputElement>("#wh-sk-c-accent-light"), "#ffff00");
    expect(q("#wh-sk-c-accent-light-msg").textContent).toMatch(/^Shown as #[0-9a-f]{6} so text stays readable\.$/);
  });

  it("moves a section with its button keeping the focus", async () => {
    await draw();
    const down = q<HTMLButtonElement>("#wh-sk-sec-hero-down");
    await act(async () => {
      down.focus();
      down.click();
    });
    expect([...host.querySelectorAll(".wh-sk-item-name")].map((n) => n.textContent)).toEqual(["The house", "Welcome", "The morning", "Finding us", "The rooms"]);
    expect(document.activeElement?.id).toBe("wh-sk-sec-hero-down");
    expect(bar()).toBe("Not live yet: home page. Guests still see the live site.");
  });

  describe("the skin package banner", () => {
    const settle = () => act(async () => new Promise((resolve) => setTimeout(resolve, 0)));

    it("is not there while no package is worn, and Studio is not asked", async () => {
      let asked = 0;
      await draw({ mayOpenStudioSkins: () => (asked++, Promise.resolve(true)) });
      await settle();
      expect(host.querySelector(".wh-sk-note")).toBeNull();
      expect(asked).toBe(0);
    });

    it("names the house's own package, chosen in Studio › Skins, with no link for someone who can't open it", async () => {
      await draw({ skinPackage: () => Promise.resolve({ name: "Fernlight", server: false }) });
      await settle();
      expect(q(".wh-sk-note").dataset["set"]).toBe("own");
      expect(q(".wh-sk-note").textContent).toBe("Your own skin package is worn over House: Fernlight. Its layout is the package's; your colours and corners still apply, and its own faces stay. It is chosen in Studio › Skins.");
      expect(host.querySelector(".wh-sk-note a")).toBeNull();
    });

    it("links to Studio's Skins, in a new tab, for someone who may open them", async () => {
      await draw({ skinPackage: () => Promise.resolve({ name: "Fernlight", server: false }), mayOpenStudioSkins: () => Promise.resolve(true) });
      await settle();
      const link = q<HTMLAnchorElement>(".wh-sk-note a");
      expect(link.textContent).toBe("Open Studio › Skins");
      expect(link.getAttribute("href")).toBe("/studio/add-ons#skins");
      expect(link.getAttribute("target")).toBe("_blank");
      expect(link.getAttribute("rel")).toBe("noopener");
    });

    it("says the server's admin chose it for every hotel, and only someone who manages Studio can change it", async () => {
      await draw({ skinPackage: () => Promise.resolve({ name: "Fernlight", server: true }) });
      await settle();
      expect(q(".wh-sk-note").dataset["set"]).toBe("server");
      expect(q(".wh-sk-note").textContent).toBe("Fernlight was chosen by the server's admin for every hotel, over House. Its layout is the package's; your colours and corners still apply. Only someone who manages Studio can change it.");
      expect(host.querySelector(".wh-sk-note a")).toBeNull();
      await draw({ skinPackage: () => Promise.resolve({ name: "Fernlight", server: true }), mayOpenStudioSkins: () => Promise.resolve(true) });
      await settle();
      expect(host.querySelectorAll(".wh-sk-note a")).toHaveLength(1);
    });
  });

  it("tells an install a release behind to update, and draws only the fields its row has", async () => {
    await draw({ settings: { id: 1, name: "Wren House", accent: null } });
    expect(host.textContent).toContain("Update Hotel Reservations to choose a skin");
    expect(host.querySelector(".wh-sk-bar")).toBeNull();
    await draw({ settings: { id: 1, name: "Wren House", skin: null, accent: null, accent_dark: null } });
    expect(host.querySelectorAll(".wh-sk-crow")).toHaveLength(1);
    expect(host.querySelector("#wh-sk-ann-text")).toBeNull();
  });

  it("is a manager's: anyone else is told so", async () => {
    await draw({ mayEdit: false });
    expect(host.textContent).toContain("The skin is a manager's to set.");
    expect(host.querySelector(".wh-sk-bar")).toBeNull();
  });
});

describe("the desk's Skin screen", () => {
  async function desk(person: keyof typeof PEOPLE): Promise<HouseApp> {
    const demo = new DemoAdminium();
    demo.desk.person = PEOPLE[person];
    const app = new HouseApp({ desk: demo.desk }, "desk", { lang: "en-US" });
    await app.start();
    await settle(app);
    return app;
  }
  /** The desk's values, once every read they start has been answered. */
  async function settle(app: HouseApp): Promise<void> {
    for (let i = 0; i < 8; i += 1) {
      renderVals(app);
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
  }

  it("is in a manager's sidebar, and its save reaches the house's row", async () => {
    const app = await desk("manager");
    const nav = (renderVals(app)["deskNav"] as { id: string }[]).map((n) => n.id);
    expect(nav).toContain("skin");
    app.go("skin");
    await settle(app);
    const pane = renderVals(app)["skinPane"] as SkinPaneProps;
    expect(pane.mayEdit).toBe(true);
    expect([...Object.keys(pane.settings!)]).toEqual(expect.arrayContaining(["skin", ...THEME_COLUMNS]));
    expect(await pane.save({ skin: "editorial", logo: "x" } as never)).toBe(true);
    await settle(app);
    const row = app.deskHouse()!.settings;
    expect(row["skin"]).toBe("editorial");
    expect(row["logo"]).not.toBe("x");
  });

  it("is not in the front desk's sidebar, and tells them whose it is", async () => {
    const app = await desk("desk");
    expect((renderVals(app)["deskNav"] as { id: string }[]).map((n) => n.id)).not.toContain("skin");
    app.go("skin");
    await settle(app);
    expect((renderVals(app)["skinPane"] as SkinPaneProps).mayEdit).toBe(false);
  });
});
