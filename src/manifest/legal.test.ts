/**
 * The legal texts in the manifest: the kinds the guest site shows (a stay on set dates carries no right of
 * withdrawal, so no withdrawal information), the business read from the house's own settings while Studio names none,
 * nothing to import (0.3.5 kept no legal text), the version a reservation was made under kept by Adminium on every
 * door a guest reserves through, and the house's own texts written by its manager alone.
 */
import { describe, expect, it } from "vitest";

import { buildManifest, LEGAL } from "./build.ts";
import { ROLES } from "./roles.ts";
import { TABLES } from "./tables.ts";

const manifest = buildManifest() as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const stays = TABLES.find((t) => t.ref === "stays")!;
const settings = TABLES.find((t) => t.ref === "settings")!;
const column = (ref: string) => stays.columns.find((c) => c.ref === ref) as Record<string, any> | undefined; // eslint-disable-line @typescript-eslint/no-explicit-any

describe("the legal texts in the manifest", () => {
  it("shows a legal notice, a privacy notice and the terms, each needed wherever the house is, and never a withdrawal text", () => {
    expect(manifest["legal"]).toEqual(LEGAL);
    expect(LEGAL.kinds).toEqual(["legal_notice", "privacy", "terms"]);
    expect(manifest["legal"]).not.toHaveProperty("whenEu");
    expect(manifest["legal"]).not.toHaveProperty("eu");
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
    // A guest's change of their own stay never names it: the column is written once.
    const changes = (manifest["publicAccess"] as Record<string, any>[]).filter((e) => e["table"] === "stays" && (e["methods"] as string[]).includes("PATCH")); // eslint-disable-line @typescript-eslint/no-explicit-any
    for (const door of changes) expect(door["writable"] ?? []).not.toContain("legal_version");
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
});
