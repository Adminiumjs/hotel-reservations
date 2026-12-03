/**
 * THE GUEST SIDE'S SKIN SLOTS AND THEIR PROPS, AS TYPES.
 *
 * The house's chrome, its home page and a room's card are cut into slots a
 * look may draw: the header, the footer, the home page's hero and its three
 * cards (the house, the morning, finding us), a rooms section the house itself
 * does not draw, and a room type's card (the Rooms page's list). Each slot is
 * given exactly the props below and nothing else, so a skin sees what the page
 * chooses to show and never the house's rows behind it. The house's own look
 * (`house.tsx`) is the built-in drawing of each, from the same props. The
 * contract as data says the same once it is written; until then these types
 * are the list.
 *
 * What is never a slot, whatever the look:
 *   - the contract button ("Book and pay"), the total and the lines above it
 *     (the no-withdrawal line), and every figure on a rules screen;
 *   - the home page's search (the dates, the guests, "See what is open"): the
 *     house's own form, between the hero and the cards;
 *   - anything on a rules screen (what is open, a room's page with prices,
 *     reserving, the confirmation, signing in, the guest's reservations, one
 *     reservation, the gift card): only the header and the footer draw there.
 *
 * The announcement (contract 1.2): one line of the owner's words and a link,
 * above the header on every screen; on a rules screen it is always the
 * house's own drawing (it is not a rules slot, so a package never draws it
 * there). Not a slot: a text page (the legal pages are the house's own).
 *
 * Prop kinds, as the kit names them (`@adminiumjs/skin-kit`'s `Picture`,
 * `Figure`, `Link`), and as the contract writes them
 * (`public/skin-contract.json`):
 *   text    plain words, the page's or the house's
 *   figure  words drawn in the app's mono face: a price, a count, a room number
 *   image   `{ url, alt } | null`, only ever drawn through `src`
 *   route   a route id of the page's (`routes.ts`: `rooms`, `type:<id>`)
 *   icon    one of the house's own icons (`../icons.ts`), never another name
 * A slot's own words come as `t`, each already in the guest's language. The
 * kit draws and compares words only, and has no kind for a bare number: how
 * many a room sleeps is its digits as text ("2"), which a look may compare
 * (`when: "item.sleeps=1"`); how many rooms of a kind is a figure ("8").
 *
 * HOUSE ONLY (`HOUSE_ONLY`): a room type's colour (`#rrggbb`, the house's
 * data) is given to the house's own drawing, which paints its picture from
 * it, and is in no contract: the kit has no kind that holds a colour, and a
 * skin draws its own pictures.
 */
import type { Figure, Image, Link as KitLink } from "@adminiumjs/skin-kit";

import type { RouteId } from "./routes.ts";

export type { Figure, Image };
export type Link = KitLink<RouteId>;

/** A slot's own words, each in the guest's language. */
type Words<K extends string> = { readonly [k in K]: string };
type NoWords = { readonly [k in never]: string };

/** The house as its chrome shows it. */
export type Brand = {
  /** The house's name (its settings). */
  name: string;
  /** The house's logo; null while it has none (the house draws its bird). */
  logo: Image;
  /** The line under its name; null while it has none. */
  tagline: string | null;
};

/** One room type as its card shows it. */
export type RoomItem = {
  name: string;
  /** Its page: `type:<id>`. */
  to: RouteId;
  /** Its short code ("GDN"), a figure. */
  code: Figure;
  /** Its own colour (`#rrggbb`), the house's data: the house paints its picture from it (house only). */
  color: string;
  /** Its icon (`../icons.ts`). */
  icon: string;
  /** Who it sleeps, in words ("Sleeps 2"). */
  sleepsLine: string;
  /** How many it sleeps, its digits ("2"): words a look may compare. */
  sleeps: string;
  /** The house's longer words about it. */
  long: string;
  /** How many rooms of it, in words ("8 of them"). */
  countLine: string;
  /** How many rooms of it, a figure ("8"). */
  count: Figure;
  /** Which floors, in words ("First and second floor"). */
  floors: string;
  /** The rooms' numbers, a figure ("201   202   203"). */
  numbers: Figure;
  /** Where a night starts ("$170"), a figure. */
  fromPrice: Figure;
  /** What that price is ("on a quiet weeknight …"). */
  fromNote: string;
  /** What each room of it has. */
  has: { label: string; icon: string }[];
  /** What is open of it for the guest's dates, once they searched; null before. */
  openNote: string | null;
};

/** A link the owner typed (the announcement, the footer's links elsewhere): one of the house's pages, or a checked address. */
export type Target = { label: string; to: string };

export type SlotProps = {
  /** The owner's one line (contract 1.2): its words, and a link to one of the house's pages or a checked address. */
  announcement: { text: string; link: Target | null; t: Words<"label"> };
  header: { brand: Brand; t: NoWords };
  footer: {
    brand: { name: string; tagline: string | null };
    /** The house's line: its © and address. */
    line: string;
    /** The footer's links (the gift card's balance, while the house sells gift cards). */
    links: Link[];
    /** The legal pages' links, read-only: a skin may repeat them, never replace them. */
    legal: Link[];
    /** The owner's own contact lines (contract 1.2), drawn in place of the house's line where set; empty while none. */
    lines: string[];
    /** The owner's pages elsewhere (contract 1.2): a network's name and its `https:` address. */
    social: Target[];
    t: NoWords;
  };
  "home.hero": {
    /** The house's name. */
    title: string;
    /** The house's counts and its own words about itself. */
    sub: string;
    /** The small mark ("WREN HOUSE · EST 1974"). */
    mark: string;
    /** The year the house opened; null when it does not say. */
    since: Figure | null;
    t: NoWords;
  };
  "home.story": {
    /** The house's counts, in words. */
    text: string;
    /** Its kinds of room and how many of each (and each one's colour, house only). */
    kinds: { name: string; count: Figure; color: string }[];
    t: Words<"title">;
  };
  "home.morning": {
    /** The house's own words about its mornings. */
    text: string;
    /** What breakfast costs a person a night; null when the house serves none. */
    fromPrice: Figure | null;
    t: Words<"title">;
  };
  "home.visit": {
    /** The house's own words about finding it. */
    text: string;
    /** The Find us page. */
    more: Link;
    t: Words<"title">;
  };
  "home.rooms": {
    items: RoomItem[];
    /** The Rooms page. */
    all: Link;
    t: Words<"title" | "look">;
  };
  "room.card": { item: RoomItem; t: Words<"look"> };
};

export type SlotId = keyof SlotProps;

type PropName<K extends SlotId> = Exclude<keyof SlotProps[K], "t">;

/** Each slot's props by name, as the contract lists them (`contract.test.ts` holds the two together). */
export const SLOT_PROPS = {
  announcement: ["text", "link"],
  header: ["brand"],
  footer: ["brand", "line", "links", "legal", "lines", "social"],
  "home.hero": ["title", "sub", "mark", "since"],
  "home.story": ["text", "kinds"],
  "home.morning": ["text", "fromPrice"],
  "home.visit": ["text", "more"],
  "home.rooms": ["items", "all"],
  "room.card": ["item"],
} as const satisfies { readonly [K in SlotId]: readonly PropName<K>[] };

// Every prop of each slot is in its list: a prop added to a type and not to the list fails to build.
type Unlisted = { [K in SlotId]: Exclude<PropName<K>, (typeof SLOT_PROPS)[K][number]> }[SlotId];
export const SLOT_PROPS_COMPLETE: [Unlisted] extends [never] ? true : never = true;

/** The page's own controls a slot may place: each drawn by the page (`hosts.tsx`). */
export const HOSTS = ["nav", "theme", "account", "check", "language"] as const;
export type HostId = (typeof HOSTS)[number];

/** Where each slot may place a host, and which the house's own drawing places. */
export const SLOT_HOSTS: { readonly [K in SlotId]: readonly HostId[] } = {
  announcement: [],
  header: ["nav", "theme", "account", "check"],
  footer: ["language", "theme"],
  "home.hero": ["check"],
  "home.story": [],
  "home.morning": [],
  "home.visit": [],
  "home.rooms": [],
  "room.card": [],
};

/**
 * The hosts a slot must place, each group by one of its hosts: the header the
 * nav (the rooms, the guest's reservation, finding the house) and the theme
 * switch; the footer the language switch, which is nowhere else.
 */
export const REQUIRED_HOSTS: { readonly [K in SlotId]?: readonly (readonly HostId[])[] } = {
  header: [["nav"], ["theme"]],
  footer: [["language"]],
};

/** What only the house's own drawing is given, by slot and by the path of the prop: in no contract. */
export const HOUSE_ONLY: readonly string[] = ["home.story.kinds[].color", "home.rooms.items[].color", "room.card.item.color"];

/** The reusable slot: a room type's card, which the rooms section may draw for each room. */
export const REUSABLE: readonly SlotId[] = ["room.card"];

/** The slots a rules screen draws (the header and the footer only). */
export const RULES_SLOTS: readonly SlotId[] = ["header", "footer"];

/** The free guest screens, where every slot may draw; every other guest screen is a rules screen (the header and footer only). */
export const FREE_VIEWS = ["home", "rooms", "find", "page", "404"] as const;

/**
 * A view's name as the contract writes screens: kebab-case, and the not-found
 * screen (`404`, which is no name the contract takes) as `not-found`.
 */
export const screenName = (view: string): string => (view === "404" ? "not-found" : view.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`));
