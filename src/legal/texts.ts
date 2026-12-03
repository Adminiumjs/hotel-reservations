/**
 * The law's own words for a stay booked online, from `@adminiumjs/legal-kit`
 * (V15): the house places them, never words or translates them, and no skin
 * reaches them. Product research, not legal advice: the wording waits for the
 * owner's legal review.
 *
 *   - `BOOK_AND_PAY`: the contract button's words (section 312j BGB), the kit's
 *     `book`. Every press that makes a reservation makes a duty to pay, paid
 *     now or at the desk, so the button always says so, and never carries the
 *     amount: the total stands in mono directly above it.
 *   - `NO_WITHDRAWAL`: lodging on set dates carries no right of withdrawal
 *     (section 312g(2) no. 9 BGB), the kit's `lodgingSetDates`. Said before the
 *     button and in the confirmation e-mail while the house's EU parts show. The
 *     house's own cancellation rules are a different thing and stay as they are.
 *   - `EU_COUNTRIES`, `euOnFormula`, `euOn`: whether the EU parts show, as the
 *     kit decides it: the owner's yes or no; unsaid, the house's country; no
 *     country yet, on.
 *
 * Hotel 0.3.5 kept its own copy of these lines; they were the kit's word for
 * word (`law.test.tsx` holds them still), so nothing a guest reads moved.
 */
import { BUTTON_WORDS, EU_COUNTRIES, euOn as kitEuOn, euOnFormula, NO_WITHDRAWAL as KIT_NO_WITHDRAWAL } from "@adminiumjs/legal-kit";

import { LOCALE_TAGS, type LocaleTag } from "../i18n/locales.ts";

type InEvery = Record<LocaleTag, string>;

const every = (pick: (tag: LocaleTag) => string): InEvery => Object.fromEntries(LOCALE_TAGS.map((tag) => [tag, pick(tag)])) as InEvery;

/** The contract button: "Book and pay" / "Zahlungspflichtig buchen" (legal-kit `BUTTON_WORDS.book`). */
export const BOOK_AND_PAY: InEvery = every((tag) => BUTTON_WORDS[tag].book);

/** No right of withdrawal: a stay on set dates (legal-kit `NO_WITHDRAWAL.lodgingSetDates`, section 312g(2) no. 9 BGB). */
export const NO_WITHDRAWAL: InEvery = every((tag) => KIT_NO_WITHDRAWAL[tag].lodgingSetDates);

export { EU_COUNTRIES, euOnFormula };

/**
 * The kit's rule for a browser or a test, with the country read as the settings keep it: trimmed, any case ("de" is
 * Germany, as 0.3.5 read it; the kit compares the code as given).
 */
export function euOn(sellsEu: boolean | null | undefined, country: string | null | undefined): boolean {
  const code = country === null || country === undefined ? null : country.trim().toUpperCase();
  return kitEuOn(sellsEu ?? null, code === "" ? null : code);
}
