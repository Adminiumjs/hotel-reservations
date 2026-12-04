/**
 * WHAT THE BUILT-IN SKINS' DRAWINGS SHARE: the house's name as a link home
 * (its logo, or the bird), a route's link drawn as the house's own
 * navigation, the morning's breakfast line. Each reads only the slot's props
 * (`../skin/props.ts`) and the page's own controls (`Host`); never the
 * house's rows. Every class is the skin's own (`ed-`, `sf-`, `pc-`), styled in
 * its sheet; nothing here draws a style of its own.
 */
import type { ReactNode } from "react";

import { tr } from "../../i18n/tr.ts";
import { Icon, trx } from "../dom.tsx";
import { useFollow } from "../skin/context.ts";
import type { Brand, Link, SlotProps, Target } from "../skin/props.ts";

/** The house's name, a link home: its logo or the bird, the name, and its line when it has one. */
export function BrandLink({ brand, prefix, tagline = true, mark = true }: { brand: Brand; prefix: string; tagline?: boolean; mark?: boolean }): ReactNode {
  const follow = useFollow();
  return (
    <button type="button" onClick={() => follow("home")} className={`${prefix}-brand`}>
      {mark ? (
        brand.logo === null ? (
          <span className={`${prefix}-brand-mark`} aria-hidden="true">
            <Icon name="bird" />
          </span>
        ) : (
          // The name beside it says whose it is: the picture itself is not read out twice.
          <img className={`${prefix}-brand-logo`} src={brand.logo.url} alt="" />
        )
      ) : null}
      <span className={`${prefix}-brand-words`}>
        <span className={`${prefix}-brand-name`}>{brand.name}</span>
        {tagline && brand.tagline !== null ? <span className={`${prefix}-brand-line`}>{brand.tagline}</span> : null}
      </span>
    </button>
  );
}

/** A route's link, followed with the house's own navigation. */
export function Go({ link, className, children }: { link: Link; className: string; children?: ReactNode }): ReactNode {
  const follow = useFollow();
  return (
    <button type="button" onClick={() => follow(link.to)} className={className}>
      {children ?? link.label}
    </button>
  );
}

/** The morning's breakfast line, as the house says it (its own sentence, so every language has it). */
export function Breakfast({ fromPrice, className, priceClass }: { fromPrice: string | null; className: string; priceClass: string }): ReactNode {
  const how = fromPrice === null ? "" : tr("{price} per person, per night", { price: fromPrice });
  return <p className={className}>{trx("A proper breakfast in the dining room is {how} — add it when you reserve or later on.", { how: <strong className={priceClass}>{how}</strong> })}</p>;
}

/** An icon a skin draws beside words or as decoration: hidden from a screen reader, the words say it. */
export function Glyph({ name, className }: { name: string; className: string }): ReactNode {
  return (
    <span className={className} aria-hidden="true">
      <Icon name={name} />
    </span>
  );
}

/**
 * A link the owner typed (`../../app/theme.ts` checked it): one of the house's pages by its route id, followed with
 * the house's own navigation, or an `https:` or `mailto:` address as it is.
 */
export function TargetLink({ link, className }: { link: Target; className: string }): ReactNode {
  const follow = useFollow();
  if (/^(https|mailto):/i.test(link.to)) {
    return (
      <a href={link.to} className={className} {...(link.to.startsWith("https:") ? { rel: "noopener noreferrer" } : {})}>
        {link.label}
      </a>
    );
  }
  return (
    <button type="button" onClick={() => follow(link.to)} className={className}>
      {link.label}
    </button>
  );
}

/**
 * The owner's one line above the header (contract 1.2), in a skin's classes: a landmark named "Announcement", its
 * words and its link. `on` names the ground it is drawn on, so the focus ring is drawn in that ground's own
 * words: `accent` on the accent, `accent-2` on the second accent, nothing on the page's own grounds.
 */
export function AnnouncementLine({ text, link, t, prefix, on }: SlotProps["announcement"] & { prefix: string; on?: "accent" | "accent-2" }): ReactNode {
  return (
    <div role="region" aria-label={t.label} className={`${prefix}-ann`} {...(on === undefined ? {} : { "data-on": on })}>
      <p className={`${prefix}-ann-in`}>
        <span>{text}</span>
        {link === null ? null : (
          <>
            {" "}
            <TargetLink link={link} className={`${prefix}-ann-link`} />
          </>
        )}
      </p>
    </div>
  );
}

/** The owner's own footer lines (contract 1.2): the contact lines, then the pages elsewhere; nothing while none is set. */
export function OwnLines({ lines, social, prefix }: { lines: readonly string[]; social: readonly Target[]; prefix: string }): ReactNode {
  return (
    <>
      {lines.length === 0 ? null : (
        <p className={`${prefix}-own-lines`}>
          {lines.map((line, i) => (
            <span key={i} className={`${prefix}-own-line`}>
              {line}
            </span>
          ))}
        </p>
      )}
      {social.length === 0 ? null : (
        <ul className={`${prefix}-social`}>
          {social.map((l) => (
            <li key={l.to}>
              <TargetLink link={l} className={`${prefix}-social-link`} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
