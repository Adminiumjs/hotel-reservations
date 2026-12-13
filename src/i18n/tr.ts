/**
 * The screens' words, in the reader's language.
 *
 * A screen writes its sentence in English — the English names the word, so the
 * source reads as the page does — and `tr()` hands back the reader's words for
 * it. Each sentence is a key in the folder Adminium reads (`translations/`,
 * through `shipped.ts`), and the English file of its part says which. Where a
 * word comes from, first to last:
 *
 *   1. the words people changed in Adminium for this language (`served.ts`,
 *      from Adminium 0.3.99), this side's parts only. A locked sentence (the
 *      words beside a box a guest ticks) takes no change in a language the app
 *      ships;
 *   2. the words this app ships in that language;
 *   3. the English. A language the server added and nobody wrote a word of
 *      reads English throughout, and a sentence the folder does not have yet
 *      reads as the screen wrote it.
 *
 * `{name}` placeholders are filled from `params`. A message with `|` forms is a
 * plural, its form picked by `Intl.PluralRules` for `params.n`: one form per
 * plural category of the word's language, in CLDR's order (zero, one, two, few,
 * many, other), so any language the server offers writes its own forms. Whole
 * sentences only: a sentence is never built from translated pieces.
 */
import { DESK, GUEST } from "../app/sides.ts";
import { asTag, DEFAULT_LOCALE, isLocaleTag, isShippedTag, type LocaleTag } from "./locales.ts";
import { changedNow, changedWords, NO_CHANGES, type ChangedWords } from "./served.ts";
import { CUSTOMER, keysBySentence, LOCKED, SHARED, STAFF, together } from "./shipped.ts";

/** The words this build ships: both sides' and its own side's (each flag a literal once Vite has replaced it). */
const SHIPPED = together(SHARED, GUEST ? CUSTOMER : null, DESK ? STAFF : null);
/** English sentence → key, for the sentences this build draws. */
const KEYS = keysBySentence(SHIPPED[DEFAULT_LOCALE]);

/** CLDR's plural categories, in the order translators write `|` forms. */
const CLDR_ORDER: readonly Intl.LDMLPluralRule[] = ["zero", "one", "two", "few", "many", "other"];

/** A language's plural categories in CLDR's order, as `Intl` names them; `other` alone for a tag it cannot read. */
export function pluralOrder(tag: string): Intl.LDMLPluralRule[] {
  try {
    const categories = new Intl.PluralRules(tag).resolvedOptions().pluralCategories;
    return CLDR_ORDER.filter((category) => categories.includes(category));
  } catch {
    return ["other"];
  }
}

/** The form of a `|` word for `n`, in the language the word is written in. */
export function pluralForm(raw: string, n: number, tag: string): string {
  const forms = raw.split("|");
  let category: Intl.LDMLPluralRule = "other";
  try {
    category = new Intl.PluralRules(tag).select(n);
  } catch {
    // A tag Intl cannot read has one form.
  }
  const at = pluralOrder(tag).indexOf(category);
  return forms[at === -1 ? forms.length - 1 : Math.min(at, forms.length - 1)]!;
}

/**
 * A word in one language: the changed word, the shipped one, else the English, and the language it is written in
 * (its plural forms are that language's). Null for a key no file has.
 */
export function lookUp(
  key: string,
  tag: LocaleTag,
  changed: Readonly<Record<string, string>>,
  shipped: Readonly<Record<string, Readonly<Record<string, string>>>> = SHIPPED,
): { raw: string; tag: LocaleTag } | null {
  const edited = isShippedTag(tag) && LOCKED.has(key) ? undefined : changed[key];
  if (edited !== undefined && edited !== "") return { raw: edited, tag };
  const own = isShippedTag(tag) ? shipped[tag]?.[key] : undefined;
  if (own !== undefined && own !== "") return { raw: own, tag };
  const english = shipped[DEFAULT_LOCALE]?.[key];
  return english === undefined ? null : { raw: english, tag: DEFAULT_LOCALE };
}

let current: LocaleTag = DEFAULT_LOCALE;
let changed: ChangedWords = NO_CHANGES;

/**
 * The reader's language. One the page offers is taken — the eight the app ships, or one the server added and names
 * in its config — written as `de-DE` whatever spelling it came in; any other is English. The words changed for it
 * show at once when they were read already, else once `loadChanged` has them.
 */
export function setLocale(tag: string): void {
  const offered = asTag(tag);
  current = offered !== null && isLocaleTag(offered) ? offered : DEFAULT_LOCALE;
  changed = changedNow(current) ?? NO_CHANGES;
}

export function locale(): LocaleTag {
  return current;
}

/**
 * Reads the words people changed for a language (once a page) and, when it is still the reader's, takes them. True
 * when the screens should be drawn again. Never throws.
 */
export async function loadChanged(tag: LocaleTag = current): Promise<boolean> {
  const words = await changedWords(tag);
  if (tag !== current || words === changed) return false;
  changed = words;
  return true;
}

/** The legal kit's words written in Adminium for the reader's language (by the kit's ids): for `kitSetIn`. */
export const legalWords = (): Readonly<Record<string, string>> => changed.legal;

/** The reader's words for an English sentence, its `{placeholders}` filled. */
export function tr(en: string, params?: Record<string, string | number>): string {
  const key = KEYS.get(en);
  const found = key === undefined ? null : lookUp(key, current, changed.screens);
  let raw = found?.raw ?? en;
  if (raw.includes("|") && params !== undefined && typeof params["n"] === "number") raw = pluralForm(raw, params["n"], found?.tag ?? DEFAULT_LOCALE);
  if (params === undefined) return raw;
  return raw.replace(/\{(\w+)\}/g, (m, name: string) => (name in params ? String(params[name]) : m));
}

/**
 * The reader's words for an English sentence whose plural form is picked by `count`, whatever `params` fills in
 * (`{n}` may be a number already written in the reader's digits). For a module that says the count apart from its
 * words (the reviews module's `RvWords`).
 */
export function trCount(en: string, count: number, params?: Readonly<Record<string, string | number>>): string {
  const key = KEYS.get(en);
  const found = key === undefined ? null : lookUp(key, current, changed.screens);
  let raw = found?.raw ?? en;
  if (raw.includes("|")) raw = pluralForm(raw, count, found?.tag ?? DEFAULT_LOCALE);
  if (params === undefined) return raw;
  return raw.replace(/\{(\w+)\}/g, (m, name: string) => (name in params ? String(params[name]) : m));
}

/** A sentence translated where it is drawn (a view's `trx`), marked so the catalog finds it. */
export const key = (en: string): string => en;
