/**
 * The words people changed in Adminium, read over the house's own.
 *
 * A side's config names where the changed words are and which languages the
 * server offers. The page then offers those languages (a language the server
 * added included, which the host's language may now name), reads the changed
 * words of this side's parts once per language, lays them over the shipped
 * ones, falls back to English for a word nobody wrote, and never shows a key.
 * A screen still writes its English sentence: the folder's English says which
 * key it is. Plural forms are the language's own, as `Intl` names them. Nothing
 * named, nothing changes and nothing is asked.
 */
import { kitWordsIn } from "@adminiumjs/legal-kit";
import { afterEach, describe, expect, it, vi } from "vitest";

import { bookAndPay, noWithdrawal } from "../legal/texts.ts";
import { isLocaleTag, nativeName, offeredTags, resolveLocale } from "./locales.ts";
import { changedWords, partsOfSide, servedLanguages, setServedWords } from "./served.ts";
import { legalWords, loadChanged, locale, lookUp, pluralForm, pluralOrder, setLocale, tr } from "./tr.ts";

const SWAHILI = { tag: "sw-KE", name: "Kiswahili", dir: "ltr", plurals: ["one", "other"] };
const ENGLISH = { tag: "en-US", name: "English (US)", dir: "ltr", plurals: ["one", "other"] };

/** A server answering `_words/<part>/<tag>.json` from a table, counting what it was asked. */
function server(table: Record<string, Record<string, string>>) {
  const asked: string[] = [];
  const fetchImpl = vi.fn(async (url: string | URL | Request) => {
    const at = String(url);
    asked.push(at);
    const m = /_words\/([a-z]+)\/([^/?]+)\.json/.exec(at);
    const words = m === null ? undefined : table[`${m[1]}/${decodeURIComponent(m[2]!)}`];
    return words === undefined ? new Response("<!doctype html>", { status: 404 }) : Response.json(words);
  }) as unknown as typeof fetch;
  return { fetchImpl, asked };
}

afterEach(() => {
  setServedWords(null);
  setLocale("en-US");
  vi.unstubAllGlobals();
});

describe("the config", () => {
  it("names nothing on an older server: the house's own eight languages, no words asked", async () => {
    setServedWords({ appName: "Wren House" });
    expect(servedLanguages()).toBeNull();
    expect(offeredTags()).toEqual(["en-US", "de-DE", "fr-FR", "cs-CZ", "da-DK", "zh-CN", "zh-TW", "ar-EG"]);
    const { fetchImpl, asked } = server({});
    expect(await changedWords("de-DE", { side: "customer", fetchImpl })).toEqual({ screens: {}, legal: {} });
    expect(asked).toEqual([]);
  });

  it("offers the server's languages in its order, with its name and direction, and drops a broken entry", () => {
    setServedWords({ languages: [ENGLISH, { tag: "sw_KE", name: "Kiswahili", dir: "ltr", plurals: ["one", "other"] }, { tag: 7 }, { tag: "de-DE", name: "Deutsch" }, { tag: "sw-KE" }] });
    expect(offeredTags()).toEqual(["en-US", "sw-KE", "de-DE"]);
    expect(nativeName("sw-KE")).toBe("Kiswahili");
    expect(isLocaleTag("sw-KE")).toBe(true);
    expect(isLocaleTag("fr-FR")).toBe(false);
    expect(resolveLocale(["sw"])).toBe("sw-KE");
    expect(resolveLocale(["fr-FR"])).toBe("en-US");
  });

  it("serves the desk its staff and shared parts, a guest's page its customer and shared parts", () => {
    expect(partsOfSide("staff")).toEqual(["staff", "shared"]);
    expect(partsOfSide("customer")).toEqual(["customer", "shared"]);
    expect(partsOfSide(null)).toEqual([]);
  });

  it("asks each part of a language once, with the version, and takes a failed ask as no change", async () => {
    setServedWords({ translations: { v: 4, base: "/apps/hotel/customer/_words" } });
    const { fetchImpl, asked } = server({ "customer/de-DE": { "house.your-reservation": "Meine Buchung" }, "legal/de-DE": { "buttons.book": "ignored by the kit" } });
    const first = await changedWords("de-DE", { side: "customer", fetchImpl });
    const again = await changedWords("de-DE", { side: "customer", fetchImpl });
    expect(again).toBe(first);
    expect(first.screens).toEqual({ "house.your-reservation": "Meine Buchung" });
    expect(asked.sort()).toEqual([
      "/apps/hotel/customer/_words/customer/de-DE.json?v=4",
      "/apps/hotel/customer/_words/legal/de-DE.json?v=4",
      "/apps/hotel/customer/_words/shared/de-DE.json?v=4",
    ]);
  });
});

describe("a word", () => {
  it("is the changed word, else the shipped one, else English, and never the key", () => {
    expect(lookUp("house.take-a-booking", "de-DE", { "house.take-a-booking": "Neue Buchung" })).toEqual({ raw: "Neue Buchung", tag: "de-DE" });
    expect(lookUp("house.take-a-booking", "de-DE", {})).toEqual({ raw: "Buchung aufnehmen", tag: "de-DE" });
    expect(lookUp("house.take-a-booking", "sw-KE", {})).toEqual({ raw: "Take a booking", tag: "en-US" });
    expect(lookUp("house.take-a-booking", "sw-KE", { "house.take-a-booking": "Pokea uhifadhi" })).toEqual({ raw: "Pokea uhifadhi", tag: "sw-KE" });
    expect(lookUp("no.such.key", "de-DE", {})).toBeNull();
  });

  it("is found by the sentence a screen writes; a sentence the folder does not have yet reads as written", () => {
    setLocale("de-DE");
    expect(tr("Take a booking")).toBe("Buchung aufnehmen");
    expect(tr("{n} night|{n} nights", { n: 3 })).toBe("3 Nächte");
    expect(tr("A sentence nobody shipped, for {name}", { name: "Ana" })).toBe("A sentence nobody shipped, for Ana");
  });

  it("that is locked keeps the shipped words in the house's languages, and takes what was written in an added one", () => {
    expect(lookUp("house.text-me-about-my-stay", "de-DE", { "house.text-me-about-my-stay": "Schreib mir" })).toEqual({ raw: "SMS zu meinem Aufenthalt", tag: "de-DE" });
    expect(lookUp("house.text-me-about-my-stay", "en-US", { "house.text-me-about-my-stay": "Text me" })?.raw).toBe("Text me about my stay");
    expect(lookUp("house.email-me-news-and-offers-from-hotel", "fr-FR", { "house.email-me-news-and-offers-from-hotel": "Oui" })?.raw).not.toBe("Oui");
    expect(lookUp("house.text-me-about-my-stay", "sw-KE", { "house.text-me-about-my-stay": "Nitumie ujumbe" })).toEqual({ raw: "Nitumie ujumbe", tag: "sw-KE" });
  });

  it("takes the plural forms of the language it is written in, for any tag", () => {
    expect(pluralOrder("fr-FR")).toEqual(["one", "many", "other"]);
    expect(pluralOrder("cs-CZ")).toEqual(["one", "few", "many", "other"]);
    expect(pluralOrder("sw-KE")).toEqual(["one", "other"]);
    expect(pluralOrder("not a tag")).toEqual(["other"]);
    expect(pluralForm("{n} usiku|{n} usiku", 1, "sw-KE")).toBe("{n} usiku");
    expect(pluralForm("{n} noc|{n} noci|{n} nocí|{n} nocí", 1.5, "cs-CZ")).toBe("{n} nocí");
  });
});

describe("the reader's language", () => {
  it("keeps a language the server added, in its own spelling, and reads its changed words over English", async () => {
    const { fetchImpl } = server({ "shared/sw-KE": { "house.n-night": "{n} usiku|{n} usiku" }, "staff/sw-KE": { "house.take-a-booking": "Pokea uhifadhi" }, "legal/sw-KE": { "buttons.book": "Hifadhi na ulipe" } });
    vi.stubGlobal("fetch", fetchImpl);
    setServedWords({ translations: { v: 1, base: "/_words/" }, languages: [ENGLISH, SWAHILI] }, "staff");
    setLocale("sw_KE");
    expect(locale()).toBe("sw-KE");
    // Not read yet: English, until the page has them.
    expect(tr("Take a booking")).toBe("Take a booking");
    expect(await loadChanged()).toBe(true);
    expect(tr("Take a booking")).toBe("Pokea uhifadhi");
    expect(tr("{n} night|{n} nights", { n: 2 })).toBe("2 usiku");
    expect(bookAndPay(locale(), legalWords())).toBe("Hifadhi na ulipe");
    // A sentence nobody wrote in Swahili is the English.
    expect(tr("Language")).toBe("Language");
    // Read once: a second ask changes nothing. A shipped language this server does not offer is English.
    expect(await loadChanged()).toBe(false);
    setLocale("de-DE");
    expect(locale()).toBe("en-US");
    expect(tr("Take a booking")).toBe("Take a booking");
  });

  it("is English for a language the page does not offer", () => {
    setLocale("pl-PL");
    expect(locale()).toBe("en-US");
  });
});

describe("the legal lines", () => {
  it("stay the kit's own in its languages, and in an added language read the written words over English", () => {
    expect(bookAndPay("de-DE", { "buttons.book": "Buchen" })).toBe("Zahlungspflichtig buchen");
    expect(bookAndPay("sw-KE")).toBe("Book and pay");
    expect(noWithdrawal("sw-KE")).toBe(noWithdrawal("en-US"));
    expect(noWithdrawal("sw-KE", { "noWithdrawal.lodgingSetDates": "Hakuna haki ya kujiondoa" })).toBe("Hakuna haki ya kujiondoa");
    expect(kitWordsIn("buttons", "sw-KE", {}).book).toBe("Book and pay");
  });
});
