/**
 * The demo's reviews: what Forms & surveys would keep for the demo's house, good and bad alike, so the
 * website's demo shows a room type's block, the full page and the desk's Reviews screen with something in them.
 *
 * DEMO BUILD ONLY. The install sample (`seeds/hotel.sample.json`) adds no review (LEG-14): a real house starts with
 * none. These are kept beside the demo's world, keyed by it, and never written into its tables.
 *
 * The demo sends no review mail, so one link stands for the e-mail's: `DEMO_REVIEW_LINK` and a stay's reference,
 * which reviews that departed stay's room type as the e-mail's would (any other link no longer works). It takes the
 * review as Adminium would, by the house's mode: waiting while it checks each first or the site shows none, else on
 * the site at once (the demo runs no filter), the stay stamped. Why a review waits is the demo's own note of it.
 */
import { modeOf, type RvHold, type RvHoldCode, type RvOpen, type RvReason, type RvReview, type RvSent, type RvSource, type RvTaken, type RvTotals } from "../reviews-module/index.ts";
import { ApiError, type Id, type Row } from "../data/wire.ts";
import type { World } from "./world.ts";

/** The demo's stand-in for a review e-mail's link: this, then a departed stay's reference (`/review#<it>WH-S3276`). */
export const DEMO_REVIEW_LINK = "wren-house-demo-review-link-for-the-stay-";

/** A review as the demo keeps it: Forms' own row. */
export interface DemoReview {
  id: Id;
  stay: string | null;
  about: string;
  stars: number;
  title: string | null;
  body: string | null;
  shownName: string | null;
  at: string;
  state: "waiting" | "published" | "hidden";
  hideReason: string | null;
  reply: string | null;
  /** What the filter found when it was taken, as Adminium keeps it beside the review: none for one with no note. */
  found?: RvHoldCode[];
}

type Seed = { type: string; stars: number; title: string | null; body: string | null; name: string; days: number; state?: DemoReview["state"]; reply?: string; hidden?: string; found?: RvHoldCode[] };

/** Written as guests write: short, plain, the odd complaint. A room type by its code; days before the demo's day. */
const SEEDS: readonly Seed[] = [
  { type: "HBR", stars: 5, title: "Woke up to the boats", body: "The harbour view is the real thing. Bed was firm, the shower hot, and breakfast came with proper coffee.", name: "Ruth M.", days: 9, reply: "Thank you, Ruth. Come back when the regatta is on." },
  { type: "HBR", stars: 4, title: "Lovely room, noisy morning", body: "Beautiful room. The fish market starts early under the window, so bring earplugs if you sleep light.", name: "Daniel O.", days: 23 },
  { type: "HBR", stars: 2, title: "Not worth the extra", body: "We paid for the harbour and got a crane in front of it. The staff were kind about it but there was no other room.", name: "Priya S.", days: 41, reply: "We're sorry, Priya. The works at the quay finished in June, and we now say so when you book." },
  { type: "GDN", stars: 5, title: "Quiet and green", body: "Slept with the window open and heard nothing but the birds. The garden door is a lovely touch.", name: "Hanne K.", days: 6 },
  { type: "GDN", stars: 4, title: null, body: "Comfortable and spotless. The room is smaller than the photos make it look, but we didn't spend much time in it.", name: "Marco B.", days: 30 },
  { type: "GDN", stars: 3, title: "Fine for a night", body: "Clean and friendly. The wifi kept dropping in the evening.", name: "Leila A.", days: 52 },
  { type: "SNG", stars: 4, title: "Small but well thought out", body: "Everything a solo traveller needs and nothing more. A good desk to work at.", name: "Tom W.", days: 14 },
  { type: "SNG", stars: 1, title: "Too cold", body: "The heater in the room did not work and it took until the second night to get another one.", name: "Gregor P.", days: 64, reply: "Gregor, you were right to tell us. Every single now has a new heater." },
  { type: "LFT", stars: 5, title: "Room for all four of us", body: "The loft fitted the whole family with space left over. The kids loved the round window.", name: "Siobhan F.", days: 18 },
  // On the desk only: one still to read, and one taken down.
  { type: "GDN", stars: 4, title: "Good stay", body: "Easy check-in and a warm welcome.", name: "Ines V.", days: 1, state: "waiting" },
  // Still to read, with what the filter found: the house checks each first, so it is advice to whoever publishes.
  { type: "LFT", stars: 5, title: "BEST WEEKEND", body: "THE LOFT WAS PERFECT AND THE BREAKFAST EVEN BETTER!!!", name: "Kasia L.", days: 2, state: "waiting", found: ["shouting"] },
  { type: "HBR", stars: 1, title: null, body: "Rude!!! Ask for Mark and see.", name: "Anon Y.", days: 33, state: "hidden", hidden: "names-someone" },
];

const kept = new WeakMap<World, DemoReview[]>();
const DAY = 86_400_000;

/** The demo's reviews: made the first time they are read, beside this world. */
export function demoReviews(world: World): DemoReview[] {
  let list = kept.get(world);
  if (list === undefined) {
    const byCode = new Map(world.all("room_types").map((t) => [String(t["code"]), String(t.id)]));
    list = SEEDS.flatMap((s, i): DemoReview[] => {
      const about = byCode.get(s.type);
      if (about === undefined) return [];
      return [{ id: i + 1, stay: null, about, stars: s.stars, title: s.title, body: s.body, shownName: s.name, at: new Date(world.now - s.days * DAY).toISOString(), state: s.state ?? "published", hideReason: s.hidden ?? null, reply: s.reply ?? null, ...(s.found === undefined ? {} : { found: s.found }) }];
    });
    kept.set(world, list);
  }
  return list;
}

const newestFirst = (a: DemoReview, b: DemoReview): number => b.at.localeCompare(a.at) || b.id - a.id;
const asReview = (r: DemoReview): RvReview => ({ id: String(r.id), stars: r.stars, title: r.title, body: r.body, name: r.shownName, at: r.at, about: r.about, reply: r.reply });
const totalsOf = (list: RvReview[]): RvTotals | null =>
  list.length === 0 ? null : { count: list.length, sum: list.reduce((sum, r) => sum + r.stars, 0), bars: [5, 4, 3, 2, 1].map((s) => list.filter((r) => r.stars === s).length) as unknown as RvTotals["bars"] };

/** The published reviews and their totals, as the reviews module reads them. */
export function demoReviewSource(world: () => World, wait: () => Promise<void>): RvSource {
  const published = (): RvReview[] => demoReviews(world()).filter((r) => r.state === "published").sort(newestFirst).map(asReview);
  return {
    totals: async (about) => {
      await wait();
      return totalsOf(published().filter((r) => about === null || r.about === about));
    },
    things: async () => {
      await wait();
      const out = new Map<string, RvTotals>();
      for (const key of new Set(published().map((r) => r.about ?? ""))) if (key !== "") out.set(key, totalsOf(published().filter((r) => r.about === key))!);
      return out;
    },
    page: async (query) => {
      await wait();
      const list = published().filter((r) => (query.about === null || r.about === query.about) && (query.stars === null || r.stars === query.stars));
      // Past the offsets, by cursor, as the engine's reads go: here a cursor is where the page after it starts.
      const by = query.after !== undefined && query.after !== null;
      const from = (by && query.after !== "" ? Number(query.after) : 0) + query.offset;
      const to = from + query.limit;
      return { list: list.slice(from, to), count: from === 0 ? { rows: list.length, atLeast: false } : null, next: by && to < list.length ? String(to) : null };
    },
  };
}

const gone = (): ApiError => new ApiError(404, "PUBLIC_REF_NOT_FOUND", "Not found.");

/** The departed stay a demo link reviews; any other link no longer works. */
function stayOfLink(world: World, token: string): Row {
  const ref = token.startsWith(DEMO_REVIEW_LINK) ? token.slice(DEMO_REVIEW_LINK.length) : "";
  const stay = world.all("stays").find((s) => s["ref"] === ref);
  if (stay === undefined || stay["status"] !== "departed" || stay["customer_id"] === null || stay["customer_id"] === undefined) throw gone();
  return stay;
}

/** A name as a published review shows it: the first name and the last name's initial. */
const shownNameOf = (first: unknown, last: unknown): string => {
  const f = String(first ?? "").trim();
  const l = String(last ?? "").trim();
  return l === "" ? f : `${f} ${l.charAt(0)}.`;
};

export function readDemoLink(world: World, token: string): RvOpen {
  const stay = stayOfLink(world, token);
  const at = (stay["reviewed_at"] as string | null | undefined) ?? null;
  const type = world.get("room_types", stay["room_type_id"] as Id);
  return { open: at === null, reviewedAt: at, shownName: shownNameOf(stay["first_name"], stay["last_name"]), about: String(type?.["name"] ?? ""), detail: null };
}

export function takeDemoLink(world: World, token: string, review: RvSent): RvTaken {
  const stay = stayOfLink(world, token);
  if (stay["reviewed_at"] !== null && stay["reviewed_at"] !== undefined) throw new ApiError(409, "PUBLIC_UNIQUE", "Already reviewed.");
  const list = demoReviews(world);
  const now = new Date(world.now).toISOString();
  const settings = world.settings();
  const siteOn = settings["reviews_public"] !== false && settings["reviews_public"] !== 0;
  const state = siteOn && modeOf(settings["reviews_publish"]) !== "check" ? "published" : "waiting";
  list.push({ id: Math.max(0, ...list.map((r) => r.id)) + 1, stay: String(stay.id), about: String(stay["room_type_id"]), stars: review.stars, title: review.title, body: review.body, shownName: shownNameOf(stay["first_name"], stay["last_name"]) || null, at: now, state, hideReason: null, reply: null });
  world.update("stays", stay.id, { reviewed_at: now });
  return { state };
}

/** Why each of these demo reviews waits: only those the demo keeps a note of. */
export function demoReviewHolds(world: World, ids: readonly string[]): Map<string, RvHold> {
  const mode = modeOf(world.settings()["reviews_publish"]);
  const out = new Map<string, RvHold>();
  for (const r of demoReviews(world)) {
    if (!ids.includes(String(r.id)) || r.found === undefined) continue;
    out.set(String(r.id), { id: String(r.id), reasons: r.found, private: null, mode, held: mode === "hold" && r.state === "waiting" });
  }
  return out;
}

/** A review deleted for good at the demo's desk: gone from the list and the totals. */
export function deleteDemoReview(world: World, id: Id, reason: RvReason): void {
  const list = demoReviews(world);
  const at = list.findIndex((one) => one.id === id);
  if (at < 0 || !reason) throw new ApiError(404, "NOT_FOUND", "Not found.");
  list.splice(at, 1);
}

/** The desk's read: Forms' rows (newest first) and its totals per room type, published only. */
export function demoDeskReviews(world: World): { reviews: Row[]; totals: Row[] } {
  const list = [...demoReviews(world)].sort(newestFirst);
  const reviews = list.map((r): Row => ({ id: r.id, app: "hotel", subject_table: "stays", subject_key: r.stay, about_table: "room_types", about_key: r.about, about_name: String(world.get("room_types", Number(r.about))?.["name"] ?? ""), stars: r.stars, title: r.title, body: r.body, shown_name: r.shownName, state: r.state, hide_reason: r.hideReason, reply: r.reply, submitted_at: r.at }));
  const totals = [...new Set(list.map((r) => r.about))].map((about): Row => {
    const shown = list.filter((r) => r.about === about && r.state === "published");
    return { id: Number(about), app: "hotel", about_table: "room_types", about_key: about, count: shown.length, sum: shown.reduce((sum, r) => sum + r.stars, 0) };
  });
  return { reviews, totals };
}

/** A review moved or answered at the demo's desk. */
export function moveDemoReview(world: World, id: Id, values: { state?: DemoReview["state"]; hide_reason?: string | null; reply?: string | null }): Row {
  const r = demoReviews(world).find((one) => one.id === id);
  if (r === undefined) throw new ApiError(404, "NOT_FOUND", "Not found.");
  if (values.state !== undefined) r.state = values.state;
  if (values.hide_reason !== undefined) r.hideReason = values.hide_reason;
  if (values.state === "published") r.hideReason = null;
  if (values.reply !== undefined) r.reply = values.reply;
  return demoDeskReviews(world).reviews.find((one) => one.id === id)!;
}
