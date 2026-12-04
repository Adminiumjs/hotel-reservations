/**
 * The legal texts in the manifest: the kinds the guest site shows (a stay on set dates carries no right of
 * withdrawal, so no withdrawal information), the business read from the house's own settings while Studio names none,
 * nothing to import (0.3.5 kept no legal text), the version a reservation was made under kept by Adminium on every
 * door a guest reserves through, and the house's own texts written by its manager alone.
 */
import { describe, expect, it } from "vitest";

import { NO_WITHDRAWAL } from "../legal/texts.ts";
import { buildManifest, LEGAL } from "./build.ts";
import { MUST_CARRY } from "./emails.ts";
import { ROLES } from "./roles.ts";
import { TABLES } from "./tables.ts";

const manifest = buildManifest() as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const stays = TABLES.find((t) => t.ref === "stays")!;
const settings = TABLES.find((t) => t.ref === "settings")!;
const column = (ref: string) => stays.columns.find((c) => c.ref === ref) as Record<string, any> | undefined; // eslint-disable-line @typescript-eslint/no-explicit-any

describe("the legal texts in the manifest", () => {
  it("shows a legal notice and a privacy notice needed wherever the house is, the terms only in the EU, and never a withdrawal text", () => {
    expect(manifest["legal"]).toEqual(LEGAL);
    expect(LEGAL.kinds).toEqual(["legal_notice", "privacy", "terms"]);
    // Owner 2026-12-04: the terms are needed while the guest site shows the EU's consumer parts, as Print Shop's.
    expect(manifest["legal"]["whenEu"]).toEqual(["terms"]);
    expect(manifest["legal"]["eu"]).toEqual({ table: "settings", column: "eu_on" });
    expect(settings.columns.map((c) => c.ref)).toContain("eu_on");
  });

  it("names the business from the house's own settings, every column one the settings have", () => {
    const refs = settings.columns.map((c) => c.ref);
    const { table, name, address, email, phone } = LEGAL.identity;
    expect(table).toBe("settings");
    for (const ref of [name, ...address, email, phone]) expect(refs).toContain(ref);
  });

  it("imports nothing: 0.3.5 kept no legal text in its settings", () => {
    expect(manifest["legal"]).not.toHaveProperty("import");
    const texts = settings.columns.map((c) => c.ref).filter((ref) => /terms|privacy|legal|imprint/.test(ref));
    expect(texts).toEqual([]);
  });

  it("keeps the version a reservation was made under, with when it was accepted and whether it was assumed", () => {
    expect(column("legal_version")).toMatchObject({ type: "text", nullable: true, maxLength: 30, rules: { legalVersion: { acceptedAt: "terms_accepted_at", assumed: "legal_assumed" } } });
    expect(column("terms_accepted_at")).toMatchObject({ type: "timestamptz", nullable: true });
    expect(column("legal_assumed")).toMatchObject({ type: "bool", nullable: true });
  });

  it("lets every door a guest reserves through send the version, and nothing else of the three", () => {
    const doors = (manifest["publicAccess"] as Record<string, any>[]).filter((e) => e["table"] === "stays" && (e["methods"] as string[]).includes("POST")); // eslint-disable-line @typescript-eslint/no-explicit-any
    expect(doors).toHaveLength(4);
    for (const door of doors) {
      expect(door["writable"]).toContain("legal_version");
      expect(door["writable"]).not.toContain("terms_accepted_at");
      expect(door["writable"]).not.toContain("legal_assumed");
    }
    // A guest's change of their own stay names it only where the change is a new duty to pay: the new dates, accepted
    // under the texts the page showed (Adminium 0.3.89 records a newer version on the guest's own change).
    const changes = (manifest["publicAccess"] as Record<string, any>[]).filter((e) => e["table"] === "stays" && (e["methods"] as string[]).includes("PATCH")); // eslint-disable-line @typescript-eslint/no-explicit-any
    const naming = changes.filter((door) => ((door["writable"] ?? []) as string[]).includes("legal_version"));
    expect(naming.map((door) => door["writable"])).toEqual([["arrive", "depart", "legal_version"]]);
    for (const door of changes) {
      expect(door["writable"] ?? []).not.toContain("terms_accepted_at");
      expect(door["writable"] ?? []).not.toContain("legal_assumed");
    }
  });

  it("lets no role type the three, and gives the house's own texts to its manager alone", () => {
    for (const role of ROLES) {
      const limits = (role as { limits?: Record<string, { writable?: string[]; creatable?: string[] }> }).limits?.["stays"];
      for (const ref of ["legal_version", "terms_accepted_at", "legal_assumed"]) {
        expect(limits?.writable ?? []).not.toContain(ref);
        expect(limits?.creatable ?? []).not.toContain(ref);
      }
      expect([role.key, role.permissions.includes("legal:@:edit")]).toEqual([role.key, role.key === "manager"]);
    }
  });

  it("prints in each confirmation the terms its stay was made under, the no-withdrawal line, the version and its acceptance, kept in an edited copy", () => {
    type Tpl = { key: string; mustCarry?: string[]; locales: Record<string, { blocks: { id: string; data: Record<string, unknown>; showWhen?: { var: string } }[]; footer: string }> };
    const templates = manifest["emailTemplates"] as Tpl[];
    const confirmations = templates.filter((t) => t.mustCarry !== undefined).map((t) => t.key);
    expect(confirmations).toEqual(["hotel-stay-made", "hotel-stay-made-desk", "hotel-stay-made-pay"]);
    for (const t of templates) {
      for (const [tag, locale] of Object.entries(t.locales)) {
        // Every e-mail names the house as Adminium keeps it for this install, never another's.
        expect(locale.footer, `${t.key} ${tag}`).toContain("{{appName}} · {{legal.business.address|}} · {{legal.business.phone|}} · {{legal.business.email|}}");
        if (!confirmations.includes(t.key)) {
          expect(locale.blocks.map((b) => b.id)).not.toContain("terms");
          continue;
        }
        const ids = locale.blocks.map((b) => b.id);
        for (const id of MUST_CARRY) expect(ids, `${t.key} ${tag}`).toContain(id);
        expect(t.mustCarry).toEqual([...MUST_CARRY]);
        const block = (id: string) => locale.blocks.find((b) => b.id === id)!;
        expect(block("terms").data).toEqual({ paras: ["{{stay.legal.terms}}"], onlyWith: "stay.legal.terms" });
        expect(block("no-withdrawal").data).toEqual({ paras: [NO_WITHDRAWAL[tag as keyof typeof NO_WITHDRAWAL]], onlyWith: "practice.eu_on" });
        expect(block("legal-version").showWhen).toEqual({ var: "stay.legal.version" });
        expect(JSON.stringify(block("legal-version").data)).toContain("{{stay.legal.version}}");
        expect(block("legal-accepted").showWhen).toEqual({ var: "stay.legal.accepted_at" });
        // The legal parts come after the stay's figures and the house's own cancellation words.
        expect(ids.indexOf("terms")).toBeGreaterThan(ids.indexOf("cancel"));
      }
    }
  });
});
