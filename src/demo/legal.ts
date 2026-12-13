/**
 * The demo's Adminium keeps Wren House's legal texts as a real one would (0.3.86+): numbered versions, each holding
 * every kind; the newest read on every surface; the version a reservation was made under, taken only when it is the
 * newest or the one before it for two hours after a publish, refused otherwise (`LEGAL_VERSION_MOVED`, with the newest
 * number); a reservation sent with none takes the newest, marked as assumed. The texts are samples, in English, and
 * say so.
 *
 * DEMO BUILD ONLY — nothing in a real build imports it.
 */
import { ApiError, LEGAL_KINDS, type LegalKind, type LegalTexts } from "../data/wire.ts";
import type { World } from "./world.ts";

/** How long the version a newer one replaced is still taken (a tab left open through a publish). */
export const GRACE_MS = 2 * 60 * 60_000;

/** Wren House's sample texts: version 1, published a month before the demo starts. */
export const SAMPLE_TEXTS: Record<LegalKind, string> = {
  legal_notice: [
    "This is a sample legal notice for the demo: a real house writes its own in Adminium's Studio.",
    "",
    "## Who runs this house",
    "Wren House, Four Quay Steps, Bellhaven",
    "E-mail: [stay@wrenhouse.example](mailto:stay@wrenhouse.example)",
    "Phone: (207) 555-0142",
  ].join("\n"),
  privacy: [
    "This is a sample privacy notice for the demo: a real house writes its own in Adminium's Studio.",
    "",
    "## What we keep",
    "- Your name, e-mail and mobile, to hold your room and tell you about your stay.",
    "- What you reserved and paid, for as long as tax law asks.",
    "- After a stay we may e-mail you to ask for a review (our legitimate interest). A review you send shows your first name and initial if we publish it.",
    "",
    "## Your rights",
    "Ask us at [stay@wrenhouse.example](mailto:stay@wrenhouse.example) for a copy of your details, or to delete them.",
  ].join("\n"),
  terms: [
    "These are sample terms for the demo: a real house writes its own in Adminium's Studio.",
    "",
    "## Your reservation",
    "1. A reservation is made when we confirm it by e-mail.",
    "2. Your room is ready from the time on your confirmation, and is yours until the morning you leave.",
    "",
    "## Cancelling",
    "You can cancel at no charge until the time your confirmation names. After it, a cancellation is marked as late.",
  ].join("\n"),
};

interface Version {
  number: number;
  id: string;
  publishedAt: number;
  texts: Partial<Record<LegalKind, string>>;
}

export class DemoLegal {
  private readonly versions: Version[] = [];
  private readonly world: World;

  constructor(world: World, texts: Partial<Record<LegalKind, string>> | null = SAMPLE_TEXTS, at = world.now - 30 * 86_400_000) {
    this.world = world;
    if (texts !== null) this.publish(texts, at);
  }

  /** The newest version, or none while nothing is published. */
  newest(): Version | null {
    return this.versions[this.versions.length - 1] ?? null;
  }

  /** A new version: the texts given, the rest carried as they were. */
  publish(texts: Partial<Record<LegalKind, string>> = {}, at = this.world.now): number {
    const was = this.newest()?.texts ?? {};
    const number = this.versions.length + 1;
    this.versions.push({ number, id: `lgv_demo${String(number).padStart(22, "0")}`, publishedAt: at, texts: { ...was, ...texts } });
    return number;
  }

  /** What the guest site reads: the newest version, its texts, the house's own business from its settings. */
  read(): LegalTexts {
    const v = this.newest();
    const s = this.world.settings();
    const text = (key: string) => (typeof s[key] === "string" && s[key] !== "" ? String(s[key]) : undefined);
    const business = { name: text("name"), address: [text("address"), text("town")].filter((p) => p !== undefined).join("\n") || undefined, email: text("email"), phone: text("phone") };
    return {
      version: v?.number ?? null,
      texts: v === null ? {} : Object.fromEntries(LEGAL_KINDS.filter((k) => (v.texts[k] ?? "").trim() !== "").map((k) => [k, v.texts[k]!])),
      business: Object.fromEntries(Object.entries(business).filter(([, value]) => value !== undefined)) as LegalTexts["business"],
    };
  }

  /** The kinds the newest version leaves empty: what the desk's Today says the house still needs. */
  missing(): LegalKind[] {
    const v = this.newest();
    return LEGAL_KINDS.filter((k) => (v?.texts[k] ?? "").trim() === "");
  }

  /** A reservation made at the desk: the newest version, never accepted by the guest. */
  staffStamp(): Record<string, unknown> {
    const newest = this.newest();
    return newest === null ? {} : { legal_version: newest.id, terms_accepted_at: null, legal_assumed: null };
  }

  /**
   * The columns a guest's reservation is stamped with, from the version its page sent (a number, as text) or none:
   * the newest, or the one before it inside the grace; else refused. Nothing published: nothing stamped.
   */
  stamp(sent: unknown): Record<string, unknown> {
    const newest = this.newest();
    if (newest === null) return {};
    const now = this.world.now;
    if (sent === undefined || sent === null || sent === "") return { legal_version: newest.id, terms_accepted_at: null, legal_assumed: true };
    const n = Number(sent);
    const found = this.versions.find((v) => v.number === n);
    const replacedAt = found === undefined ? undefined : this.versions.find((v) => v.number === n + 1)?.publishedAt;
    const taken = found !== undefined && (found === newest || (replacedAt !== undefined && now - replacedAt < GRACE_MS));
    if (!taken) throw new ApiError(409, "LEGAL_VERSION_MOVED", "The legal texts changed: read them again.", { latest: newest.number });
    return { legal_version: found.id, terms_accepted_at: new Date(now).toISOString(), legal_assumed: null };
  }

  /**
   * A guest's own change that names the version its page showed (Adminium 0.3.89): the same version is no change, a
   * newer one is taken as on a reservation and stamped again, an older one than the stay keeps is refused.
   */
  restamp(sent: unknown, kept: unknown): Record<string, unknown> {
    if (sent === undefined || sent === null || sent === "") return {};
    const held = typeof kept === "string" ? this.versions.find((v) => v.id === kept) : undefined;
    if (held !== undefined && held.number === Number(sent)) return {};
    const taken = this.stamp(sent);
    const next = this.versions.find((v) => v.id === taken["legal_version"]);
    if (held !== undefined && next !== undefined && next.number < held.number) {
      throw new ApiError(409, "LEGAL_VERSION_FIXED", "The legal texts a stay was made under are kept as they were.", { column: "legal_version" });
    }
    return taken;
  }
}
