/**
 * THE HOUSE'S OWN LOOK: its drawing of each slot, from the slot's props.
 *
 * Exactly what the guest side drew before it had slots, element for element,
 * with its styles moved from inline values onto the classes in `../guest.css`
 * (the same declarations, on the same tokens), so a look can restyle them and
 * the house's own pixels stay where they were. What only lays the house out
 * (a padding or a column per width) comes from the screens' values bag, never
 * from a prop. The look's id is `house`; its shown name is the house's own.
 */
import { Fragment, type ComponentType } from "react";

import { tintOf } from "../../app/world.ts";
import { tr } from "../../i18n/tr.ts";
import { Icon, trx } from "../dom.tsx";
import { useFollow, useValues } from "./context.ts";
import { AnnouncementLine, OwnLines } from "../skins/parts.tsx";
import { Host } from "./hosts.tsx";
import type { SlotId, SlotProps } from "./props.ts";

export const HOUSE_LOOK_ID = "house";

function Header({ brand }: SlotProps["header"]) {
  const follow = useFollow();
  return (
    <header className="wh-header">
      <div className="wh-header-in">
        <button onClick={() => follow("home")} className="wh-brand">
          {brand.logo === null ? (
            <span className="wh-brand-mark">
              <span data-icon="bird" className="wh-icon-17"><Icon name={"bird"} /></span>
            </span>
          ) : (
            // The name beside it says whose it is: the picture itself is not read out twice.
            <img className="wh-brand-logo" src={brand.logo.url} alt="" />
          )}
          {" "}
          {brand.tagline === null ? (
            <span className="wh-brand-name">
              {brand.name}
            </span>
          ) : (
            <span className="wh-brand-words">
              <span className="wh-brand-name">{brand.name}</span>
              <span className="wh-brand-tagline">{brand.tagline}</span>
            </span>
          )}
        </button>
        {" "}
        <Host id="nav" />
        {" "}
        <Host id="theme" />
      </div>
    </header>
  );
}

/** The owner's one line, above the header on the house's navy (its words and its link in the accent's own words). */
function Announcement(props: SlotProps["announcement"]) {
  return <AnnouncementLine {...props} prefix="wh" on="accent" />;
}

function Footer({ line, links, lines, social }: SlotProps["footer"]) {
  const follow = useFollow();
  return (
    <footer className="wh-footer">
      <div className="wh-footer-in">
        {lines.length === 0 ? (
          <span className="wh-footer-line">
            {line}
          </span>
        ) : (
          <OwnLines lines={lines} social={[]} prefix="wh" />
        )}
        {social.length === 0 ? null : <OwnLines lines={[]} social={social} prefix="wh" />}
        {" "}
        <div className="wh-footer-end">
          {links.map((l) => (
            <button key={l.to} type="button" onClick={() => follow(l.to)} className="wh-footer-link">
              {l.label}
            </button>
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
    <div className="wh-hero" style={{ padding: v.heroPad, minBlockSize: v.heroH }}>
      <span data-icon="bird" className="wh-hero-bird"><Icon name={"bird"} /></span>
      {" "}
      <span className="wh-hero-mark">
        {mark}
      </span>
      {" "}
      <div className="wh-hero-text">
        <h1 className="wh-hero-title" style={{ fontSize: v.heroSize }}>
          {title}
        </h1>
        {" "}
        <p className="wh-hero-line">
          {sub}
        </p>
      </div>
    </div>
  );
}

function Story({ text, kinds, t }: SlotProps["home.story"]) {
  return (
    <div className="wh-home-card">
      <span className="wh-home-icon">
        <span data-icon="house" className="wh-icon-18"><Icon name={"house"} /></span>
      </span>
      {" "}
      <h3 className="wh-home-h">
        {t.title}
      </h3>
      {" "}
      <p className="wh-home-p">
        {text}
      </p>
      {" "}
      <div className="wh-kinds">
        {kinds.map((k, i) => (
          <Fragment key={i}>
            <span className="wh-kind">
              <span className="wh-kind-dot" style={{ background: k.color }}></span>
              {`${k.name} ×${k.count}`}
            </span>
          </Fragment>
        ))}
      </div>
    </div>
  );
}

function Morning({ text, fromPrice, t }: SlotProps["home.morning"]) {
  const how = fromPrice === null ? "" : tr("{price} per person, per night", { price: fromPrice });
  return (
    <div className="wh-home-card">
      <span className="wh-home-icon">
        <span data-icon="sunrise" className="wh-icon-18"><Icon name={"sunrise"} /></span>
      </span>
      {" "}
      <h3 className="wh-home-h">
        {t.title}
      </h3>
      {" "}
      <p className="wh-home-p">
        {text}
      </p>
      {" "}
      <div className="wh-morning-more">
        {trx("A proper breakfast in the dining room is {how} — add it when you reserve or later on.", { how: <strong className="wh-morning-price">{how}</strong> })}
      </div>
    </div>
  );
}

function Visit({ text, t }: SlotProps["home.visit"]) {
  return (
    <div className="wh-home-card wh-home-card--map">
      <div className="wh-map">
        <span data-icon="map-pin" className="wh-map-pin"><Icon name={"map-pin"} /></span>
      </div>
      {" "}
      <div className="wh-home-body">
        <h3 className="wh-home-h wh-home-h--top">
          {t.title}
        </h3>
        {" "}
        <p className="wh-home-p wh-home-p--last">
          {text}
        </p>
      </div>
    </div>
  );
}

/** The house draws no rooms section on its home page (the Rooms page lists them); a look may. */
function Rooms() {
  return null;
}

function RoomCard({ item: r, t }: SlotProps["room.card"]) {
  const v = useValues();
  const follow = useFollow();
  return (
    <article className="wh-room">
      <div className="wh-room-grid" style={{ gridTemplateColumns: v.roomsCols }}>
        <div className="wh-room-tile" style={{ background: tintOf(r.color) }}>
          <span data-icon={r.icon} className="wh-room-icon"><Icon name={r.icon} /></span>
          {" "}
          <span className="wh-room-tag">
            {r.code}
          </span>
          {" "}
          <span className="wh-room-count">
            {r.countLine}
          </span>
        </div>
        {" "}
        <div className="wh-room-body">
          <div className="wh-room-head">
            <h2 className="wh-room-name">
              {r.name}
            </h2>
            {" "}
            <span className="wh-room-sleeps">
              {r.sleepsLine}
            </span>
          </div>
          {" "}
          <p className="wh-room-long">
            {r.long}
          </p>
          {" "}
          <div className="wh-room-has">
            {r.has.map((h, i) => (
              <Fragment key={i}>
                <span className="wh-room-has-item">
                  <span data-icon={h.icon} className="wh-room-has-icon"><Icon name={h.icon} /></span>
                  {h.label}
                </span>
              </Fragment>
            ))}
          </div>
          {" "}
          <div className="wh-room-where">
            <span className="wh-room-floors">
              {r.floors}
            </span>
            {" "}
            <span className="wh-room-numbers">
              {r.numbers}
            </span>
          </div>
          {" "}
          <div className="wh-room-foot">
            <div>
              <div className="wh-room-from">
                {trx("from {price} a night", { price: <span className="wh-room-price">{r.fromPrice}</span> })}
              </div>
              {" "}
              <div className="wh-room-from-note">
                {r.fromNote}
              </div>
            </div>
            {" "}
            <div className="wh-room-act">
              {r.openNote !== null ? (
                <>
                  <span className="wh-room-open">
                    {r.openNote}
                  </span>
                </>
              ) : null}
              {" "}
              <button onClick={() => follow(r.to)} className="wh-room-look">
                {t.look}
              </button>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}

/** The house's drawing of each slot. */
export const HOUSE: { readonly [K in SlotId]: ComponentType<SlotProps[K]> } = {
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
