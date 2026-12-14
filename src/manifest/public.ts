/**
 * What the guest site may read and write, through two browser keys.
 *
 * The `customer` key is the site's: the room types and their features, the
 * rooms (their numbers and floors, never their status), the extras on offer,
 * the house's public settings and notes; reserving a room with its extras in
 * one write, priced by Adminium and checked against the price the guest saw;
 * and, once a guest has signed in with a link emailed to them, their own
 * reservations and nothing else — to read, to change the arrival time or the
 * extras, to cancel, and to move the dates while they may still cancel at no
 * charge.
 *
 * The `link` key opens one reservation by the code in its own link — the
 * link its confirmation email carries — so the guest can read it, change the
 * arrival time or the extras, or cancel, without signing in. Moving the dates
 * needs a signed-in guest: a forwarded link cannot move a stay.
 *
 * The box "Text me about my stay" is a yes to texts about the stay, its own
 * (`textConsent`): unticked, never required, kept in Adminium's text consent
 * log for the mobile typed on the reservation, with its words and version.
 *
 * The tick "Email me news and offers" is the newsletter's consent, given on
 * the reservation and kept for its guest (`consent`): the guest account the
 * address finds or makes, or the guest signed in. A box left unticked takes
 * back no earlier yes, and a guest's own account cannot set the newsletter by
 * hand: it is set by a tick, and cleared by an unsubscribe or by deleting
 * their details.
 *
 * Once the house takes payments online, reserving may be paid as it is made
 * (`pay`, behind the house's own setting): the guest's choice, or before the
 * room is theirs, when the stay is made waiting for its payment. Each of
 * these answers with the link to pay. What a guest reads of their stay says
 * what was paid online and given back; never a card, never the service's
 * own reference.
 *
 * What never leaves: who at the desk did what, the late flag (a guest sees
 * "cancelled"), who cancelled and why, whether the stay was made online, the
 * guest account behind it, the link code and the retry key, anyone else's
 * stay, the rooms' status, the rate rules.
 */
import { NEWS_TICK, OFFERS_BOX, TEXT_BOX } from "./people.ts";
import { ARRIVAL_TIMES } from "./tables.ts";

/**
 * What a look at one of the house's room types is counted under on the owner's Visitors tab ("Room types: views",
 * "Top: Room types", Adminium 0.3.98): a read of one room type's row, by its page, and never a list. Nothing else the
 * site reads is a look at something for sale: a stay, an extra on a stay, a payment or a guest's details never is.
 */
export const COUNTED_ROOM_TYPES = "Room types";

/** What a guest sees of their reservation: the stay, their details, what it costs. */
export const STAY_SELECT = [
  "id",
  "ref",
  "status",
  "room_type_id",
  "room_id",
  "arrive",
  "depart",
  "guests",
  "nights",
  "first_name",
  "last_name",
  "email",
  "mobile",
  "arrival_time",
  "note",
  "language",
  "room_total",
  "extras_total",
  "charges_total",
  "credits_total",
  // What codes and vouchers took off: Adminium's figures, never the page's.
  "discount",
  "room_discount",
  "subtotal",
  "tax_rate",
  "tax_label",
  // 1 when the stay's prices include VAT (its tax is the VAT inside the total), 0 when tax was added on top; and the
  // VAT taken out of prices typed with it inside, on a stay that adds tax on top. The page labels them, never works them out.
  "vat_in_prices",
  "vat_fix",
  "tax",
  "total",
  "paid",
  "balance",
  "cancel_by",
  "created_at",
  "checked_in_at",
  "checked_out_at",
  "cancelled_at",
  "no_show_marked_at",
  // Paying online: whether they paid as they booked, what that was, what is due online now, what was paid online and
  // given back, and whether the room went because the payment did not come in time.
  "pay_now",
  "deposit",
  "pay_due",
  "paid_online",
  "refunded_online",
  "pay_lapsed",
];

/** The columns Adminium takes for personal data: a guest's name, email and mobile. */
export const PERSONAL = ["first_name", "last_name", "email", "mobile", "note"];

export const EXTRA_LINE_SELECT = ["id", "stay_id", "extra_id", "state", "label", "each", "per", "nights", "guests", "amount", "discount"];
export const CHARGE_SELECT = ["id", "stay_id", "label", "amount", "note", "charged_on", "voided"];
export const CREDIT_SELECT = ["id", "stay_id", "reason", "from_date", "to_date", "nights", "amount", "voided"];
/** A gift card's payment shows the card's last four: never the code, never what is left on it. */
export const PAYMENT_SELECT = ["id", "stay_id", "kind", "amount", "method", "paid_on", "voided", "card_last4"];

/** The house's public face: its words, its times, its rules for a stay. */
export const SETTINGS_SELECT = [
  "name",
  "address",
  "town",
  "phone",
  "email",
  "since",
  "about",
  "finding",
  "morning",
  "directions_train",
  "directions_car",
  "directions_foot",
  "breakfast_hours",
  "late_arrival_note",
  // The house's own look: its logo (a picture served with the row), tagline and accent pair.
  "logo",
  "tagline",
  "accent",
  "accent_dark",
  // The built-in skin the guest site wears, and the owner's theme over it (`src/app/theme.ts`).
  "skin",
  "accent_2",
  "accent_2_dark",
  "page_bg",
  "page_bg_dark",
  "surface_bg",
  "surface_bg_dark",
  "heading_face",
  "text_face",
  "shape",
  "home_sections",
  "announcement_on",
  "announcement_text",
  "announcement_link",
  "announcement_link_label",
  "footer_contact",
  "footer_links",
  // Reviews: whether the house asks for them (the reservation's notice line and box), shows them, and its
  // page on a review site.
  "reviews_on",
  "reviews_public",
  "review_link",
  // How a new review goes out: what the review page promises ("it goes on our site now" or "we read it first").
  "reviews_publish",
  "tax_rate",
  "tax_label",
  "arrive_from",
  "leave_by",
  "late_until",
  "cancel_days",
  "max_nights",
  "ahead_days",
  "guest_emails_on",
  // What the house asks of a guest who reserves, once it takes payments online; and whether a cancellation in time gives the money back by itself.
  "pay_at_booking",
  "pay_how_much",
  "pay_hold_minutes",
  "auto_refund",
  // Whether the EU parts show (the no-withdrawal line: the owner's switch, else the house's country), and whether
  // the house's prices include VAT: worked out by Adminium; the page says "incl. VAT" or "before tax" by them, never
  // works a figure out.
  "home_country",
  "sells_eu",
  "eu_on",
  "vat_in_prices",
];

const PAY_SETTING = { table: "settings", column: "pay_at_booking" };

const ARRIVE_FROM = { table: "settings", column: "arrive_from" };

/**
 * The changes a guest makes to a booked stay until the arrival afternoon: the
 * time they will come, and cancelling it — saying it is theirs (`self`, the
 * only reason a guest may give). Not a default: a default is written on every
 * change through the entry, and a new arrival time is not a cancellation.
 */
const OWN_CHANGES = {
  writable: ["arrival_time", "status", "cancel_code"],
  writableValues: { status: ["cancelled"], arrival_time: ARRIVAL_TIMES, cancel_code: ["self"] },
  writableWhen: { status: ["booked"], arrive: { before: { time: ARRIVE_FROM } } },
};

/** A signed-in guest's own stays. */
const SIGNED_IN = { level: "verified", claimedBy: { table: "customers", column: "customer_id" } };
/** One stay, by the code in its own link. */
const OWN_LINK = { claim: { by: "token", column: "link_token", stopped: "link_stopped", own: true, address: "email" } };

/**
 * A stay's extras and money rows, read where the stay is. An extra is added,
 * dropped or put back until the arrival afternoon.
 */
function linesOf(key?: string) {
  const keyed = key === undefined ? {} : { key };
  const withStay = { level: "verified", visibleWith: { table: "stays", via: "stay_id" } };
  return [
    {
      table: "stay_extras",
      ...keyed,
      methods: ["GET", "POST"],
      ...withStay,
      select: EXTRA_LINE_SELECT,
      writable: ["stay_id", "extra_id"],
      writableWhen: { stay_id: { before: { column: "arrive", time: ARRIVE_FROM } } },
    },
    {
      table: "stay_extras",
      ...keyed,
      methods: ["PATCH"],
      ...withStay,
      select: EXTRA_LINE_SELECT,
      writable: ["state"],
      writableValues: { state: ["on", "off"] },
      writableWhen: { stay_id: { before: { column: "arrive", time: ARRIVE_FROM } } },
    },
    { table: "charges", ...keyed, methods: ["GET"], ...withStay, select: CHARGE_SELECT },
    { table: "stay_credits", ...keyed, methods: ["GET"], ...withStay, select: CREDIT_SELECT },
    { table: "payments", ...keyed, methods: ["GET"], ...withStay, select: PAYMENT_SELECT },
  ];
}

/**
 * Reserving a room: a stay with its extras in one write, priced by Adminium
 * and checked against the price the guest saw.
 */
const RESERVE = {
  table: "stays",
  methods: ["POST"],
  humanCheck: true,
  level: "verified",
  // What the confirmation shows: never the guest's own details back — an endpoint anyone can call selects nothing personal.
  select: STAY_SELECT.filter((c) => !PERSONAL.includes(c)),
  writable: [
    "room_type_id",
    "arrive",
    "depart",
    "guests",
    "first_name",
    "last_name",
    "email",
    "mobile",
    "arrival_time",
    "note",
    "language",
    "client_key",
    "opt_in",
    "texts_ok",
    "offers_ok",
    // "Don't ask me to review this stay": a plain column of this stay, no consent log.
    "no_review_request",
    // The version of the legal texts the page showed: the page sends it only where the install's config names the
    // column (an install still on 0.3.5 takes none), and Adminium keeps it (`tables.ts`).
    "legal_version",
  ],
  requires: ["first_name", "last_name", "email"],
  claimedBy: { table: "customers", column: "customer_id", optional: true },
  // A guest met for the first time is made with the names and the language of this reservation.
  identity: { table: "customers", email: "email", link: "customer_id", fill: { first_name: "first_name", last_name: "last_name", language: "language", mobile: "mobile" } },
  consent: NEWS_TICK,
  // "Text me about my stay", and "Text me offers from …": two boxes of their own beside the email tick, each unticked,
  // neither needed to book, each kept under its own class.
  textConsent: [TEXT_BOX, OFFERS_BOX],
  shareLink: "link_token",
  // No more guests than the room type sleeps — and, at the desk, than a room given ahead sleeps.
  agrees: [
    { column: "guests", lte: { via: "room_type_id", column: "sleeps" } },
    { column: "guests", lte: { via: "room_id", column: "sleeps" } },
  ],
  // Plain text (no digits, no web address) holds only the names, which the emails print. The mobile is judged as a phone,
  // and the note — read by the desk alone, never mailed — carries the times and numbers guests write ("after 9pm").
  anonymous: { perValue: { columns: ["email"], n: 10 }, perKeyHour: 300, perIpHour: 10, plainText: ["first_name", "last_name"] },
  children: {
    stay_extras: { via: "stay_id", writable: ["extra_id"], select: EXTRA_LINE_SELECT.filter((c) => c !== "stay_id"), max: 8 },
    // A code is typed when the stay is reserved; Adminium finds what it is, and the page never reads one back.
    stay_codes: { via: "stay_id", writable: ["typed"], select: ["id"], max: 12 },
  },
  dryRun: true,
  expect: "total",
  clientKey: "client_key",
};

export const PUBLIC_KEYS = { link: {} };

/** The extras on offer, as a guest picks them. */
const EXTRAS_READ = {
  table: "extras",
  methods: ["GET"],
  select: ["id", "code", "label", "short", "how", "icon", "amount", "per", "spaces", "position"],
  filters: [{ column: "active", op: "eq", value: true }],
};

export const PUBLIC_ACCESS = [
  // ── the guest who signs in with a link emailed to them ─────────────────────
  {
    table: "customers",
    methods: ["GET", "PATCH"],
    select: ["first_name", "last_name", "email"],
    writable: ["first_name", "last_name"],
    claim: { verify: "email-link", email: "email" },
    humanCheck: true,
    // "Delete my details" also stops the links of their reservations, and takes back the newsletter (Adminium records the withdrawal first).
    forget: { columns: ["email", "first_name", "last_name", "opt_in"], stamp: "forgotten_at", links: true },
  },
  // Their own stays, and the changes they may make until the arrival afternoon;
  // a stay's link forwarded by mistake is replaced by a new one, emailed to them.
  {
    table: "stays",
    methods: ["GET", "PATCH"],
    ...SIGNED_IN,
    select: STAY_SELECT,
    ...OWN_CHANGES,
    newLink: { column: "link_token", kind: "stay-new-link" },
  },
  // Moving the dates: while the stay may still be cancelled at no charge, priced again by Adminium. New dates are a
  // new duty to pay, so the guest accepts them under the legal texts the page showed (Adminium 0.3.89 records a newer
  // version on the guest's own change; the page sends it only where this door's config names the column).
  {
    table: "stays",
    methods: ["PATCH"],
    ...SIGNED_IN,
    select: STAY_SELECT,
    writable: ["arrive", "depart", "legal_version"],
    writableWhen: { status: ["booked"], cancel_by: { before: {} } },
    dryRun: true,
    expect: "total",
  },
  ...linesOf(),

  // ── the house ───────────────────────────────────────────────────────────────
  // A look at one room type's page is counted for the owner's Visitors tab (Adminium 0.3.98).
  {
    table: "room_types",
    methods: ["GET"],
    select: ["id", "code", "name", "blurb", "description", "sleeps", "base_rate", "color", "icon", "position"],
    filters: [{ column: "active", op: "eq", value: true }],
    counted: COUNTED_ROOM_TYPES,
  },
  { table: "room_type_features", methods: ["GET"], select: ["id", "room_type_id", "feature", "icon", "position"] },
  // The rooms by number and floor: never their status.
  { table: "rooms", methods: ["GET"], select: ["id", "number", "floor", "room_type_id"] },
  EXTRAS_READ,
  // Open on every customer surface, a closed one and one for invited guests too: the house's name and address its
  // gate, its legal pages and its footer say.
  { table: "settings", methods: ["GET"], select: SETTINGS_SELECT, pictures: ["logo"], everySurface: true },
  { table: "house_notes", methods: ["GET"], select: ["id", "icon", "text", "position"] },
  // Rooms of a type left each night, and parking spaces: a number only when few are.
  { table: "stays", kind: "availability", methods: ["GET"], showLeft: { below: 5 } },
  { table: "stay_extras", kind: "availability", methods: ["GET"], showLeft: { below: 3 } },

  // ── reserving a room ─────────────────────────────────────────────────────────
  // Unpaid, as always: while the house asks nothing of a guest who books, or leaves paying to them.
  { ...RESERVE, requireSetting: [{ ...PAY_SETTING, in: ["none", "optional"] }] },

  // ── one reservation, by its own link ─────────────────────────────────────────
  { table: "stays", key: "link", methods: ["GET", "PATCH"], select: STAY_SELECT, ...OWN_LINK, ...OWN_CHANGES },
  ...linesOf("link"),
  // What an extra added through the link is: the create reads the extra on this key.
  { ...EXTRAS_READ, key: "link" },

  // ── paying as they reserve (after every older entry, so each one keeps its name) ──
  // The guest chose to pay now: the stay is booked as ever, and the reply carries the link to pay one night or the whole stay.
  { ...RESERVE, defaults: { pay_now: true }, pay: true, requireSetting: [{ ...PAY_SETTING, in: ["optional"] }], requirePayments: "on" },
  // The house asks for the payment first: the stay is made waiting for it, its room held for a few minutes, and the
  // payment books it. The guest site uses this one only while the house takes payments online.
  { ...RESERVE, defaults: { status: "pending_payment", pay_now: true }, pay: true, requireSetting: [{ ...PAY_SETTING, in: ["required"] }], requirePayments: "on" },
  // Paying first is the house's rule, but it cannot take payments online right now: the guest books as they always did.
  // While paying first is required and possible, this door is shut, and the one above is the only booking there is.
  { ...RESERVE, requireSetting: [{ ...PAY_SETTING, in: ["required"] }], requirePayments: "off" },
];
