/**
 * The manager's card on Today about the law (product research, not legal
 * advice): where the house is, and whether its prices include VAT.
 *
 *   - **The country.** With none set, the guest site shows the EU's parts
 *     (the no-withdrawal line, prices marked with VAT) and the card asks for
 *     it: two letters, written to the house's own `home_country` — the field
 *     the Settings page shows.
 *   - **A house set up before 0.3.5, in the EU, adding tax on top, that has
 *     not said.** Its figures never moved on the update; the card offers "My
 *     prices already include VAT" (nothing changes but the words) or "Convert
 *     my prices": every price on the house's lists — room rates, rate rules,
 *     extras, charge items, offered or not — with the rate the house already
 *     applies, previewed row by row (no rate to pick), then written.
 *   - **A house set up since, that has not said.** Its prices follow its
 *     country; the card asks once ("Do your prices include VAT?"), so a change
 *     of country never turns them over unseen.
 *
 * The writes keep every guest on the safe side while they run. Converting
 * writes the answer first, with the plan (what each price is and becomes): a
 * stay made then takes the prices as typed — a price not yet converted is
 * cheaper, never dearer. Then each price with its mark in one write, so a
 * price is converted once; a conversion that stopped is finished from the
 * plan, leaving a price changed by hand since as it is. Saying the prices
 * already include VAT marks them first and answers last; saying they do not
 * answers first and unmarks them last. Either way, for a moment a stay that
 * adds tax on top reads a marked price as holding its VAT: cheaper, never
 * dearer.
 */
import type { DeskHouse, LegalNeed, PriceTable } from "../data/ports.ts";
import type { Id, Row } from "../data/wire.ts";
import { tr } from "../i18n/tr.ts";
import { EU_COUNTRIES } from "../legal/texts.ts";
import { money, pct, strip, taxWords } from "./fmt.ts";
import type { HouseApp } from "./house.ts";
import type { WorldV } from "./world.ts";

type V = Record<string, unknown>;

/** One price of the house's lists, as the conversion reads it. */
export interface PriceRow {
  table: PriceTable;
  id: Id;
  column: "base_rate" | "amount";
  name: string;
  /** What it is now, and what it becomes with VAT inside: in minor units, exactly. */
  from: string;
  to: string;
  /** Already typed with VAT inside: left as it is. */
  done: boolean;
}

/** The plan kept on the settings row while a conversion runs. */
export interface ConvertPlan {
  rate: number;
  rows: { table: PriceTable; id: Id; column: string; from: string; to: string }[];
}

const COLUMN: Record<PriceTable, "base_rate" | "amount"> = { room_types: "base_rate", rate_rules: "amount", extras: "amount", charge_items: "amount" };
const NAME: Record<PriceTable, string> = { room_types: "name", rate_rules: "name", extras: "label", charge_items: "label" };

/** Money as an exact count of hundredths, from the text a database hands back ("12.5000", 12.5). */
function cents(value: unknown): bigint {
  const text = String(value ?? "0").trim();
  const m = /^(-?)(\d*)(?:\.(\d*))?$/.exec(text);
  if (m === null) return 0n;
  const frac = (m[3] ?? "").padEnd(3, "0");
  const whole = BigInt(m[2] === "" ? "0" : m[2]!) * 1000n + BigInt(frac.slice(0, 3));
  // To hundredths, half away from zero, from thousandths (a price keeps at most the currency's places).
  const rounded = (whole + 5n) / 10n;
  return m[1] === "-" ? -rounded : rounded;
}
const asText = (c: bigint): string => {
  const neg = c < 0n;
  const a = neg ? -c : c;
  return `${neg ? "-" : ""}${String(a / 100n)}.${String(a % 100n).padStart(2, "0")}`;
};

/**
 * A price with VAT inside, at the house's rate: the price × (100 + rate) ÷ 100, rounded half away from zero to the
 * cent, in exact integers (the rate to three places, as the settings keep it).
 */
export function withVat(value: unknown, rate: number): string {
  const c = cents(value);
  const r = BigInt(Math.round(rate * 1000));
  const num = c * (100_000n + r);
  const den = 100_000n;
  const neg = num < 0n;
  const a = neg ? -num : num;
  const q = (a * 2n + den) / (den * 2n);
  return asText(neg ? -q : q);
}

/** Every price of the house's lists, in the order the preview shows them. */
export function priceRows(house: DeskHouse, rate: number): PriceRow[] {
  const lists: [PriceTable, Row[]][] = [
    ["room_types", house.types],
    ["rate_rules", house.rates],
    ["extras", house.extras],
    ["charge_items", house.items],
  ];
  return lists.flatMap(([table, rows]) =>
    rows.map((row) => ({
      table,
      id: row.id,
      column: COLUMN[table],
      name: String(row[NAME[table]] ?? ""),
      from: asText(cents(row[COLUMN[table]])),
      to: withVat(row[COLUMN[table]], rate),
      done: Number(row["vat_in"] ?? 0) === 1,
    })),
  );
}

/** What the card asks, if anything: the country, the VAT question, or a conversion to finish. */
export type LawAsk = "none" | "country" | "updated" | "fresh" | "finish";

export function lawAsks(app: HouseApp, w: WorldV): { country: boolean; vat: LawAsk } {
  const L = w.H.law;
  // A house whose Adminium serves none of it (still on 0.3.4 given this page), or a person who may not change the settings.
  if (!L.served || !app.isManager() || app.ports.desk?.saveSettings === undefined) return { country: false, vat: "none" };
  const country = L.country === "";
  if (L.convert !== null && L.convert !== undefined) return { country, vat: "finish" };
  if (L.taxMode !== null) return { country, vat: "none" };
  if (!L.setUp) return { country, vat: w.H.euOn === true ? "updated" : "none" };
  return { country, vat: "fresh" };
}

/** Today's lines for what the house's legal texts still need, in the order Studio lists them. */
export function needLine(need: LegalNeed): string {
  switch (need) {
    case "legalNotice":
      return tr("Your guest site has no legal notice yet.");
    case "privacy":
      return tr("Your guest site has no privacy notice yet.");
    case "terms":
      return tr("Your guest site has no terms yet.");
    case "identity":
      return tr("No business is named on your legal texts yet.");
  }
}

/**
 * What this install's legal texts still need, as Adminium tells the person who may write them: none for anyone it
 * tells nothing, a door that cannot ask (the website's demo), an install that reads no texts of it, and until it
 * answers. The house's own empty-text warnings are these: the app keeps none of its own.
 */
export function legalNeeds(app: HouseApp): LegalNeed[] {
  const desk = app.ports.desk;
  if (desk === undefined || desk === null || desk.legalNeeds === undefined) return [];
  return app.get("desk:legal-needs", () => desk.legalNeeds!().catch(() => null)) ?? [];
}

/** The card's values. */
export function lawCard(app: HouseApp, w: WorldV): V {
  const s = app.state;
  const ask = lawAsks(app, w);
  const needs = legalNeeds(app);
  const house = app.deskHouse();
  const rate = w.H.taxRate;
  const rows = house === undefined ? [] : priceRows(house, rate);
  const todo = rows.filter((r) => !r.done);
  const tax = taxWords(w.H.taxLabel || tr("Tax"), rate);
  const busy = s.lawBusy;
  return {
    lawOn: ask.country || ask.vat !== "none" || needs.length > 0,
    // The legal texts the guest site still lacks (Adminium's needs for this install), and where they are written.
    needsOn: needs.length > 0,
    needs: needs.map((need) => ({ key: need, text: needLine(need) })),
    needsWhere: tr("Write them in Adminium: Studio › Legal texts."),
    countryOn: ask.country,
    countryText: tr("Where is the house? Until you say, the guest site shows the EU's consumer parts: the line that a stay on set dates carries no right of withdrawal, and prices marked with VAT."),
    country: s.lawCountry,
    countryName: countryName(s.lawCountry),
    countryErr: s.lawCountryErr,
    onCountry: (e: { target: { value: string } }) => app.setState({ lawCountry: e.target.value.toUpperCase().slice(0, 2), lawCountryErr: "" }),
    saveCountry: () => void saveCountry(app),
    updatedOn: ask.vat === "updated",
    updatedText: tr("Your prices have tax added on top ({tax}). Guests in the EU are to be shown prices with VAT inside: say your prices already include it, or convert them.", { tax: strip(tax) }),
    freshOn: ask.vat === "fresh",
    freshText:
      w.H.vatIn === true
        ? tr("Do the prices you type include the tax ({tax})? For now they are read as including it, as the house's country says.", { tax: strip(tax) })
        : tr("Do the prices you type include the tax ({tax})? For now it is added on top, as the house's country says.", { tax: strip(tax) }),
    finishOn: ask.vat === "finish",
    finishText: tr("Converting your prices stopped half way. Finish it: a price already converted is left as it is."),
    busy,
    already: () => void declare(app, w, true),
    notIncluded: () => void declare(app, w, false),
    openPreview: () => {
      app.setState({ lawPreview: true });
      app.focusSoon("#law-preview-title");
    },
    finish: () => void convert(app, w),
    // The preview: every price, what it is, the rate the house applies to it, and what it becomes.
    previewOn: s.lawPreview,
    closePreview: () => app.setState({ lawPreview: false }),
    previewTitle: tr("Convert your prices to include VAT"),
    previewText: tr("Each price becomes the price with the house's tax inside it, at the rate the house already applies. Reservations already made keep their prices."),
    rows: todo.map((r) => ({ key: `${r.table}:${String(r.id)}`, kind: kindWord(r.table), name: r.name, from: money(r.from), rate: strip(pct(rate / 100)), to: money(r.to) })),
    count: todo.length,
    convertLabel: tr("Convert {n} price|Convert {n} prices", { n: todo.length }),
    confirm: () => void convert(app, w),
  };
}

const kindWord = (table: PriceTable): string =>
  table === "room_types" ? tr("Room rate") : table === "rate_rules" ? tr("Rate rule") : table === "extras" ? tr("Extra") : tr("Charge item");

/** A two-letter code as the reader's language names it ("DE" → "Germany"), or nothing. */
function countryName(code: string): string {
  if (!/^[A-Z]{2}$/.test(code)) return "";
  try {
    const name = new Intl.DisplayNames([document.documentElement.lang || "en-US"], { type: "region" }).of(code);
    return name === undefined || name === code ? "" : name;
  } catch {
    return "";
  }
}

async function saveCountry(app: HouseApp): Promise<void> {
  const code = app.state.lawCountry.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(code) || countryName(code) === "") {
    app.setState({ lawCountryErr: tr("Two letters for the country, as DE for Germany.") });
    app.focusSoon("#law-country");
    return;
  }
  const settings = app.deskHouse()?.settings;
  if (settings === undefined || app.state.lawBusy) return;
  app.setState({ lawBusy: true });
  try {
    await app.ports.desk!.saveSettings!(settings.id, { home_country: code });
    app.setState({ lawCountry: "" });
    app.toast((EU_COUNTRIES as readonly string[]).includes(code) ? tr("Saved. The guest site shows the EU's consumer parts.") : tr("Saved."));
    app.reloadHouse();
  } catch {
    app.toast(tr("That did not save. Try again."), "warn");
  } finally {
    app.setState({ lawBusy: false });
  }
}

/**
 * The owner's answer, with no price changed: they include VAT (mark every price, then answer) or not (answer, then
 * unmark every price).
 */
async function declare(app: HouseApp, w: WorldV, included: boolean): Promise<void> {
  const desk = app.ports.desk!;
  const house = app.deskHouse();
  if (house === undefined || app.state.lawBusy) return;
  app.setState({ lawBusy: true });
  try {
    const rows = priceRows(house, w.H.taxRate).filter((r) => r.done !== included);
    const answer = () => desk.saveSettings!(house.settings.id, { tax_mode: included ? "included" : "added" });
    if (!included) await answer();
    for (const r of rows) await desk.savePrice!(r.table, r.id, { vat_in: included ? 1 : 0 });
    if (included) await answer();
    app.toast(included ? tr("Saved: your prices include VAT.") : tr("Saved: tax is added on top of your prices."));
  } catch {
    app.toast(tr("That did not save. Try again."), "warn");
  } finally {
    app.setState({ lawBusy: false });
    app.reloadHouse();
  }
}

/**
 * Convert every price to include VAT, or finish a conversion that stopped: the answer and the plan first, then each
 * price with its mark, then the plan cleared. A price no longer what the plan found (changed by hand) is left.
 */
async function convert(app: HouseApp, w: WorldV): Promise<void> {
  const desk = app.ports.desk!;
  const house = app.deskHouse();
  if (house === undefined || app.state.lawBusy) return;
  app.setState({ lawBusy: true });
  let skipped = 0;
  try {
    const kept = planOf(w.H.law.convert);
    const plan: ConvertPlan =
      kept ?? { rate: w.H.taxRate, rows: priceRows(house, w.H.taxRate).filter((r) => !r.done).map((r) => ({ table: r.table, id: r.id, column: r.column, from: r.from, to: r.to })) };
    if (kept === null) await desk.saveSettings!(house.settings.id, { tax_mode: "included", vat_convert: plan });
    const now = new Map(priceRows(house, plan.rate).map((r) => [`${r.table}:${String(r.id)}`, r]));
    // The room types first: a stay reads its room (a type's rate and the rules over it) by the type's mark.
    const typesDone = new Set(house.types.filter((t) => Number(t["vat_in"] ?? 0) === 1).map((t) => String(t.id)));
    for (const step of [...plan.rows].sort((a, b) => Number(b.table === "room_types") - Number(a.table === "room_types"))) {
      const found = now.get(`${step.table}:${String(step.id)}`);
      // Gone, already converted, or changed by hand since the plan was made: left as it is.
      if (found === undefined || found.done) continue;
      if (found.from !== step.from) {
        skipped += 1;
        continue;
      }
      // A rate rule only once the rate it adds to is converted (every type's, for a rule on every type): a stay
      // reading its room with tax on top takes the VAT out of the whole room by its type's mark, never the rule's.
      if (step.table === "rate_rules") {
        const rule = house.rates.find((r) => String(r.id) === String(step.id));
        const type = rule?.["room_type_id"];
        const ready = type === null || type === undefined ? house.types.every((t) => typesDone.has(String(t.id))) : typesDone.has(String(type));
        if (!ready) {
          skipped += 1;
          continue;
        }
      }
      await desk.savePrice!(step.table, step.id, { [step.column]: step.to, vat_in: 1 });
      if (step.table === "room_types") typesDone.add(String(step.id));
    }
    await desk.saveSettings!(house.settings.id, { vat_convert: null });
    app.setState({ lawPreview: false });
    app.toast(skipped > 0 ? tr("Converted. {n} price was left as it is: it was changed by hand since, or adds to a rate that was.|Converted. {n} prices were left as they are: changed by hand since, or adding to a rate that was.", { n: skipped }) : tr("Converted: your prices now include VAT."));
  } catch {
    app.toast(tr("Converting stopped. Open Today again to finish it."), "warn");
  } finally {
    app.setState({ lawBusy: false });
    app.reloadHouse();
  }
}

/** The plan kept on the settings row, when it is one. */
function planOf(value: unknown): ConvertPlan | null {
  if (value === null || value === undefined || typeof value !== "object") return null;
  const p = value as Partial<ConvertPlan>;
  if (typeof p.rate !== "number" || !Array.isArray(p.rows)) return null;
  return { rate: p.rate, rows: p.rows };
}
