/**
 * The law's own words for a stay booked online, kept in one file so the later
 * move to `@adminiumjs/legal-kit` is one import. Each is copied
 * from legal-kit's locked lines; none is the house's to change, and no skin
 * reaches them. Product research, not legal advice: the wording waits for the
 * owner's legal review.
 *
 *   - `BOOK_AND_PAY`: the contract button's words (section 312j BGB). Every press
 *     that makes a reservation makes a duty to pay, paid now or at the desk,
 *     so the button always says so, and never carries the amount: the total
 *     stands in mono directly above it.
 *   - `NO_WITHDRAWAL`: lodging on set dates carries no right of withdrawal
 *     (section 312g(2) no. 9 BGB). Said in the words before the button and in the
 *     confirmation e-mail while the house's EU parts show. The house's own
 *     cancellation rules are a different thing and stay as they are.
 *   - `EU_COUNTRIES` and `euOnFormula`: whether the EU parts show, as
 *     legal-kit decides it: the owner's yes or no; unsaid, the house's
 *     country; no country yet, on.
 */
import type { LocaleTag } from "../i18n/locales.ts";

type InEvery = Record<LocaleTag, string>;

/** The contract button: "Book and pay" / "Zahlungspflichtig buchen" (legal-kit `BUTTON_WORDS.book`). */
export const BOOK_AND_PAY: InEvery = {
  "en-US": "Book and pay",
  "de-DE": "Zahlungspflichtig buchen",
  "fr-FR": "Réservation avec obligation de paiement",
  "da-DK": "Booking med betalingsforpligtelse",
  "cs-CZ": "Rezervace zavazující k platbě",
  "ar-EG": "احجز مع الالتزام بالدفع",
  "zh-CN": "预订并付款",
  "zh-TW": "預訂並付款",
};

/** No right of withdrawal: a stay on set dates (legal-kit `NO_WITHDRAWAL.lodgingSetDates`, section 312g(2) no. 9 BGB). */
export const NO_WITHDRAWAL: InEvery = {
  "en-US": "No right of withdrawal: a stay on set dates",
  "de-DE": "Kein Widerrufsrecht: ein Aufenthalt zu festen Daten",
  "fr-FR": "Pas de droit de rétractation : un séjour à des dates fixées",
  "da-DK": "Ingen fortrydelsesret: et ophold på faste datoer",
  "cs-CZ": "Od smlouvy nelze odstoupit: pobyt v pevně daných termínech",
  "ar-EG": "لا يوجد حق في الانسحاب: إقامة في تواريخ محددة",
  "zh-CN": "不享有撤销权：指定日期的住宿",
  "zh-TW": "不享有撤銷權：指定日期的住宿",
};

/** The EU's member states (ISO 3166-1 alpha-2), as legal-kit lists them. */
export const EU_COUNTRIES = ["AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE"] as const;

/**
 * The `eu_on` formula (legal-kit `euOnFormula`): 1 while the EU parts show,
 * empty while they do not. On while the owner says yes, or said nothing and
 * the country is in the EU or not set.
 */
export function euOnFormula(): Record<string, unknown> {
  const chunks: string[][] = [];
  for (let i = 0; i < EU_COUNTRIES.length; i += 8) chunks.push(EU_COUNTRIES.slice(i, i + 8));
  const inTheEu = { or: chunks.map((chunk) => ({ or: chunk.map((code) => ({ eq: ["home_country", code] })) })) };
  const followsCountry = { and: [{ isNull: "sells_eu" }, { or: [{ isNull: "home_country" }, inTheEu] }] };
  return { if: [{ or: [{ eq: ["sells_eu", true] }, followsCountry] }, 1, { div: [0, 0] }] };
}

/** The same rule for a browser or a test. */
export function euOn(sellsEu: boolean | null | undefined, country: string | null | undefined): boolean {
  if (sellsEu === true) return true;
  if (sellsEu === false) return false;
  if (country === null || country === undefined || country.trim() === "") return true;
  return (EU_COUNTRIES as readonly string[]).includes(country.trim().toUpperCase());
}
