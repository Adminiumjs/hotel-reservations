/**
 * THIS APP'S OWN WORDS READER: THE SCREENS' SENTENCES (`scripts/words/sentences.mjs`).
 *
 * The screens write their sentence in English (`tr("Take a booking")`), and the
 * reader gives each a key, files it by the side whose files say it, and hands
 * it to the kit's `adminium-app words`, which writes the folder. What it must
 * never do is decide a word: a second run changes nothing, before and after
 * the old files are gone. Held here on a small app written for the test. The
 * folder's writer, its plural forms and its parts are the kit's, and tested
 * there.
 */
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { drift, plan, write, type WordsConfig } from "@adminiumjs/app-kit/words";
import { afterAll, describe, expect, it } from "vitest";

// @ts-expect-error — a build script, plain JavaScript with no types of its own.
import * as sentences from "../../scripts/words/sentences.mjs";

const { hashOf, keyOf, partOf, slugOf } = sentences as {
  hashOf: (s: string) => string;
  keyOf: (s: string, prefix: string, taken: Set<string>) => string;
  partOf: (files: Set<string>, sides: object) => string;
  slugOf: (s: string) => string;
};

const scratch = mkdtempSync(join(tmpdir(), "words-scripts-"));
afterAll(() => rmSync(scratch, { recursive: true, force: true }));

function app(name: string, files: Record<string, string>): string {
  const dir = join(scratch, name);
  for (const [path, text] of Object.entries(files)) {
    const file = join(dir, path);
    mkdirSync(join(file, ".."), { recursive: true });
    writeFileSync(file, text);
  }
  return dir;
}

describe("an app whose screens write the English sentence (`sentences`)", () => {
  const SIDES_OF_SENTENCES = { staff: ["src/desk/"], customer: ["src/guest/"], either: ["src/demo/scenes.ts"] };
  const LAYOUT = { layout: "sentences", dir: "src/i18n/house", prefix: "house", scan: { paths: ["src/desk", "src/guest", "src/app", "src/demo/scenes.ts"], calls: ["tr", "key"] }, sides: SIDES_OF_SENTENCES };
  const SENTENCES_CONFIG = {
    plural: "pipe",
    pluralOrder: { "en-US": ["one", "other"], "fr-FR": ["one", "other"], "cs-CZ": ["one", "few", "other"] },
    screens: [{ ...LAYOUT, read: sentences.read }],
    locked: [],
    sensitive: [],
    accessibleNames: [],
  };
  const HOUSE = {
    "src/i18n/house/keys.json": JSON.stringify(["{n} night|{n} nights", "Open", "Take a booking", "Your reservation"]),
    "src/i18n/house/fr-FR.json": JSON.stringify({ "{n} night|{n} nights": "{n} nuit|{n} nuits", Open: "Ouvert", "Take a booking": "Prendre une réservation", "Your reservation": "Votre réservation", "Gone sentence": "Partie" }),
    "src/i18n/house/cs-CZ.json": JSON.stringify({ "{n} night|{n} nights": "{n} noc|{n} noci|{n} nocí", Open: "Otevřeno", "Take a booking": "Přijmout rezervaci", "Your reservation": "Vaše rezervace" }),
    "src/desk/Today.tsx": 'tr("Take a booking"); tr("Open");\n',
    "src/guest/Home.tsx": 'tr("Your reservation"); tr("{n} night|{n} nights", { n });\n',
    "src/app/Frame.tsx": 'key("Open");\n',
    "src/demo/scenes.ts": 'tr("Take a booking");\n',
    "src/desk/Today.test.tsx": 'tr("Only a test says this");\n',
  };

  it("makes a key of a sentence's words, and of its hash when that is taken or there are no words", () => {
    expect(slugOf("Don’t go — 3 nights, café")).toBe("dont-go_3-nights-cafe");
    // A number after a word joins it by "_": a word, a dash and a number reads as a private citation's id.
    expect(slugOf("Digit {i} of 6")).toBe("digit-i-of_6");
    expect(slugOf("3 nights")).toBe("3-nights");
    expect(slugOf("{n} night|{n} nights")).toBe("n-night");
    expect(slugOf("a ".repeat(80)).length).toBeLessThanOrEqual(64);
    const taken = new Set<string>();
    const first = keyOf("Open", "house", taken);
    taken.add(first.toLowerCase());
    expect(first).toBe("house.open");
    // One that differs by case, or by its stops, would read as the same key: it takes its hash.
    expect(keyOf("open", "house", taken)).toBe(`house.open-${String(hashOf("open"))}`);
    expect(keyOf("Open.", "house", taken)).toBe(`house.open-${String(hashOf("Open."))}`);
    expect(keyOf("—", "house", taken)).toBe(`house.s-${String(hashOf("—"))}`);
  });

  it("files a sentence by the side whose files say it; the demo's scenes decide nothing", () => {
    expect(partOf(new Set(["src/desk/Today.tsx"]), SIDES_OF_SENTENCES)).toBe("staff");
    expect(partOf(new Set(["src/guest/Home.tsx"]), SIDES_OF_SENTENCES)).toBe("customer");
    expect(partOf(new Set(["src/desk/Today.tsx", "src/guest/Home.tsx"]), SIDES_OF_SENTENCES)).toBe("shared");
    expect(partOf(new Set(["src/desk/Today.tsx", "src/demo/scenes.ts"]), SIDES_OF_SENTENCES)).toBe("staff");
    expect(partOf(new Set(["src/demo/scenes.ts"]), SIDES_OF_SENTENCES)).toBe("shared");
    expect(partOf(new Set(["src/app/Frame.tsx"]), SIDES_OF_SENTENCES)).toBe("shared");
  });

  const dir = app("house", HOUSE);
  const read = (files: Record<string, string>, path: string) => JSON.parse(files[`translations/${path}`]!) as Record<string, string>;

  it("writes each sentence under its key, in its part", async () => {
    const { files } = (await plan(dir, SENTENCES_CONFIG as unknown as WordsConfig)) as { files: Record<string, string> };
    write(dir, files);
    expect(read(files, "staff/en-US.json")).toEqual({ "house.take-a-booking": "Take a booking" });
    expect(read(files, "customer/en-US.json")).toEqual({ "house.n-night": "{n} night|{n} nights", "house.your-reservation": "Your reservation" });
    expect(read(files, "shared/en-US.json")).toEqual({ "house.open": "Open" });
    // The old runtime's forms, in the language's own categories; a sentence no source says is not carried.
    expect(read(files, "customer/fr-FR.json")["house.n-night"]).toBe("{n} nuit|{n} nuits|{n} nuits");
    expect(Object.values(read(files, "staff/fr-FR.json"))).toEqual(["Prendre une réservation"]);
    expect(JSON.stringify(files)).not.toContain("Partie");
  });

  it("changes nothing on a second run, nor once the old files are gone", async () => {
    expect(drift(dir, ((await plan(dir, SENTENCES_CONFIG as unknown as WordsConfig)) as { files: Record<string, string> }).files)).toEqual([]);
    for (const path of ["src/i18n/house"]) rmSync(join(dir, path), { recursive: true });
    const { files, fromModules } = (await plan(dir, SENTENCES_CONFIG as unknown as WordsConfig)) as { files: Record<string, string>; fromModules: boolean };
    expect(fromModules).toBe(false);
    expect(drift(dir, files)).toEqual([]);
  });

  it("gives a new sentence a key, keeps every other key, and drops a sentence no source says", async () => {
    writeFileSync(join(dir, "src/desk/Today.tsx"), 'tr("Take a booking"); tr("Open"); tr("Open.");\n');
    writeFileSync(join(dir, "src/guest/Home.tsx"), 'tr("{n} night|{n} nights", { n });\n');
    const { files } = (await plan(dir, SENTENCES_CONFIG as unknown as WordsConfig)) as { files: Record<string, string> };
    expect(read(files, "staff/en-US.json")).toEqual({ "house.take-a-booking": "Take a booking", [`house.open-${String(hashOf("Open."))}`]: "Open." });
    expect(read(files, "customer/en-US.json")).toEqual({ "house.n-night": "{n} night|{n} nights" });
    expect(read(files, "shared/fr-FR.json")["house.open"]).toBe("Ouvert");
    // Not translated yet: the languages are partial until it is.
    expect(read(files, "index.json")).toMatchObject({ partial: ["fr-FR", "cs-CZ"] });
  });
});
