/**
 * The two doors the screens go through — one per side of the app, each the
 * calls that side makes and nothing else.
 *
 *   GuestPort  the guest site: the public API through the house's browser key
 *              (the house and its rooms, what is open, a price, reserving,
 *              a stay's own link, signing in, the guest's own stays);
 *   DeskPort   the desk's screens: the data API as a signed-in person (the
 *              book, the counts, bookings and edits, check-in and out, the
 *              folio's money, the rooms and what is out of service).
 *
 * Every answer is a wire shape (`wire.ts`) and every refusal an `ApiError`
 * carrying Adminium's code, so a screen has one path whoever answers: the
 * real server, or the demo's stand-in, which plays the same rules.
 */
import type { VisitChoiceClient } from "@adminiumjs/skin-kit/visits";

import type { PageEntry, ServedPage } from "../app/pages.ts";
import type { RvHold, RvMode, RvOpen, RvReason, RvSent, RvSource, RvTaken } from "../reviews-module/index.ts";
import type { Applied, CardCheck, ClaimReply, CodeFound, ExtraAvailability, Id, LegalTexts, LinenReply, LinenRow, LiveFrame, Night, NightAnswer, NightCount, PublicConfig, QuoteReply, Row, StayBody, StayReply } from "./wire.ts";

/** The house as the guest site reads it. */
export interface House {
  settings: Row;
  types: Row[];
  features: Row[];
  rooms: Row[];
  extras: Row[];
  notes: Row[];
  /** The address of the house's logo (its settings' `logo`, served as a picture); null or absent while it has none. */
  logoUrl?: string | null;
}

/** A stay with the rows that hang on it. */
export interface StayWithLines {
  stay: Row;
  extras: Row[];
  charges: Row[];
  credits: Row[];
  payments: Row[];
  /** What Offers & gift cards took off this stay, as it recorded it; absent when it is not in use or nothing was. */
  applied?: Applied[];
}

/** What the guest asks the night availability. */
export interface NightQuestion {
  from: string;
  to: string;
  guests: number;
  /** Look this many days on for each type's earliest open arrival. */
  earliest?: number;
  /** Leave one of the signed-in guest's own stays out of the count (a date change). */
  exclude?: Id;
}

/** The guest's account actions this Adminium serves; an action it does not is left off the screens. */
export interface GuestOffers {
  newLink: boolean;
  signOutEverywhere: boolean;
  forget: boolean;
}

export interface GuestPort {
  /** Absent: every action is offered (the demo's Adminium serves them all). */
  readonly offers?: GuestOffers;
  /**
   * The house's live Landing pages (`../app/pages.ts`), while Adminium serves any to this install (the Landing pages
   * add-on attached): the list, and one by its address (null for a draft, a page switched off or one never made).
   * Absent from a door that serves none: the site shows no pages and `/pages/<address>` is the not-found page.
   */
  landingPages?(): Promise<PageEntry[]>;
  landingPage?(address: string): Promise<ServedPage | null>;
  config(): Promise<PublicConfig>;
  house(): Promise<House>;
  /** Whether the house's texts are set up in Adminium: the boxes for texts are drawn only while they are. */
  textsReady(): Promise<boolean>;
  /**
   * The house's legal texts, as Adminium keeps them for this install (0.3.86+): the newest version, never cached, so
   * a publish shows on the next read. Absent from a door that cannot read them; `NO_LEGAL` from an Adminium or an
   * install that keeps none.
   */
  legal?(): Promise<LegalTexts>;

  /** Each room type that sleeps the party, over the nights asked. */
  availability(question: NightQuestion): Promise<NightAnswer>;
  /** Each extra with a limit a night (parking), over the nights asked. */
  extrasOpen(from: string, to: string): Promise<ExtraAvailability[]>;

  /** The stay priced by Adminium, written nowhere. */
  quote(body: StayBody): Promise<QuoteReply>;
  /** The stay reserved. `clientKey` makes a retry land on the same stay. */
  reserve(body: StayBody, clientKey: string): Promise<StayReply>;

  /**
   * Paying online. Absent from a door that cannot (an older Adminium): the
   * screens then read exactly as they always have.
   *
   * `payments` says whether the house takes payments online right now, and
   * whether this is someone who manages payments rehearsing it (test mode).
   * `reserveAndPay` reserves as `reserve` does, paid as it is made — by the
   * guest's choice (`choice`, the stay booked at once) or before the room is
   * theirs (`first`, the stay made waiting for its payment) — and answers
   * where to pay. `startPay` answers where to pay for one of the guest's own
   * stays now: what it asks is Adminium's, never the page's. `payInDemo` is
   * the demo's stand-in for the pay page (no money moves); only the demo has it.
   */
  payments?(): Promise<{ online: boolean; test: boolean }>;
  /**
   * How the newest online payment of one of the guest's stays stands, as Adminium says it to someone back from the
   * pay page: none started, a checkout still open, the bank confirming it, paid, failed or expired. One word and
   * nothing else. Absent from a door that cannot say (an older Adminium): the page reads the stay again instead.
   */
  paymentState?(id: Id): Promise<{ state: "none" | "open" | "confirming" | "paid" | "failed" | "expired"; test: boolean }>;
  reserveAndPay?(body: StayBody, clientKey: string, how: "choice" | "first"): Promise<StayReply>;
  startPay?(id: Id): Promise<string>;
  payInDemo?(id: Id): Promise<void>;

  /** Opens the stay behind its own link (the code in the link's fragment). */
  openLink(token: string): Promise<ClaimReply>;
  /** The stay the link opened. */
  linkedStay(): Promise<StayWithLines>;

  /** Emails a sign-in link (and a code) to an address; the same answer whoever it is. */
  requestSignIn(email: string, lang?: string): Promise<{ sentTo: string }>;
  /** The first name a sign-in link's page greets its guest by, spending nothing; null for a link used or run out. */
  peekLink?(token: string): Promise<string | null>;
  verifyLink(token: string): Promise<ClaimReply>;
  verifyCode(email: string, code: string): Promise<ClaimReply>;
  /** Whether this browser holds a sign-in session, and whose. */
  signedIn(): Promise<{ email: string; name: string | null; at: string } | null>;
  /** The signed-in guest's stays. */
  myStays(): Promise<StayWithLines[]>;

  /**
   * A change to a stay the guest may make until the arrival afternoon: the
   * time they will come, or cancelling it. Through the link when the stay was
   * opened by its link, else as the signed-in guest.
   */
  changeStay(id: Id, values: { arrival_time?: string; status?: "cancelled"; cancel_code?: "self" }): Promise<Row>;
  /** An extra added to the stay, or dropped and put back. */
  addExtra(stayId: Id, extraId: Id): Promise<Row>;
  setExtra(lineId: Id, state: "on" | "off", stayId?: Id): Promise<Row>;
  /** Told when Adminium ends this browser's session (signed out on another device, or the details deleted). */
  onSessionEnded?(listener: (reason: "elsewhere" | "forgotten") => void): void;
  /** The stay's new dates priced (a signed-in guest, while they may still cancel at no charge). */
  quoteDates(id: Id, arrive: string, depart: string): Promise<QuoteReply>;
  /**
   * New dates at the total the guest was shown; with the version of the legal texts the page showed, the change is
   * accepted under them (Adminium 0.3.89, sent only where the install's config names the column for this door).
   */
  moveDates(id: Id, arrive: string, depart: string, expectTotal: string, legalVersion?: number | null): Promise<Row>;
  /** A new link for one of the signed-in guest's stays: the old one stops. */
  newLink(id: Id): Promise<{ sentTo: string }>;

  /**
   * What is on a gift card, by its code or by the link its email carries.
   * Null for anything that is not a card in use: the page says one sentence
   * whichever it was.
   */
  cardBalance(by: { code: string } | { token: string }): Promise<{ balance: string; expiresOn: string | null } | null>;

  signOut(): Promise<void>;
  signOutEverywhere(): Promise<void>;
  /** Empties the guest's account; a sign-in older than ten minutes is asked to sign in again first. */
  forget(): Promise<void>;

  /**
   * The guest is shown one of the site's screens, by the name the manifest's customer `routes` give it, for the
   * owner's Visitors tab (Adminium 0.3.98). Adminium decides whether it is counted; nothing waits for it, nothing
   * throws. Absent (the demo): nothing is sent.
   */
  seen?(screen: string): void;
  /**
   * The guest opened a room type's page: its one row is read, which is what Adminium counts as a look at it (a list
   * never is). Its answer is not needed; nothing throws. Absent (the demo): nothing is read.
   */
  looked?(roomTypeId: string): void;
  /** The public client the visit banner asks and answers through. Absent (the demo): the banner draws nothing. */
  readonly visits?: VisitChoiceClient;

  /**
   * The house's published reviews and their totals, as Forms & surveys serves them on the page's key. Absent:
   * the site shows no reviews.
   */
  reviews?(): RvSource;
  /** What a review e-mail's link says before its form shows: a throw for one that no longer works. */
  readReviewLink?(token: string): Promise<RvOpen>;
  /**
   * Sends the review a review e-mail's link takes, answering where it went: on the site now, or waiting (null from an
   * Adminium that says neither). A refusal carries the public API's code.
   */
  sendReviewLink?(token: string, review: RvSent): Promise<RvTaken>;
}

/** One thing the install's legal texts still need: a text, or the business named on them. */
export type LegalNeed = "legalNotice" | "privacy" | "terms" | "identity";

/** Who is signed in to the desk, and what they may do. */
/** The house's lists of prices: a room type's rate, a rate rule, an extra, a charge item. */
export type PriceTable = "room_types" | "rate_rules" | "extras" | "charge_items";

export interface DeskPerson {
  name: string;
  roles: string[];
}

/** The house as the desk reads it: everything, including what the guest site never sees. */
export interface DeskHouse extends House {
  closures: Row[];
  rates: Row[];
  items: Row[];
}

/** A stay as the folio reads it: its rows and the nights it is priced by. */
export interface Folio extends StayWithLines {
  nights: Night[];
}

/** The install's own skin package the guest site wears: its name, and whether the server's admin chose it for every hotel. */
export interface SkinWorn {
  name: string;
  server: boolean;
}

/** The settings row's review columns, as the Reviews screen saves them. */
export interface ReviewSettings {
  reviews_on?: boolean;
  reviews_public?: boolean;
  /** How a new review goes out; and when the screen's one-time note about it was answered (ISO). */
  reviews_publish?: RvMode;
  reviews_publish_asked?: string;
  review_link?: string | null;
}

export interface DeskPort {
  me(): Promise<DeskPerson>;
  /** `folio`: Invoices & Receipts is attached, so the folio can be printed and emailed. */
  /**
   * `linen`: Inventory is in use, so Today counts the linen and the rack can put it back.
   * `codes`, `giftCards`: Offers & gift cards is in use, so a booking takes a code and a payment a gift card.
   */
  /**
   * `payments`: whether the house takes payments (switched on in Adminium's Payments), whether guests can pay online
   * right now, whether this person is rehearsing it, and whether they may give money paid online back. Absent: none of it.
   */
  config(): Promise<{ timezone: string | null; currency: string | null; now?: string; folio?: boolean; linen?: boolean; codes?: boolean; giftCards?: boolean; payments?: { on: boolean; online: boolean; test: boolean; refund: boolean } }>;
  house(): Promise<DeskHouse>;
  /** Whether the house's texts are set up in Adminium: the desk's box for texts is drawn only while they are. */
  textsReady(): Promise<boolean>;
  /**
   * What this install's legal texts still need, as Adminium tells whoever may write them (0.3.86+, Studio › Legal
   * texts): each text, the business named on them. Null where Adminium tells this person nothing, says this install
   * reads no texts of it (one still on 0.3.5), or does not answer: Today then warns of nothing it cannot see.
   */
  legalNeeds?(): Promise<LegalNeed[] | null>;

  /** Every stay on the book, with its extras. */
  stays(): Promise<StayWithLines[]>;
  folio(id: Id): Promise<Folio>;
  /** A guest account by email, and how many stays it has (a desk booking offers to link to it). */
  guestByEmail(email: string): Promise<{ customer: Row; stays: number } | null>;
  /** Each pool's nights from a day: the room types' and the parking's. */
  counts(from: string, days: number): Promise<NightCount[]>;

  /** A booking priced, written nowhere; and made. */
  quote(body: StayBody): Promise<QuoteReply>;
  book(body: StayBody): Promise<StayReply>;
  /** A change to a stay priced, written nowhere (its extras as ticked); and made, with its extras, in one write. */
  quoteEdit(id: Id, values: Record<string, unknown>, extras?: { extraId: Id; on: boolean }[]): Promise<QuoteReply>;
  edit(id: Id, values: Record<string, unknown>, expectTotal?: string, extras?: { extraId: Id; on: boolean }[]): Promise<Row>;

  /** An extra put on a stay, or dropped (and put back). */
  setExtra(stayId: Id, extraId: Id, on: boolean): Promise<Row>;
  checkIn(id: Id, roomId: Id): Promise<Row>;
  checkOut(id: Id): Promise<Row>;
  /**
   * Leaving before the booked last morning: the nights from `from` taken off,
   * priced by Adminium (the stay is checked out after, once it is settled).
   */
  takeOffNights(id: Id, from: string): Promise<Row>;
  /** What the stay would come to with the nights from `from` taken off, written nowhere. */
  quoteTakeOff(id: Id, from: string): Promise<{ total: number; refused: boolean; data: Record<string, unknown>; credit: number; stale?: boolean }>;
  cancel(id: Id, code: "guest_asked" | "house"): Promise<Row>;
  noShow(id: Id): Promise<Row>;
  /** They came after all: back to booked, or checked in to a room, the missed night charged or not. */
  cameAfterAll(id: Id, to: { roomId: Id; chargeMissed: boolean } | null): Promise<Row>;
  expectBy(id: Id, day: string | null): Promise<Row>;
  /** A room given ahead, or the guest moved to another room. */
  giveRoom(id: Id, roomId: Id | null): Promise<Row>;
  moveRoom(id: Id, roomId: Id): Promise<Row>;

  addCharge(stayId: Id, charge: { itemId: Id; note?: string | null } | { label: string; amount: string; note: string }): Promise<Row>;
  recordPayment(stayId: Id, payment: { kind: "taken" | "given_back"; amount: string; method: "card" | "cash" | "transfer"; reference?: string | null; note?: string | null }): Promise<Row>;
  /** What a typed code is, as the person asking may know it; null for one the house does not know. */
  lookUpCode(code: string): Promise<CodeFound | null>;
  /** What a gift card would pay of what the stay owes, written nowhere. */
  quoteCard(stayId: Id, code: string): Promise<CardCheck>;
  /** The card pays exactly what the check answered, or nothing (a card spent meanwhile is refused, saying what it has left). */
  /** `key`: the dialog's retry key — the same save sent again answers the payment the first one made. */
  recordCardPayment(stayId: Id, code: string, amount: string, key: string): Promise<Row>;
  /** Money back to the card a payment came from: the payment is named, never a code. `key` as above: never given back twice. */
  giveBackToCard(stayId: Id, paymentId: Id, amount: string, note: string, key: string): Promise<Row>;
  /**
   * Paying online. `payLink` copies the stay's pay link: the one the guest already holds while it works, else a new
   * one, which works until `expiresAt`. `refundOnline` gives money paid online back, as a given-back row naming the
   * payment: Adminium asks the refund right, sends the money back through the service and stamps the row.
   */
  payLink?(stayId: Id): Promise<{ url: string; expiresAt: number }>;
  refundOnline?(stayId: Id, paymentId: Id, amount: string, note: string, key: string): Promise<Row>;

  /** The linen the room types send to the laundry, with what the books hold in the store and away. Empty without Inventory. */
  linen(): Promise<LinenRow[]>;
  /**
   * Back from the laundry: each row's count moved to its store, one transfer for each store and laundry.
   * `key` is the sheet's retry key: sent again — after a lost reply, or a line that failed — it goes on with the
   * transfers the first press made, and makes no second.
   */
  putBackLinen(rows: { itemId: Id; qty: number }[], key: string): Promise<LinenReply>;

  /** A manager's: a charge, a payment or a credit voided, with the reason. */
  voidRow(table: "charges" | "payments" | "stay_credits", id: Id, reason: string): Promise<Row>;
  /** The folio drawn by Invoices & Receipts, and where its print copy is (none in the demo). */
  printFolio(id: Id): Promise<{ url: string | null }>;
  /** The folio emailed to the guest with the document: settled, or so far with what is still to settle. */
  emailFolio(id: Id, soFar: boolean): Promise<Row>;
  /** Whether a void would go through, written nowhere: refused when it would leave more paid than the stay costs. */
  quoteVoid(table: "charges" | "payments" | "stay_credits", id: Id): Promise<{ refused: boolean; paid: number; total: number }>;

  setRoom(id: Id, values: { status?: "ready" | "cleaning" | "occupied"; note?: string | null }): Promise<Row>;
  /**
   * The house's own settings and prices, as the manager's card on Today writes them: the country, the answer on
   * VAT, a price converted to include it. Absent from a door that cannot (the website's demo): the card stays away.
   */
  saveSettings?(id: Id, values: Record<string, unknown>): Promise<Row>;
  savePrice?(table: PriceTable, id: Id, values: Record<string, unknown>): Promise<Row>;
  closeRoom(values: { room_id: Id; from_date: string; to_date: string | null; reason: string | null }): Promise<Row>;
  endClosure(id: Id): Promise<Row>;

  /**
   * The Skin pane's write: the skin and the owner's theme over it, the settings row's look columns only (a manager's).
   * The website's demo keeps it in its own house; the law card's `saveSettings` stays away there.
   */
  saveLook?(id: Id, values: Record<string, string | boolean | null>): Promise<Row>;
  /**
   * The house's reviews as Forms & surveys keeps them (newest first) and their totals per room type, through
   * a manager's grant; null when Forms is not in use here or this person may not read them.
   */
  reviews?(): Promise<{ reviews: Row[]; totals: Row[] } | null>;
  /** A review moved (published, hidden with a reason) or replied to: Forms' own columns only. */
  saveReview?(id: Id, values: { state?: "published" | "hidden"; hide_reason?: string | null; reply?: string | null }): Promise<Row>;
  /**
   * The Reviews screen's two switches, how new reviews go out, when its note about that was answered, and the "review
   * us elsewhere" link: the settings row's review columns (a manager's).
   */
  saveReviewSettings?(id: Id, values: ReviewSettings): Promise<Row>;
  /** Why each of these reviews waits, as Adminium's filter found it (codes only): none known for one it keeps no note of. */
  reviewHolds?(ids: readonly string[]): Promise<Map<string, RvHold>>;
  /** Whether this person may delete a review for good (Adminium's `reviews.delete`: its Super Admin and Admin). */
  mayDeleteReviews?(): Promise<boolean>;
  /** One review deleted for good, with a reason from the fixed list. No undo. */
  deleteReview?(id: Id, reason: RvReason): Promise<void>;
  /** The guest site beside the desk (`/apps/hotel[/<slug>]/customer/`), where the Skin pane's Preview opens; null where it can't be told. */
  customerAddress?(): string | null;
  /** The install's own skin package the guest site wears, read as a guest's page reads it; null for none. */
  skinPackage?(): Promise<SkinWorn | null>;
  /** Whether this person may open Studio's Skins (bootstrap's `manifests.manage`); discovery only. */
  mayOpenStudioSkins?(): Promise<boolean>;

  /** Ends the desk session (Adminium's own sign-out); the demo has none. */
  signOut?(): Promise<void>;
  /** The session is gone (signed out elsewhere, or timed out): off to Adminium's sign-in, back here after. */
  signInAgain?(): void;

  /** Every change the live stream announces; returns the unsubscribe. */
  subscribe(listener: (frame: LiveFrame) => void, onState?: (state: "live" | "reconnecting") => void): () => void;
}
