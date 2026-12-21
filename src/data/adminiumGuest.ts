/**
 * The guest site's door into a real Adminium: the public API through the
 * house's two browser keys, as `surface-config.json` serves them.
 *
 *   customer  the site's own key: the house, what is open, reserving, signing
 *             in by an emailed link, and the signed-in guest's own stays;
 *   link      the key a stay's own link opens it by (`…/r#<code>`): that one
 *             stay, its extras, charges, credits and payments.
 *
 * A session belongs to the key that opened it, so each key has its own client,
 * and the tab keeps each client's session across a reload (`keptSession.ts`).
 * Every figure is Adminium's: a price comes from its dry run, a reservation's
 * reference and total from its reply. A refusal reaches the screens as an
 * `ApiError` with the public API's own code.
 *
 * `offers` names the guest's account actions this door serves — a new link
 * for a stay, signing out everywhere, deleting their details — so a screen
 * never shows one the door cannot make.
 */
import { EARS, isSurfaceRefusal, listenForSurface, type SurfaceEars } from "../app/gate.ts";
import { readPages, type PageEntry, type PagesAt, type ServedPage } from "../app/pages.ts";
import { createPublicClient, pictureUrl, PublicApiError, type PublicClient, type SessionEnded } from "@adminiumjs/public-client";

import { reviewsSource, takenOf, type RvOpen, type RvSent, type RvSource, type RvTaken } from "../reviews-module/index.ts";
import type { GuestOffers, GuestPort, House, NightQuestion, StayWithLines } from "./ports.ts";
import { keptSession, tabStorage, type KeptSession } from "./keptSession.ts";
import { publicRefs, type Refs } from "./publicRefs.ts";
import { ApiError, appliedOf, LEGAL_KINDS, NO_LEGAL, type Applied, type ClaimReply, type ExtraAvailability, type Id, type LegalTexts, type PublicConfig, type QuoteReply, type Row, type StayBody, type StayReply, type NightAnswer, type Night } from "./wire.ts";

export interface GuestConfig {
  /** Where the public API is: `""` for this same origin. */
  baseUrl: string;
  /** The `customer` key. */
  publishableKey: string;
  /** The app's other browser keys, by what they open: `link`. */
  publicKeys?: Readonly<Record<string, string>>;
  /** The app's tables' real names by their short ones. */
  tables?: Readonly<Record<string, string>>;
  /** A staff member rehearsing the guest site in test mode: the token their writes carry. */
  rehearsal?: { csrfToken: string };
  /** Where this install's live Landing pages are read (the config's `pages`); absent: the site shows none. */
  pages?: PagesAt;
}

export interface GuestOptions {
  fetch?: typeof fetch;
  storage?: Storage | null;
  clock?: () => number;
  /** What hears the customer surface's refusals (tests); the site's own gate by default. */
  ears?: SurfaceEars;
}

/**
 * None yet: a guest-made new link, signing out everywhere and deleting one's
 * details have no public route in the Adminium this app is built against.
 */
export const REAL_OFFERS: GuestOffers = { newLink: true, signOutEverywhere: true, forget: true };

const PAGE = 200;
/** Offers & gift cards' gift cards, as its own public entry names them on the page's key. */
const OFFERS_CARDS = "offers_gift_cards";
/** Forms & surveys' published reviews and their totals, as its own public entries name them on the page's key. */
const FORMS_REVIEWS = { reviews: "forms_reviews", totals: "forms_review_totals" };

/**
 * The public client's refusal as the screens read one. A moved legal texts version carries the newest number as the
 * client hands it on (`legalVersionMoved.latest`, 0.3.87+).
 */
export function asApiError(error: unknown): unknown {
  if (error instanceof PublicApiError) {
    const moved = error.legalVersionMoved;
    return new ApiError(error.status, error.code, error.message, { ...error.params, ...(moved === null ? {} : { latest: moved.latest }) });
  }
  return error;
}

async function answer<T>(run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (error) {
    throw asApiError(error);
  }
}


/** The rows of a list, every page. */
async function all(client: PublicClient, ref: string): Promise<Row[]> {
  const rows: Row[] = [];
  let cursor: string | undefined;
  for (let page = 0; page < 50; page += 1) {
    const got = await client.list<Row>(ref, { limit: PAGE, ...(cursor === undefined ? {} : { cursor }) });
    rows.push(...got.data);
    const next = got.cursor?.next ?? null;
    if (next !== null && next !== "") {
      cursor = next;
      continue;
    }
    if (got.page !== undefined && got.data.length === PAGE && (got.page.total === null || got.page.offset + PAGE < got.page.total)) {
      const more = await client.list<Row>(ref, { limit: PAGE, offset: got.page.offset + PAGE });
      rows.push(...more.data);
      if (more.data.length < PAGE) break;
      continue;
    }
    break;
  }
  return rows;
}

const byPosition = (a: Row, b: Row) => Number(a["position"] ?? 0) - Number(b["position"] ?? 0) || Number(a.id) - Number(b.id);

/** A quote's nights as the screens read them: the rate Adminium priced each at, its tags. */
function nightsOf(value: unknown): Night[] {
  if (!Array.isArray(value)) return [];
  return value.map((n: Record<string, unknown>) => ({
    date: String(n["date"]),
    rate: Number(n["rate"]),
    base: n["base"] === undefined || n["base"] === null ? Number(n["rate"]) : Number(n["base"]),
    tags: Array.isArray(n["tags"]) ? n["tags"].map(String) : [],
  }));
}

export class AdminiumGuest implements GuestPort {
  readonly offers: GuestOffers = REAL_OFFERS;
  private readonly customer: PublicClient;
  private readonly link: PublicClient | null;
  private readonly customerSession: KeptSession;
  private readonly linkSession: KeptSession | null;
  private readonly refs: Refs;
  /** The stay the link key's session opened, when one is open. */
  private linkedId: Id | null = null;
  private readonly baseUrl: string;
  private readonly keys: { customer: string; link: string | null };
  /** Offers & gift cards' own link key, when it is in use: a gift card's emailed link opens through it. */
  private readonly offersLinkKey: string | null;
  private readonly plainFetch: typeof fetch;
  /** A staff member rehearsing the site: the token a raw write carries, as the client's do. */
  private readonly rehearsalToken: string | null;
  /** The own link the last reservation was answered with, when the server sent one. */
  private lastLink: { key: string; token: string } | null = null;

  /** The house's live Landing pages, read beside the site as plain data (`../app/pages.ts`); null: none served. */
  private readonly pagesRead: ReturnType<typeof readPages> | null;

  constructor(config: GuestConfig, options: GuestOptions = {}) {
    // Every answer heard for the customer surface's own reasons (`../app/gate.ts`): a refusal moves the gate, a
    // sign-in link for another surface sends the site there. The answer reaches the client untouched.
    const base = listenForSurface(options.fetch ?? globalThis.fetch.bind(globalThis), options.ears ?? EARS);
    this.pagesRead = config.pages === undefined ? null : readPages(config.pages, base);
    const storage = options.storage === undefined ? tabStorage() : options.storage;
    this.refs = publicRefs(config.tables);
    this.baseUrl = config.baseUrl;
    const linkKey = config.publicKeys?.["link"] ?? null;
    this.offersLinkKey = config.publicKeys?.["offers-link"] ?? null;
    this.plainFetch = base;
    this.rehearsalToken = config.rehearsal?.csrfToken ?? null;
    this.keys = { customer: config.publishableKey, link: linkKey };
    this.customerSession = keptSession("customer", storage, base, options.clock);
    const reserveAt = [this.refs.reserve, this.refs.reservePay, this.refs.reservePayFirst, this.refs.reserveRequiredOff].map((ref) => `/api/v1/public/records/${ref}`);
    // The client answers a create without the stay's own link: read it off the reply as it passes.
    const tapped: typeof fetch = async (input, init) => {
      const res = await this.customerSession.fetch(input, init);
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      if (res.ok && (init?.method ?? "GET").toUpperCase() === "POST" && reserveAt.some((at) => url.split("?")[0]!.endsWith(at))) {
        try {
          const link = ((await res.clone().json()) as { link?: { key?: unknown; token?: unknown } }).link;
          this.lastLink = typeof link?.key === "string" && typeof link.token === "string" ? { key: link.key, token: link.token } : null;
        } catch {
          this.lastLink = null;
        }
      }
      return res;
    };
    // A session ended elsewhere (signed out on every device, the details deleted): the tab lets go of it at once.
    // Any other end Adminium names reads as signed out on every device.
    const ended = (kept: () => KeptSession | null) => (reason: SessionEnded) => {
      kept()?.drop();
      if (kept() === this.linkSession) this.linkedId = null;
      for (const listener of this.endedListeners) listener(reason === "forgotten" ? "forgotten" : "elsewhere");
    };
    const csrf = config.rehearsal === undefined ? {} : { csrfToken: config.rehearsal.csrfToken };
    const customer = createPublicClient({ baseUrl: config.baseUrl, publishableKey: config.publishableKey, fetch: tapped, onSessionEnded: ended(() => this.customerSession), ...csrf });
    if (customer === null) throw new Error("the guest site needs Adminium's address and the house's browser key");
    this.customer = customer;
    this.linkSession = linkKey === null ? null : keptSession("link", storage, base, options.clock);
    this.link = linkKey === null || this.linkSession === null ? null : createPublicClient({ baseUrl: config.baseUrl, publishableKey: linkKey, fetch: this.linkSession.fetch, onSessionEnded: ended(() => this.linkSession), ...csrf });
  }
  private endedListeners: ((reason: "elsewhere" | "forgotten") => void)[] = [];
  onSessionEnded(listener: (reason: "elsewhere" | "forgotten") => void): void {
    this.endedListeners.push(listener);
  }

  /**
   * A call on the page's key with this tab's session, its JSON answered as it came: never the public client's `list()`,
   * which hands a counted list back as `{ data: [reply] }`. A refusal is an `ApiError` with the API's code.
   */
  private async raw<T>(path: string, init: RequestInit = {}): Promise<T> {
    const write = init.method !== undefined && init.method !== "GET";
    const headers: Record<string, string> = {
      authorization: `Bearer ${this.keys.customer}`,
      ...(init.body === undefined ? {} : { "content-type": "application/json" }),
      ...(write && this.rehearsalToken !== null ? { "x-adminium-csrf": this.rehearsalToken } : {}),
    };
    let res: Response;
    try {
      res = await this.customerSession.fetch(`${this.baseUrl}${path}`, { ...init, headers });
    } catch (cause) {
      throw new ApiError(0, "PUBLIC_NETWORK_UNAVAILABLE", `could not reach ${this.baseUrl}: ${String(cause)}`, {});
    }
    const body = (await res.json().catch(() => null)) as { error?: { code?: string; message?: string; params?: Row; details?: Row } } | null;
    if (!res.ok) {
      const err = body?.error ?? {};
      throw new ApiError(res.status, err.code ?? "PUBLIC_QUERY_REFUSED", err.message ?? "refused", err.params ?? err.details ?? {});
    }
    return body as T;
  }

  // ── reviews ──────────────────────────────────────────────────────

  private reviewSource: RvSource | null = null;

  /** The published reviews, each about a room type. */
  reviews(): RvSource {
    this.reviewSource ??= reviewsSource((path) => this.raw(path), FORMS_REVIEWS, "room_types");
    return this.reviewSource;
  }

  readReviewLink(token: string): Promise<RvOpen> {
    return this.raw<{ data: RvOpen }>("/api/v1/public/review-link", { method: "POST", body: JSON.stringify({ token }) }).then((reply) => reply.data);
  }

  async sendReviewLink(token: string, review: RvSent): Promise<RvTaken> {
    return takenOf(await this.raw("/api/v1/public/review-link/take", { method: "POST", body: JSON.stringify({ token, stars: review.stars, ...(review.title === null ? {} : { title: review.title }), body: review.body }) }));
  }

  // ── the house ──────────────────────────────────────────────────────────────

  config(): Promise<PublicConfig> {
    return answer(async () => {
      // Behind a surface's gate the config may be refused: the site then draws the gate, in its zone-free defaults.
      const c = await this.customer.config().catch((error: unknown) => {
        if (isSurfaceRefusal(asApiError(error))) return { timezone: null, currency: null, refs: {} } as unknown as Awaited<ReturnType<PublicClient["config"]>>;
        throw error;
      });
      // Offers & gift cards joins the page's key with its own entry while it is in use for the house: that is how the page knows.
      const offers = Object.keys(c.refs ?? {}).some((ref) => ref.startsWith(OFFERS_CARDS));
      return { timezone: c.timezone, currency: c.currency, ...(c.now === undefined ? {} : { now: c.now }), offers };
    });
  }

  /** Whether the house's texts are set up (`client.texts.ready()`): a box for texts is drawn only while they are. */
  textsReady(): Promise<boolean> {
    return this.customer.texts.ready();
  }

  /** The house's live Landing pages, in Adminium's order; none while Adminium serves none to this install. */
  landingPages(): Promise<PageEntry[]> {
    return this.pagesRead === null ? Promise.resolve([]) : this.pagesRead.list();
  }

  /** One live Landing page by its address; null for any that isn't (a draft, switched off, never made). */
  landingPage(address: string): Promise<ServedPage | null> {
    return this.pagesRead === null ? Promise.resolve(null) : this.pagesRead.page(address);
  }

  /**
   * The house's legal texts (`client.legal()`, never cached): the newest version, its texts by kind, the business. A
   * read refused or not answered reads as none kept, and the pages say what they can without them.
   */
  async legal(): Promise<LegalTexts> {
    try {
      const got = await this.customer.legal();
      const texts: LegalTexts["texts"] = {};
      for (const kind of LEGAL_KINDS) {
        const body = got.texts[kind]?.body;
        if (typeof body === "string" && body.trim() !== "") texts[kind] = body;
      }
      const who = got.identity;
      const business = who === null ? null : { ...(who.name === undefined ? {} : { name: who.name }), ...(who.address === undefined ? {} : { address: who.address }), ...(who.email === undefined ? {} : { email: who.email }), ...(who.phone === undefined ? {} : { phone: who.phone }) };
      return { version: typeof got.version === "number" ? got.version : null, texts, business };
    } catch {
      return NO_LEGAL;
    }
  }

  /**
   * The column a reservation through `ref` sends the version of the texts it showed, as this install's own config
   * names it; null where it names none (an install still on 0.3.5, served this build), so nothing is sent.
   */
  private async legalColumn(ref: string): Promise<string | null> {
    try {
      const column = (await this.customer.config()).legal?.legalVersion?.[ref];
      return typeof column === "string" && column !== "" ? column : null;
    } catch {
      return null;
    }
  }

  house(): Promise<House> {
    return answer(async () => {
      const r = this.refs;
      // The settings are open on every surface; the rest is the surface's to give. Behind its gate a list it refuses
      // is none, and the site draws the gate with the house's name and address.
      const gated = (ref: string) => all(this.customer, ref).catch((error: unknown) => {
        if (isSurfaceRefusal(asApiError(error))) return [] as Row[];
        throw error;
      });
      const [settings, types, features, rooms, extras, notes] = await Promise.all([
        all(this.customer, r.settings),
        gated(r.types),
        gated(r.features),
        gated(r.rooms),
        gated(r.extras),
        gated(r.notes),
      ]);
      const row = settings[0] ?? ({ id: 0 } as Row);
      // The logo is a picture served with the row: its address, from the key's own config (an install that serves no
      // logo has none, and the site draws its bird).
      const logoUrl = row["logo"] === null || row["logo"] === undefined || row["logo"] === "" ? null : await this.customer.config().then((config) => pictureUrl(this.baseUrl, config, r.settings, String(row["id"]), "logo", row["logo"]), () => null);
      return {
        logoUrl,
        settings: row,
        types: types.sort(byPosition),
        features: features.sort(byPosition),
        rooms: rooms.sort((a, b) => String(a["number"]).localeCompare(String(b["number"]))),
        extras: extras.sort(byPosition),
        notes: notes.sort(byPosition),
      };
    });
  }

  availability(q: NightQuestion): Promise<NightAnswer> {
    return answer(async () => {
      const got = await this.customer.nightAvailability(this.refs.nights, {
        from: q.from,
        to: q.to,
        guests: q.guests,
        ...(q.earliest === undefined ? {} : { earliest: q.earliest }),
        ...(q.exclude === undefined ? {} : { exclude: String(q.exclude) }),
      });
      return { types: got.pools.map((p) => ({ pool: p.pool, state: p.state, ...(p.left === undefined ? {} : { left: p.left }), ...(p.earliest === undefined ? {} : { earliest: p.earliest }) })), earliest: got.earliest };
    });
  }

  extrasOpen(from: string, to: string): Promise<ExtraAvailability[]> {
    return answer(async () => {
      const got = await this.customer.nightAvailability(this.refs.parking, { from, to });
      return got.pools.map((p) => ({ extra_id: Number(p.pool), state: p.state === "open" ? "open" : "full", ...(p.left === undefined ? {} : { left: p.left }) }));
    });
  }

  // ── reserving ──────────────────────────────────────────────────────────────

  /**
   * The booking door open now. Which one is the house's setting and whether it takes payments online right now
   * (`requireSetting`, `requirePayments`); a shut door answers `PUBLIC_SWITCHED_OFF` and writes nothing, so the next
   * is tried. The one that answered is tried first next time.
   */
  private openDoor: string | null = null;
  private async throughOpenDoor<T>(doors: string[], run: (ref: string) => Promise<T>): Promise<T> {
    const order = this.openDoor !== null && doors.includes(this.openDoor) ? [this.openDoor, ...doors.filter((d) => d !== this.openDoor)] : doors;
    let last: unknown = null;
    for (const ref of order) {
      try {
        const got = await run(ref);
        this.openDoor = ref;
        return got;
      } catch (error) {
        if ((error as { code?: unknown } | null)?.code !== "PUBLIC_SWITCHED_OFF") throw error;
        last = error;
      }
    }
    throw last;
  }

  quote(body: StayBody): Promise<QuoteReply> {
    return answer(async () => {
      const r = this.refs;
      const got = await this.throughOpenDoor([r.reserve, r.reserveRequiredOff, r.reservePayFirst], (ref) => this.customer.quote(ref, { values: body.values, children: body.children }));
      const raw = got as unknown as { nights?: unknown };
      return {
        data: got.data,
        nights: nightsOf(raw.nights),
        children: { stay_extras: (got.children["stay_extras"] ?? []).map((c) => ({ data: c.data })) },
        capacity: got.capacity,
        exact: got.exact,
        ...(appliedOf(got.applied) === undefined ? {} : { applied: appliedOf(got.applied)!, told: (got.told ?? []).map((t) => ({ column: t.column, note: t.note, name: t.name })) }),
      };
    });
  }

  /** Booked unpaid: as always, or while paying first is the house's rule and it cannot take payments online right now. */
  reserve(body: StayBody, clientKey: string): Promise<StayReply> {
    return this.throughOpenDoor([this.refs.reserve, this.refs.reserveRequiredOff], (ref) => this.reserveAt(ref, body, clientKey));
  }

  /** Reserved and paid as it is made: through the door the house's setting opens (the guest's choice, or payment first). */
  reserveAndPay(body: StayBody, clientKey: string, how: "choice" | "first"): Promise<StayReply> {
    return this.reserveAt(how === "choice" ? this.refs.reservePay : this.refs.reservePayFirst, body, clientKey);
  }

  payments(): Promise<{ online: boolean; test: boolean }> {
    return answer(async () => {
      const got = await this.customer.payments.available();
      return { online: got.online, test: got.test === true };
    });
  }

  /** How the stay's newest online payment stands, read through the door that reads the stay. */
  paymentState(id: Id): Promise<{ state: "none" | "open" | "confirming" | "paid" | "failed" | "expired"; test: boolean }> {
    return answer(async () => {
      const said = this.byLink(id) ? await this.link!.payments.state(this.refs.linkStay, String(id)) : await this.customer.payments.state(this.refs.myStays, String(id));
      return { state: said.state, test: said.test === true };
    });
  }

  /** Where to pay for one of the guest's stays: through the door that reads it (its own link, or the signed-in guest). */
  startPay(id: Id): Promise<string> {
    return answer(async () => (this.byLink(id) ? await this.link!.payments.start(this.refs.linkStay, String(id)) : await this.customer.payments.start(this.refs.myStays, String(id))).payUrl);
  }

  private reserveAt(ref: string, body: StayBody, clientKey: string): Promise<StayReply> {
    return answer(async () => {
      this.lastLink = null;
      const column = body.legalVersion === undefined ? null : await this.legalColumn(ref);
      const got = await this.customer.createTree<Row>(ref, {
        values: { ...body.values, client_key: clientKey, ...(column === null ? {} : { [column]: String(body.legalVersion) }) },
        children: body.children,
        ...(body.expect === undefined ? {} : { expect: body.expect }),
      });
      const link = this.lastLink;
      return {
        data: got.data,
        children: { stay_extras: (got.children["stay_extras"] ?? []).map((c) => ({ data: c.data })) },
        ...(got.replayed ? { replayed: true as const } : {}),
        ...(link === null || got.replayed ? {} : { link }),
        // From the save, never from the quote before it.
        ...(appliedOf(got.applied) === undefined ? {} : { applied: appliedOf(got.applied)! }),
        payUrl: got.payUrl,
      };
    });
  }

  // ── the stay's own link ─────────────────────────────────────────────────────

  openLink(token: string): Promise<ClaimReply> {
    return answer(async () => {
      if (this.link === null || this.linkSession === null) throw new ApiError(410, "LINK_EXPIRED", "This house opens no stay by its link.");
      const opened = await this.link.openShared(token);
      if (opened !== "opened") throw new ApiError(410, "LINK_EXPIRED", "This link does not open anything now.");
      const stay = await this.linkedStay();
      const kept = this.linkSession.kept();
      return { session: "kept", expiresAt: (kept?.at ?? Date.now()) + 30 * 60_000, firstName: String(stay.stay["first_name"] ?? "") };
    });
  }

  linkedStay(): Promise<StayWithLines> {
    return answer(async () => {
      // No link session in this tab: nothing to ask the server.
      if (this.link === null || (this.linkSession?.kept() === null && !this.link.isClaimed())) throw new ApiError(404, "PUBLIC_REF_NOT_FOUND", "No stay is open by its link.");
      const r = this.refs;
      try {
        const stays = await all(this.link, r.linkStay);
        const stay = stays[0];
        if (stay === undefined) throw new ApiError(404, "PUBLIC_REF_NOT_FOUND", "Open the link again.");
        this.linkedId = stay.id;
        const [extras, charges, credits, payments] = await Promise.all([all(this.link, r.linkExtras), all(this.link, r.linkCharges), all(this.link, r.linkCredits), all(this.link, r.linkPayments)]);
        const applied = await this.appliedTo(this.link, r.linkStay, stay);
        return { stay, extras, charges, credits, payments, ...(applied === undefined ? {} : { applied }) };
      } catch (error) {
        // A session that has ended reads as nothing to read: drop it, so a reload does not send it again.
        if (error instanceof PublicApiError && error.code === "PUBLIC_REF_NOT_FOUND") this.linkSession?.drop();
        throw error;
      }
    });
  }

  // ── signing in ──────────────────────────────────────────────────────────────

  requestSignIn(email: string, lang?: string): Promise<{ sentTo: string }> {
    return answer(() => this.customer.requestLink({ email: email.trim(), ...(lang === undefined ? {} : { lang }) }));
  }

  /** The first name a sign-in link's page greets its guest by; spends nothing, signs nobody in. */
  peekLink(token: string): Promise<string | null> {
    return answer(() => this.customer.peekLink(token));
  }

  verifyLink(token: string): Promise<ClaimReply> {
    return answer(async () => {
      const opened = await this.customer.openLink(token);
      if (!opened) throw new ApiError(410, "LINK_EXPIRED", "This link has been used or has run out.");
      return this.claimed();
    });
  }

  verifyCode(email: string, code: string): Promise<ClaimReply> {
    return answer(async () => {
      const got = await this.customer.verifyLinkCode({ email: email.trim(), code: code.replace(/\s/g, "") });
      if (!got.ok) throw new ApiError(403, "PUBLIC_CODE_WRONG", "That code is not right.", { triesLeft: got.triesLeft });
      return this.claimed();
    });
  }

  private async claimed(): Promise<ClaimReply> {
    const kept = this.customerSession.kept();
    const who = await this.signedIn();
    return { session: "kept", expiresAt: (kept?.at ?? Date.now()) + 30 * 60_000, ...(who?.name ? { firstName: who.name.split(" ")[0] ?? "" } : {}) };
  }

  signedIn(): Promise<{ email: string; name: string | null; at: string } | null> {
    return answer(async () => {
      const kept = this.customerSession.kept();
      if (kept === null && !this.customer.isClaimed()) return null;
      try {
        const rows = await all(this.customer, this.refs.account);
        const me = rows[0];
        if (me === undefined || me["email"] === null || me["email"] === undefined || me["email"] === "") {
          this.customerSession.drop();
          return null;
        }
        const name = [me["first_name"], me["last_name"]].filter((p) => typeof p === "string" && p.trim() !== "").join(" ");
        return { email: String(me["email"]), name: name === "" ? null : name, at: new Date(kept?.at ?? Date.now()).toISOString() };
      } catch (error) {
        if (error instanceof PublicApiError && (error.code === "PUBLIC_REF_NOT_FOUND" || error.code === "PUBLIC_CLAIM_LEVEL")) {
          this.customerSession.drop();
          return null;
        }
        throw error;
      }
    });
  }

  myStays(): Promise<StayWithLines[]> {
    return answer(async () => {
      const r = this.refs;
      const lists = Promise.all([
        all(this.customer, r.myStays),
        all(this.customer, r.myExtras),
        all(this.customer, r.myCharges),
        all(this.customer, r.myCredits),
        all(this.customer, r.myPayments),
      ]);
      const [stays, extras, charges, credits, payments] = await lists.catch((error: unknown) => {
        // The session this tab kept has ended (timed out): let go of it here too.
        if (error instanceof PublicApiError && error.code === "PUBLIC_REF_NOT_FOUND") this.customerSession.drop();
        throw error;
      });
      const of = (rows: Row[], id: Id) => rows.filter((row) => row["stay_id"] === id);
      const applied = new Map<Id, Applied[]>();
      for (const stay of stays) {
        const found = await this.appliedTo(this.customer, r.myStays, stay);
        if (found !== undefined) applied.set(stay.id, found);
      }
      return stays
        .sort((a, b) => String(a["arrive"]).localeCompare(String(b["arrive"])))
        .map((stay) => ({ stay, extras: of(extras, stay.id), charges: of(charges, stay.id), credits: of(credits, stay.id), payments: of(payments, stay.id), ...(applied.has(stay.id) ? { applied: applied.get(stay.id)! } : {}) }));
    });
  }

  /**
   * What was taken off a stay that carries a reduction, as Adminium answers it with the stay's own read. A stay
   * with none is not asked about; a read that fails hides the names, never the stay.
   */
  private async appliedTo(client: PublicClient, ref: string, stay: Row): Promise<Applied[] | undefined> {
    if (!(Number(stay["discount"] ?? 0) > 0)) return undefined;
    const read = await client.getPriced<Row>(ref, String(stay.id)).catch(() => null);
    return read === null || read.applied === null ? undefined : appliedOf(read.applied);
  }

  cardBalance(by: { code: string } | { token: string }): Promise<{ balance: string; expiresOn: string | null } | null> {
    return answer(async () => {
      const shown = (card: Row | undefined) => {
        // Any state but "active" reads as no card at all; a balance of nothing is a balance.
        if (card === undefined || (card["status"] !== undefined && card["status"] !== "active")) return null;
        const expires = card["expires_on"] ?? null;
        return { balance: String(card["balance"] ?? "0"), expiresOn: expires === null ? null : String(expires).slice(0, 10) };
      };
      try {
        if ("token" in by) {
          // The emailed link opens the card through Offers & gift cards' own key, which this page is handed by its purpose.
          const key = this.offersLinkKey;
          if (key === null) return null;
          const client = createPublicClient({ baseUrl: this.baseUrl, publishableKey: key, fetch: this.plainFetch });
          if (client === null) return null;
          const config = await client.config();
          const ref = Object.keys(config.refs ?? {}).find((name) => name.startsWith(OFFERS_CARDS));
          if (ref === undefined || (await client.openShared(by.token)) !== "opened") return null;
          return shown((await client.list<Row>(ref, { limit: 1 })).data[0]);
        }
        const config = await this.customer.config();
        const ref = Object.keys(config.refs ?? {}).find((name) => name.startsWith(OFFERS_CARDS));
        if (ref === undefined) return null;
        return shown((await this.customer.list<Row>(ref, { limit: 1, code: by.code.trim() })).data[0]);
      } catch (error) {
        const refused = asApiError(error) as ApiError;
        if (refused.code === "PUBLIC_REF_NOT_FOUND" || refused.status === 404 || refused.code === "LINK_EXPIRED") return null;
        throw refused;
      }
    });
  }

  // ── the guest's changes ─────────────────────────────────────────────────────

  /**
   * Whose door a change to a stay goes through: the link that opened it, for that stay, whoever else is signed in
   * here (a partner's reservation opened by its link is changed by its link); any other stay, the signed-in guest.
   */
  private byLink(id: Id): boolean {
    return this.link !== null && this.linkedId !== null && String(this.linkedId) === String(id);
  }

  changeStay(id: Id, values: { arrival_time?: string; status?: "cancelled"; cancel_code?: "self" }): Promise<Row> {
    return answer(() => (this.byLink(id) ? this.link!.update<Row>(this.refs.linkStay, String(id), values) : this.customer.update<Row>(this.refs.myStays, String(id), values)));
  }

  addExtra(stayId: Id, extraId: Id): Promise<Row> {
    return answer(() =>
      this.byLink(stayId)
        ? this.link!.create<Row>(this.refs.linkExtras, { stay_id: stayId, extra_id: extraId })
        : this.customer.create<Row>(this.refs.myExtras, { stay_id: stayId, extra_id: extraId }),
    );
  }

  setExtra(lineId: Id, state: "on" | "off", stayId?: Id): Promise<Row> {
    return answer(async () => {
      // The line goes through the door its stay goes through.
      const viaLink = stayId !== undefined ? this.byLink(stayId) : this.link !== null && this.linkedId !== null && !this.customer.isClaimed() && this.customerSession.kept() === null;
      return viaLink ? this.link!.update<Row>(this.refs.linkExtraState, String(lineId), { state }) : this.customer.update<Row>(this.refs.myExtraState, String(lineId), { state });
    });
  }

  quoteDates(id: Id, arrive: string, depart: string): Promise<QuoteReply> {
    return answer(async () => {
      const got = await this.customer.quoteChange<Row>(this.refs.myDates, String(id), { arrive, depart });
      // The extras that follow the stay's nights, as the change would leave them (keyed by the ref they are read through).
      const lines = Object.entries(got.children ?? {}).find(([ref]) => ref.startsWith(this.refs.myExtras.replace(/_verified.*$/, "")))?.[1] ?? [];
      return { data: got.data, nights: nightsOf(got.nights), children: { stay_extras: lines.map((c) => ({ data: c.data })) }, capacity: [], exact: got.exact };
    });
  }

  moveDates(id: Id, arrive: string, depart: string, expectTotal: string, legalVersion?: number | null): Promise<Row> {
    return answer(async () => {
      // The version the page showed, only where this install's door takes it (0.3.7 on Adminium 0.3.89; none before).
      const column = legalVersion === undefined || legalVersion === null ? null : await this.legalColumn(this.refs.myDates);
      const values = { arrive, depart, ...(column === null ? {} : { [column]: String(legalVersion) }) };
      return this.customer.update<Row>(this.refs.myDates, String(id), values, { expect: { total: expectTotal } });
    });
  }

  /**
   * A signed-in guest's new link for one of their stays: the old one stops,
   * the new one is emailed to them — to the address they signed in with,
   * which the screen already knows (`sentTo` is left empty here).
   */
  newLink(id: Id): Promise<{ sentTo: string }> {
    return answer(async () => {
      await this.customer.newLink(this.refs.myStays, String(id));
      return { sentTo: "" };
    });
  }

  // ── visit counting (Adminium 0.3.98) ──────────────────────────────────────

  seen(screen: string): void {
    this.customer.pageSeen(screen);
  }

  looked(roomTypeId: string): void {
    // The room type's one row, read by its key: Adminium counts that as a look at it. What it answers is not needed.
    void this.customer.get(this.refs.types, roomTypeId).catch(() => undefined);
  }

  /** The site's own public client: the visit banner asks and answers through it. */
  get visits(): PublicClient {
    return this.customer;
  }

  signOut(): Promise<void> {
    return answer(async () => {
      await Promise.all([
        this.endSession(this.customer, this.customerSession, this.keys.customer),
        this.link === null || this.linkSession === null || this.keys.link === null ? undefined : this.endSession(this.link, this.linkSession, this.keys.link),
      ]);
      this.linkedId = null;
    });
  }

  /** Ends a key's session on the server, whether the client or only the tab holds it; dropped here either way. */
  private async endSession(client: PublicClient, kept: KeptSession, key: string): Promise<void> {
    try {
      // After a reload only the tab holds the session, and the client's own sign-out would send nothing.
      if (client.isClaimed()) await client.signOut();
      else if (kept.kept() !== null) await kept.fetch(`${this.baseUrl}/api/v1/public/session`, { method: "DELETE", headers: { authorization: `Bearer ${key}` } });
    } finally {
      kept.drop();
    }
  }

  /** Signed out on every device, this one too — and the stay this tab opened by its own link is closed here as well. */
  signOutEverywhere(): Promise<void> {
    return answer(async () => {
      try {
        await this.customer.signOutEverywhere();
      } finally {
        this.customerSession.drop();
        if (this.link !== null && this.linkSession !== null && this.keys.link !== null) await this.endSession(this.link, this.linkSession, this.keys.link).catch(() => undefined);
        this.linkedId = null;
      }
    });
  }

  /**
   * The guest's details emptied: every session ends, and the stays' own links
   * stop too (they open nothing any more, here either). A sign-in older than
   * a few minutes is asked to sign in again first (`PUBLIC_CODE_STEP_UP`).
   */
  forget(): Promise<void> {
    return answer(async () => {
      await this.customer.forgetMe();
      this.customerSession.drop();
      this.linkSession?.drop();
      this.linkedId = null;
    });
  }
}
