/**
 * The house's emails to its guests: the `messages` table is the outbox, and
 * every email is a row in it the dashboard lists. All of them wait while the
 * house's "Email guests" switch in Settings is off.
 *
 *   stay-made                  a reservation made online: the dates, the room
 *                              type, the nights and extras, what it costs (and
 *                              what was paid online), when it can be cancelled
 *                              at no charge, and the link that opens it. A
 *                              stay made waiting for its payment is confirmed
 *                              when the payment books it: its message on
 *                              making waits a few seconds and is dropped;
 *   stay-made-desk             a reservation the desk took, when the guest
 *                              gave an email: the same without the link (a
 *                              desk booking is nobody's signed-in reservation
 *                              until the guest signs in);
 *   stay-cancelled-self(-late) the guest cancelled online — on time, or after
 *                              the cancel-by moment (said, never charged);
 *   stay-cancelled-desk(-late) the desk cancelled it as the guest asked;
 *   stay-cancelled-house       the house had to cancel: never late, and said
 *                              in the house's voice;
 *   stay-no-show               "we missed you": the room was kept and the
 *                              nights are released, with the house's phone;
 *   stay-dates-changed         the dates moved, by the guest or the desk: the
 *                              dates before and now, and the new total beside
 *                              the old one — one email for each change;
 *   stay-new-link              a signed-in guest asked for a new link to a
 *                              reservation: the new one, the old one stopped;
 *   stay-made-pay              the same, while the house takes payments online:
 *                              its preheader says what it costs, never that
 *                              nothing is taken online;
 *   stay-folio-owing-pay       the folio so far while the house takes payments
 *                              online: what the guest owes, and a button to
 *                              pay it by the stay's own pay link;
 *   stay-folio(-owing)         the desk emails the folio, with Invoices &
 *                              Receipts' document attached: settled ("thank
 *                              you for staying") or so far, with what is still
 *                              to settle — the desk picks by Adminium's balance;
 *   stay-arriving              before the arrival: when the room is ready, how
 *                              to find the house, the reference — a day ahead
 *                              by default, at 10:00 (the house's
 *                              `arrival_hours`, or the room type's own);
 *   review-request             "How was your stay?", at 10:00 the
 *                              day after the check-out, about the stay's room
 *                              type, with its review link;
 *   review-reminder            four days later, only while the stay has no
 *                              review. Both go for the `surveys` purpose: each
 *                              carries Adminium's stop link, and a "no" (the
 *                              link) stops them. Only for a stay the house may
 *                              ask (`stays.review_ask`), while "Ask guests for
 *                              a review" is on and Forms & surveys keeps
 *                              reviews; that switch, not "Email guests", is
 *                              what pauses them.
 *
 * And two texts, each a kind of its own (one kind has one channel):
 *
 *   stay-arriving-text         the same moment, in a line: the date, when the
 *                              room is ready, the reference;
 *   stay-dates-changed-text    the dates moved: the new ones and the
 *                              reference.
 *
 * A text goes to the mobile typed on the stay it is about (`textPhone`), the
 * number its box was ticked for; and only while Adminium's text consent log holds that guest's yes
 * for that exact number, the number is not on the do-not-text list, and
 * Adminium is connected to a text service. With none of that, the row is
 * skipped and says why. A text carries no link, no code and no phone number
 * (a country where the opt-out goes through the house has none in the body);
 * Adminium adds the opt-out line. The house's "Text guests" switch pauses
 * them.
 *
 * Every kind is service mail: each is about the guest's own reservation, its
 * link or its folio. "We missed you" and "We hope to see you again" are said
 * about the stay that was; offers go out as Adminium's campaigns, which the
 * do-not-email list stops.
 *
 * The log is the dedupe: a kind already queued or sent for the same stay is
 * not queued again (a change of dates is told each time). A reservation linked
 * to a signed-in guest is addressed to them, any other to the address typed on
 * it; always in the language the reservation is kept in. A reply goes to the
 * house's own address.
 * A cancellation email is picked by who cancelled and whether it was late,
 * both written in the same write as the move to `cancelled`.
 */

/** The emails. */
export const KINDS = [
  "stay-made",
  "stay-made-desk",
  "stay-cancelled-self",
  "stay-cancelled-self-late",
  "stay-cancelled-desk",
  "stay-cancelled-desk-late",
  "stay-cancelled-house",
  "stay-no-show",
  "stay-dates-changed",
  "stay-new-link",
  "stay-folio",
  "stay-folio-owing",
  "stay-made-pay",
  "stay-folio-owing-pay",
  "stay-arriving",
  "review-request",
  "review-reminder",
] as const;
/** The texts, each sent as a text and nothing else. */
export const TEXT_KINDS = ["stay-arriving-text", "stay-dates-changed-text"] as const;
/** The kinds sent only while the house takes payments online, each the payments-on twin of another. */
export const PAY_KINDS = ["stay-made-pay", "stay-folio-owing-pay"] as const;
export type Kind = (typeof KINDS)[number];
export type TextKind = (typeof TEXT_KINDS)[number];

const GATE = { gate: { setting: { table: "settings", column: "guest_emails_on" } } };
const TEXT_GATE = { gate: { setting: { table: "settings", column: "guest_texts_on" } } };
const onStay = (column: string, to: unknown, where?: Record<string, unknown>) => ({
  onChange: { table: "stays", column, to, ...(where === undefined ? {} : { where }) },
});
/**
 * A cancellation, by who made it — heard on the move to `cancelled` (never on
 * the reason alone). The late flag is set in the same write: a late one is
 * heard on the flag, and the on-time words wait a few seconds and are dropped
 * when that write was late.
 */
const cancelled = (code: string) => onStay("status", "cancelled", { column: "cancel_code", eq: code });
const cancelledLate = (code: string) => onStay("late_cancel", true, { column: "cancel_code", eq: code });
const unlessLate = { holdSeconds: 30, dropWhen: [{ column: "late_cancel", eq: true, reason: "no-longer-needed" }] };

/**
 * A reservation made online, confirmed: on making it, and — for one made waiting for its payment — when the payment
 * books it (its message on making waits a few seconds and is dropped). `payments` picks the twin that goes.
 */
function madeProducers(kind: Kind, payments: "on" | "off") {
  const wait = { holdSeconds: 5, dropWhen: [{ column: "status", in: ["pending_payment", "cancelled"], reason: "no-longer-needed" }], payments };
  return [
    { kind, link: "stay_id", ...GATE, onCreate: { table: "stays", where: { column: "channel", eq: "online" } }, ...wait },
    // One booked from the start had its confirmation already, and is not told again.
    { kind, link: "stay_id", ...GATE, onChange: { table: "stays", column: "status", to: "booked", where: { column: "channel", eq: "online" } }, ...wait },
  ];
}

/**
 * Before the arrival: the room type's own lead, else the house's, in hours before the room is ready on the arrival day,
 * sent at 10:00 on the day it reaches. Only a stay still booked: a cancelled one, or one already in the house, hears nothing.
 */
const ARRIVING = {
  table: "stays",
  at: "arrive_at",
  lead: { via: "room_type_id", table: "room_types", column: "arrival_hours", fallback: { table: "settings", column: "arrival_hours" }, max: 72, at: "10:00" },
  where: { column: "status", eq: "booked" },
};
/** The review request's reminder: four days after the request, as Bookings. */
export const REVIEW_REMINDER_DAYS = 4;
/** The two review e-mails: a "no" to the `surveys` purpose stops them, and each prints its stay's review link. */
export const REVIEW_KINDS = ["review-request", "review-reminder"] as const satisfies readonly Kind[];

/**
 * Both review e-mails hear the check-out, only for a stay the house may ask (`review_ask`), and only while the switch
 * is on and Forms keeps reviews; dated from the check-out. The reminder overtakes a request still waiting; one due
 * after the stay was reviewed is skipped as reviewed.
 */
const reviewMail = (kind: (typeof REVIEW_KINDS)[number]) => ({
  kind,
  link: "stay_id",
  gate: { feature: "reviews", setting: { table: "settings", column: "reviews_on" } },
  ...onStay("status", "departed", { column: "review_ask", eq: 1 }),
  due: { date: "checked_out_at", days: kind === "review-request" ? 1 : 1 + REVIEW_REMINDER_DAYS, at: "10:00" },
  supersede: "review",
  dropWhen: [{ column: "review_ask", eq: 0, reason: "no-longer-needed" }],
});

/** The dates of a stay still to come moved: whatever they became. */
const DATES_MOVED = { table: "stays", columns: ["arrive", "depart"], changed: true, where: { column: "status", eq: "booked" } };

export const OUTBOX = {
  table: "messages",
  columns: {
    kind: "kind",
    status: "status",
    to: "to_address",
    language: "language",
    due: "due",
    sentAt: "sent_at",
    error: "error",
    skipReason: "skip_reason",
    was: "was",
    repeatKey: "repeat_key",
    textReason: "text_reason",
  },
  links: { stay: "stay_id", customer: "customer_id" },
  recipient: {
    via: "customer_id",
    table: "customers",
    email: "email",
    name: "first_name",
    // The reservation's own language, whatever the guest's account says.
    language: { column: "language" },
    // A text about a stay goes to the mobile typed on that stay, the number its box was ticked for; with none, the
    // guest's own number. Consent and the do-not-text list are judged for the number it goes to.
    textPhone: { via: "stay_id", column: "mobile" },
    phone: "mobile",
    // A reservation nobody signed in for — and every desk booking — carries its own details.
    fallback: { via: "stay_id", email: "email", name: "first_name", language: "language", phone: "mobile" },
  },
  settings: { table: "settings", name: "name", phone: "phone", replyTo: "email" },
  // A reservation's own link opens it on the guest site; its code rides the fragment.
  pages: { manage: "/r", booking: "/" },
  kinds: Object.fromEntries([...KINDS, ...TEXT_KINDS].map((kind) => [kind, `hotel-${kind}`])),
  // Every message is about a guest's own reservation: none is stopped by the do-not-email list, and a text needs the
  // guest's yes to texts about their stay.
  classes: Object.fromEntries([...KINDS, ...TEXT_KINDS].map((kind) => [kind, "service"])),
  // The review e-mails are the only ones a guest may refuse: Adminium's stop link writes the "no".
  purposes: Object.fromEntries(REVIEW_KINDS.map((kind) => [kind, "surveys"])),
  // Each prints `{{reviewLink}}`: a link that reviews its one stay and nothing else, opening the guest site's `/review`.
  reviewLinks: { kinds: [...REVIEW_KINDS], link: "stay", page: "/review" },
  channels: Object.fromEntries(TEXT_KINDS.map((kind) => [kind, "sms"])),
  producers: [
    // The confirmation: as ever while the house takes no payments online; its twin while it does.
    ...(["off", "on"] as const).flatMap((payments) => madeProducers(payments === "off" ? "stay-made" : "stay-made-pay", payments)),
    { kind: "stay-made-desk", link: "stay_id", ...GATE, onCreate: { table: "stays", where: { column: "channel", eq: "desk" } } },
    { kind: "stay-cancelled-self", link: "stay_id", ...GATE, ...cancelled("self"), ...unlessLate },
    { kind: "stay-cancelled-self-late", link: "stay_id", ...GATE, ...cancelledLate("self") },
    { kind: "stay-cancelled-desk", link: "stay_id", ...GATE, ...cancelled("guest_asked"), ...unlessLate },
    { kind: "stay-cancelled-desk-late", link: "stay_id", ...GATE, ...cancelledLate("guest_asked") },
    { kind: "stay-cancelled-house", link: "stay_id", ...GATE, ...cancelled("house") },
    { kind: "stay-no-show", link: "stay_id", ...GATE, ...onStay("status", "no_show") },
    // Dates moved on a stay still to come: the old ones and the old total kept on the message.
    { kind: "stay-dates-changed", link: "stay_id", ...GATE, onChange: DATES_MOVED, repeat: true, was: ["arrive", "depart", "total"] },
    // "stay-new-link" is sent by Adminium when a signed-in guest makes a new link (no producer).
    // The folio, each time the desk sends it.
    { kind: "stay-folio", link: "stay_id", ...GATE, onChange: { table: "stays", columns: ["folio_sent_at"], changed: true }, repeat: true },
    { kind: "stay-folio-owing", link: "stay_id", ...GATE, onChange: { table: "stays", columns: ["folio_so_far_at"], changed: true }, repeat: true, payments: "off" },
    { kind: "stay-folio-owing-pay", link: "stay_id", ...GATE, onChange: { table: "stays", columns: ["folio_so_far_at"], changed: true }, repeat: true, payments: "on" },
    // Before the arrival: an email, and a text.
    { kind: "stay-arriving", link: "stay_id", ...GATE, before: ARRIVING },
    { kind: "stay-arriving-text", link: "stay_id", ...TEXT_GATE, before: ARRIVING },
    // The dates moved, by text too.
    { kind: "stay-dates-changed-text", link: "stay_id", ...TEXT_GATE, onChange: DATES_MOVED, repeat: true },
    // "How was your stay?", the day after the check-out, and one reminder.
    ...REVIEW_KINDS.map(reviewMail),
  ],
};
