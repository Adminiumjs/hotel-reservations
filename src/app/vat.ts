/**
 * How the screens tell a price's tax: added on top, or VAT inside (the house
 * says which; each stay keeps how it was made). Every figure is Adminium's —
 * the subtotal, the tax, the total — and the screens only label them: a stay
 * whose prices include VAT shows its total, then the VAT inside it, never a
 * tax added to it. A stay, a quote or a house that says nothing (an Adminium
 * still on 0.3.4) is told as before.
 */
import { tr } from "../i18n/tr.ts";
import { taxWords } from "./fmt.ts";
import type { HouseV } from "./world.ts";

/** Whether a stay or a price Adminium answered says its prices include VAT: `vat_in_prices` is 1. */
export const vatInside = (row: Readonly<Record<string, unknown>> | undefined | null): boolean => Number(row?.["vat_in_prices"] ?? 0) === 1;

/** "incl. Taxes and city levy (9%)": the VAT a total holds, said under it. */
export const inclWords = (label: string, rate: number): string => tr("incl. {tax}", { tax: taxWords(label, rate) });

/**
 * Said once a list or a sheet of prices, on the guest site: "Prices incl. VAT" where the house's prices include
 * it; "Prices before VAT" in the EU while they do not yet; elsewhere nothing, as before. The house's own name for
 * its tax stands for "VAT" ("MwSt.", "Taxes and city levy").
 */
export function priceNote(H: HouseV | undefined): string {
  if (H === undefined || H.vatIn === null) return "";
  const tax = H.taxLabel.trim() === "" ? tr("tax") : H.taxLabel.trim();
  if (H.vatIn) return tr("Prices incl. {tax}", { tax });
  return H.euOn === true ? tr("Prices before {tax}", { tax }) : "";
}
