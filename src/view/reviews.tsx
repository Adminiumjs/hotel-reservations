/**
 * The house's side of the reviews module: its words, the block on a room type's page, the full reviews page
 * (`/reviews`) and the review e-mail's page, "How was your stay?" (`/review#<code>`).
 *
 * The module is the same in every app (`../reviews-module/`); what is the house's is here: the words (written out key
 * by key, so the word files know where each is shown), the room types the page's filter offers, and the house's
 * switch: "Show reviews on the guest site" off, no review shows anywhere on the site, and the review page promises the
 * review stays with the house. What each screen is given is the guest values' (`../app/vals/guest.ts`, `rv`).
 */
import { useCallback, useMemo } from "react";

import { trCount, tr, key } from "../i18n/tr.ts";
import { ReviewForm, ReviewsBlock, ReviewsPage, type RvKey, type RvOpen, type RvSent, type RvSource, type RvThing, type RvWords } from "../reviews-module/index.ts";
import "../reviews-module/reviews.css";

/** Each of the module's words, by the house's English sentence for it (`|`: its plural forms). */
export const RV_WORDS: Record<RvKey, string> = {
  "block.title": key("Reviews"),
  "block.count": key("{n} review|{n} reviews"),
  "block.seeAll": key("See the review|See all {n} reviews"),
  "stars.label": key("{n} out of 5 stars"),
  "stars.count": key("{n} star|{n} stars"),
  "page.title": key("Guest reviews"),
  "page.stars": key("Stars"),
  "page.allStars": key("All stars"),
  "page.thing": key("Room type"),
  "page.allThings": key("All room types"),
  "page.noMatch": key("No reviews match."),
  "page.newer": key("Newer"),
  "page.older": key("Older"),
  "page.pages": key("Pages of reviews"),
  "page.pageN": key("Page {n}"),
  "page.shown": key("{n} review|{n} reviews"),
  "page.takenDown": key("We take a review down only if it is abusive, names someone who isn't on our team, isn't about us, looks fake, or its author asks. Never for its stars."),
  "card.reply": key("Reply from {business}"),
  "form.title": key("How was your stay?"),
  "form.rating": key("Your rating"),
  "form.star": key("{n} star|{n} stars"),
  "form.errStars": key("Choose how many stars."),
  "form.titleLabel": key("Title (optional)"),
  "form.body": key("Your review (optional)"),
  "form.errAddress": key("Please take out the web or e-mail address. Reviews are plain words."),
  "form.shownAs": key("Shown as"),
  "form.promisePrivate": key("Only our team will read this. It won't go on our site."),
  "form.promiseChecked": key("We read every review first. If it goes on our site, it shows as “{name}”."),
  "form.send": key("Send review"),
  "form.failed": key("That didn't go through. Try again in a moment."),
  "form.takeDown": key("Want it taken down later? Write to {email}."),
  "thanks.title": key("Thank you for your review"),
  "thanks.elsewhere": key("Review us on another site too"),
  "thanks.back": key("Back to the front page"),
  "already.title": key("You have already reviewed this stay"),
  "expired.title": key("This review link no longer works"),
  loading: key("Loading"),
};

/**
 * A guest's name set into a sentence, isolated from the words around it (U+2068 … U+2069): "Agnes P." in an Arabic
 * sentence keeps its full stop after the initial, not before the quote.
 */
const isolated = (vars: Readonly<Record<string, string | number>> | undefined) =>
  vars === undefined ? undefined : "name" in vars ? { ...vars, name: `⁨${String(vars["name"])}⁩` } : { ...vars };

/** The module's words in the reader's language: a count picks the plural form, whatever fills `{n}`. */
export const rvWords: RvWords = (k, vars, count) => (count === undefined ? tr(RV_WORDS[k], isolated(vars)) : trCount(RV_WORDS[k], count, isolated(vars)));

/** How every review on the site was checked (LEG-8), under each block and on the full page. */
export const howChecked = (): string => tr("Every review is from a guest who stayed with us, sent from their own booking's e-mail or account.");
/** The name a review shows when its author gave none. */
export const fallbackName = (): string => tr("A guest");

/** What the guest values hand the reviews' screens (`rv`). */
export interface RvVals {
  source: RvSource | null;
  locale: string;
  business: string;
  /** The room types, by their ids, for the full page's filter. */
  things: RvThing[];
  /** The full page's address, and the house's own way there (with a room type's filter, or none). */
  allHref: string;
  goAll: (about: string | null) => void;
  /** The filter the full page opens with: the room type whose block led there. */
  about: string | null;
  homeHref: string;
  goHome: () => void;
  /** The review e-mail's link: its code (null for one that cannot be one) and the star chosen in the mail. */
  link: { token: string | null; star: number } | null;
  read: ((token: string) => Promise<RvOpen>) | null;
  send: ((token: string, review: RvSent) => Promise<void>) | null;
  /** The house shows reviews: the review page promises "checked", else "private". */
  shown: boolean;
  email: string | null;
  elsewhere: string | null;
}

/** The address's `?about=` (a room type's id), from a link the block drew. */
const aboutOf = (href: string): string | null => {
  try {
    return new URL(href, window.location.href).searchParams.get("about");
  } catch {
    return null;
  }
};

/** A room type's reviews on its page (`#reviews`): nothing until it has a published one. */
export function RoomTypeReviews({ rv, typeId }: { rv: RvVals; typeId: string }) {
  const go = useCallback((href: string) => rv.goAll(aboutOf(href)), [rv]);
  if (rv.source === null) return null;
  return (
    <ReviewsBlock
      source={rv.source}
      about={typeId}
      words={rvWords}
      locale={rv.locale}
      howChecked={howChecked()}
      fallbackName={fallbackName()}
      business={rv.business}
      allHref={`${rv.allHref}?about=${encodeURIComponent(typeId)}`}
      go={go}
    />
  );
}

/** `/reviews`: every published review, the filter offering the house's room types. */
export function ReviewsScreen({ rv }: { rv: RvVals }) {
  if (rv.source === null) return null;
  return <ReviewsPage source={rv.source} words={rvWords} locale={rv.locale} things={rv.things} howChecked={howChecked()} fallbackName={fallbackName()} business={rv.business} about={rv.about} />;
}

/**
 * `/review#<code>&star=4`: the review e-mail's link. Nothing is saved until the review is sent (mail scanners follow
 * links). The page's `<main>` is the house's own (`wh-main`), where the site's skip link goes.
 */
export function ReviewLinkScreen({ rv }: { rv: RvVals }) {
  const token = rv.link?.token ?? null;
  const read = rv.read;
  const sendTo = rv.send;
  const load = useCallback(async () => (token === null || read === null ? null : read(token)), [read, token]);
  const send = useCallback(
    async (review: RvSent) => {
      if (token === null || sendTo === null) throw new Error("no link");
      await sendTo(token, review);
    },
    [sendTo, token],
  );
  const go = useMemo(() => () => rv.goHome(), [rv]);
  return (
    <ReviewForm
      load={load}
      send={send}
      words={rvWords}
      promise={rv.shown ? "checked" : "private"}
      fallbackName={fallbackName()}
      contactEmail={rv.email}
      elsewhere={rv.elsewhere}
      homeHref={rv.homeHref}
      go={go}
      chosen={rv.link?.star ?? 0}
      mainId="wh-main"
    />
  );
}
