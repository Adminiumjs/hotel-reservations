/**
 * The house's legal texts on the guest site (product research, not legal advice).
 *
 *   - THE TEXTS are the house's own, kept by Adminium for this install (0.3.86+): a legal notice, a privacy notice and
 *     the house's terms, each drawn through legal-kit's small Markdown as text, never as HTML. A stay on set dates
 *     carries no right of withdrawal, so there is no withdrawal text and no "Cancel a contract".
 *   - THE BAND, after the footer on every guest screen and never in a slot, links only the pages the house has written
 *     (an empty page is never linked; Studio tells the owner what is missing). Nothing written: no band at all.
 *   - HOW THE CONTRACT IS MADE (legal-kit's `contractSteps`, kind `book`): before the contract button and on the terms
 *     page, from the house's own facts only: it keeps every reservation, the confirmation e-mail carries the terms
 *     while the house e-mails its guests, a guest sees their reservation on its own page, the site's languages, and no
 *     code of conduct.
 *   - THE VERSION a guest was shown goes with their reservation (`house.ts`), and only where the install takes one.
 */
import { contractSteps, parse, shipsKitLanguage, type Block, type ContractSteps, type Locale } from "@adminiumjs/legal-kit";

import { NO_LEGAL, type LegalKind, type LegalTexts } from "../data/wire.ts";
import { LOCALE_TAGS } from "../i18n/locales.ts";
import { locale, tr } from "../i18n/tr.ts";

/** A legal page's address after `legal/`, and the route id a skin's link names it by. */
export const LEGAL_PAGES = ["legal-notice", "terms", "privacy"] as const;
export type LegalPage = (typeof LEGAL_PAGES)[number];

/** Where `legal/<page>` and its route id point: the kind of text it shows. */
export const KIND_OF: Record<LegalPage, LegalKind> = { "legal-notice": "legal_notice", terms: "terms", privacy: "privacy" };

/** The address rule the router holds a legal page's parameter to. */
export const LEGAL_PAGE_RE = /^(?:legal-notice|terms|privacy)$/;

export const isLegalPage = (page: string | null | undefined): page is LegalPage => page !== null && page !== undefined && (LEGAL_PAGES as readonly string[]).includes(page);

/** A page's name, in the reader's language. */
export function pageName(page: LegalPage): string {
  return page === "legal-notice" ? tr("Legal notice") : page === "terms" ? tr("Terms") : tr("Privacy");
}

/** Whether the house has written the text a page shows. */
export const written = (legal: LegalTexts, page: LegalPage): boolean => (legal.texts[KIND_OF[page]] ?? "").trim() !== "";

/** The band's links, in its order, each only once its page is written (an empty page is never linked). */
export function bandLinks(legal: LegalTexts): { page: LegalPage; label: string }[] {
  return LEGAL_PAGES.filter((page) => written(legal, page)).map((page) => ({ page, label: pageName(page) }));
}

/** The facts the house gives `contractSteps`, and nothing it cannot stand behind. */
export interface StayFacts {
  /** The house e-mails its guests: the confirmation carries the terms the reservation was made under. */
  emailsOn: boolean;
  /** Where a guest sees their reservation later: "Your reservation", at its address when the page has one. */
  page: { name: string; href?: string } | null;
}

/**
 * "How your contract is made" for a reservation, in the page's language: the kit's steps for a booking, the press of
 * "Book and pay", and the e-mail confirming it while the house sends one; the house keeps every reservation; the site's
 * languages; no code of conduct. The kit words them in its own languages only: in a language the server added, English.
 */
export function stepsFor(facts: StayFacts): ContractSteps {
  const tag = locale();
  return contractSteps("book", shipsKitLanguage(tag) ? (tag as Locale) : "en-US", {
    stored: true,
    email: facts.emailsOn,
    ...(facts.page === null ? {} : { page: facts.page }),
    languages: LOCALE_TAGS as readonly Locale[],
    codes: [],
  });
}

/** The address of a guest's reservation page under the site's mount, as a full address, or none outside a browser. */
export function reservationHref(base: string | null): string | undefined {
  if (base === null || typeof window === "undefined") return undefined;
  try {
    return new URL(`${base}my-reservation`, window.location.origin).href;
  } catch {
    return undefined;
  }
}

/** A text the house wrote, as blocks; empty for none. */
export const blocksOf = (text: string | undefined): Block[] => parse(text ?? "");

export { NO_LEGAL };
