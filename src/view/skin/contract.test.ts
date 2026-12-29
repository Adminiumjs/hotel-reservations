/**
 * THE GUEST SITE'S SKIN CONTRACT, HELD.
 *
 *  - `public/skin-contract.json` is a contract the kit reads, and it says what
 *    the site's own code does: the same slots, hosts, required hosts, routes,
 *    rules slots, words and icons as `props.ts`, `hosts.tsx`, `slot.tsx`,
 *    `routes.ts` and `../icons.ts` (the kit's conformance check).
 *  - Its screens are the guest router's (`GUEST_VIEWS`, from `surface-nav.ts`),
 *    never the manifest's routes: each is a rules screen or free on purpose,
 *    and a screen nobody names is a rules screen.
 *  - Each slot's props are the ones the site gives, and a room type's card is
 *    built with exactly the contract's fields (its colour is the house's own).
 *  - A minor only adds: every released contract in `skin-contracts/` stays
 *    additive to the current one (the kit's `assertAdditive`), and the
 *    current one is released as it is.
 *  - 1.5 only adds the guests' reviews: two rules screens and the
 *    `reviews` route.
 *  - The manifest says the contract the guest side speaks.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { contractProblems, PAGE_ADDRESS_RE, parseContract, screenKindOf, type PropSpec, type SkinContract } from "@adminiumjs/skin-kit";
import { assertAdditive, checkSkin, contractConformance, diffContracts } from "@adminiumjs/skin-kit/testing";
import { describe, expect, it } from "vitest";

import { HouseApp } from "../../app/house.ts";
import { renderVals } from "../../app/vals/base.ts";
import { DemoAdminium } from "../../demo/adminium.ts";
import { tr } from "../../i18n/tr.ts";
import { buildManifest, CUSTOMER_ROUTES, SKIN_CONTRACT } from "../../manifest/build.ts";
import { GUEST_VIEWS, PAGE_ADDRESS, PAGES_PREFIX, SURFACE_NAV } from "../../surface-nav.ts";
import { ICON_NAMES, ICONS, iconOf } from "../icons.ts";
import { FREE_VIEWS, HOSTS, HOUSE_ONLY, REQUIRED_HOSTS, REUSABLE, RULES_SLOTS, screenName, SLOT_HOSTS, SLOT_PROPS, type SlotId } from "./props.ts";
import { pathOfRoute } from "./kit.tsx";
import { ROUTES, routeOf } from "./routes.ts";
import { WORDS } from "./slot.tsx";

const root = join(__dirname, "..", "..", "..");
const read = (path: string): unknown => JSON.parse(readFileSync(join(root, path), "utf8"));
const contract = read("public/skin-contract.json") as SkinContract;
const SLOT_IDS = Object.keys(SLOT_PROPS) as SlotId[];
const FREE = FREE_VIEWS.map(screenName);

/** The field names of an object prop, sorted. */
const fieldsOf = (spec: PropSpec | undefined): string[] => Object.keys(spec?.props ?? {}).sort();

const tick = async (times = 8) => {
  for (let i = 0; i < times; i += 1) await new Promise((resolve) => setTimeout(resolve, 0));
};

describe("the guest site's skin contract", () => {
  it("is a contract the kit reads", () => {
    expect(contractProblems(contract)).toEqual([]);
    const parsed = parseContract(contract);
    expect([parsed.app, parsed.contract, parsed.kit]).toEqual(["hotel", "1.5", "1.3"]);
  });

  it("names what the site's own code draws (the kit's conformance check)", () => {
    expect(
      contractConformance(contract, {
        slots: SLOT_IDS,
        hosts: HOSTS,
        slotHosts: SLOT_HOSTS as Record<string, readonly string[]>,
        rulesSlots: RULES_SLOTS,
        routes: ROUTES,
        icons: ICON_NAMES,
        words: Object.fromEntries(SLOT_IDS.map((id) => [id, Object.keys(WORDS[id](tr))])),
        views: GUEST_VIEWS.map(screenName),
        free: FREE,
      }),
    ).toEqual([]);
    // Every icon the contract lists is one the site draws, and the reverse.
    expect([...(contract.icons ?? [])].sort()).toEqual([...ICON_NAMES].sort());
    for (const id of SLOT_IDS) expect(contract.slots[id]?.requiredHosts ?? [], id).toEqual(REQUIRED_HOSTS[id] ?? []);
    expect(Object.keys(contract.slots).filter((id) => contract.slots[id]?.reusable === true)).toEqual([...REUSABLE]);
  });

  it("draws a plain cup for the two old drink names, never a beer or a wine glass", () => {
    expect([ICONS["beer"], ICONS["wine"]]).toEqual([ICONS["coffee"], ICONS["coffee"]]);
  });

  it("takes its screens from the guest router, and calls every screen but home, the rooms, Find us and not-found a rules screen", () => {
    // The router's screens, not the manifest's routes: the manifest names `/results`, `/sign-in` and `/paid`, which
    // the router does not route, and never the not-found screen.
    expect(GUEST_VIEWS).toContain("404");
    expect(GUEST_VIEWS).toContain("type");
    expect(Object.keys(CUSTOMER_ROUTES)).not.toContain("type");
    expect([...contract.screens.rules, ...FREE].sort()).toEqual(GUEST_VIEWS.map(screenName).sort());
    expect(contract.screens.bare).toEqual([]);
    for (const view of GUEST_VIEWS) expect(screenKindOf(contract, screenName(view), FREE), view).toBe((FREE_VIEWS as readonly string[]).includes(view) ? "free" : "rules");
    // A room type's page prices the stay: a rules screen, as reserving and the confirmation are.
    for (const view of ["type", "reserve", "conf", "results"]) expect(contract.screens.rules).toContain(view);
    // A screen added later and named nowhere keeps the site's own faces until it is called free.
    expect(screenKindOf(contract, "something-new", FREE)).toBe("rules");
    expect(screenName("404")).toBe("not-found");
    // 1.1: the house's legal pages are one rules screen, `legal`, its page in the address (`legal/<page>`).
    expect(contract.screens.rules).toContain("legal");
    expect(screenKindOf(contract, "legal", FREE)).toBe("rules");
  });

  it("lists route ids the house follows to its own screens, and a room type's page by its id", () => {
    for (const route of contract.routes) {
      const to = routeOf(route, false);
      expect(to, route).not.toBeNull();
      expect(GUEST_VIEWS, route).toContain(to!.view);
    }
    expect(routeOf("type:gdn", false)).toEqual({ view: "type", patch: { pickedType: "gdn" } });
    // 1.1: each legal page by its own id, the page the house draws at `legal/<page>`.
    for (const page of ["legal-notice", "terms", "privacy"]) {
      expect(contract.routes).toContain(page);
      expect(routeOf(page, false)).toEqual({ view: "legal", patch: { page } });
      expect(pathOfRoute(page)).toBe(`legal/${page}`);
    }
    // No route a skin names is a rules screen's own step: never reserving, paying or a confirmation.
    for (const route of contract.routes) expect(["reserve", "conf", "results"]).not.toContain(routeOf(route, false)!.view);
  });

  it("gives each slot exactly the props the site gives it, the colours left to the house", () => {
    for (const id of SLOT_IDS) expect(Object.keys(contract.slots[id]?.props ?? {}).sort(), id).toEqual([...SLOT_PROPS[id]].sort());
    // A list the rooms section draws is the card's own item, field for field.
    expect(contract.slots["home.rooms"]!.props["items"]!.of).toEqual(contract.slots["room.card"]!.props["item"]);
    // No prop is a bare number or a colour: how many a room sleeps is its digits (a look may compare them), how many
    // rooms a figure, and a colour is in no kind the kit has.
    const room = contract.slots["room.card"]!.props["item"]!.props!;
    expect(room["sleeps"]).toEqual({ kind: "text" });
    expect([room["count"], room["numbers"], room["fromPrice"], room["code"]]).toEqual(Array(4).fill({ kind: "figure" }));
    expect(room["color"]).toBeUndefined();
    expect(fieldsOf(contract.slots["home.story"]!.props["kinds"]!.of)).toEqual(["count", "name"]);
    expect(HOUSE_ONLY).toEqual(["home.story.kinds[].color", "home.rooms.items[].color", "room.card.item.color"]);
    // The owner's logo and line are theirs to leave empty; the year the house opened too.
    expect(contract.slots["header"]!.props["brand"]).toEqual({ kind: "object", props: { name: { kind: "text" }, logo: { kind: "image", optional: true }, tagline: { kind: "text", optional: true } } });
    expect(contract.slots["home.hero"]!.props["since"]).toEqual({ kind: "figure", optional: true });
    expect(contract.slots["home.morning"]!.props["fromPrice"]).toEqual({ kind: "figure", optional: true });
    // The footer's legal links are read-only: a skin may repeat them, never replace them.
    expect(contract.slots["footer"]!.props["legal"]).toEqual({ kind: "list", of: { kind: "object", props: { label: { kind: "text" }, to: { kind: "route" } } } });
  });

  it("builds a room type's card and the house's kinds with exactly the contract's fields", async () => {
    const demo = new DemoAdminium();
    const app = new HouseApp({ guest: demo.guest }, "guest", { lang: "en-US" });
    await app.start();
    await tick();
    app.go("rooms");
    for (let i = 0; i < 6; i += 1) {
      renderVals(app);
      await tick();
    }
    const v = renderVals(app);
    const items = v["roomItems"] as Record<string, unknown>[];
    expect(items.length).toBeGreaterThan(2);
    const houseOnly = (path: string) => HOUSE_ONLY.filter((p) => p.startsWith(path)).map((p) => p.slice(path.length));
    for (const item of items) {
      expect(Object.keys(item).filter((k) => !houseOnly("room.card.item.").includes(k)).sort()).toEqual(fieldsOf(contract.slots["room.card"]!.props["item"]));
      for (const k of ["sleeps", "count", "numbers", "fromPrice", "code"]) expect(typeof item[k], k).toBe("string");
      expect(item["sleeps"]).toMatch(/^[1-9]\d?$/);
      expect(ICON_NAMES).toContain(item["icon"]);
      for (const has of item["has"] as { icon: string }[]) expect(ICON_NAMES).toContain(has.icon);
    }
    const kinds = v["typeChips"] as Record<string, unknown>[];
    for (const kind of kinds) expect(Object.keys(kind).filter((k) => !houseOnly("home.story.kinds[].").includes(k)).sort()).toEqual(fieldsOf(contract.slots["home.story"]!.props["kinds"]!.of));
    // A room type's icon is the house's own word: a slot is only ever given one the site draws.
    expect([iconOf("bed-single", "bed-double"), iconOf("not-an-icon", "bed-double"), iconOf("toString", "bed-double"), iconOf(null, "bed-double")]).toEqual(["bed-single", "bed-double", "bed-double", "bed-double"]);
  });

  it("keeps the main content and the legal band guarded, and the legal parts, the search and the contract button out of every slot", () => {
    // 1.1: the band after the footer (`data-kit-band`), drawn by the house whatever a skin does.
    expect(contract.guards).toEqual(["[data-kit-band]", "main#wh-main"]);
    expect(Object.keys(contract.slots)).not.toContain("legal");
    expect(Object.keys(contract.hosts)).not.toContain("legal");
    // Nothing to announce and no page text: the legal pages are the house's own rules screens, never a slot.
    expect(contract.rulesSlots).not.toContain("announcement");
    expect(Object.keys(contract.slots)).not.toContain("page.text");
    expect(contract.rulesSlots).toEqual(["header", "footer"]);
  });

  it("reserves every face the house's own stacks name, and draws its accent on its tint at AA", () => {
    const tokens = readFileSync(join(root, "src", "app", "tokens.css"), "utf8");
    const named = [...tokens.matchAll(/--app-font-(?:text|mono):\s*([^;]+);/g)].flatMap((m) => [...m[1]!.matchAll(/"([^"]+)"/g)].map((f) => f[1]!));
    expect([...new Set(named)].sort()).toEqual([...contract.reservedFaces].sort());
    // The tint's share per theme, as the house's own tokens draw it (10% light, 20% dark).
    const shares = ["light", "dark"].map((theme) => Number(/--accent-soft: color-mix\(in srgb, var\(--wh-accent\) (\d+)%/.exec(tokens.split(/\[data-theme="dark"\]|prefers-color-scheme: dark/)[theme === "light" ? 0 : 1]!)?.[1]));
    expect(shares).toEqual([10, 20]);
    expect(contract.derived).toEqual({ "--accent-soft": ["--accent", "--surface", { light: shares[0], dark: shares[1] }] });
    expect(contract.aaPairs).toEqual([{ fg: "--accent", on: "--accent-soft", need: 4.5 }]);
  });

  it("shows pages at /pages/ in the site format kit 1.3 reads, the guest router's one parameter path, held to the kit's address rule", () => {
    expect(parseContract(contract).pages).toEqual({ prefix: `/${PAGES_PREFIX}/`, format: 2 });
    expect(PAGE_ADDRESS.source).toBe(PAGE_ADDRESS_RE.source);
    // The prefix is no screen's path: a page's address never shadows one.
    expect(SURFACE_NAV.map((e) => e.path)).not.toContain(PAGES_PREFIX);
    expect(GUEST_VIEWS.map(screenName)).not.toContain(PAGES_PREFIX);
  });

  it("fits a house's own skin package (Fernlight, `skins/fernlight/`), and refuses one that reaches past it", () => {
    const fern = read("skins/fernlight/skin.json") as Record<string, unknown>;
    const manifest = read("skins/fernlight/manifest.json") as { key: string; addOn: { attaches: { app: string }[]; skin: { of: unknown; data: string; assets: string[] } } };
    expect(manifest.key).toMatch(/^local-/);
    expect(manifest.addOn.attaches).toEqual([{ app: "hotel" }]);
    // Written for 1.0, it fits 1.4 as it is: a minor only adds.
    expect(manifest.addOn.skin.of).toEqual({ app: "hotel", contract: "1.0" });
    const files = manifest.addOn.skin.assets;
    expect(checkSkin(contract, fern, files)).toEqual({ ok: true, problems: [] });
    for (const file of files) expect(readdirSync(join(root, "skins", "fernlight", file.split("/")[0]!)), file).toContain(file.split("/")[1]);
    // Every face it brings carries its licence beside it.
    for (const face of fern["faces"] as { file: string }[]) expect(files.some((f) => /OFL-.*\.txt$/.test(f) && f.startsWith(face.file.split("/")[0]!))).toBe(true);
    const bad = (change: (s: Record<string, unknown>) => void) => {
      const copy = structuredClone(fern);
      change(copy);
      return checkSkin(contract, copy, files).ok;
    };
    const slots = (s: Record<string, unknown>) => s["slots"] as Record<string, Record<string, unknown>>;
    // A slot on a rules screen's main, a prop the house keeps to itself, a host a slot may not place, a link out of
    // the house, a required host left out, the house's own face declared, another app's contract.
    expect(bad((s) => (slots(s)["reserve"] = { t: "text", text: "x" }))).toBe(false);
    expect(bad((s) => ((slots(s)["room.card"]!["c"] as unknown[]).push({ t: "text", text: "{item.color}" })))).toBe(false);
    expect(bad((s) => ((slots(s)["home.story"] = { t: "host", name: "language" })))).toBe(false);
    expect(bad((s) => ((slots(s)["home.rooms"]!["c"] as unknown[]).push({ t: "link", to: "javascript:alert(1)", text: "x" })))).toBe(false);
    expect(bad((s) => ((slots(s)["home.rooms"]!["c"] as unknown[]).push({ t: "link", to: "//evil.example", text: "x" })))).toBe(false);
    expect(bad((s) => (slots(s)["footer"] = { t: "text", text: "{line}" }))).toBe(false);
    expect(bad((s) => ((s["faces"] as unknown[]).push({ family: "Manrope", file: "fonts/archivo.woff2", weight: "400" })))).toBe(false);
    expect(bad((s) => (s["of"] = { app: "bookings", contract: "1.0" }))).toBe(false);
  });

  it("is released as it is, and only adds within a major", () => {
    expect(read(`skin-contracts/${contract.contract}.json`)).toEqual(contract);
    for (const file of readdirSync(join(root, "skin-contracts"))) {
      const released = read(join("skin-contracts", file)) as SkinContract;
      if (released.contract.split(".")[0] === contract.contract.split(".")[0]) expect(() => assertAdditive(released, contract), file).not.toThrow();
    }
  });

  it("is the contract the manifest says the guest side speaks", () => {
    const manifest = buildManifest() as { frontends: { side: string; skin?: { contract: string } }[] };
    expect(SKIN_CONTRACT).toBe(contract.contract);
    expect(manifest.frontends.find((f) => f.side === "customer")?.skin).toEqual({ contract: contract.contract });
    expect(manifest.frontends.find((f) => f.side === "staff")?.skin).toBeUndefined();
    expect((read("manifest.json") as typeof manifest).frontends.find((f) => f.side === "customer")?.skin).toEqual({ contract: "1.5" });
  });

  it("1.2: adds the owner's announcement and the footer's own lines, each additive, the announcement no rules slot", () => {
    const one = read("skin-contracts/1.1.json") as SkinContract;
    expect(Object.keys(contract.slots).filter((s) => !(s in one.slots))).toEqual(["announcement"]);
    expect(contract.slots["announcement"]!.props).toEqual({ text: { kind: "text" }, link: { kind: "object", props: { label: { kind: "text" }, to: { kind: "target" } }, optional: true } });
    expect(contract.slots["announcement"]!.words).toEqual(["label"]);
    expect(contract.slots["footer"]!.props["lines"]).toEqual({ kind: "list", of: { kind: "text" }, optional: true });
    expect(contract.slots["footer"]!.props["social"]).toEqual({ kind: "list", of: { kind: "object", props: { label: { kind: "text" }, to: { kind: "target" } } }, optional: true });
    expect(contract.rulesSlots).not.toContain("announcement");
    // A 1.0 skin (Fernlight) and a 1.1 one still fit; a skin drawing the announcement fits 1.2, not 1.1.
    const fern = read("skins/fernlight/skin.json") as Record<string, unknown>;
    const files = (read("skins/fernlight/manifest.json") as { addOn: { skin: { assets: string[] } } }).addOn.skin.assets;
    expect(checkSkin(one, fern, files).ok).toBe(true);
    const withLine = structuredClone(fern);
    (withLine["slots"] as Record<string, unknown>)["announcement"] = { t: "text", text: "{text}" };
    withLine["of"] = { app: "hotel", contract: "1.2" };
    expect(checkSkin(contract, withLine, files).ok).toBe(true);
    expect(checkSkin(one, withLine, files).ok).toBe(false);
  });

  it("1.3: pins the contract button's corner at the house's own and derives the tint per theme, Fernlight fitting as it is", () => {
    const two = read("skin-contracts/1.2.json") as SkinContract;
    const three = read("skin-contracts/1.3.json") as SkinContract;
    const tokens = readFileSync(join(root, "src", "app", "tokens.css"), "utf8");
    // The house's corner: its control corner and a pixel (`--app-contract-radius`), as drawn with no skin on.
    expect(tokens).toContain("--app-contract-radius: calc(var(--radius-control) + 1px);");
    const control = Number(/--radius-control: (\d+)px;/.exec(tokens)?.[1]);
    expect(three.contractRadius).toBe(`${String(control + 1)}px`);
    expect(contract.contractRadius).toBe(three.contractRadius);
    expect(two.contractRadius).toBeUndefined();
    // Everything else is 1.2's: no slot, prop, host or word moved.
    const rest = (c: SkinContract) => ({ ...c, $comment: undefined, contract: undefined, kit: undefined, derived: undefined, contractRadius: undefined, looks: undefined });
    expect(rest(three)).toEqual(rest(two));
    // Fernlight (a 1.0 skin, standing in for every installed one) fits as it is, its dark accent on the stronger tint too.
    const fern = read("skins/fernlight/skin.json") as Record<string, unknown>;
    const files = (read("skins/fernlight/manifest.json") as { addOn: { skin: { assets: string[] } } }).addOn.skin.assets;
    expect(checkSkin(contract, fern, files)).toEqual({ ok: true, problems: [] });
    // Not held yet: Fernlight names its hero by the title and shows a card's price without its note.
    expect(contract.slots["home.hero"]!.props["title"]!.heading).toBeUndefined();
    expect(contract.slots["room.card"]!.together).toBeUndefined();
  });

  it("1.4: takes its pages in the site format and changes nothing else (kit 1.3), a 1.3 skin fitting as it is", () => {
    // 1.4 against 1.3, as released: 1.5 adds more (below).
    const changes = diffContracts(read("skin-contracts/1.3.json") as SkinContract, read("skin-contracts/1.4.json") as SkinContract);
    expect(changes.map((c) => `${c.kind} ${c.path} ${c.what}`)).toEqual(["additive pages.format takes its pages in the site format"]);
    const fern = read("skins/fernlight/skin.json") as Record<string, unknown>;
    const files = (read("skins/fernlight/manifest.json") as { addOn: { skin: { assets: string[] } } }).addOn.skin.assets;
    expect(checkSkin(contract, fern, files)).toEqual({ ok: true, problems: [] });
  });

  it("1.5: adds the reviews' two rules screens and their route and changes nothing else, a 1.4 skin fitting as it is", () => {
    const four = read("skin-contracts/1.4.json") as SkinContract;
    const changes = diffContracts(four, contract);
    expect(changes.every((c) => c.kind === "additive"), JSON.stringify(changes)).toBe(true);
    expect(changes.map((c) => c.path).filter((p) => !/route|screen|rules/.test(p))).toEqual([]);
    expect(contract.routes.filter((r) => !four.routes.includes(r))).toEqual(["reviews"]);
    expect(contract.screens.rules.filter((r) => !four.screens.rules.includes(r))).toEqual(["reviews", "review"]);
    for (const view of ["reviews", "review"]) expect(screenKindOf(contract, view, FREE), view).toBe("rules");
    expect(routeOf("reviews", false)).toEqual({ view: "reviews" });
    // Everything else is 1.4's: no slot, prop, host or word moved.
    const rest = (c: SkinContract) => ({ ...c, $comment: undefined, contract: undefined, routes: undefined, screens: undefined });
    expect(rest(contract)).toEqual(rest(four));
    const fern = read("skins/fernlight/skin.json") as Record<string, unknown>;
    const files = (read("skins/fernlight/manifest.json") as { addOn: { skin: { assets: string[] } } }).addOn.skin.assets;
    expect(checkSkin(contract, fern, files)).toEqual({ ok: true, problems: [] });
  });
});
