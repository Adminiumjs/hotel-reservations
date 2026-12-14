/**
 * The house's review requests, as the manifest tells Adminium of them: which stay may be asked and when, the two
 * e-mails in every language, who may say a stay was told about them, and Forms & surveys asked for.
 */
import { describe, expect, it } from "vitest";

import { buildManifest } from "./build.ts";
import { LOCALES } from "./labels.ts";
import { REVIEW_KINDS, REVIEW_REMINDER_DAYS } from "./outbox.ts";
import { DECIDED, GUESTS_OWN, REVIEW_SAID_AT_BOOKING } from "./roles.ts";

type Json = Record<string, unknown>;
type Block = { block: string; id: string; data: Json };
type Column = Json & { ref: string; rules?: Json };
type Template = Json & { key: string; vars: string[]; locales: Record<string, { subject: string; preheader: string; blocks: Block[]; footer: string }> };
const manifest = buildManifest() as Json & {
  addOns: { suggests: Json[]; features?: Json[] };
  outbox: Json & { producers: (Json & { kind: string })[]; purposes: Record<string, string>; reviewLinks: Json; links: Record<string, string> };
  requiredSchema: { tables: (Json & { ref: string; columns: Column[] })[] };
  publicAccess: (Json & { table: string; methods: string[]; writable?: string[]; key?: string })[];
  roles: (Json & { key: string; limits?: Record<string, { writable?: string[]; creatable?: string[] }> })[];
  emailTemplates: Template[];
};
const column = (table: string, ref: string) => manifest.requiredSchema.tables.find((t) => t.ref === table)!.columns.find((c) => c.ref === ref)!;
const json = (value: unknown) => JSON.stringify(value);

describe("which stay the house may ask for a review", () => {
  it("is one with a guest the house knows, checked out, made online or told at the desk, and never one whose box said no", () => {
    expect(column("stays", "review_ask").rules?.["formula"]).toEqual({
      if: [
        { isNull: "review_ask_from" },
        0,
        { if: [{ isNull: "customer_id" }, 0, { if: [{ eq: ["no_review_request", true] }, 0, { if: [{ eq: ["status", "departed"] }, { if: [{ or: [{ eq: ["channel", "online"] }, { eq: ["told_reviews", true] }] }, 1, 0] }, 0] }] }] },
      ],
    });
  });

  it("is never a stay from before this version: from when it may be asked is stamped as a stay is made, and only by Adminium", () => {
    expect(column("stays", "review_ask_from").rules?.["stamp"]).toEqual({ set: "now", on: "create", strict: true });
    expect(column("stays", "review_ask_from")["nullable"]).toBe(true);
  });

  it("reads a stay made on the dashboard as made at the desk: only the guest site's door stamps it online", () => {
    expect(column("stays", "channel").rules?.["stamp"]).toEqual({ set: { byOrigin: { public: "online", staff: "desk" } }, on: "create", strict: true });
  });

  it("keeps its own decided columns and the guest's box out of every role's hands, and the desk's tick for the stay's making", () => {
    expect(DECIDED["stays"]).toEqual(expect.arrayContaining(["review_ask_from", "reviewed_at"]));
    expect(GUESTS_OWN["stays"]).toContain("no_review_request");
    for (const role of manifest.roles) {
      const stays = role.limits?.["stays"];
      if (stays === undefined) continue;
      for (const ref of ["review_ask_from", "reviewed_at", "no_review_request", "review_ask", ...REVIEW_SAID_AT_BOOKING]) expect([role.key, ref, (stays.writable ?? []).includes(ref)]).toEqual([role.key, ref, false]);
      if (stays.creatable !== undefined) expect([role.key, stays.creatable.includes("told_reviews"), stays.creatable.includes("no_review_request")]).toEqual([role.key, true, false]);
    }
  });

  it("lets a guest say no only as they reserve, on the guest site, and never change it after", () => {
    const stays = manifest.publicAccess.filter((e) => e.table === "stays");
    for (const e of stays) expect([e.methods.join(), (e.writable ?? []).includes("no_review_request")]).toEqual([e.methods.join(), e.methods.includes("POST")]);
    expect(stays.filter((e) => e.methods.includes("POST")).length).toBeGreaterThan(0);
  });

  it("asks nobody on a new install, shows reviews, and dates when they were first shown", () => {
    expect([column("settings", "reviews_on")["default"], column("settings", "reviews_public")["default"]]).toEqual([false, true]);
    expect(column("settings", "reviews_public_since").rules?.["stamp"]).toEqual({ set: "now", on: { column: "reviews_public", values: [true] } });
  });

  it("checks each new review first on every install, new and updated, and keeps when the screen's note was answered", () => {
    // No seed row can be written (the settings row needs the house's own name, address and phone), so a new house
    // starts as an updated one does; the Reviews screen offers "publish at once" once.
    expect([column("settings", "reviews_publish")["enum"], column("settings", "reviews_publish")["default"]]).toEqual([["check", "hold", "open"], "check"]);
    expect(column("settings", "reviews_publish_asked")).toMatchObject({ type: "timestamptz", nullable: true });
    expect(manifest["seeds"] ?? []).toEqual([]);
  });

  it("says how a review goes out: the house's mode and its “show reviews” switch, read by Adminium as each is taken", () => {
    const stays = manifest.requiredSchema.tables.find((t) => t.ref === "stays")! as unknown as { review: Json };
    expect(stays.review["publish"]).toEqual({ mode: { table: "settings", column: "reviews_publish" }, site: { table: "settings", column: "reviews_public" } });
  });

  it("lets the guest site read how a new review goes out, for what its review page promises, and never the note's answer", () => {
    const settings = manifest.publicAccess.find((e) => e.table === "settings" && ((e["select"] ?? []) as string[]).includes("reviews_on"))!;
    expect(settings["select"]).toEqual(expect.arrayContaining(["reviews_on", "reviews_public", "reviews_publish", "review_link"]));
    expect(settings["select"]).not.toContain("reviews_publish_asked");
  });

  it("asks for Forms & surveys, ticked, and names the reviews feature after it", () => {
    expect(manifest.addOns.suggests.find((s) => s["key"] === "forms")).toMatchObject({ range: "^1.0.34", checked: true });
    expect(json(manifest.addOns)).toContain('"id":"reviews"');
  });
});

describe("the review request and its reminder", () => {
  const producers = manifest.outbox.producers.filter((p) => (REVIEW_KINDS as readonly string[]).includes(p.kind));

  it("go out at 10:00 the day after the check-out, and four days later, only while the house asks", () => {
    expect(producers.map((p) => p.kind)).toEqual([...REVIEW_KINDS]);
    for (const p of producers) {
      expect(p["gate"]).toEqual({ feature: "reviews", setting: { table: "settings", column: "reviews_on" } });
      expect(p["onChange"]).toEqual({ table: "stays", column: "status", to: "departed", where: { column: "review_ask", eq: 1 } });
      expect(p["due"]).toEqual({ date: "checked_out_at", days: p.kind === "review-request" ? 1 : 1 + REVIEW_REMINDER_DAYS, at: "10:00" });
      expect([p["supersede"], p["dropWhen"]]).toEqual(["review", [{ column: "review_ask", eq: 0, reason: "no-longer-needed" }]]);
    }
    expect(manifest.outbox.purposes).toEqual({ "review-request": "surveys", "review-reminder": "surveys" });
    expect(manifest.outbox.reviewLinks).toEqual({ kinds: [...REVIEW_KINDS], link: "stay", page: "/review" });
    expect(manifest.outbox.links["stay"]).toBe("stay_id");
  });

  it.each(REVIEW_KINDS.map((kind) => [kind]))("%s: in every language, five star links, the button, the stop link, and a line when there is none", (kind) => {
    const t = manifest.emailTemplates.find((x) => x.key === `hotel-${kind}`)!;
    // Engine-made links are never the template's own variables.
    expect(t.vars).not.toContain("reviewLink");
    expect(t.vars).not.toContain("stopLink");
    expect(Object.keys(t.locales).sort()).toEqual([...LOCALES].sort());
    for (const tag of LOCALES) {
      const l = t.locales[tag]!;
      const by = (id: string) => l.blocks.find((b) => b.id === id)!;
      expect([tag, l.subject.includes("{{appName}}")]).toEqual([tag, true]);
      expect((by("stars").data["links"] as { url: string }[]).map((link) => link.url)).toEqual([1, 2, 3, 4, 5].map((n) => `{{reviewLink}}&star=${String(n)}`));
      expect(by("write").data["url"]).toBe("{{reviewLink}}");
      expect([by("stop").data["onlyWith"], json(by("stop"))]).toEqual(["stopLink", expect.stringContaining("{{stopLink}}")]);
      expect(by("stop-note").data["onlyWith"]).toBe("stopLink");
      expect([by("no-stop").data["onlyWithout"], json(by("no-stop"))]).toEqual(["stopLink", expect.stringContaining("{{practice.email}}")]);
      // "We publish good and bad alike" only while the guest site shows reviews.
      expect(by("alike").data["onlyWith"]).toBe("practice.reviews_shown");
      // Worked out by the save that turns asking on: it reads that switch as well as the site's.
      expect(column("settings", "reviews_shown").rules?.["formula"]).toEqual({ if: [{ and: [{ eq: ["reviews_on", true] }, { eq: ["reviews_public", true] }] }, 1, { div: [0, 0] }] });
      // The house's postal address in the footer.
      expect(l.footer).toContain("{{legal.business.address|}}");
      // The request names the stay; the reminder asks once more.
      if (kind === "review-request") expect(json(by("body"))).toContain("{{room_type.name}}");
    }
  });

  it("speaks each language in its own words, not English", () => {
    for (const kind of REVIEW_KINDS) {
      const t = manifest.emailTemplates.find((x) => x.key === `hotel-${kind}`)!;
      const en = t.locales["en-US"]!;
      for (const tag of LOCALES.filter((x) => x !== "en-US")) {
        const l = t.locales[tag]!;
        expect([kind, tag, l.subject === en.subject, l.footer === en.footer]).toEqual([kind, tag, false, false]);
      }
    }
  });
});
