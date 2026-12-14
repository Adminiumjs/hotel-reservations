/**
 * THE DESK'S REVIEWS SCREEN: the house's reviews as Forms & surveys keeps them, read and moved through a
 * manager's own grant: waiting, published, hidden. Publish; hide with a reason from Forms' fixed list (never about
 * stars, and there is no "hide low ratings"); a reply shown under the review as the house's.
 *
 *   - While the house asks nobody ("Ask guests for a review" off, as every install starts: the settings row is the
 *     owner's own), a card says so, and the switch is right below it.
 *   - While the site shows no reviews ("Show reviews on the guest site" off) Adminium reads none and no stars through
 *     the site's keys and publishes none, and a review sent then was promised to stay with the house: it is never
 *     offered Publish (Adminium marks it; one sent before the switch last went on, `reviews_public_since`, too).
 *   - How new reviews go out: each checked first (every install starts so: no seed row can be written for a new
 *     house), published at once with the flagged ones held, or published at once. A one-time note offers the second
 *     until a manager answers it. Why a review waits is Adminium's (its filter's codes): a hold, or advice.
 *   - Delete, for good, with a reason from the same list: only for Adminium's Super Admin and Admin (`reviews.delete`).
 *   - The "review us elsewhere" link: an https address, offered to a guest once their review is sent.
 *
 * A room type's average is Forms' own count and sum of its published stars, divided for reading.
 */
import { Eye, EyeOff, Info, Mail, MessageSquare, Star } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import type { ReviewSettings } from "../data/ports.ts";
import { type Id, type Row, yes } from "../data/wire.ts";
import { num, tagOf } from "../app/fmt.ts";
import { key, locale, tr, trCount } from "../i18n/tr.ts";
import { keptPrivate, modeOf, RvDeleteButton, RvDeleteForm, RvHeldNote, RvModeChoice, RvModeNote, type RvHold, type RvMode, type RvParts, type RvReason, type RvStaffKey, type RvStaffWords } from "../reviews-module/index.ts";

import "./skinPane.css";
import "./reviewsPane.css";

export type ReviewTab = "waiting" | "published" | "hidden";

/** Forms' reasons to hide a review (1.0.34), by its words for them. Never its stars. */
export const HIDE_REASONS: readonly (readonly [reason: string, words: () => string])[] = [
  ["abusive", () => tr("Abusive or offensive")],
  ["names-someone", () => tr("Names another person")],
  ["not-about-us", () => tr("Not about us")],
  ["looks-fake", () => tr("Looks fake")],
  // The guest asked to have it taken down (the review page names the house's address for it).
  ["author-asked", () => tr("The author asked")],
];

/** The module's staff words, by the house's English sentence for each (`|`: its plural forms). */
export const RV_STAFF_WORDS: Record<RvStaffKey, string> = {
  "mode.label": key("How new reviews go out"),
  "mode.check": key("Check each one first"),
  "mode.checkHint": key("Every review waits until a manager publishes it."),
  "mode.hold": key("Publish at once, hold flagged ones"),
  "mode.holdHint": key("A review goes on the guest site as it is sent. One the filter flags (abuse, a phone number, a web address, copied words, shouting) waits for a manager."),
  "mode.open": key("Publish at once, no filter"),
  "mode.openHint": key("Every review goes on the guest site as it is sent. Web and e-mail addresses are still refused."),
  "mode.applies": key("A change applies to reviews sent after it. Reviews already waiting stay waiting."),
  "note.title": key("Reviews can now go up at once"),
  "note.body": key("The house checks every review first. You can publish them as they are sent instead, and hold only the ones the filter flags."),
  "note.switch": key("Publish at once, hold flagged ones"),
  "note.keep": key("Keep checking each first"),
  "held.held": key("Held for a manager: {what}."),
  "held.advice": key("The filter found {what}. Check before you publish."),
  "held.siteOff": key("Sent while the site showed no reviews: it stays with you and can't be published."),
  "held.notAllowed": key("The guest didn't say it may be shown: it stays with you and can't be published."),
  "held.abuse": key("a swear word or abuse"),
  "held.webAddress": key("a web address"),
  "held.phone": key("a phone number"),
  "held.copied": key("the same words as another guest's review"),
  "held.shouting": key("shouting"),
  "held.nameAbuse": key("abuse in the name"),
  "delete.open": key("Delete"),
  "delete.title": key("Delete this review for good"),
  "delete.why": key("Why delete it?"),
  "delete.cantUndo": key("This can't be undone. The review leaves the stars and the count, and this stay can't be reviewed again."),
  "delete.err": key("Choose a reason first."),
  "delete.confirm": key("Delete for good"),
  "delete.cancel": key("Cancel"),
  "reason.abusive": key("Abusive or offensive"),
  "reason.namesSomeone": key("Names another person"),
  "reason.notAboutUs": key("Not about us"),
  "reason.looksFake": key("Looks fake"),
  "reason.authorAsked": key("The author asked"),
};

/** The module's staff words in the desk's language: a count picks the plural form. */
export const rvStaffWords: RvStaffWords = (k, vars, count) => (count === undefined ? tr(RV_STAFF_WORDS[k], vars) : trCount(RV_STAFF_WORDS[k], count, vars));

/** The desk's own classes for the module's staff parts. */
const PARTS: RvParts = {
  button: "wh-sk-btn",
  primary: "wh-rvp-primary",
  danger: "wh-rvp-danger",
  note: "wh-sk-note",
  warn: "wh-rvp-warn",
  hint: "wh-sk-hint",
  title: "wh-rvp-title",
  strong: "wh-rvp-strong",
  fieldset: "wh-sk-fieldset",
  check: "wh-rvp-reason",
  error: "wh-sk-err",
  buttons: "wh-rvp-moves",
};

export interface ReviewsPaneVals {
  settings: Readonly<Record<string, unknown>> | null;
  /** A manager, on a door that can write them. */
  mayEdit: boolean;
  houseName: string;
  /** The room types' names, by id: what a review is about. */
  typeName: (id: string) => string;
  read: () => Promise<{ reviews: Row[]; totals: Row[] } | null>;
  /** Why each of these reviews waits, as Adminium's filter found it: none for one it keeps no note of. */
  holds: (ids: readonly string[]) => Promise<Map<string, RvHold>>;
  /** Whether this person may delete a review for good (Adminium's Super Admin and Admin). */
  mayDelete: () => Promise<boolean>;
  deleteReview: (id: Id, reason: RvReason) => Promise<boolean>;
  saveReview: (id: Id, values: { state?: "published" | "hidden"; hide_reason?: string | null; reply?: string | null }) => Promise<boolean>;
  saveSettings: (values: ReviewSettings) => Promise<boolean>;
  /** The stay a review is of, opened at the desk. */
  openStay: (id: string) => void;
}

const text = (v: unknown): string | null => (v === null || v === undefined || String(v).trim() === "" ? null : String(v));

/**
 * Whether a review may be published: the site shows reviews, and it was sent after they last went on (an empty
 * stamp: on since the install). The safe side: a review from an earlier "on" spell loses Publish too.
 */
export function mayPublish(settings: Readonly<Record<string, unknown>> | null, review: Row): boolean {
  if (settings === null || no(settings["reviews_public"])) return false;
  const since = text(settings["reviews_public_since"]);
  if (since === null) return true;
  const at = text(review["submitted_at"]);
  return at !== null && Date.parse(at) >= Date.parse(since);
}

/** Which tab a review is on: Forms' own state. */
export const tabOf = (review: Row): ReviewTab => (review["state"] === "published" ? "published" : review["state"] === "hidden" ? "hidden" : "waiting");

/** A yes/no read as said "no": false, or 0 as SQLite and MySQL answer it. Empty is not a no. */
const no = (value: unknown): boolean => value === false || value === 0;

/** A link that may be offered to guests: https, or nothing. */
export const okReviewLink = (typed: string): boolean => typed.trim() === "" || /^https:\/\/[^\s/?#]+\.[^\s]+$/i.test(typed.trim());

const day = (at: unknown): string => {
  const t = Date.parse(String(at ?? ""));
  return Number.isNaN(t) ? "" : new Intl.DateTimeFormat(tagOf(), { day: "numeric", month: "short", year: "numeric" }).format(t);
};

/** Whether the one-time note about publishing at once shows: still checking each first, and never answered. */
export const noteDue = (settings: Readonly<Record<string, unknown>> | null): boolean => settings !== null && modeOf(settings["reviews_publish"]) === "check" && text(settings["reviews_publish_asked"]) === null;

export function ReviewsPane(vals: ReviewsPaneVals) {
  const { settings, read, holds: readHolds, mayDelete: askDelete } = vals;
  const [rows, setRows] = useState<{ reviews: Row[]; totals: Row[] } | null | undefined>(undefined);
  const [holds, setHolds] = useState<Map<string, RvHold>>(new Map());
  const [mayDelete, setMayDelete] = useState(false);
  const [tab, setTab] = useState<ReviewTab>("waiting");
  const load = useCallback(() => {
    read().then(
      (got) => {
        setRows(got);
        // Why each waits (and why one never can go up): advice only, so a read that fails leaves none.
        const ids = (got?.reviews ?? []).filter((r) => tabOf(r) !== "published").map((r) => String(r["id"]));
        if (ids.length > 0) readHolds(ids).then(setHolds, () => setHolds(new Map()));
      },
      () => setRows(null),
    );
  }, [read, readHolds]);
  useEffect(load, [load]);
  useEffect(() => {
    let live = true;
    askDelete().then(
      (may) => live && setMayDelete(may),
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [askDelete]);
  const list = (rows?.reviews ?? []).filter((r) => tabOf(r) === tab);
  const tabs: [ReviewTab, string][] = [
    ["waiting", tr("Waiting")],
    ["published", tr("Published")],
    ["hidden", tr("Hidden")],
  ];
  return (
    <section className="wh-sk wh-rvp" aria-labelledby="wh-rvp-h1">
      <h1 id="wh-rvp-h1" className="wh-sk-h1">
        {tr("Reviews")}
      </h1>
      <div className="wh-sk-stack">
        {settings !== null && !yes(settings["reviews_on"]) ? (
          <p className="wh-sk-note" role="note">
            <Mail size={15} aria-hidden="true" />
            <span>
              <strong>{tr("The house doesn't ask for reviews yet")}</strong> {tr("Turn on “Ask guests for a review” below: the day after a guest leaves, they get one e-mail asking how their stay was, and one reminder.")}
            </span>
          </p>
        ) : null}
        {vals.mayEdit && noteDue(settings) ? <ModeNote {...vals} /> : null}
        <SettingsCard {...vals} />
        {settings !== null && no(settings["reviews_public"]) ? (
          <p className="wh-sk-note">
            <Info size={15} aria-hidden="true" />
            <span>{tr("The site shows no reviews, so none can be published. You can still read them and reply.")}</span>
          </p>
        ) : null}
        {rows === null ? (
          <p className="wh-sk-hint">{tr("Reviews are kept by Forms & surveys. Turn it on for the hotel to read them here.")}</p>
        ) : (
          <>
            <div role="tablist" aria-label={tr("Reviews")} className="wh-rvp-tabs">
              {tabs.map(([key, label]) => (
                <button key={key} type="button" role="tab" id={`wh-rvp-tab-${key}`} aria-selected={tab === key} aria-controls="wh-rvp-panel" className="wh-rvp-tab" onClick={() => setTab(key)}>
                  {label}
                  <span className="wh-rvp-count">{(rows?.reviews ?? []).filter((r) => tabOf(r) === key).length}</span>
                </button>
              ))}
            </div>
            <div role="tabpanel" id="wh-rvp-panel" aria-labelledby={`wh-rvp-tab-${tab}`} className="wh-sk-stack">
              {rows === undefined ? <p className="wh-sk-hint">{tr("Loading")}</p> : list.length === 0 ? <p className="wh-sk-hint">{tr("Nothing here.")}</p> : null}
              {list.map((r) => (
                <ReviewCard key={String(r["id"])} review={r} totals={rows?.totals ?? []} hold={holds.get(String(r["id"]))} mayDelete={mayDelete} vals={vals} onSaved={load} />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

/** The one-time note: the house checks each review first, and may publish them at once instead. Either answer ends it. */
function ModeNote({ saveSettings }: ReviewsPaneVals) {
  const [busy, setBusy] = useState(false);
  return (
    <RvModeNote
      say={rvStaffWords}
      parts={PARTS}
      busy={busy}
      onChoose={(mode) => {
        setBusy(true);
        void saveSettings({ reviews_publish: mode, reviews_publish_asked: new Date().toISOString() }).finally(() => setBusy(false));
      }}
    />
  );
}

function SettingsCard({ settings, mayEdit, saveSettings }: ReviewsPaneVals) {
  const [link, setLink] = useState(text(settings?.["review_link"]) ?? "");
  const [busy, setBusy] = useState(false);
  useEffect(() => setLink(text(settings?.["review_link"]) ?? ""), [settings]);
  if (settings === null) return null;
  const on = yes(settings["reviews_on"]);
  const shown = !no(settings["reviews_public"]);
  const linkOk = okReviewLink(link);
  const save = async (values: Parameters<ReviewsPaneVals["saveSettings"]>[0]) => {
    setBusy(true);
    await saveSettings(values);
    setBusy(false);
  };
  return (
    <section className="wh-sk-card" aria-labelledby="wh-rvp-set-h">
      <h2 id="wh-rvp-set-h">{tr("Asking and showing")}</h2>
      <div className="wh-sk-switch-row">
        <span>
          <span id="wh-rvp-on" className="wh-rvp-strong">
            {tr("Ask guests for a review")}
          </span>
          <span className="wh-sk-hint">{tr("The day after a guest leaves, they get one e-mail asking how their stay was, and one reminder 4 days later if no review came. A booking taken at the desk is asked only when you ticked “Told about the review e-mail”. Nobody who said no is asked.")}</span>
        </span>
        <Switch on={on} labelledBy="wh-rvp-on" disabled={!mayEdit || busy} onChange={(next) => void save({ reviews_on: next })} />
      </div>
      <div className="wh-sk-switch-row">
        <span>
          <span id="wh-rvp-public" className="wh-rvp-strong">
            {tr("Show reviews on the guest site")}
          </span>
          <span className="wh-sk-hint">{tr("Off: the site shows no reviews and no stars, not even through its public key, and a review sent while it is off is never published.")}</span>
        </span>
        <Switch on={shown} labelledBy="wh-rvp-public" disabled={!mayEdit || busy} onChange={(next) => void save({ reviews_public: next })} />
      </div>
      <RvModeChoice value={modeOf(settings["reviews_publish"])} onChange={(mode: RvMode) => void save({ reviews_publish: mode })} say={rvStaffWords} parts={PARTS} disabled={!mayEdit || busy} name="wh-rvp-mode" />
      <div className="wh-sk-field">
        <label htmlFor="wh-rvp-link" className="wh-rvp-strong">
          {tr("“Review us on Google” link")}
        </label>
        <div className="wh-sk-rowfield">
          <input id="wh-rvp-link" className="wh-sk-input" dir="ltr" inputMode="url" value={link} disabled={!mayEdit} aria-invalid={!linkOk} aria-describedby="wh-rvp-link-hint" onChange={(e) => setLink(e.target.value)} />
          <button type="button" className="wh-sk-btn" disabled={!mayEdit || busy || !linkOk || link.trim() === (text(settings["review_link"]) ?? "")} onClick={() => void save({ review_link: link.trim() === "" ? null : link.trim() })}>
            {tr("Save")}
          </button>
        </div>
        <span id="wh-rvp-link-hint" className={linkOk ? "wh-sk-hint" : "wh-sk-err"}>
          {linkOk ? tr("An https address, or leave it empty.") : tr("Use an address that starts with https://")}
        </span>
      </div>
    </section>
  );
}

function Switch({ on, labelledBy, disabled, onChange }: { on: boolean; labelledBy: string; disabled?: boolean; onChange: (on: boolean) => void }) {
  return (
    <button type="button" role="switch" className="wh-sk-switch" aria-checked={on} aria-labelledby={labelledBy} disabled={disabled} onClick={() => onChange(!on)}>
      <span className="wh-sk-switch-knob" aria-hidden="true" />
    </button>
  );
}

function ReviewCard({ review, totals, hold, mayDelete, vals, onSaved }: { review: Row; totals: Row[]; hold: RvHold | undefined; mayDelete: boolean; vals: ReviewsPaneVals; onSaved: () => void }) {
  const [replying, setReplying] = useState(false);
  const [hiding, setHiding] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const deleteButton = useRef<HTMLSpanElement>(null);
  const [why, setWhy] = useState<string | null>(null);
  const [draft, setDraft] = useState(text(review["reply"]) ?? "");
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const replyButton = useRef<HTMLButtonElement>(null);
  const id = String(review["id"]);
  const stars = Number(review["stars"] ?? 0);
  const about = text(review["about_key"]);
  const sum = totals.find((t) => text(t["about_key"]) === about);
  const count = Number(sum?.["count"] ?? 0);
  const avg = count === 0 ? null : Number(sum?.["sum"] ?? 0) / count;
  const state = tabOf(review);
  const reason = text(review["hide_reason"]);
  // Never one Adminium marked as taken private; nor, by the house's own stamp, one sent before the site last showed reviews.
  const publishable = mayPublish(vals.settings, review) && !keptPrivate(hold);
  const sentPrivate = hold === undefined && vals.settings !== null && !no(vals.settings["reviews_public"]) && !mayPublish(vals.settings, review);
  const stay = text(review["subject_key"]);
  const rid = `wh-rvp-reply-${id}`;
  const move = async (values: Parameters<ReviewsPaneVals["saveReview"]>[1]) => {
    setBusy(true);
    const ok = await vals.saveReview(review["id"] as Id, values);
    setBusy(false);
    if (ok) onSaved();
    return ok;
  };
  const closeReply = () => {
    setReplying(false);
    setError(false);
    replyButton.current?.focus();
  };
  return (
    <article className="wh-sk-card wh-rvp-card" aria-labelledby={`wh-rvp-about-${id}`}>
      <div className="wh-rvp-head">
        <div>
          <div id={`wh-rvp-about-${id}`} className="wh-rvp-strong">
            {(about === null ? null : vals.typeName(about)) ?? text(review["about_name"]) ?? ""}
          </div>
          <div className="wh-sk-hint">{avg === null ? tr("No published reviews yet") : tr("Average {avg} from {n} published review|Average {avg} from {n} published reviews", { avg: num(Math.round(avg * 10) / 10), n: count })}</div>
        </div>
        <span className="wh-rvp-stars" role="img" aria-label={tr("{n} star out of 5|{n} stars out of 5", { n: stars })}>
          {[1, 2, 3, 4, 5].map((n) => (
            <Star key={n} size={16} aria-hidden="true" data-on={n <= stars || undefined} />
          ))}
        </span>
      </div>
      {text(review["title"]) === null ? null : <div className="wh-rvp-strong" dir="auto">{text(review["title"])}</div>}
      {text(review["body"]) === null ? null : <p className="wh-rvp-body" dir="auto">{text(review["body"])}</p>}
      <div className="wh-sk-hint">
        <bdi>{text(review["shown_name"]) ?? tr("A guest")}</bdi> · {day(review["submitted_at"])}
        {stay === null ? null : (
          <>
            {" · "}
            <button type="button" className="wh-rvp-link" onClick={() => vals.openStay(stay)}>
              {tr("Open the stay")}
            </button>
          </>
        )}
      </div>
      {state === "hidden" && reason !== null ? (
        <p className="wh-sk-note">
          <EyeOff size={15} aria-hidden="true" />
          <span>{tr("Hidden · {reason}", { reason: HIDE_REASONS.find(([r]) => r === reason)?.[1]() ?? reason })}</span>
        </p>
      ) : null}
      {state === "published" ? null : <RvHeldNote hold={hold} say={rvStaffWords} locale={locale()} parts={PARTS} />}
      {sentPrivate && state !== "published" ? (
        <p className="wh-sk-note">
          <Info size={15} aria-hidden="true" />
          <span>{tr("Sent while the site showed no reviews: it stays with you and can't be published.")}</span>
        </p>
      ) : null}
      {text(review["reply"]) !== null && !replying ? (
        <div className="wh-rvp-reply">
          <div className="wh-rvp-strong">{tr("Reply from {house}", { house: vals.houseName })}</div>
          {text(review["reply"])}
        </div>
      ) : null}
      {replying ? (
        <div className="wh-sk-field" onKeyDown={(e) => e.key === "Escape" && closeReply()}>
          <label htmlFor={rid} className="wh-rvp-strong">
            {tr("Your reply")}
          </label>
          <textarea id={rid} className="wh-sk-input" rows={3} autoFocus value={draft} aria-invalid={error} aria-describedby={error ? `${rid}-err` : undefined} onChange={(e) => setDraft(e.target.value)} />
          {error ? (
            <span id={`${rid}-err`} className="wh-sk-err">
              {tr("Write a reply first.")}
            </span>
          ) : null}
          <div className="wh-rvp-moves">
            <button
              type="button"
              className="wh-sk-btn wh-rvp-primary"
              disabled={busy}
              onClick={() => {
                if (draft.trim() === "") {
                  setError(true);
                  return;
                }
                void move({ reply: draft.trim() }).then((ok) => ok && closeReply());
              }}
            >
              {tr("Post the reply")}
            </button>
            <button type="button" className="wh-sk-btn" onClick={closeReply}>
              {tr("Cancel")}
            </button>
          </div>
        </div>
      ) : null}
      {hiding ? (
        <fieldset className="wh-sk-fieldset wh-sk-tight">
          <legend className="wh-rvp-strong">{tr("Why hide it?")}</legend>
          {HIDE_REASONS.map(([r, words]) => (
            <label key={r} className="wh-rvp-reason">
              <input type="radio" className="wh-sk-radio" name={`wh-rvp-why-${id}`} checked={why === r} onChange={() => setWhy(r)} />
              {words()}
            </label>
          ))}
          <div className="wh-rvp-moves">
            <button type="button" className="wh-sk-btn wh-rvp-primary" disabled={busy || why === null} onClick={() => void move({ state: "hidden", hide_reason: why }).then((ok) => ok && setHiding(false))}>
              {tr("Hide it")}
            </button>
            <button type="button" className="wh-sk-btn" onClick={() => setHiding(false)}>
              {tr("Cancel")}
            </button>
          </div>
        </fieldset>
      ) : null}
      {deleting ? (
        <div className="wh-rvp-delete" role="group" aria-labelledby={`wh-rvp-del-${id}`} aria-describedby={`wh-rvp-del-${id}-undo`}>
          <RvDeleteForm
            say={rvStaffWords}
            parts={PARTS}
            busy={busy}
            headingId={`wh-rvp-del-${id}`}
            heading="h3"
            onCancel={() => {
              setDeleting(false);
              // Back on the button that opened it, once it is drawn again.
              requestAnimationFrame(() => deleteButton.current?.querySelector("button")?.focus());
            }}
            onDelete={async (why) => {
              setBusy(true);
              const ok = await vals.deleteReview(review["id"] as Id, why);
              setBusy(false);
              if (ok) onSaved();
            }}
          />
        </div>
      ) : null}
      {vals.mayEdit ? (
        <div className="wh-rvp-moves">
          {state !== "published" && publishable ? (
            <button type="button" className="wh-sk-btn wh-rvp-primary" disabled={busy} onClick={() => void move({ state: "published" })}>
              <Eye size={15} aria-hidden="true" />
              {state === "hidden" ? tr("Show it again") : tr("Publish")}
            </button>
          ) : null}
          {state !== "hidden" && !hiding ? (
            <button type="button" className="wh-sk-btn" disabled={busy} aria-expanded={false} onClick={() => setHiding(true)}>
              <EyeOff size={15} aria-hidden="true" />
              {tr("Hide")}
            </button>
          ) : null}
          <button ref={replyButton} type="button" className="wh-sk-btn" aria-expanded={replying} aria-controls={replying ? rid : undefined} onClick={() => setReplying(true)}>
            <MessageSquare size={15} aria-hidden="true" />
            {tr("Reply")}
          </button>
          {mayDelete && !deleting ? (
            <span ref={deleteButton} className="wh-rvp-del-open">
              <RvDeleteButton say={rvStaffWords} parts={PARTS} busy={busy} onClick={() => setDeleting(true)} />
            </span>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}
