/**
 * POSTCARD'S DRAWINGS OF THE HOUSE'S SLOTS: Hotel's own skin (comp `Wren
 * House Looks`, its `[data-skin=postcard]` frames). A stay as a postcard home.
 *
 *   header        the bird on a postage stamp, the name in Young Serif, the nav
 *                 with the current one underlined in the accent, the theme switch
 *   footer        a guest book: the name, the house's line, its links, the
 *                 language switch, each on its own ruled line
 *   home.hero     the house's words beside a big postcard (the house's own
 *                 picture in a white border) with a stamp holding the year the
 *                 house opened
 *   home.story    a note on a card, the accent across its top, the kinds of
 *                 room as luggage tags
 *   home.morning  a card with a dashed edge, the breakfast line
 *   home.visit    a luggage label with its hole, a link to Find us
 *   home.rooms    postcards, two to a row: the room's own colour as the picture,
 *                 a stamp with how many it sleeps, the back with its name
 *   room.card     one postcard: picture and stamp, the back with the words,
 *                 what it has as luggage tags, the figures in the house's mono
 *
 * Also the POSTMARK (`Postmark`): on the rules screens a stay is shown
 * on (reserving, the confirmation, one reservation), a round mark beside the
 * stay's card with the house's name, the dates and the nights, drawn from the
 * house's own words, hidden from a screen reader (it repeats what is printed
 * beside it), and only while Postcard is worn.
 *
 * Each reads only its props (`../../skin/props.ts`) and the page's own
 * controls (`Host`); every stamp and postmark is decoration (`aria-hidden`).
 */
import { Fragment, type ComponentType, type ReactNode } from "react";

import { tintOf } from "../../../app/world.ts";
import { trx } from "../../dom.tsx";
import { useFollow, useValues } from "../../skin/context.ts";
import { Host } from "../../skin/hosts.tsx";
import type { SlotId, SlotProps } from "../../skin/props.ts";
import { useWorn } from "../worn.ts";
import { AnnouncementLine, BrandLink, Breakfast, Glyph, Go, TargetLink } from "../parts.tsx";

export { POSTCARD_LOOK } from "../looks.ts";

function Announcement(props: SlotProps["announcement"]) {
  return <AnnouncementLine {...props} prefix="pc" />;
}

function Header({ brand }: SlotProps["header"]) {
  return (
    <header className="pc-header">
      <div className="pc-header-in">
        <BrandLink brand={brand} prefix="pc" />
        <Host id="nav" />
        <Host id="theme" />
      </div>
    </header>
  );
}

function Footer({ brand, line, links, lines, social }: SlotProps["footer"]) {
  return (
    <footer className="pc-footer">
      <div className="pc-footer-in">
        <div>
          <p className="pc-foot-name">{brand.name}</p>
          {brand.tagline === null ? null : <p className="pc-foot-tagline">{brand.tagline}</p>}
        </div>
        <div className="pc-book">
          {lines.length === 0 ? <p className="pc-book-line">{line}</p> : null}
          {lines.map((l, i) => (
            <p key={i} className="pc-book-line">
              {l}
            </p>
          ))}
          {social.map((l) => (
            <div key={l.to} className="pc-book-line">
              <TargetLink link={l} className="pc-foot-link" />
            </div>
          ))}
          {links.map((l) => (
            <div key={l.to} className="pc-book-line">
              <Go link={l} className="pc-foot-link" />
            </div>
          ))}
          <div className="pc-book-line">
            <Host id="language" />
          </div>
        </div>
      </div>
    </footer>
  );
}

/** A postage stamp: a figure on the postbox red, its perforated edge. Decoration only. */
function Stamp({ figure, className }: { figure: string; className?: string }): ReactNode {
  return (
    <span className={className === undefined ? "pc-stamp" : `pc-stamp ${className}`} aria-hidden="true">
      <span className="pc-stamp-n">{figure}</span>
    </span>
  );
}

function Hero({ title, sub, mark, since }: SlotProps["home.hero"]) {
  const v = useValues();
  return (
    <div className="pc-hero">
      <div className="pc-hero-words">
        <p className="pc-hero-mark">{mark}</p>
        <h1 className="pc-hero-title" style={{ fontSize: v.heroSize }}>
          {title}
        </h1>
        <p className="pc-hero-line">{sub}</p>
      </div>
      <div className="pc-postcard pc-hero-card" aria-hidden="true">
        <Glyph name="bird" className="pc-hero-bird" />
        {since === null ? null : <Stamp figure={since} />}
      </div>
    </div>
  );
}

function Story({ text, kinds, t }: SlotProps["home.story"]) {
  return (
    <section className="pc-note">
      <h3 className="pc-note-h">{t.title}</h3>
      <p className="pc-note-p">{text}</p>
      <ul className="pc-tags">
        {kinds.map((k, i) => (
          <li key={i} className="pc-tag">
            {k.name} <span className="pc-figure">×{k.count}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Morning({ text, fromPrice, t }: SlotProps["home.morning"]) {
  return (
    <section className="pc-note pc-note--dashed">
      <h3 className="pc-note-h">{t.title}</h3>
      <p className="pc-note-p">{text}</p>
      <Breakfast fromPrice={fromPrice} className="pc-note-small" priceClass="pc-figure" />
    </section>
  );
}

function Visit({ text, more, t }: SlotProps["home.visit"]) {
  return (
    <section className="pc-label">
      <span className="pc-label-hole" aria-hidden="true" />
      <h3 className="pc-note-h">{t.title}</h3>
      <p className="pc-label-p">{text}</p>
      <Go link={more} className="pc-link" />
    </section>
  );
}

function Rooms({ items, all, t }: SlotProps["home.rooms"]) {
  const follow = useFollow();
  if (items.length === 0) return null;
  return (
    <section className="pc-rooms" aria-labelledby="pc-rooms-h">
      <h2 id="pc-rooms-h" className="pc-rooms-h">
        {t.title}
      </h2>
      <ul className="pc-rooms-list">
        {items.map((r) => (
          <li key={r.to} className="pc-postcard pc-rooms-item">
            <span className="pc-picture" style={{ background: tintOf(r.color) }} aria-hidden="true">
              <Glyph name={r.icon} className="pc-picture-icon" />
              <Stamp figure={r.sleeps} />
            </span>
            <span className="pc-back">
              <button type="button" onClick={() => follow(r.to)} className="pc-rooms-name">
                {r.name}
              </button>
              <span className="pc-back-meta">
                {r.sleepsLine} · {r.countLine}
              </span>
              <span className="pc-back-meta">{trx("from {price} a night", { price: <span className="pc-figure">{r.fromPrice}</span> })}</span>
            </span>
          </li>
        ))}
      </ul>
      <Go link={all} className="pc-link" />
    </section>
  );
}

function RoomCard({ item: r, t }: SlotProps["room.card"]) {
  const follow = useFollow();
  return (
    <article className="pc-postcard pc-room">
      <span className="pc-picture pc-room-picture" style={{ background: tintOf(r.color) }} aria-hidden="true">
        <Glyph name={r.icon} className="pc-picture-icon" />
        <Stamp figure={r.sleeps} />
      </span>
      <div className="pc-room-back">
        <div className="pc-room-head">
          <h2 className="pc-room-name">{r.name}</h2>
          <span className="pc-figure pc-room-code">{r.code}</span>
        </div>
        <p className="pc-room-sleeps">
          {r.sleepsLine} · {r.countLine}
        </p>
        <p className="pc-room-long">{r.long}</p>
        <ul className="pc-tags">
          {r.has.map((h, i) => (
            <Fragment key={i}>
              <li className="pc-tag">{h.label}</li>
            </Fragment>
          ))}
        </ul>
        <p className="pc-room-where">
          <span>{r.floors}</span> <span className="pc-figure">{r.numbers}</span>
        </p>
        <div className="pc-room-foot">
          <div>
            <p className="pc-room-from">{trx("from {price} a night", { price: <span className="pc-room-price">{r.fromPrice}</span> })}</p>
            <p className="pc-room-note">{r.fromNote}</p>
          </div>
          <div className="pc-room-act">
            {r.openNote === null ? null : <span className="pc-figure pc-room-open">{r.openNote}</span>}
            <button type="button" onClick={() => follow(r.to)} className="pc-button">
              {t.look}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

/**
 * The postmark beside a stay's card on a rules screen, while Postcard is worn (else nothing at all, so the house's
 * own pages are as they were): the house's name round the top, the stay's dates (figures) and its nights. Hidden
 * from a screen reader: everything on it is printed beside it.
 */
export function Postmark({ dates, nights, inside = false }: { dates: string; nights: string; inside?: boolean }): ReactNode {
  const worn = useWorn();
  const v = useValues();
  if (worn !== "postcard") return null;
  return (
    <div className={inside ? "pc-postmark pc-postmark--inside" : "pc-postmark"} aria-hidden="true">
      <span className="pc-postmark-wave">
        <span />
        <span />
        <span />
      </span>
      <span className="pc-postmark-ring">
        <span className="pc-postmark-top">{String(v.houseName ?? "").toUpperCase()}</span>
        <span className="pc-postmark-dates">{dates}</span>
        <span className="pc-postmark-n">{nights}</span>
      </span>
    </div>
  );
}

/** Postcard's drawing of each slot it redraws: every slot of the house's. */
export const POSTCARD: { readonly [K in SlotId]?: ComponentType<SlotProps[K]> } = {
  announcement: Announcement,
  header: Header,
  footer: Footer,
  "home.hero": Hero,
  "home.story": Story,
  "home.morning": Morning,
  "home.visit": Visit,
  "home.rooms": Rooms,
  "room.card": RoomCard,
};
