/**
 * EDITORIAL'S DRAWINGS OF THE HOUSE'S SLOTS: the family's magazine skin,
 * redrawn for a house (comp `Wren House Looks`, its `[data-skin=editorial]`
 * frames).
 *
 *   header        a rule above and below, the name in Fraunces with its line
 *                 in small caps, no bird; the nav as words, the current one
 *                 underlined; the theme switch
 *   footer        a heavy rule, the name large, the house's line, its links and
 *                 the language switch
 *   home.hero     the mark in small caps, the name as a headline, the house's
 *                 words under it; no picture (the comp's rule: no gradients)
 *   home.story    "The house" as a column under a rule, its kinds as a ruled list
 *   home.morning  the morning as a column, the breakfast line
 *   home.visit    finding the house as a column, a link to Find us
 *   home.rooms    the rooms as a numbered contents list, each with its "from"
 *   room.card     a room without a box: a rule, the name, the words, what it has
 *                 between rules, the figures in the house's mono face
 *
 * Each reads only its props (`../../skin/props.ts`) and the page's own
 * controls (`Host`); the figures stay in the house's mono face.
 */
import { Fragment, type ComponentType } from "react";

import { trx } from "../../dom.tsx";
import { useFollow, useValues } from "../../skin/context.ts";
import { Host } from "../../skin/hosts.tsx";
import type { SlotId, SlotProps } from "../../skin/props.ts";
import { AnnouncementLine, BrandLink, Breakfast, Go, OwnLines } from "../parts.tsx";

export { EDITORIAL_LOOK } from "../looks.ts";

function Announcement(props: SlotProps["announcement"]) {
  return <AnnouncementLine {...props} prefix="ed" />;
}

function Header({ brand }: SlotProps["header"]) {
  return (
    <header className="ed-header">
      <div className="ed-header-in">
        <BrandLink brand={brand} prefix="ed" mark={false} />
        <Host id="nav" />
        <Host id="theme" />
      </div>
    </header>
  );
}

function Footer({ brand, line, links, lines, social }: SlotProps["footer"]) {
  return (
    <footer className="ed-footer">
      <div className="ed-footer-in">
        <div className="ed-foot-col">
          <p className="ed-foot-name">{brand.name}</p>
          {brand.tagline === null ? null : <p className="ed-foot-tagline">{brand.tagline}</p>}
        </div>
        <div className="ed-foot-col">
          {lines.length === 0 ? <p className="ed-foot-line">{line}</p> : null}
          <OwnLines lines={lines} social={social} prefix="ed" />
          {links.map((l) => (
            <Go key={l.to} link={l} className="ed-foot-link" />
          ))}
        </div>
        <div className="ed-foot-end">
          <Host id="language" />
        </div>
      </div>
    </footer>
  );
}

function Hero({ title, sub, mark }: SlotProps["home.hero"]) {
  const v = useValues();
  return (
    <div className="ed-hero">
      <p className="ed-hero-mark">{mark}</p>
      <h1 className="ed-hero-title" style={{ fontSize: v.heroSize }}>
        {title}
      </h1>
      <p className="ed-hero-line">{sub}</p>
    </div>
  );
}

function Story({ text, kinds, t }: SlotProps["home.story"]) {
  return (
    <section className="ed-col">
      <h3 className="ed-col-h">{t.title}</h3>
      <p className="ed-col-p">{text}</p>
      <ul className="ed-kinds">
        {kinds.map((k, i) => (
          <li key={i} className="ed-kind">
            <span>{k.name}</span>
            <span className="ed-figure">{k.count}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Morning({ text, fromPrice, t }: SlotProps["home.morning"]) {
  return (
    <section className="ed-col">
      <h3 className="ed-col-h">{t.title}</h3>
      <p className="ed-col-p">{text}</p>
      <Breakfast fromPrice={fromPrice} className="ed-col-small" priceClass="ed-figure" />
    </section>
  );
}

function Visit({ text, more, t }: SlotProps["home.visit"]) {
  return (
    <section className="ed-col">
      <h3 className="ed-col-h">{t.title}</h3>
      <p className="ed-col-p">{text}</p>
      <Go link={more} className="ed-more" />
    </section>
  );
}

function Rooms({ items, all, t }: SlotProps["home.rooms"]) {
  const follow = useFollow();
  if (items.length === 0) return null;
  return (
    <section className="ed-rooms" aria-labelledby="ed-rooms-h">
      <h2 id="ed-rooms-h" className="ed-rooms-h">
        {t.title}
      </h2>
      <ol className="ed-rooms-list">
        {items.map((r, i) => (
          <li key={r.to} className="ed-rooms-item">
            <span className="ed-rooms-n" aria-hidden="true">
              {String(i + 1).padStart(2, "0")}
            </span>
            <div className="ed-rooms-words">
              <button type="button" onClick={() => follow(r.to)} className="ed-rooms-name">
                {r.name}
              </button>
              <span className="ed-rooms-meta">
                {r.sleepsLine} · {r.countLine}
              </span>
            </div>
            <span className="ed-rooms-from">{trx("from {price} a night", { price: <span className="ed-figure">{r.fromPrice}</span> })}</span>
          </li>
        ))}
      </ol>
      <Go link={all} className="ed-more" />
    </section>
  );
}

function RoomCard({ item: r, t }: SlotProps["room.card"]) {
  const follow = useFollow();
  return (
    <article className="ed-room">
      <div className="ed-room-head">
        <h2 className="ed-room-name">{r.name}</h2>
        <span className="ed-room-code">{r.code}</span>
      </div>
      <p className="ed-room-sleeps">
        {r.sleepsLine} · {r.countLine}
      </p>
      <p className="ed-room-long">{r.long}</p>
      <ul className="ed-room-has">
        {r.has.map((h, i) => (
          <Fragment key={i}>
            <li className="ed-room-has-item">{h.label}</li>
          </Fragment>
        ))}
      </ul>
      <p className="ed-room-where">
        <span>{r.floors}</span> <span className="ed-figure">{r.numbers}</span>
      </p>
      <div className="ed-room-foot">
        <div>
          <p className="ed-room-from">{trx("from {price} a night", { price: <span className="ed-room-price">{r.fromPrice}</span> })}</p>
          <p className="ed-room-note">{r.fromNote}</p>
        </div>
        <div className="ed-room-act">
          {r.openNote === null ? null : <span className="ed-room-open">{r.openNote}</span>}
          <button type="button" onClick={() => follow(r.to)} className="ed-room-look">
            {t.look}
          </button>
        </div>
      </div>
    </article>
  );
}

/** Editorial's drawing of each slot it redraws: every slot of the house's. */
export const EDITORIAL: { readonly [K in SlotId]?: ComponentType<SlotProps[K]> } = {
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
