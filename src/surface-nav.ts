/**
 * This app's screens, as data — the ONE declaration two build outputs and one
 * runtime all read.
 *
 * ─── Why this exists ────────────────────────────────────────────────────────
 *
 * The screens of each side are read in three places:
 *
 *   the kit's URL sync which path selects which screen,
 *   `surface.json`    which sections Adminium's sidebar offers,
 *   the surface gate  which modules only the desk's build may carry.
 *
 * Three copies of "the screens of this app" is three chances for a path to
 * exist in one and not another — which presents as a link that navigates
 * nowhere, or a sidebar row Adminium offers for a screen the bundle dropped.
 */

import type { View } from "./app/views.ts";
import type { MessageKey } from "./i18n/messages/index.ts";
import type { SurfaceNavEntry, SurfaceParamEntry } from "@adminiumjs/app-kit/url";

export const APP_KEY = "hotel";

/** The sidebar section heading when this app is blended into Adminium. */
export const APP_LABEL_KEY: MessageKey = "chrome.brand";

type Entry = SurfaceNavEntry<View> & { labelKey: MessageKey };

/**
 * The NAVIGABLE screens — the ones that get a path, a sidebar row and a URL.
 *
 * Order is the sidebar order. Icons are lucide NAMES in kebab-case, never imported
 * components: this module is read by the Vite config to emit `surface.json`,
 * and pulling the icon package into a build script would be both slow and
 * pointless.
 */
export const SURFACE_NAV = [
  { id: "today", path: "today", view: "today", side: "staff", icon: "calendar-days", labelKey: "chrome.nav.today" },
  { id: "rack", path: "rack", view: "rack", side: "staff", icon: "layout-grid", labelKey: "chrome.nav.rack" },
  { id: "calendar", path: "calendar", view: "calendar", side: "staff", icon: "calendar-days", labelKey: "chrome.nav.calendar" },
  { id: "reservations", path: "reservations", view: "reservations", side: "staff", icon: "clipboard-list", labelKey: "chrome.nav.reservations" },
  // What guests see of the site: its skin and the owner's theme over it. A manager's (owner 2026-12-04): Adminium
  // 0.3.89 offers the row only to who may write the settings; the desk says so to anyone who opens it by its address.
  { id: "skin", path: "skin", view: "skin", side: "staff", icon: "palette", labelKey: "chrome.nav.skin", requires: "table:@settings:update" },
  // The guests' reviews, published, hidden with a reason and answered: a manager's, as the house's settings are.
  { id: "deskreviews", path: "reviews", view: "deskreviews", side: "staff", icon: "star", labelKey: "chrome.nav.reviews", requires: "table:@settings:update" },
  /*
   * The guest side's entry screen takes the EMPTY path: a mapped domain serves
   * this app at `/`, and searching for a room is what someone arriving there
   * came to do. Giving it `home` as well would make two URLs for one screen.
   */
  { id: "home", path: "", view: "home", side: "customer", labelKey: "chrome.brand.site" },
  { id: "rooms", path: "rooms", view: "rooms", side: "customer", labelKey: "chrome.nav.rooms" },
  { id: "myreservation", path: "my-reservation", view: "signin", side: "customer", labelKey: "chrome.nav.myreservation" },
  { id: "findus", path: "find-us", view: "find", side: "customer", labelKey: "chrome.nav.findus" },
  // A gift card's balance: where Offers & gift cards' own email sends its holder. Without it, the page says it is not here.
  { id: "giftcard", path: "gift-card", view: "giftcard", side: "customer", labelKey: "chrome.nav.giftcard" },
  // Every published review.
  { id: "reviews", path: "reviews", view: "reviews", side: "customer", labelKey: "chrome.nav.guestreviews" },
] as const satisfies readonly Entry[];

/** A page's address after `/pages/`: the Landing pages' slug rule (the skin kit's `PAGE_ADDRESS_RE`). */
export const PAGE_ADDRESS = /^[a-z0-9](?:[a-z0-9-]{0,78}[a-z0-9])?$/;

/** A legal page's address after `legal/` (`app/legal.ts`'s pages). */
export const LEGAL_PAGE = /^(?:legal-notice|terms|privacy)$/;

/** Where the guest side shows pages (a Landing page the owner made, a skin's own): the skin contract names it. */
export const PAGES_PREFIX = "pages";

/**
 * The screens a path with ONE parameter reaches, with no sidebar row:
 * `pages/<address>`. The house routes by state, so the address is the
 * screen's own value (`State.page`), kept in the URL and read back on a
 * reload. A page of the house's (`view/OwnerPage.tsx`): a live Landing page,
 * or the worn skin package's own; any other address is the not-found page.
 */
export const SURFACE_PARAMS = [
  { id: "page", path: PAGES_PREFIX, view: "page", side: "customer", rest: PAGE_ADDRESS },
  // The house's legal texts: `legal/legal-notice`, `legal/terms`, `legal/privacy` (a page is linked once it is written).
  { id: "legal", path: "legal", view: "legal", side: "customer", rest: LEGAL_PAGE },
] as const satisfies readonly SurfaceParamEntry<View>[];

/**
 * Screens a side RENDERS but does not navigate to directly.
 *
 * They get no path: a folio without a reservation is not a page anyone can
 * link to, and inventing one here would promise a deep link the screens cannot
 * honour.
 */
export const SURFACE_EXTRAS = {
  staff: ["folio", "newbooking", "404"],
  // "How was your stay?": only a review e-mail's link opens it (`review#<token>`), never a row of the sidebar.
  customer: ["results", "type", "reserve", "conf", "list", "one", "gate", "404", "review"],
} as const satisfies Record<"staff" | "customer", readonly View[]>;

/**
 * Every screen the guest side's router reaches: each path's, each parameter
 * path's, and the ones no path names. The skin contract's screens are held to
 * this list (`view/skin/contract.test.ts`), never to the manifest's routes.
 */
export const GUEST_VIEWS: readonly View[] = [
  ...new Set<View>([
    ...SURFACE_NAV.filter((e) => e.side === "customer").map((e) => e.view),
    ...SURFACE_PARAMS.filter((e) => e.side === "customer").map((e) => e.view),
    ...SURFACE_EXTRAS.customer,
  ]),
];

/**
 * The modules only the desk's build may carry — its screens, their values and
 * its door into Adminium. The surface gate builds the guest site and fails if
 * its source maps name any of them. The screens live in one module per side
 * (`src/view/`), so they are named here rather than found by a view's name.
 */
export const SURFACE_STAFF_ONLY = [
  "src/view/DeskView.tsx",
  "src/view/OverlaysDeskView.tsx",
  "src/app/desk.ts",
  "src/app/vals/desk.ts",
  "src/app/vals/overlaysDesk.ts",
  "src/app/law.ts",
  "src/app/skinDraft.ts",
  "src/app/skinPaneVals.ts",
  "src/view/SkinPane.tsx",
  "src/view/ReviewsPane.tsx",
  "src/app/reviewsPaneVals.ts",
  "src/data/adminiumDesk.ts",
  // The desk door into Adminium: the session transport, from the kit.
  "node_modules/@adminiumjs/app-kit/dist/staff/session.js",
] as const;

/** Where the demo's seeded house is written: the surface gate reads its literals to prove the demo build still carries it. */
export const SURFACE_DEMO_DATA = "src/sample/wren-house.ts";

/**
 * Every view a side renders, as a TYPE — nav entries plus extras.
 *
 * Which side a build draws is decided by `app/sides.ts`, which folds at build
 * time so the side not drawn is not in the bundle at all.
 */
export type StaffView =
  | Extract<(typeof SURFACE_NAV)[number], { side: "staff" }>["view"]
  | (typeof SURFACE_EXTRAS)["staff"][number];

export type CustomerView =
  | Extract<(typeof SURFACE_NAV)[number], { side: "customer" }>["view"]
  | Extract<(typeof SURFACE_PARAMS)[number], { side: "customer" }>["view"]
  | (typeof SURFACE_EXTRAS)["customer"][number];
