/**
 * The message registry: the keyed words a build hands on, read from the
 * folder's `shared` part (`../shipped.ts`).
 *
 *   - `MESSAGES`: the words Adminium's sidebar shows for this app
 *     (`surface.json`): the section heading, the guest site's front page, and
 *     each screen a path leads to (`chrome.*`). The heading is the kind of app,
 *     never a house's name: every hotel that installs it gets the same sidebar.
 *   - `DEMO_CARD_MESSAGES`: the website demo card's labels (`demo.json`): its
 *     sides, screens, shortcuts and clock row (`demo.*`). The app never draws
 *     them.
 *
 * The screens' own sentences are looked up by their English (`../tr.ts`).
 */
import type sharedEnglish from "../../../translations/shared/en-US.json";
import { LOCALE_TAGS, type ShippedTag } from "../locales.ts";
import { SHARED } from "../shipped.ts";

/** The words under one start of key, in all eight languages. */
function under(start: string): Record<ShippedTag, Record<string, string>> {
  return Object.fromEntries(LOCALE_TAGS.map((tag) => [tag, Object.fromEntries(Object.entries(SHARED[tag]).filter(([key]) => key.startsWith(start)))])) as Record<ShippedTag, Record<string, string>>;
}

export const MESSAGES = under("chrome.");
export const DEMO_CARD_MESSAGES = under("demo.");

/** Keys are typed off the English file, so a typo is a compile error. */
export type MessageKey = Extract<keyof typeof sharedEnglish, `chrome.${string}`>;
