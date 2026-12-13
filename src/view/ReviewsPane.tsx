/**
 * THE DESK'S REVIEWS SCREEN: the house's reviews as Forms & surveys keeps them, read and moved through a
 * manager's own grant: waiting, published, hidden. Publish; hide with a reason from Forms' fixed list (never about
 * stars, and there is no "hide low ratings"); a reply shown under the review as the house's.
 *
 *   - While the house asks nobody ("Ask guests for a review" off, as every install starts: the settings row is the
 *     owner's own), a card says so, and the switch is right below it.
 *   - While the site shows no reviews ("Show reviews on the guest site" off) nothing is published, and a review sent
 *     before the switch last went on (`reviews_public_since`) was promised to stay with the house: it is never offered
 *     Publish. Turning it off says what it does not do yet: reviews already published can still be read through the
 *     site's public key until the next Adminium release; to take one down now, hide it here.
 *   - The "review us elsewhere" link: an https address, offered to a guest once their review is sent.
 *
 * A room type's average is Forms' own count and sum of its published stars, divided for reading.
 */
import { CircleAlert, Eye, EyeOff, Info, Mail, MessageSquare, Star } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { type Id, type Row, yes } from "../data/wire.ts";
import { locale, tr } from "../i18n/tr.ts";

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

export interface ReviewsPaneVals {
  settings: Readonly<Record<string, unknown>> | null;
  /** A manager, on a door that can write them. */
  mayEdit: boolean;
  houseName: string;
  /** The room types' names, by id: what a review is about. */
  typeName: (id: string) => string;
  read: () => Promise<{ reviews: Row[]; totals: Row[] } | null>;
  saveReview: (id: Id, values: { state?: "published" | "hidden"; hide_reason?: string | null; reply?: string | null }) => Promise<boolean>;
  saveSettings: (values: { reviews_on?: boolean; reviews_public?: boolean; review_link?: string | null }) => Promise<boolean>;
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
  return Number.isNaN(t) ? "" : new Intl.DateTimeFormat(locale(), { day: "numeric", month: "short", year: "numeric" }).format(t);
};

export function ReviewsPane(vals: ReviewsPaneVals) {
  const { settings, read } = vals;
  const [rows, setRows] = useState<{ reviews: Row[]; totals: Row[] } | null | undefined>(undefined);
  const [tab, setTab] = useState<ReviewTab>("waiting");
  const load = useCallback(() => {
    read().then(setRows, () => setRows(null));
  }, [read]);
  useEffect(load, [load]);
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
                <ReviewCard key={String(r["id"])} review={r} totals={rows?.totals ?? []} vals={vals} onSaved={load} />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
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
          <span className="wh-sk-hint">{tr("Off: the site shows no reviews and no stars, and a review sent while it is off is never published.")}</span>
        </span>
        <Switch on={shown} labelledBy="wh-rvp-public" disabled={!mayEdit || busy} onChange={(next) => void save({ reviews_public: next })} />
      </div>
      {shown ? null : (
        <p className="wh-sk-note" data-tone="warn" role="note">
          <CircleAlert size={15} aria-hidden="true" />
          <span>{tr("Until the next Adminium release, reviews already published can still be read through the site's public key. To take one down now, hide it below.")}</span>
        </p>
      )}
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

function ReviewCard({ review, totals, vals, onSaved }: { review: Row; totals: Row[]; vals: ReviewsPaneVals; onSaved: () => void }) {
  const [replying, setReplying] = useState(false);
  const [hiding, setHiding] = useState(false);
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
  const publishable = mayPublish(vals.settings, review);
  const keptPrivate = vals.settings !== null && !no(vals.settings["reviews_public"]) && !publishable;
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
          <div className="wh-sk-hint">{avg === null ? tr("No published reviews yet") : tr("Average {avg} from {n} published review|Average {avg} from {n} published reviews", { avg: new Intl.NumberFormat(locale(), { maximumFractionDigits: 1 }).format(avg), n: count })}</div>
        </div>
        <span className="wh-rvp-stars" role="img" aria-label={tr("{n} star out of 5|{n} stars out of 5", { n: stars })}>
          {[1, 2, 3, 4, 5].map((n) => (
            <Star key={n} size={16} aria-hidden="true" data-on={n <= stars || undefined} />
          ))}
        </span>
      </div>
      {text(review["title"]) === null ? null : <div className="wh-rvp-strong">{text(review["title"])}</div>}
      {text(review["body"]) === null ? null : <p className="wh-rvp-body">{text(review["body"])}</p>}
      <div className="wh-sk-hint">
        {text(review["shown_name"]) ?? tr("A guest")} · {day(review["submitted_at"])}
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
      {keptPrivate && state !== "published" ? (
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
        </div>
      ) : null}
    </article>
  );
}
