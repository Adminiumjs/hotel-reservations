/**
 * The house's guests, as the manifest tells Adminium of them: who a guest is
 * and where they are copied, which emails the do-not-email list may stop
 * (none), which tables the law keeps, and the reservation's tick — declared
 * with the very sentences the guest site shows, and the only way the
 * newsletter is said yes to from the guest's side.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { mailClassOf } from "@adminiumjs/manifest";
import { describe, expect, it } from "vitest";

import index from "../../translations/index.json" with { type: "json" };
import { CUSTOMER, keysBySentence, SHARED, STAFF, together } from "../i18n/shipped.ts";
import { buildManifest } from "./build.ts";
import { LOCALES } from "./labels.ts";
import { KINDS, TEXT_KINDS } from "./outbox.ts";
import { boxKey, OFFERS_SENTENCES, TEXT_SENTENCES, TICK_SENTENCES } from "./people.ts";

type Json = Record<string, unknown>;
type Entry = Json & { table: string; key?: string; methods: string[]; writable?: string[]; consent?: Json; identity?: Json; claim?: Json; claimedBy?: Json };
type Limits = Record<string, { writable?: string[]; creatable?: string[] }>;

const manifest = buildManifest() as Json & {
  people: Json[];
  publicAccess: Entry[];
  outbox: Json & { recipient: Json; classes: Record<string, string> };
  requiredSchema: { tables: (Json & { ref: string; keep?: Json; columns: (Json & { ref: string; rules?: Json })[] })[] };
  roles: (Json & { key: string; permissions: string[]; limits?: Limits })[];
  compatibility: Json;
};
const table = (ref: string) => manifest.requiredSchema.tables.find((t) => t.ref === ref)!;
const column = (t: string, ref: string) => table(t).columns.find((c) => c.ref === ref);
/** The screens' words by their English sentence, in each language (from the folder, `translations/`). */
const ALL = together(SHARED, CUSTOMER, STAFF);
const SCREENS: Record<string, Record<string, string>> = Object.fromEntries(
  Object.entries(ALL).map(([tag, words]) => [tag, Object.fromEntries([...keysBySentence(ALL["en-US"])].map(([sentence, key]) => [sentence, words[key]!]))]),
);
const booking = () => manifest.publicAccess.find((e) => e.table === "stays" && e.methods.includes("POST"))!;

describe("the words beside the boxes a guest ticks", () => {
  // The consent logs keep these sentences with each tick as the wording agreed to: a server may never change them in
  // a language the app ships, or the page would say one thing and the log another.
  it("are locked in translations/index.json, every one of them", () => {
    const sentences = [...new Set([...TICK_SENTENCES, ...TEXT_SENTENCES, ...OFFERS_SENTENCES])];
    expect(sentences.map(boxKey).sort()).toEqual([...index.locked].sort());
    expect(index.locked).toEqual([
      "house.email-me-news-and-offers-from-hotel",
      "house.every-email-has-a-link-to-stop-them",
      "house.text-me-about-my-stay",
      "house.your-arrival-details-and-if-your-dates-change",
      "house.optional-you-can-stop-at-any-time-each-text-tells-you-how",
      "house.text-me-offers-from-hotel",
    ]);
  });
});

describe("the house's guests", () => {
  it("are the guest accounts: their address, whole name, first name, language and the newsletter's consent, and every copy of them", () => {
    expect(manifest.people).toEqual([
      {
        table: "customers",
        kind: "people",
        email: "email",
        name: "full_name",
        firstName: { column: "first_name" },
        language: "language",
        phone: "mobile",
        consent: { column: "opt_in", purpose: "newsletter" },
        copies: [
          { table: "stays", column: "first_name", holds: "name", via: "customer_id" },
          { table: "stays", column: "last_name", holds: "name", via: "customer_id" },
          { table: "stays", column: "guest_name", holds: "name", via: "customer_id" },
          { table: "stays", column: "email", holds: "email", via: "customer_id" },
          { table: "stays", column: "mobile", holds: "phone", via: "customer_id" },
          { table: "stays", column: "bill_to", holds: "details", via: "customer_id" },
        ],
      },
    ]);
    // 0.3.38 first read the house's guests; the floor has since moved on (0.4.34, a payment after a change of currency).
    expect(manifest.compatibility["minAdminiumVersion"]).toBe("0.4.34");
  });

  it("have one address: the outbox's and the one they sign in with", () => {
    const person = manifest.people[0]!;
    expect(manifest.outbox.recipient["table"]).toBe(person["table"]);
    expect(manifest.outbox.recipient["email"]).toBe(person["email"]);
    const signIn = manifest.publicAccess.filter((e) => e.table === "customers" && e.claim !== undefined);
    expect(signIn.map((e) => e.claim!["email"])).toEqual([person["email"]]);
  });

  it("are named by their two names joined, as a stay's guest is, and that name is personal", () => {
    expect(column("customers", "full_name")).toEqual({ ...column("stays", "guest_name"), ref: "full_name", label: column("customers", "full_name")!["label"] });
    expect(column("customers", "full_name")!.rules).toEqual({ personal: true, formula: { join: ["first_name", " ", "last_name"] } });
  });

  it("keep a language with the same eight choices as a stay's, filled by the reservation that makes them", () => {
    expect(column("customers", "language")).toEqual(column("stays", "language"));
    expect(booking().identity!["fill"]).toEqual({ first_name: "first_name", last_name: "last_name", language: "language", mobile: "mobile" });
  });

  it("are copied onto columns that hold what the copy says, and what a guest writes about themselves is personal", () => {
    for (const copy of manifest.people[0]!["copies"] as { table: string; column: string }[]) {
      expect([copy.table, copy.column, column(copy.table, copy.column)?.["type"]]).toEqual([copy.table, copy.column, "text"]);
    }
    expect(column("stays", "note")!.rules).toEqual({ personal: true });
  });
});

describe("the tables the law keeps", () => {
  it("are the guest register and its money — reservations, charges, nights not stayed and payments — kept for tax, and no other", () => {
    const kept = manifest.requiredSchema.tables.filter((t) => t.keep !== undefined).map((t) => [t.ref, t.keep]);
    expect(kept).toEqual([
      ["stays", { law: "tax" }],
      ["charges", { law: "tax" }],
      ["stay_credits", { law: "tax" }],
      ["payments", { law: "tax" }],
    ]);
  });
});

describe("the house's emails", () => {
  it("are every one service mail: the do-not-email list stops none", () => {
    expect(Object.keys(manifest.outbox.classes).sort()).toEqual([...KINDS, ...TEXT_KINDS].sort());
    for (const kind of KINDS) expect([kind, mailClassOf(manifest as never, { outboxKind: kind })]).toEqual([kind, "service"]);
  });

  it("and every text is a service text, sent as a text and nothing else", () => {
    const box = manifest.outbox as unknown as { channels: Record<string, string>; classes: Record<string, string> };
    expect(box.channels).toEqual(Object.fromEntries(TEXT_KINDS.map((kind) => [kind, "sms"])));
    for (const kind of TEXT_KINDS) expect([kind, box.classes[kind]]).toEqual([kind, "service"]);
    // One kind, one channel: no email kind is also a text.
    for (const kind of KINDS) expect(box.channels[kind]).toBeUndefined();
  });
});

describe("the reservation's tick", () => {
  const wording = (booking().consent as { wording: { version: number; text: Record<string, string> } }).wording;

  it("is declared with the sentences the reservation shows, in every language, as version 1", () => {
    expect(wording.version).toBe(1);
    expect(Object.keys(wording.text).sort()).toEqual([...LOCALES].sort());
    for (const tag of LOCALES) {
      const shown = TICK_SENTENCES.map((sentence) => (tag === "en-US" ? sentence : SCREENS[tag]![sentence]));
      expect(shown.every((s) => typeof s === "string" && s !== "" && !s.includes("\n"))).toBe(true);
      expect([tag, wording.text[tag]]).toEqual([tag, shown.join("\n")]);
      // The house's name stands in each language where the box shows it.
      expect([tag, wording.text[tag]!.includes("{hotel}")]).toEqual([tag, true]);
    }
    // And the guest site says exactly these, by these English keys.
    const screen = readFileSync(join(__dirname, "..", "app", "vals", "guest.ts"), "utf8");
    for (const sentence of TICK_SENTENCES) expect(screen).toContain(`tr(${JSON.stringify(sentence)}`);
  });

  it("is carried by the reservation alone, kept for the guest the address finds or the guest signed in", () => {
    const ticks = manifest.publicAccess.filter((e) => (e.writable ?? []).includes("opt_in"));
    // The reservation, and the same reservation paid as it is made (by the guest's choice, or first): each its own door.
    expect(ticks.map((e) => [e.table, e.key ?? "customer", e.methods.join()])).toEqual([
      ["stays", "customer", "POST"],
      ["stays", "customer", "POST"],
      ["stays", "customer", "POST"],
      ["stays", "customer", "POST"],
    ]);
    for (const e of ticks) {
      expect(e.consent).toEqual({ column: "opt_in", purpose: "newsletter", wording });
      expect([e.identity!["table"], e.identity!["link"], e.claimedBy!["table"], e.claimedBy!["column"]]).toEqual(["customers", "customer_id", "customers", "customer_id"]);
    }
    expect(ticks.map((e) => e["pay"] ?? false)).toEqual([false, true, true, false]);
    // No other door of the site takes a tick.
    expect(manifest.publicAccess.filter((x) => x.consent !== undefined)).toEqual(ticks);
  });

  it("is the only yes the guest's side can give: their own account cannot set the newsletter by hand", () => {
    const account = manifest.publicAccess.find((e) => e.table === "customers" && e.claim !== undefined)!;
    expect(account.writable).toEqual(["first_name", "last_name"]);
    expect(manifest.publicAccess.filter((e) => e.table === "customers" && (e.writable ?? []).includes("opt_in"))).toEqual([]);
    // Deleting their details still empties it: Adminium records the withdrawal first.
    expect((account["forget"] as { columns: string[] }).columns).toContain("opt_in");
  });

  it("is the guest's own: no role writes it on a reservation, at the desk or as the manager", () => {
    for (const r of manifest.roles) {
      const stays = r.limits?.["stays"];
      if (stays === undefined) continue;
      expect([r.key, (stays.writable ?? []).includes("opt_in"), (stays.creatable ?? []).includes("opt_in")]).toEqual([r.key, false, false]);
    }
    // Every role that may change a reservation has a column limit on it, so the line above holds for each.
    for (const r of manifest.roles.filter((x) => x.permissions.some((p) => p === "table:@stays:create" || p === "table:@stays:update"))) {
      expect([r.key, r.limits?.["stays"] !== undefined]).toEqual([r.key, true]);
    }
  });
});

describe("the reservation's boxes for texts", () => {
  type Box = { column: string; phone: string; class: string; wording: { version: number; text: Record<string, string> } };
  const boxes = () => booking()["textConsent"] as Box[];
  const service = () => boxes()[0]!;
  const offers = () => boxes()[1]!;

  it("are two, each declared with the sentences the forms show, in every language, as version 1", () => {
    expect(boxes().map((b) => [b.column, b.class])).toEqual([
      ["texts_ok", "service"],
      ["offers_ok", "marketing"],
    ]);
    for (const [box, sentences, file] of [
      [service(), TEXT_SENTENCES, "textBox.ts"],
      [offers(), OFFERS_SENTENCES, "textBox.ts"],
    ] as const) {
      expect(box.wording.version).toBe(1);
      expect(Object.keys(box.wording.text).sort()).toEqual([...LOCALES].sort());
      for (const tag of LOCALES) {
        const shown = sentences.map((sentence) => (tag === "en-US" ? sentence : SCREENS[tag]![sentence]));
        expect(shown.every((s) => typeof s === "string" && s !== "" && !s.includes("\n"))).toBe(true);
        expect([tag, box.wording.text[tag]]).toEqual([tag, shown.join("\n")]);
      }
      // The boxes the screens draw say exactly these, by these English keys.
      const screen = readFileSync(join(__dirname, "..", "app", file), "utf8");
      for (const sentence of sentences) expect(screen).toContain(`tr(${JSON.stringify(sentence)}`);
    }
    // The offers box names the house, as the prompt words it: "Text me offers from Wren House".
    expect(offers().wording.text["en-US"]!.split("\n")[0]).toBe("Text me offers from {hotel}");
  });

  it("are their own boxes for the stay's mobile, never the email tick, on every reservation door and no other", () => {
    for (const box of boxes()) {
      expect(box.phone).toBe("mobile");
      expect(box.column).not.toBe((booking().consent as Json)["column"]);
    }
    const doors = manifest.publicAccess.filter((e) => (e.writable ?? []).includes("texts_ok"));
    expect(doors.length).toBe(4);
    for (const e of doors) {
      expect(e["textConsent"]).toEqual(boxes());
      expect(e.writable).toContain("offers_ok");
    }
    expect(manifest.publicAccess.filter((e) => e["textConsent"] !== undefined)).toEqual(doors);
  });

  it("start unticked and are never needed to book", () => {
    for (const ref of ["texts_ok", "offers_ok"]) {
      expect(column("stays", ref)).toMatchObject({ type: "bool", default: false });
      expect(column("stays", ref)!.rules).toBeUndefined();
      for (const e of manifest.publicAccess.filter((x) => x["textConsent"] !== undefined)) {
        expect((e["requires"] as string[] | undefined) ?? []).not.toContain(ref);
        expect((e["defaults"] as Json | undefined)?.[ref]).toBeUndefined();
      }
    }
  });

  it("let the desk tick the one for texts about a stay once the guest said yes; the one for offers is the guest's alone", () => {
    const writes = (key: string) => manifest.roles.find((r) => r.key === key)!.limits?.["stays"];
    expect(writes("front-desk")!.writable).toContain("texts_ok");
    expect(writes("front-desk")!.creatable).toContain("texts_ok");
    expect(writes("housekeeping")?.writable ?? []).not.toContain("texts_ok");
    for (const r of manifest.roles) {
      const stays = r.limits?.["stays"];
      if (stays === undefined) continue;
      expect([r.key, (stays.writable ?? []).includes("offers_ok"), (stays.creatable ?? []).includes("offers_ok")]).toEqual([r.key, false, false]);
    }
  });

  it("send a text about a stay to the mobile on the stay; a run of offers reads the guest's own mobile", () => {
    expect((manifest.outbox.recipient["textPhone"] as Json)).toEqual({ via: "stay_id", column: "mobile" });
    // A plain column, filled with a guest's first reservation: no rule over the stays' boxes, which an update could not keep.
    expect(column("customers", "mobile")).toMatchObject({ type: "text", nullable: true, rules: { personal: true } });
    expect((booking().identity as Json)["fill"]).toMatchObject({ mobile: "mobile" });
    expect(manifest.outbox.recipient["phone"]).toBe("mobile");
    expect(manifest.people[0]!["phone"]).toBe("mobile");
  });
});
