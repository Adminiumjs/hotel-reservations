/**
 * Who may do what, enforced by Adminium on every read and write.
 *
 *   front-desk     the desk's own screens, never the dashboard. Reads the
 *                  house, the rooms and every reservation (with the guest's
 *                  name, email and mobile, to find them and ring them). Takes
 *                  a booking with its extras, edits it, checks guests in and
 *                  out, cancels (saying who asked), marks a no-show, ticks
 *                  "Text me about my stay" once the guest said yes, records a
 *                  charge, a payment, money given back and the nights not
 *                  stayed; moves a room between ready and being cleaned, and
 *                  takes one out of service. Never voids: that is a manager's;
 *   housekeeping   the room rack only: the rooms, their types and what is out
 *                  of service; marks a room ready or being cleaned. Of the
 *                  reservations it reads only which room, the dates, the
 *                  status and a late leaving — never a name, an email or a
 *                  figure;
 *   manager        everything: the dashboard section, the room types, rooms,
 *                  rates, extras, charge items, settings and house notes; voids
 *                  a charge, a payment or a credit; the guests, the emails and
 *                  texts; gives back what a guest paid online; and reads and
 *                  answers the texts guests send back.
 *
 * Nobody types what a payment taken online carries — its reference, the
 * service, a card's last four, where a refund stands: Adminium writes those.
 *
 * A one-person guest house is simply the workspace's admin.
 *
 * The desk's screens show or hide a button by the role, but the grants and
 * the limits below are what refuse the write — a hidden button is not a lock.
 */
import { PAGE_REFS } from "./pages.ts";
import { DESK_CANCEL_CODES, TABLE_REFS, TABLES } from "./tables.ts";

const grant = (table: string, ...actions: string[]) => actions.map((action) => `table:@${table}:${action}`);
const view = (page: string) => `page:@${page}:view`;
/** Seeing a table's personal columns (a guest's name, email and mobile). */
const pii = (table: string) => `table:@${table}:read_pii`;

/** What the desk reads to run the day. */
const DESK_READS = TABLE_REFS.filter((table) => table !== "messages");

/** What housekeeping reads of a reservation: which room, when, and whether it is still to come or in the house. */
export const HOUSEKEEPING_STAY_COLUMNS = ["room_id", "arrive", "depart", "status"];

/** What the desk may change of a reservation: never its money, its reference or its stamps. */
const DESK_STAY_COLUMNS = [
  "status",
  "room_type_id",
  "room_id",
  "arrive",
  "depart",
  "guests",
  "first_name",
  "last_name",
  "email",
  "mobile",
  "arrival_time",
  "note",
  "bill_to",
  "expect_by",
  "language",
  "folio_sent_at",
  "folio_so_far_at",
  "cancel_code",
  "customer_id",
  // "Text me about my stay", ticked on a phone booking only after the guest said yes.
  "texts_ok",
];

/**
 * What a role reads and writes of the add-ons' own tables, column by column.
 * Nothing here is held while the add-on is away, and all of it is taken back
 * when the add-on is disconnected.
 *
 * Of Inventory: what a room type's linen is and how much of it is where, and
 * a transfer — "Back from the laundry" — made and moved through its steps.
 * No cost, no count, no receipt, no other movement. A second role with a
 * plain read of one of these tables lifts its column limit.
 */
const LINEN = [
  { addOn: "inventory", table: "transfers", actions: ["read", "create", "update"], limit: { creatable: ["from_place_id", "to_place_id", "note"], writable: ["status"] } },
  {
    addOn: "inventory",
    table: "transfer_lines",
    actions: ["read", "create", "update"],
    limit: { creatable: ["transfer_id", "item_id", "qty"], writable: ["status"], writableValues: { status: ["posted"] } },
  },
  { addOn: "inventory", table: "links", actions: ["read"], limit: { readable: ["id", "source_table", "source_row", "kind", "kit_id", "item_id", "place_id", "to_place_id"] } },
  { addOn: "inventory", table: "kits", actions: ["read"], limit: { readable: ["id", "name"] } },
  { addOn: "inventory", table: "kit_lines", actions: ["read"], limit: { readable: ["id", "kit_id", "item_id", "qty", "per", "action", "place_id", "to_place_id"] } },
  { addOn: "inventory", table: "items", actions: ["read"], limit: { readable: ["id", "name", "unit", "decimals"] } },
  { addOn: "inventory", table: "places", actions: ["read"], limit: { readable: ["id", "name"] } },
  { addOn: "inventory", table: "stock_points", actions: ["read"], limit: { readable: ["id", "item_id", "place_id", "on_hand"] } },
];

/**
 * Of Offers & gift cards: the reductions of a stay, for the folio; and what a
 * typed code is when the desk looks it up — a card's state, balance and
 * expiry, a voucher's worth and what is left of it, whether a code is on.
 * Never a code, a holder, an address or a message. Read only: the desk sells
 * no card.
 */
const OFFERS_AT_THE_DESK = [
  { addOn: "offers", table: "applied", actions: ["read"], limit: { readable: ["source_table", "source_row", "source_line", "name", "kind", "amount", "typed", "at"] } },
  { addOn: "offers", table: "gift_cards", actions: ["read"], limit: { readable: ["kind", "label", "status", "balance", "expires_on"] } },
  { addOn: "offers", table: "vouchers", actions: ["read"], limit: { readable: ["code_last4", "worth", "value", "what", "units", "public_name", "uses_left", "uses_total", "status", "expires_on"] } },
  { addOn: "offers", table: "codes", actions: ["read"], limit: { readable: ["offer_id", "active", "valid_until"] } },
];

/**
 * Of Forms & surveys: the guests' reviews, which the manager publishes, hides with a reason and answers, and
 * their totals. Nothing else of a review is any role's to change. No hotel role deletes one: Adminium's Super Admin
 * and Admin do, with a reason (its own `reviews.delete`).
 */
const REVIEWS = [
  { addOn: "forms", table: "reviews", actions: ["read", "update"], limit: { writable: ["state", "hide_reason", "reply"] } },
  { addOn: "forms", table: "review_totals", actions: ["read"] },
];

/** Said by staff when they make a stay, and only then: that they told the guest about the review e-mail. */
export const REVIEW_SAID_AT_BOOKING = ["told_reviews"];

/** What an add-on's answer fills, table by table: no role writes these. */
export const DECIDED: Readonly<Record<string, readonly string[]>> = {
  // How the guest chose to pay as they booked, and a hold that ended unpaid: the guest's choice and Adminium's mark.
  // And a stay's review: from when it may be asked, and when its review was taken (Adminium's).
  stays: ["discount", "room_discount", "customer_proved", "balance", "pay_now", "pay_part", "pay_lapsed", "review_ask_from", "reviewed_at"],
  stay_extras: ["discount"],
  payments: ["card_id", "card_last4", "card_balance_after", "payment_ref", "provider", "payment_last4", "refunded_elsewhere", "refund_ref", "refund_state", "automatic"],
};
/**
 * How a stay reads its prices (with VAT inside or tax on top) and how each price it holds was typed: kept from the
 * moment it was made or priced, so nobody types them over — a stay's total would move under the guest.
 */
export const KEPT_AS_MADE: Readonly<Record<string, readonly string[]>> = {
  // And the legal texts the guest was shown, with when they accepted them: Adminium's, written once (`tables.ts`).
  stays: ["vat_in_prices", "room_vat_in", "room_basis", "legal_version", "terms_accepted_at", "legal_assumed"],
  stay_extras: ["vat_in"],
  charges: ["vat_in"],
  stay_credits: ["vat_in"],
};
/**
 * What only the guest gives, on their own reservation: the tick for the house's news, the box for offers by text, and
 * "Don't ask me to review this stay". No role writes them on their behalf.
 */
export const GUESTS_OWN: Readonly<Record<string, readonly string[]>> = { stays: ["opt_in", "offers_ok", "no_review_request"] };
/** The columns of a table a person may type: not its key, not one a rule works out, not one an add-on decides, not the guest's own tick. */
const typed = (table: string): string[] =>
  TABLES.find((t) => t.ref === table)!
    .columns.filter((c) => c.ref !== "id" && !(DECIDED[table] ?? []).includes(c.ref) && !(GUESTS_OWN[table] ?? []).includes(c.ref) && !(KEPT_AS_MADE[table] ?? []).includes(c.ref) && c.rules?.["formula"] === undefined && c.rules?.["rollup"] === undefined && c.rules?.["perNight"] === undefined && c.rules?.["codeLast4"] === undefined)
    .map((c) => c.ref);
const columnsOf = (table: string) => TABLES.find((t) => t.ref === table)!.columns.map((c) => c.ref);
/** What anybody reads of a payment: never `card_code` — a gift card's whole code is typed once and shown again by no screen. */
export const PAYMENT_READS = columnsOf("payments").filter((ref) => ref !== "card_code");
/** What anybody reads of a code on a stay: never the code as typed. */
export const STAY_CODE_READS = columnsOf("stay_codes").filter((ref) => ref !== "typed");
/** What the desk sends with a payment: never what a card gave or kept, which Offers & gift cards decides. */
export const DESK_PAYMENT_COLUMNS = ["stay_id", "kind", "amount", "method", "reference", "note", "card_code", "asked", "against_id", "client_key"];

export const ROLES = [
  {
    key: "front-desk",
    name: "Front desk",
    screensOnly: true,
    permissions: [
      "app:@:staff",
      ...DESK_READS.flatMap((table) => grant(table, "read")),
      pii("stays"),
      pii("customers"),
      // A booking with its extras, in one write; the money rows of a stay.
      ...grant("stays", "create", "update"),
      ...grant("stay_extras", "create", "update"),
      // A code typed when the booking is taken: written with the stay, never changed after.
      ...grant("stay_codes", "create"),
      ...grant("charges", "create"),
      // A credit is recorded, never changed: the update grant only lets the stay's change quote send its credits back as they are.
      ...grant("stay_credits", "create", "update"),
      ...grant("payments", "create"),
      ...grant("rooms", "update"),
      ...grant("room_closures", "create", "update"),
    ],
    limits: {
      stay_credits: { writable: ["void_reason"], creatable: typed("stay_credits") },
      // Never how a charge's price was typed: its item's, or the house's way then (Adminium's).
      charges: { creatable: typed("charges") },
      stays: {
        writable: DESK_STAY_COLUMNS,
        // A booking is made of the same columns it is changed by, and how it came in. Never a reduction: what a code
        // takes off is Offers & gift cards' to decide — and nobody's to type while it is away.
        // And, only as it is made, that the desk told the guest about the review e-mail.
        creatable: [...DESK_STAY_COLUMNS, "channel", ...REVIEW_SAID_AT_BOOKING],
        writableValues: {
          status: ["booked", "in_house", "departed", "cancelled", "no_show"],
          cancel_code: DESK_CANCEL_CODES,
        },
      },
      stay_extras: { writable: ["state"], creatable: ["stay_id", "extra_id", "state"] },
      stay_codes: { readable: STAY_CODE_READS, creatable: ["stay_id", "typed"] },
      // Money the desk takes or gives back by hand: never "online", which is Adminium's (and a refund's, for those who may).
      payments: { readable: PAYMENT_READS, creatable: DESK_PAYMENT_COLUMNS, creatableValues: { method: ["card", "cash", "transfer", "gift_card"] } },
      rooms: { writable: ["status", "note"], writableValues: { status: ["ready", "cleaning"] } },
      room_closures: { writable: ["to_date", "reason", "active"] },
    },
    tables: [...LINEN, ...OFFERS_AT_THE_DESK],
  },
  {
    key: "housekeeping",
    name: "Housekeeping",
    screensOnly: true,
    permissions: [
      "app:@:staff",
      ...["rooms", "room_types", "room_closures", "extras", "stays", "stay_extras"].flatMap((table) => grant(table, "read")),
      ...grant("rooms", "update"),
    ],
    limits: {
      rooms: { writable: ["status"], writableValues: { status: ["ready", "cleaning"] } },
      // "Leaving today", "Late leaving · until 14:00", "Arriving today" on a room's tile: no names.
      stays: { readable: HOUSEKEEPING_STAY_COLUMNS },
      stay_extras: { readable: ["stay_id", "extra_id", "state"] },
    },
    // The linen, and putting it back: nothing of Offers & gift cards.
    tables: LINEN,
  },
  {
    key: "manager",
    name: "Manager",
    permissions: [
      "app:@:staff",
      ...TABLE_REFS.flatMap((table) =>
        // The emails are the house's record of what was sent: nobody deletes from it.
        table === "messages" ? grant(table, "read", "create", "update") : grant(table, "read", "create", "update", "delete"),
      ),
      ...PAGE_REFS.flatMap((page) => [view(page), `page:@${page}:edit`]),
      ...["stays", "customers", "messages"].map(pii),
      // Gives back what guests paid online for the house's own stays (the install review shows it, and may untick it).
      "payments:@:refund",
      // The texts guests send back ("running late"), in Adminium's Texts page, and the answers: every read audited.
      "texts:@:read",
      "texts:@:reply",
      // The house's own legal texts and business in Adminium's Studio: this install's, never another's.
      "legal:@:edit",
    ],
    limits: {
      // A code's whole text is typed and never read back, by a manager either.
      stay_codes: { readable: STAY_CODE_READS },
      payments: { readable: PAYMENT_READS, writable: typed("payments"), creatable: typed("payments") },
      // Everything a person writes: never what Adminium works out, or what Offers & gift cards decides — which is
      // nobody's to type, with the add-on connected or away.
      // The review tick is said when the stay is made, never changed after.
      stays: { writable: typed("stays").filter((c) => !REVIEW_SAID_AT_BOOKING.includes(c)), creatable: typed("stays") },
      stay_extras: { writable: typed("stay_extras"), creatable: typed("stay_extras") },
      // How a charge's or a credit's price was typed is Adminium's, from its item or the house's way then.
      charges: { writable: typed("charges"), creatable: typed("charges") },
      stay_credits: { writable: typed("stay_credits"), creatable: typed("stay_credits") },
    },
    tables: [...LINEN, ...OFFERS_AT_THE_DESK, ...REVIEWS],
  },
];
