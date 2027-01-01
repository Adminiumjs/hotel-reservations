/**
 * The house's guests, as Adminium is told of them (`people`), and the tick a
 * guest gives on their reservation ("Email me news and offers").
 *
 * A guest account (`customers`) is a person: made by the reservation from the
 * address the guest types, and signed in to by a link emailed to it. Their
 * address is the one the outbox writes to and the one they sign in with;
 * their name is their first name and surname joined (`full_name`); their
 * language is the one their first reservation was made in. `opt_in` ("News
 * from us") is the newsletter's consent, kept in step with Adminium's consent
 * log: the tick on a reservation writes a row in the log and sets it, an
 * unsubscribe clears it, and "Delete my details" records the withdrawal
 * before it empties it.
 *
 * The box "Text me about my stay" is the texts' own (`TEXT_BOX`): a yes to
 * texts about the guest's stays, for the mobile typed beside it, kept in
 * Adminium's text consent log. `customers.mobile` is the number they last
 * ticked it for. A second box, "Text me offers from …" (`OFFERS_BOX`), is a
 * yes to offers by text; `customers.mobile` is the mobile their first
 * reservation gave, which a run of offers reads.
 *
 * A guest is also copied onto every reservation of theirs: its first name,
 * surname, the two joined, the address and the mobile. Each copy is declared,
 * so that finding, exporting and erasing a person reaches it; a reservation
 * and its money are the house's register and its bills, which the law keeps
 * (`keep` on their tables), so an erasure leaves those as they are.
 */
import { CUSTOMER, keysBySentence, SHARED, STAFF, together } from "../i18n/shipped.ts";
import { LOCALES, type Tag } from "./labels.ts";

/** The tick, and the line under it: what a guest is shown on the reservation, as the screens say it. */
export const TICK_SENTENCES = ["Email me news and offers from {hotel}", "Every email has a link to stop them."] as const;
/** The box for texts, and the two lines under it, as the screens say them (`app/textBox.ts`). */
export const TEXT_SENTENCES = [
  "Text me about my stay",
  "Your arrival details, and if your dates change.",
  "Optional. You can stop at any time; each text tells you how.",
] as const;
/** The second box, for offers by text, and the line under it. `{hotel}` is the house's name, as the box shows it. */
export const OFFERS_SENTENCES = ["Text me offers from {hotel}", "Optional. You can stop at any time; each text tells you how."] as const;

/** The screens' own words, every part (`translations/`), and each English sentence's key in them. */
const SCREENS = together(SHARED, CUSTOMER, STAFF);
const KEYS = keysBySentence(SCREENS["en-US"]);

/** The key of a sentence beside a box: the folder locks it (`index.json`), so what the log keeps is what was shown. */
export function boxKey(sentence: string): string {
  const key = KEYS.get(sentence);
  if (key === undefined) throw new Error(`the reservation's box says "${sentence}", which translations/ does not have`);
  return key;
}

/** The sentences in one language, one a line, from the screens' own words. */
function shown(tag: Tag, sentences: readonly string[] = TICK_SENTENCES): string {
  return sentences.map((sentence) => {
    if (tag === "en-US") return sentence;
    const said = SCREENS[tag][boxKey(sentence)];
    if (said === undefined) throw new Error(`the reservation's box has no ${tag} words for "${sentence}"`);
    return said;
  }).join("\n");
}

/**
 * The reservation's tick, as the consent log keeps it: the stay's `opt_in`,
 * for the newsletter, with the sentences shown beside the box. `{hotel}`
 * stands for the house's name, which the box shows in its place. A new
 * wording is a new version.
 */
export const NEWS_TICK = {
  column: "opt_in",
  purpose: "newsletter",
  wording: { version: 1, text: Object.fromEntries(LOCALES.map((tag) => [tag, shown(tag)])) },
};

/**
 * The reservation's box for texts, as the text consent log keeps it: the stay's `texts_ok`, a yes to texts about
 * what was booked (`service`), for the mobile typed on it, with the sentences shown beside the box. It is never
 * the email tick and never needed to book. A new wording is a new version.
 */
export const TEXT_BOX = {
  column: "texts_ok",
  phone: "mobile",
  class: "service",
  wording: { version: 1, text: Object.fromEntries(LOCALES.map((tag) => [tag, shown(tag, TEXT_SENTENCES)])) },
};

/**
 * The second box, a yes to offers by text (`marketing`), for the same mobile: its own column, its own words. Adminium
 * keeps the yes; offers go only from its Texts, once its marketing texts are open, and never to a country they cannot.
 */
export const OFFERS_BOX = {
  column: "offers_ok",
  phone: "mobile",
  class: "marketing",
  wording: { version: 1, text: Object.fromEntries(LOCALES.map((tag) => [tag, shown(tag, OFFERS_SENTENCES)])) },
};

export const PEOPLE = [
  {
    table: "customers",
    kind: "people",
    email: "email",
    name: "full_name",
    firstName: { column: "first_name" },
    language: "language",
    // The number a text goes to, and the do-not-text list and an erasure by phone find them by.
    phone: "mobile",
    consent: { column: "opt_in", purpose: "newsletter" },
    // Every reservation keeps its guest's own details: the account's, or the ones typed at the desk for a guest with none.
    copies: [
      { table: "stays", column: "first_name", holds: "name", via: "customer_id" },
      { table: "stays", column: "last_name", holds: "name", via: "customer_id" },
      { table: "stays", column: "guest_name", holds: "name", via: "customer_id" },
      { table: "stays", column: "email", holds: "email", via: "customer_id" },
      { table: "stays", column: "mobile", holds: "phone", via: "customer_id" },
      { table: "stays", column: "bill_to", holds: "details", via: "customer_id" },
    ],
  },
];
