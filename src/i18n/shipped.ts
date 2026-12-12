/**
 * The words this app ships for its screens, as Adminium reads them: the
 * `translations/` folder beside the manifest, one file per part and language
 * (`npm run words` writes and checks it).
 *
 *   - `SHARED`: what both sides draw (and the sidebar's and the demo card's words);
 *   - `CUSTOMER`: the guest site's own;
 *   - `STAFF`: the desk's own.
 *
 * A build takes the parts of the sides it draws (`tr.ts`): a guest's page
 * carries none of the desk's words. A screen writes its sentence in English;
 * each sentence is a key here (`house.take-a-booking`), and the English file
 * of its part says which sentence the key is.
 */
import sharedenUS from "../../translations/shared/en-US.json" with { type: "json" };
import shareddeDE from "../../translations/shared/de-DE.json" with { type: "json" };
import sharedfrFR from "../../translations/shared/fr-FR.json" with { type: "json" };
import shareddaDK from "../../translations/shared/da-DK.json" with { type: "json" };
import sharedcsCZ from "../../translations/shared/cs-CZ.json" with { type: "json" };
import sharedarEG from "../../translations/shared/ar-EG.json" with { type: "json" };
import sharedzhCN from "../../translations/shared/zh-CN.json" with { type: "json" };
import sharedzhTW from "../../translations/shared/zh-TW.json" with { type: "json" };
import customerenUS from "../../translations/customer/en-US.json" with { type: "json" };
import customerdeDE from "../../translations/customer/de-DE.json" with { type: "json" };
import customerfrFR from "../../translations/customer/fr-FR.json" with { type: "json" };
import customerdaDK from "../../translations/customer/da-DK.json" with { type: "json" };
import customercsCZ from "../../translations/customer/cs-CZ.json" with { type: "json" };
import customerarEG from "../../translations/customer/ar-EG.json" with { type: "json" };
import customerzhCN from "../../translations/customer/zh-CN.json" with { type: "json" };
import customerzhTW from "../../translations/customer/zh-TW.json" with { type: "json" };
import staffenUS from "../../translations/staff/en-US.json" with { type: "json" };
import staffdeDE from "../../translations/staff/de-DE.json" with { type: "json" };
import stafffrFR from "../../translations/staff/fr-FR.json" with { type: "json" };
import staffdaDK from "../../translations/staff/da-DK.json" with { type: "json" };
import staffcsCZ from "../../translations/staff/cs-CZ.json" with { type: "json" };
import staffarEG from "../../translations/staff/ar-EG.json" with { type: "json" };
import staffzhCN from "../../translations/staff/zh-CN.json" with { type: "json" };
import staffzhTW from "../../translations/staff/zh-TW.json" with { type: "json" };
import index from "../../translations/index.json" with { type: "json" };

import type { ShippedTag } from "./locales.ts";

/** One part's words: language → key → text. */
export type Part = Readonly<Record<ShippedTag, Readonly<Record<string, string>>>>;

export const SHARED: Part = { "en-US": sharedenUS, "de-DE": shareddeDE, "fr-FR": sharedfrFR, "da-DK": shareddaDK, "cs-CZ": sharedcsCZ, "ar-EG": sharedarEG, "zh-CN": sharedzhCN, "zh-TW": sharedzhTW };
export const CUSTOMER: Part = { "en-US": customerenUS, "de-DE": customerdeDE, "fr-FR": customerfrFR, "da-DK": customerdaDK, "cs-CZ": customercsCZ, "ar-EG": customerarEG, "zh-CN": customerzhCN, "zh-TW": customerzhTW };
export const STAFF: Part = { "en-US": staffenUS, "de-DE": staffdeDE, "fr-FR": stafffrFR, "da-DK": staffdaDK, "cs-CZ": staffcsCZ, "ar-EG": staffarEG, "zh-CN": staffzhCN, "zh-TW": staffzhTW };

/** Keys nobody may change on a server in a language the app ships: the sentences beside the boxes a guest ticks. */
export const LOCKED: ReadonlySet<string> = new Set(index.locked);

/** The parts' words laid together, language by language. */
export function together(...parts: readonly (Part | null)[]): Record<ShippedTag, Record<string, string>> {
  const out = {} as Record<ShippedTag, Record<string, string>>;
  for (const part of parts) {
    if (part === null) continue;
    for (const [tag, words] of Object.entries(part) as [ShippedTag, Readonly<Record<string, string>>][]) Object.assign((out[tag] ??= {}), words);
  }
  return out;
}

/** English sentence → its key, for every key of `words`' English that starts with `house.`. */
export function keysBySentence(english: Readonly<Record<string, string>>): Map<string, string> {
  const out = new Map<string, string>();
  for (const [key, sentence] of Object.entries(english)) if (key.startsWith("house.")) out.set(sentence, key);
  return out;
}
