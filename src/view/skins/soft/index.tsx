/**
 * SOFT'S DRAWINGS OF THE HOUSE'S SLOTS: the family's gentle skin, redrawn for
 * a house (comp `Wren House Looks`, its `[data-skin=soft]` frames).
 *
 *   header        the nav as pills at the start, the house's name centred in
 *                 the script face (32 px, never under), the theme switch at the
 *                 end; on a phone the name on its own row above them
 *   footer        a rounded panel: the name, the house's line, its links and
 *                 the language switch
 *   home.hero     the name in the script face, centred, the house's words, a
 *                 rounded tile with the bird (no picture of its own)
 *   home.story    a rounded card, the kinds of room as sage pills
 *   home.morning  a rounded card, the breakfast line
 *   home.visit    a card on the sage, a link to Find us
 *   home.rooms    rounded room cards, each tile in the room's own colour
 *   room.card     a rounded card, its tile on top, what it has as pills
 *
 * Each reads only its props (`../../skin/props.ts`) and the page's own
 * controls (`Host`); the figures stay in the house's mono face.
 */
import { Fragment, type ComponentType } from "react";

import { tintOf } from "../../../app/world.ts";
import { trx } from "../../dom.tsx";
import { useFollow, useValues } from "../../skin/context.ts";
import { Host } from "../../skin/hosts.tsx";
import type { SlotId, SlotProps } from "../../skin/props.ts";
import { AnnouncementLine, BrandLink, Breakfast, Glyph, Go, OwnLines } from "../parts.tsx";

export { SOFT_LOOK } from "../looks.ts";

function Announcement(props: SlotProps["announcement"]) {
  return <AnnouncementLine {...props} prefix="sf" on="accent-2" />;
}

function Header({ brand }: SlotProps["header"]) {
  return (
    <header className="sf-header">
      <div className="sf-header-in">
        <div className="sf-header-start">
          <Host id="nav" />
        </div>
        <BrandLink brand={brand} prefix="sf" mark={false} tagline={false} />
        <div className="sf-header-end">
          <Host id="theme" />
        </div>
      </div>
    </header>
  );
}

function Footer({ brand, line, links, lines, social }: SlotProps["footer"]) {
  return (
    <footer className="sf-footer">
      <div className="sf-footer-in">
        <p className="sf-foot-name">{brand.name}</p>
        {brand.tagline === null ? null : <p className="sf-foot-tagline">{brand.tagline}</p>}
        {lines.length === 0 ? <p className="sf-foot-line">{line}</p> : null}
        <OwnLines lines={lines} social={social} prefix="sf" />
        <div className="sf-foot-row">
          {links.map((l) => (
            <Go key={l.to} link={l} className="sf-foot-link" />
          ))}
          <Host id="language" />
        </div>
      </div>
    </footer>
  );
}

function Hero({ title, sub, mark }: SlotProps["home.hero"]) {
  const v = useValues();
  return (
    <div className="sf-hero">
      <div className="sf-hero-words">
        <h1 className="sf-hero-title" style={{ fontSize: v.heroSize }}>
          {title}
        </h1>
        <p className="sf-hero-line">{sub}</p>
        <p className="sf-hero-mark">{mark}</p>
      </div>
      <Glyph name="bird" className="sf-hero-tile" />
    </div>
  );
}

function Story({ text, kinds, t }: SlotProps["home.story"]) {
  return (
    <section className="sf-card">
      <Glyph name="house" className="sf-card-icon" />
      <h3 className="sf-card-h">{t.title}</h3>
      <p className="sf-card-p">{text}</p>
      <ul className="sf-pills">
        {kinds.map((k, i) => (
          <li key={i} className="sf-pill">
            {k.name} <span className="sf-figure">{k.count}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Morning({ text, fromPrice, t }: SlotProps["home.morning"]) {
  return (
    <section className="sf-card">
      <Glyph name="sunrise" className="sf-card-icon" />
      <h3 className="sf-card-h">{t.title}</h3>
      <p className="sf-card-p">{text}</p>
      <Breakfast fromPrice={fromPrice} className="sf-card-small" priceClass="sf-figure" />
    </section>
  );
}

function Visit({ text, more, t }: SlotProps["home.visit"]) {
  return (
    <section className="sf-card sf-card--sage">
      <Glyph name="map-pin" className="sf-card-icon" />
      <h3 className="sf-card-h">{t.title}</h3>
      <p className="sf-card-p">{text}</p>
      <Go link={more} className="sf-sage-link" />
    </section>
  );
}

function Rooms({ items, all, t }: SlotProps["home.rooms"]) {
  const follow = useFollow();
  if (items.length === 0) return null;
  return (
    <section className="sf-rooms" aria-labelledby="sf-rooms-h">
      <h2 id="sf-rooms-h" className="sf-rooms-h">
        {t.title}
      </h2>
      <ul className="sf-rooms-list">
        {items.map((r) => (
          <li key={r.to} className="sf-rooms-item">
            <span className="sf-tile" style={{ background: tintOf(r.color) }} aria-hidden="true">
              <Glyph name={r.icon} className="sf-tile-icon" />
            </span>
            <button type="button" onClick={() => follow(r.to)} className="sf-rooms-name">
              {r.name}
            </button>
            <span className="sf-rooms-meta">{r.sleepsLine}</span>
            <span className="sf-rooms-from">{trx("from {price} a night", { price: <span className="sf-figure">{r.fromPrice}</span> })}</span>
          </li>
        ))}
      </ul>
      <div className="sf-rooms-all">
        <Go link={all} className="sf-button" />
      </div>
    </section>
  );
}

function RoomCard({ item: r, t }: SlotProps["room.card"]) {
  const follow = useFollow();
  return (
    <article className="sf-room">
      <span className="sf-room-tile" style={{ background: tintOf(r.color) }} aria-hidden="true">
        <Glyph name={r.icon} className="sf-tile-icon" />
      </span>
      <div className="sf-room-body">
        <div className="sf-room-head">
          <h2 className="sf-room-name">{r.name}</h2>
          <span className="sf-room-sleeps">
            {r.sleepsLine} · {r.countLine}
          </span>
        </div>
        <p className="sf-room-long">{r.long}</p>
        <ul className="sf-pills">
          {r.has.map((h, i) => (
            <Fragment key={i}>
              <li className="sf-pill">{h.label}</li>
            </Fragment>
          ))}
        </ul>
        <p className="sf-room-where">
          <span>{r.floors}</span> <span className="sf-figure">{r.numbers}</span>
        </p>
        <div className="sf-room-foot">
          <div>
            <p className="sf-room-from">{trx("from {price} a night", { price: <span className="sf-room-price">{r.fromPrice}</span> })}</p>
            <p className="sf-room-note">{r.fromNote}</p>
          </div>
          <div className="sf-room-act">
            {r.openNote === null ? null : <span className="sf-room-open">{r.openNote}</span>}
            <button type="button" onClick={() => follow(r.to)} className="sf-button sf-button--accent">
              {t.look}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

/** Soft's drawing of each slot it redraws: every slot of the house's. */
export const SOFT: { readonly [K in SlotId]?: ComponentType<SlotProps[K]> } = {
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
