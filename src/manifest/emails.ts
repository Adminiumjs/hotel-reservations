/**
 * The house's emails, one template per outbox kind, in the languages the app
 * ships.
 *
 * Each email's words are a small record of sentences (`Words`), and the layout
 * that holds them is written once below, so a translation is only the words —
 * nobody re-builds a block list per language, and no language can lose a block
 * the others have.
 *
 * `{{…}}` are the outbox's variables, filled by Adminium when it sends:
 * `stay.*` and `room_type.*` through the message's link; `practice.*` the
 * house's settings row; `recipient.first_name` the guest; `appName` the
 * house's name; `manage_url` the guest site's reservation page. A time reads in
 * the guest's language and on the house's clock; money in the connection's
 * currency.
 *
 * Money paid online (`email-pay-words.ts`) is said only beside the value it
 * reads: a block tied to it (`showWhen`) is left out when the value is empty,
 * and a sentence with `otherwise` says today's words instead. So with payments
 * off — or nothing paid online — every email reads exactly as it did. The
 * folio so far carries a button to pay it online only while Adminium fills
 * `{{pay_url}}`, the stay's own live pay link.
 *
 * The message before the arrival says when the room is ready and until when
 * it is theirs, how to find the house (its own words, when it has them) and
 * who to tell when plans change.
 *
 * Only the online confirmation and a new link the signed-in guest asked for
 * carry the reservation's own link: a code is sent only to the person it
 * opens the stay for. A change of dates says the dates before (`was.*`, kept
 * on the message) and now.
 */
import { legalEmailIntro, legalEmailParts, versionSource, type IdentityVars } from "@adminiumjs/legal-kit/manifest";

import { NO_WITHDRAWAL } from "../legal/texts.ts";
import { PAY_WORDS, type PayWords } from "./email-pay-words.ts";
import { EMAIL_AR, EMAIL_CS, EMAIL_DA, EMAIL_DE, EMAIL_FR, EMAIL_ZH_CN, EMAIL_ZH_TW } from "./email-words.ts";
import type { Tag } from "./labels.ts";
import { REVIEW_MAIL_WORDS, type ReviewMailWords } from "./email-review-words.ts";
import type { Kind, PAY_KINDS, REVIEW_KINDS } from "./outbox.ts";

/** The kinds sent only while the house takes payments online: their words are their twins', with their own name and preheader. */
type PayKind = (typeof PAY_KINDS)[number];
/** The review e-mails: their words are their own (`email-review-words.ts`). */
type ReviewKind = (typeof REVIEW_KINDS)[number];
const isReview = (kind: Kind): kind is ReviewKind => kind === "review-request" || kind === "review-reminder";

/** One email's sentences. */
export interface Words {
  name: string;
  subject: string;
  preheader: string;
  heading?: string;
  paras: string[];
  button?: string;
}

export type EmailWords = Record<Exclude<Kind, PayKind | ReviewKind>, Words> & {
  reference: string;
  theRoom: string;
  total: string;
  /** "Nothing is taken online. You settle at the desk." */
  settle: string;
  cancelBy: string;
  lateOrEarly: string;
  /** "Total, was $791.34": a changed stay's total beside the one before. */
  totalWas: string;
  /** "Taxes and city levy (9%)": the stay's own tax name and rate. */
  taxLine: string;
  /** The folio's lines: what was paid, what is still to settle, and the sentence sent only with the document. */
  paid: string;
  balanceLine: string;
  attached: string;
  foot: string;
};

const NOTHING_CHARGED = "Nothing is charged.";
/** The room and its nights: also the preview line of a late cancellation and a no-show, which may keep money paid online. */
const THE_ROOM = "{{room_type.name}}, {{stay.arrive.day_month}} to {{stay.depart.day_month}}";
const STILL_OPEN = "If you did not mean to cancel, write to {{practice.email}} or ring us on {{practice.phone}} and we will see what is still open.";

export const EMAIL_EN: EmailWords = {
  reference: "Your reference",
  theRoom: THE_ROOM,
  total: "Total",
  settle: "Nothing is taken online. You settle at the desk.",
  cancelBy: "Cancelling costs nothing. After {{stay.cancel_by.time}} on {{stay.cancel_by.date}}, a cancellation is marked as late.",
  lateOrEarly: "Late or early? Write to {{practice.email}} or ring us on {{practice.phone}}.",
  totalWas: "Total, was {{was.total.money}}",
  taxLine: "{{stay.tax_label}} ({{stay.tax_rate.percent}})",
  paid: "Paid",
  balanceLine: "Still to settle",
  attached: "Your folio for the {{room_type.name}}, {{stay.arrive.day_month}} to {{stay.depart.day_month}}, is attached.",
  foot: "{{appName}} · {{legal.business.address|}} · {{legal.business.phone|}} · {{legal.business.email|}}. You are getting this because you reserved a room with us.",
  "stay-made": {
    name: "Reservation made",
    subject: "Your room at {{appName}}, {{stay.ref}}",
    preheader: "{{stay.arrive.day_month}} to {{stay.depart.day_month}} · {{stay.total.money}} · nothing is taken online",
    heading: "You have a room, {{recipient.first_name}}.",
    paras: ["Arriving {{stay.arrive.day_month}}, from {{practice.arrive_from.time}}. Leaving {{stay.depart.day_month}}, by {{practice.leave_by.time}}."],
    button: "See your reservation",
  },
  "stay-made-desk": {
    name: "Reservation made at the desk",
    subject: "Your room at {{appName}}, {{stay.ref}}",
    preheader: "{{stay.arrive.day_month}} to {{stay.depart.day_month}} · {{stay.total.money}}",
    heading: "You have a room, {{recipient.first_name}}.",
    paras: ["Arriving {{stay.arrive.day_month}}, from {{practice.arrive_from.time}}. Leaving {{stay.depart.day_month}}, by {{practice.leave_by.time}}."],
  },
  "stay-cancelled-self": {
    name: "Cancelled by the guest",
    subject: "Your reservation {{stay.ref}} is cancelled",
    preheader: "Nothing is charged",
    heading: "Your reservation is cancelled.",
    paras: [NOTHING_CHARGED, STILL_OPEN],
  },
  "stay-cancelled-self-late": {
    name: "Cancelled by the guest, late",
    subject: "Your reservation {{stay.ref}} is cancelled",
    preheader: THE_ROOM,
    heading: "Your reservation is cancelled.",
    paras: [
      "You cancelled after {{stay.cancel_by.time}} on {{stay.cancel_by.date}}, so it is marked as a late cancellation. Nothing is charged.",
      STILL_OPEN,
    ],
  },
  "stay-cancelled-desk": {
    name: "Cancelled at the guest's request",
    subject: "Your reservation {{stay.ref}} is cancelled",
    preheader: "Nothing is charged",
    heading: "Your reservation is cancelled.",
    paras: ["As you asked, we have cancelled it. Nothing is charged.", STILL_OPEN],
  },
  "stay-cancelled-desk-late": {
    name: "Cancelled at the guest's request, late",
    subject: "Your reservation {{stay.ref}} is cancelled",
    preheader: THE_ROOM,
    heading: "Your reservation is cancelled.",
    paras: [
      "As you asked, we have cancelled it. It was after {{stay.cancel_by.time}} on {{stay.cancel_by.date}}, so it is marked as a late cancellation. Nothing is charged.",
      STILL_OPEN,
    ],
  },
  "stay-cancelled-house": {
    name: "Cancelled by the house",
    subject: "We have had to cancel {{stay.ref}}",
    preheader: "We are very sorry · nothing is charged",
    heading: "We are very sorry, {{recipient.first_name}}.",
    paras: [
      "We have had to cancel your reservation {{stay.ref}} ({{room_type.name}}, {{stay.arrive.day_month}} to {{stay.depart.day_month}}). We are very sorry. Nothing is charged.",
      "Ring us on {{practice.phone}} and we will help you find another room.",
    ],
  },
  "stay-no-show": {
    name: "We missed you",
    subject: "We missed you — {{stay.ref}}",
    preheader: THE_ROOM,
    heading: "We missed you, {{recipient.first_name}}.",
    paras: [
      "We kept your room for {{stay.arrive.day_month}}, but you did not arrive, so reservation {{stay.ref}} is marked as a no-show. Nothing is charged.",
      "If you are still on your way, ring us on {{practice.phone}}.",
    ],
  },
  "stay-dates-changed": {
    name: "Dates changed",
    subject: "Your dates have changed — {{stay.ref}}",
    preheader: "{{stay.arrive.day_month}} to {{stay.depart.day_month}} · {{stay.total.money}}",
    heading: "Your dates have changed, {{recipient.first_name}}.",
    paras: [
      "Before: {{was.arrive.day_month}} to {{was.depart.day_month}}.",
      "Now: {{stay.arrive.day_month}} to {{stay.depart.day_month}}. Your extras follow the new dates.",
    ],
  },
  "stay-new-link": {
    name: "A new link",
    subject: "A new link to your reservation {{stay.ref}}",
    preheader: "The old link no longer opens it",
    heading: "Here is your new link, {{recipient.first_name}}.",
    paras: [
      "You asked for a new link to your reservation. The link we sent before no longer opens it.",
      "If you did not ask for it, ring us on {{practice.phone}}.",
    ],
    button: "See your reservation",
  },
  "stay-folio": {
    name: "The folio",
    subject: "Your folio from {{appName}} — {{stay.ref}}",
    preheader: "{{stay.arrive.day_month}} to {{stay.depart.day_month}} · {{stay.total.money}}",
    heading: "Thank you for staying with us, {{recipient.first_name}}.",
    paras: ["We hope to see you again."],
  },
  "stay-arriving": {
    name: "Before the arrival",
    subject: "See you on {{stay.arrive.day_month}} — {{stay.ref}}",
    preheader: "Your room is ready from {{practice.arrive_from.time}}",
    heading: "We look forward to seeing you, {{recipient.first_name}}.",
    paras: ["Your room is ready from {{practice.arrive_from.time}} on {{stay.arrive.day_month}}, and yours until {{practice.leave_by.time}} on {{stay.depart.day_month}}."],
  },
  "stay-folio-owing": {
    name: "The folio so far",
    subject: "Your folio so far — {{stay.ref}}",
    preheader: "{{stay.balance.money}} still to settle",
    heading: "Your folio so far, {{recipient.first_name}}.",
    paras: ["There is {{stay.balance.money}} still to settle at the desk."],
  },
};

/**
 * The law's lines in a confirmation (product research, not legal advice): a stay on set dates carries no
 * right of withdrawal (legal-kit's `lodgingSetDates` line, sent while the house's EU parts show, `practice.eu_on`), and
 * a stay whose prices include VAT says the VAT inside its total under it ("incl. Taxes (7%)"), where one with tax on
 * top adds it. The version of the house's legal texts the stay was made under, and when the guest accepted them, are
 * the house's own lines (each sent only while the stay holds it).
 */
export interface LegalWords {
  noWithdrawal: string;
  taxIncluded: string;
  versionLine: string;
  acceptedLine: string;
}
const VERSION = "{{stay.legal.version}}";
const ACCEPTED = "{{stay.legal.accepted_at}}";
export const LEGAL_WORDS: Record<Tag, LegalWords> = {
  "en-US": { noWithdrawal: NO_WITHDRAWAL["en-US"], taxIncluded: "incl. {{stay.tax_label}} ({{stay.tax_rate.percent}})", versionLine: `The legal texts that apply are version ${VERSION}.`, acceptedLine: `You accepted them on ${ACCEPTED}.` },
  "de-DE": { noWithdrawal: NO_WITHDRAWAL["de-DE"], taxIncluded: "inkl. {{stay.tax_label}} ({{stay.tax_rate.percent}})", versionLine: `Es gilt Version ${VERSION} unserer Rechtstexte.`, acceptedLine: `Sie haben sie am ${ACCEPTED} angenommen.` },
  "fr-FR": { noWithdrawal: NO_WITHDRAWAL["fr-FR"], taxIncluded: "dont {{stay.tax_label}} ({{stay.tax_rate.percent}})", versionLine: `La version ${VERSION} de nos textes juridiques s'applique.`, acceptedLine: `Vous les avez acceptés le ${ACCEPTED}.` },
  "da-DK": { noWithdrawal: NO_WITHDRAWAL["da-DK"], taxIncluded: "heraf {{stay.tax_label}} ({{stay.tax_rate.percent}})", versionLine: `Version ${VERSION} af vores juridiske tekster gælder.`, acceptedLine: `Du accepterede dem den ${ACCEPTED}.` },
  "cs-CZ": { noWithdrawal: NO_WITHDRAWAL["cs-CZ"], taxIncluded: "včetně {{stay.tax_label}} ({{stay.tax_rate.percent}})", versionLine: `Platí verze ${VERSION} našich právních textů.`, acceptedLine: `Přijali jste je dne ${ACCEPTED}.` },
  "ar-EG": { noWithdrawal: NO_WITHDRAWAL["ar-EG"], taxIncluded: "شاملًا {{stay.tax_label}} ({{stay.tax_rate.percent}})", versionLine: `يسري الإصدار ${VERSION} من نصوصنا القانونية.`, acceptedLine: `قبلتها في ${ACCEPTED}.` },
  "zh-CN": { noWithdrawal: NO_WITHDRAWAL["zh-CN"], taxIncluded: "含{{stay.tax_label}}（{{stay.tax_rate.percent}}）", versionLine: `适用我们法律文本的第 ${VERSION} 版。`, acceptedLine: `您于 ${ACCEPTED} 接受了这些文本。` },
  "zh-TW": { noWithdrawal: NO_WITHDRAWAL["zh-TW"], taxIncluded: "含{{stay.tax_label}}（{{stay.tax_rate.percent}}）", versionLine: `適用我們法律文本的第 ${VERSION} 版。`, acceptedLine: `您於 ${ACCEPTED} 接受了這些文本。` },
};

/**
 * The house behind every e-mail, as Adminium keeps it for this install (Studio's business, else the house's own
 * settings, never another install's): its name is `appName`; an empty address, phone or e-mail leaves its part empty.
 */
export const BUSINESS: IdentityVars & { phone: string } = { name: "{{appName}}", address: "{{legal.business.address|}}", email: "{{legal.business.email|}}", phone: "{{legal.business.phone|}}" };

/** Where a confirmation reads the texts its stay was made under: that version's, never one published since. */
const STAY_TEXTS = versionSource("stay.legal");

/**
 * The legal blocks every edited copy of a confirmation must keep (`mustCarry`): Adminium adds the app's own back to a
 * copy that dropped one. The house's terms, the no-withdrawal line, the version and its acceptance.
 */
export const MUST_CARRY = ["keep-it", "terms-title", "terms", "no-withdrawal", "legal-version", "legal-accepted"] as const;

/** A block of an email; `showWhen` sends it only while that value is there, and `otherwise` says other words in its place. */
type Block = { block: string; id: string; data: Record<string, unknown>; showWhen?: { var: string }; otherwise?: string };
const para = (id: string, ...paras: string[]): Block => ({ block: "email.text", id, data: { paras } });
/** A sentence sent only while the stay's value is there. */
const when = (id: string, value: string, text: string): Block => ({ ...para(id, text), showWhen: { var: `stay.${value}` } });

/**
 * The cancellations and the no-show: the sentence that ends "Nothing is
 * charged." says, while the stay still holds money paid online, what becomes
 * of it instead — the hotel gives it back (in time), or keeps it (late, or a
 * no-show) unless it gives it back. Money already on its way back is said
 * first, on the kinds that give it back by themselves.
 */
const KEPT: Partial<Record<Kind, { say: (p: PayWords) => string; back: boolean }>> = {
  "stay-cancelled-self": { say: (p) => p.willRefund, back: true },
  "stay-cancelled-desk": { say: (p) => p.willRefund, back: true },
  "stay-cancelled-house": { say: (p) => p.houseWillRefund, back: true },
  "stay-cancelled-self-late": { say: (p) => p.keeps, back: false },
  "stay-cancelled-desk-late": { say: (p) => p.keeps, back: false },
  "stay-no-show": { say: (p) => p.keeps, back: false },
};

/** What the reservation says it costs the guest now: paid online (part or all), being paid, or settled at the desk as ever. */
function settleBlocks(all: EmailWords, pay: PayWords): Block[] {
  return [
    when("paid-part", "online_part", pay.paidPart),
    when("paid-full", "online_full", pay.paidFull),
    when("paying", "pay_pending", pay.payPending),
    when("settle", "settle_desk", all.settle),
  ];
}
/**
 * What a cancellation costs: nothing, while nothing was paid online; free until a time, and what the house keeps of a
 * payment made online (or being made) after it; or that the time was over already when the dates were set.
 */
const cancelBlocks = (all: EmailWords, pay: PayWords): Block[] => [
  when("cancel", "cancel_plain", all.cancelBy),
  when("cancel-open", "cancel_open", pay.openUntil),
  when("cancel-over", "cancel_over", pay.openOver),
];
/** The folio's documents: an email that carries one, if Invoices & Receipts draws it. */
const FOLIO: ReadonlySet<Kind> = new Set(["stay-folio", "stay-folio-owing", "stay-folio-owing-pay"]);

/** A stay's extras, each its own line with what it costs. */
const EXTRAS: Block = {
  block: "email.rows",
  id: "extras",
  data: {
    from: { link: "stay", table: "stay_extras", via: "stay_id", orderBy: "id", where: { column: "state", in: ["on"] }, limit: 20 },
    row: { title: "{{row.label}}", amount: "{{row.amount.money}}" },
  },
};

/**
 * What codes and vouchers took off, one line each, as Offers & gift cards
 * recorded them for this stay. With the add-on away, or nothing taken off,
 * the list is empty and the block is left out.
 */
const REDUCTIONS: Block = {
  block: "email.rows",
  id: "reductions",
  data: {
    from: { link: "stay", addOn: "offers", table: "applied", match: { table: "source_table", row: "source_row" }, orderBy: "id", limit: 20 },
    row: { title: "{{row.name}}", amount: "−{{row.amount}}" },
  },
};

/** The emails that set out the stay and what it costs. */
const WITH_STAY: ReadonlySet<Kind> = new Set(["stay-made", "stay-made-desk", "stay-made-pay"]);

/**
 * A review e-mail: the question, five star links (a star opens the page with it chosen and saves nothing:
 * mail scanners follow links), the button, and the way to say no — Adminium's stop link where it could make one, else
 * the house's address (LEG-4). "We publish good and bad alike" only while the guest site shows reviews.
 */
function reviewLayout(kind: ReviewKind, r: ReviewMailWords) {
  const request = kind === "review-request";
  const blocks: Block[] = [
    { block: "email.heading", id: "heading", data: { text: r.heading } },
    para("body", request ? r.requestPara : r.reminderPara),
    { block: "email.social", id: "stars", data: { links: r.stars.map((label, i) => ({ label: `${"★".repeat(i + 1)} ${label}`, url: `{{reviewLink}}&star=${String(i + 1)}` })) } },
    para("hint", r.starsHint),
    { block: "email.button", id: "write", data: { label: r.button, url: "{{reviewLink}}" } },
    { block: "email.text", id: "alike", data: { paras: [r.alike], onlyWith: "practice.reviews_shown" } },
    { block: "email.social", id: "stop", data: { links: [{ label: r.stop, url: "{{stopLink}}" }], onlyWith: "stopLink" } },
    { block: "email.text", id: "stop-note", data: { paras: [r.stopNote], onlyWith: "stopLink" } },
    { block: "email.text", id: "no-stop", data: { paras: [r.noStop], onlyWithout: "stopLink" } },
  ];
  return { subject: request ? r.requestSubject : r.reminderSubject, preheader: request ? r.requestPre : r.reminderPara, blocks, footer: r.foot };
}

function layout(kind: Kind, all: AllWords, pay: PayWords, legal: LegalWords, tag: Tag) {
  if (isReview(kind)) return reviewLayout(kind, REVIEW_MAIL_WORDS[tag]);
  const w = all[kind];
  const blocks: Block[] = [];
  if (w.heading !== undefined) blocks.push({ block: "email.heading", id: "heading", data: { text: w.heading } });
  // Under a confirmation's heading, while the EU parts show: keep this e-mail, it holds what was agreed and the terms.
  if (WITH_STAY.has(kind)) blocks.push(legalEmailIntro(STAY_TEXTS, tag, { noWithdrawal: "lodgingSetDates" }));
  blocks.push({ block: "email.stats", id: "reference", data: { items: [{ label: all.reference, value: "{{stay.ref}}" }] } });
  // Sent only with the document: an email that went without it says nothing of it.
  if (FOLIO.has(kind)) blocks.push({ block: "email.text", id: "attached", data: { paras: [all.attached], withAttachment: true } });
  const kept = KEPT[kind];
  if (kept !== undefined) {
    const [first, ...rest] = w.paras;
    if (first === undefined || !first.includes(pay.nothing)) throw new Error(`${kind}: its first sentence does not end "${pay.nothing}"`);
    if (kept.back) blocks.push(when("back", "online_back", pay.back));
    blocks.push({ ...para("body", first.replace(pay.nothing, kept.say(pay))), showWhen: { var: "stay.online_kept" }, otherwise: first });
    if (rest.length > 0) blocks.push(para("more", ...rest));
  } else if (kind === "stay-folio-owing-pay") {
    // While the stay can be paid online: what they owe, a button to pay it, and that the desk still takes it.
    blocks.push({ ...para("body", pay.owe), showWhen: { var: "pay_url" }, otherwise: w.paras.join(" ") });
    // A late cancellation or a no-show keeps what is paid online: said before the button, while the stay is still to come.
    blocks.push(when("pay-rule", "to_come", pay.payRule));
    blocks.push({ block: "email.button", id: "pay", data: { label: pay.payButton, url: "{{pay_url}}" }, showWhen: { var: "pay_url" } });
    blocks.push({ ...para("pay-note", pay.payNote), showWhen: { var: "pay_url" } });
  } else blocks.push(para("body", ...w.paras));
  if (FOLIO.has(kind)) {
    blocks.push(REDUCTIONS);
    blocks.push({
      block: "email.tax-breakdown",
      id: "folio",
      data: {
        lines: [
          { label: all.total, amount: "{{stay.total.money}}" },
          { label: all.paid, amount: "{{stay.paid.money}}" },
          { label: all.balanceLine, amount: "{{stay.balance.money}}" },
        ],
      },
    });
  }
  if (WITH_STAY.has(kind)) {
    blocks.push({
      block: "email.tax-breakdown",
      id: "room",
      data: { lines: [{ label: all.theRoom, amount: "{{stay.room_total.money}}" }] },
    });
    blocks.push(EXTRAS);
    blocks.push(REDUCTIONS);
    // Tax added on top: the tax, then the total. VAT inside the prices: the total, then the VAT it holds.
    blocks.push({
      block: "email.tax-breakdown",
      id: "totals",
      data: {
        lines: [
          { label: all.taxLine, amount: "{{stay.tax.money}}" },
          { label: all.total, amount: "{{stay.total.money}}" },
        ],
      },
      showWhen: { var: "stay.money_net" },
    });
    blocks.push({
      block: "email.tax-breakdown",
      id: "totals-vat",
      data: {
        lines: [
          { label: all.total, amount: "{{stay.total.money}}" },
          { label: legal.taxIncluded, amount: "{{stay.tax.money}}" },
        ],
      },
      showWhen: { var: "stay.money_vat" },
    });
    blocks.push(...settleBlocks(all, pay));
    blocks.push(...cancelBlocks(all, pay), para("late", all.lateOrEarly));
    // The house's own cancellation rules above stay as they are; the law's parts are a different thing: the terms the
    // stay was made under (left out while there are none), and while the EU parts show, that a stay on set dates
    // carries no right of withdrawal (legal-kit's words); then the version and when the guest accepted it.
    blocks.push(...legalEmailParts(STAY_TEXTS, tag, { noWithdrawal: "lodgingSetDates", identity: BUSINESS }));
    blocks.push(when("legal-version", "legal.version", legal.versionLine));
    blocks.push(when("legal-accepted", "legal.accepted_at", legal.acceptedLine));
  }
  if (kind === "stay-arriving") {
    // How to find the house, in its own words, when it has written them; then who to tell when plans change.
    blocks.push({ ...para("finding", "{{practice.finding}}"), showWhen: { var: "practice.finding" } });
    blocks.push(para("late", all.lateOrEarly));
  }
  if (kind === "stay-dates-changed") {
    blocks.push({ block: "email.tax-breakdown", id: "totals", data: { lines: [{ label: all.totalWas, amount: "{{stay.total.money}}" }] } });
    blocks.push(...settleBlocks(all, pay));
    blocks.push(...cancelBlocks(all, pay), para("late", all.lateOrEarly));
  }
  // The reservation's own link goes only to the person it was made for, and
  // only in the confirmation and a new link they asked for.
  if ((kind === "stay-made" || kind === "stay-made-pay" || kind === "stay-new-link") && w.button !== undefined) {
    blocks.push({ block: "email.button", id: "see", data: { label: w.button, url: "{{manage_url}}#{{stay.link_token}}" } });
  }
  return { subject: w.subject, preheader: w.preheader, blocks, footer: all.foot };
}

/** Every language's words: English here, the other seven (drafts until reviewed) in `email-words.ts`. */
export function emailWords(): Record<Tag, EmailWords> {
  return {
    "en-US": EMAIL_EN,
    "de-DE": EMAIL_DE,
    "fr-FR": EMAIL_FR,
    "da-DK": EMAIL_DA,
    "cs-CZ": EMAIL_CS,
    "ar-EG": EMAIL_AR,
    "zh-CN": EMAIL_ZH_CN,
    "zh-TW": EMAIL_ZH_TW,
  };
}

/** Every kind's words in one language: its own, and the payments-on twins made from them. */
type AllWords = EmailWords & Record<PayKind, Words>;
function withPayKinds(w: EmailWords, pay: PayWords): AllWords {
  return {
    ...w,
    // What it costs, never that nothing is taken online: the desk's confirmation already says it so.
    "stay-made-pay": { ...w["stay-made"], name: pay.madeName, preheader: w["stay-made-desk"].preheader },
    "stay-folio-owing-pay": { ...w["stay-folio-owing"], name: pay.owingName, preheader: pay.owe.replace(/[.。]$/, "") },
  };
}

/** A review e-mail's name in one language. */
const nameOfReview = (kind: ReviewKind, tag: Tag): string => (kind === "review-request" ? REVIEW_MAIL_WORDS[tag].requestName : REVIEW_MAIL_WORDS[tag].reminderName);

/** The variables each template reads, for the template editor's list. */
function varsOf(kind: Kind): string[] {
  const text = JSON.stringify(layout(kind, withPayKinds(EMAIL_EN, PAY_WORDS["en-US"]), PAY_WORDS["en-US"], LEGAL_WORDS["en-US"], "en-US"));
  const found = new Set<string>();
  for (const [, name] of text.matchAll(/\{\{([A-Za-z_.]+)\}\}/g)) found.add(name!);
  return [...found].filter((name) => /^[a-z_]+(\.[a-z_]+)*$/.test(name) && !name.startsWith("row.")).sort();
}

/** The manifest's `emailTemplates`: one per kind, in every language the words are in. */
export function emailTemplates(kinds: readonly Kind[]): unknown[] {
  const words = Object.fromEntries(Object.entries(emailWords()).map(([tag, w]) => [tag, withPayKinds(w, PAY_WORDS[tag as Tag])])) as Record<Tag, AllWords>;
  return kinds.map((kind) => ({
    key: `hotel-${kind}`,
    ...(FOLIO.has(kind) ? { attach: { kind: "invoice", link: "stay", optional: true } } : {}),
    name: Object.fromEntries(Object.entries(words).map(([tag, w]) => [tag, isReview(kind) ? nameOfReview(kind, tag as Tag) : w[kind].name])),
    vars: varsOf(kind),
    ...(WITH_STAY.has(kind) ? { mustCarry: [...MUST_CARRY] } : {}),
    locales: Object.fromEntries(Object.entries(words).map(([tag, w]) => [tag, layout(kind, w, PAY_WORDS[tag as Tag], LEGAL_WORDS[tag as Tag], tag as Tag)])),
  }));
}
