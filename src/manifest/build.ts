/**
 * `manifest.json`, assembled from the modules beside this file.
 *
 * The manifest is what Adminium installs: the tables and their rules, the
 * pages, the roles, the guest site's doors, the emails, the documents and the
 * add-ons the app works better with. It is written from typed modules rather
 * than by hand because it is long and mostly the same eight languages over and
 * over; the modules say each thing once. The file itself is still the
 * product's input, checked in, and `manifest-drift.test.ts` fails when it and
 * the modules disagree (`npm run manifest` re-writes it).
 */
import { POINTS_TO_CHECK } from "../legal/points-to-check.ts";
import { ADD_ONS } from "./add-ons.ts";
import { DOCUMENTS } from "./documents.ts";
import { emailTemplates } from "./emails.ts";
import { KINDS, OUTBOX, TEXT_KINDS } from "./outbox.ts";
import { NAV_GROUPS, pages } from "./pages.ts";
import { PAYMENTS } from "./payments.ts";
import { PEOPLE } from "./people.ts";
import { PUBLIC_ACCESS, PUBLIC_KEYS } from "./public.ts";
import { ROLES } from "./roles.ts";
import { TABLES } from "./tables.ts";
import { textTemplates } from "./texts.ts";

/**
 * This release: how new reviews go out, set by the house (checked first,
 * published at once with flagged ones held, or published at once), why a
 * review waits, Delete for Adminium's Super Admin and Admin, and the thanks
 * saying where a review went. Needs Adminium 0.4.0-rc.8. 0.3.14 changes no
 * table: it is the first version licensed under MIT, built on Adminium's MIT
 * packages 0.4.4. 0.3.15 changes no table either: the sample house sells tea,
 * lemonade and a picnic basket, and no alcohol. 0.3.16 changes no table: the two
 * old drink icons draw a plain cup. 0.3.17 puts a company on the folio, tells
 * before and after what a late cancellation keeps, and lists its points to
 * check. Needs Adminium 0.4.34.
 */
export const VERSION = "0.3.17";

/**
 * The Adminium release that first reads everything below: rooms counted night
 * by night, a stay priced by the night and written with its extras, strict
 * moves with their effects on the room, moves made by the clock, a stay's own
 * link; and an add-on asked what a code takes off inside the save, a gift
 * card paying a row of a table that takes other payments too, and a room
 * type's linen and amenities posted at check-out; and (0.3.38) the house's
 * guests, each email's class, the tables the law keeps and the reservation's
 * tick kept in the consent log; and (0.3.49) the same app installed once per
 * database, each install's screens at their own address; and (0.3.60) a
 * booking and a folio paid online, refunds kept as the house's own rows, and a
 * stay made waiting for its payment; and (0.3.61) how a guest's payment stands
 * when they come back from the pay page; and (0.3.62) the booking doors and
 * the emails that follow whether the house takes payments online right now;
 * and (0.3.76) texts: text templates, text kinds of the outbox and their
 * number, the reservation's box for texts, a guest's mobile in `people`, and
 * the manager's reading of the texts guests send back; and (0.3.88) the
 * guest side's skin contract (`frontends[].skin`, read from 0.3.82; an
 * install's own skin package served beside it, a second one attaching while
 * the first is worn from 0.3.83), the skin and legal kits this build bundles
 * at their 0.3.88, and the stricter skin fallback of 0.3.86; and (0.3.89) the
 * date door's legal version, recorded again on a guest's own change, and the
 * staff row a manager alone is offered (`requires`, the Skin screen); the
 * skin kit that keeps the contract button's icon whole; and (0.3.93) the skin
 * kit 1.2 the skin contract 1.3 asks for (the dark theme's own tint share, the
 * contract button's pinned corner), and a skin chosen by the server's admin
 * for every install, said in the Skin pane; and (0.3.96) the skin kit 1.3 the
 * skin contract 1.4 asks for, which on a server with sites serves the owner's
 * Landing pages in the site page format to a site that asks for it
 * (`?pages=2`; an older one refuses a kit 1.3 contract); and (0.3.98)
 * visit counting where the owner turns it on: a look at one room type
 * (`counted`, which an older one refuses), each guest screen the manifest's
 * routes name (`pageSeen`), and the visit banner and "Visit counting" link
 * its skin kit draws; and (0.3.99) the app's words read from its
 * `translations/` folder, the words people changed there laid over them
 * (`_words/`), and the languages the server offers (the side's config);
 * and (0.4.0-rc.5) how new reviews go out (the review word's `publish`,
 * which an older one refuses): the house's mode and its "show reviews"
 * switch bound by the engine, why a review waits, and Delete. The floor
 * was 0.4.0-rc.8: its Connect asks to let the guest site read the reviews
 * when Forms & surveys is connected after an update (0.4.0-rc.7), and
 * its routes for why a review waits and Delete take the table's own name.
 * 0.4.34 writes a stay's online payment down after the house changed its
 * currency (an older one takes the money and never records it), and lists the
 * points the house should have checked for its own country.
 * Written from the version actually released, never guessed.
 */
export const MIN_ADMINIUM = "0.4.34";

/**
 * The skin contract the guest side speaks (`public/skin-contract.json`, served
 * beside its `index.html`): a house's own skin package written for it is
 * served to this install's guest site. Adminium reads it from 0.3.82. 1.1
 * adds the house's legal pages as routes and guards its legal band; a skin
 * written for 1.0 fits it as it is. 1.3 (skin kit 1.2, Adminium 0.3.93) pins
 * the contract button's corner and derives the accent's tint per theme; 1.4
 * (skin kit 1.3) takes the owner's Landing pages in the site page format; 1.5
 * adds the guests' reviews: the full page (`/reviews`) and "How was
 * your stay?" (`/review`), a review link's page. A skin written for 1.0 to 1.4
 * fits 1.5 as it is.
 */
export const SKIN_CONTRACT = "1.5";

/**
 * The legal texts the guest site shows: a legal notice and a privacy notice, needed wherever the house is, and the
 * house's terms, needed only while the guest site shows the EU's consumer parts (`eu_on`, as Print Shop's; owner
 * 2026-12-04). A stay on set dates carries no right of withdrawal, so there is no withdrawal information to write and
 * no "Cancel a contract". The business is the house's own settings while the owner has named none in Studio, never
 * another install's. 0.3.5 kept no legal text of its own, so there is nothing to import: an updated house starts with
 * no version, and Studio says what it still needs.
 */
export const LEGAL = {
  kinds: ["legal_notice", "privacy", "terms"],
  whenEu: ["terms"],
  eu: { table: "settings", column: "eu_on" },
  // The house's address as its e-mails and site always printed it (its own line holds the town).
  identity: { table: "settings", name: "name", address: ["address"], email: "email", phone: "phone" },
};

const ENV = {
  VITE_ADMINIUM_API_BASE_URL: { required: false, example: "https://admin.example.com" },
  VITE_ADMINIUM_PUBLISHABLE_KEY: { required: false, example: "adm_pub_..." },
};

/** The desk's screens open on one address; their tabs are its own. */
export const STAFF_ROUTES = { desk: "/" };

/** The guest site. A reservation's own link lands on `/r`, its code in the fragment; back from paying online, on `/paid`. */
export const CUSTOMER_ROUTES = {
  home: "/",
  rooms: "/rooms",
  find: "/find-us",
  results: "/results",
  reserve: "/reserve",
  reservation: "/r",
  paid: "/paid",
  signIn: "/sign-in",
  reservations: "/reservations",
  // A gift card's balance: the key Offers & gift cards' own email looks for.
  giftCard: "/gift-card",
  // The screens the site counts for the owner's Visitors tab by these names (Adminium 0.3.98), beside those above: a
  // room type's page (opened from the rooms), the confirmation (after reserving), a legal page (`/legal/<page>`) and
  // one of the house's pages (`/pages/<address>`).
  roomType: "/rooms",
  confirmation: "/reserve",
  legal: "/legal",
  page: "/pages",
  // The guests' reviews, and the page a review e-mail's link opens.
  reviews: "/reviews",
  review: "/review",
};

export function buildManifest(): Record<string, unknown> {
  return {
    kind: "app",
    manifestVersion: 1,
    key: "hotel",
    name: "Hotel Reservations",
    version: VERSION,
    publisher: { id: "adminium", name: "Adminium", url: "https://adminium.dev" },
    license: "MIT",
    description: {
      key: "mft.hotel.desc",
      fallback:
        "A small hotel's guest site and front desk: guests search, reserve and manage their stays, the desk checks them in and out and keeps the folio — every price, room, reference and status decided by your own database.",
    },
    categories: ["hospitality"],
    compatibility: {
      minAdminiumVersion: MIN_ADMINIUM,
      engines: ["sqlite", "postgres", "mysql"],
      requires: ["realtime"],
      // 0.1.x kept other tables in another shape: it cannot be updated in
      // place (uninstall it first — its tables are kept).
      updatesFrom: ">=0.2.0",
    },
    capabilities: ["realtime", "email-delivery"],
    frontends: [
      { side: "staff", kind: "spa", entry: "index.html", env: ENV, placement: "external", instances: true, routes: STAFF_ROUTES },
      { side: "customer", kind: "spa", entry: "index.html", env: ENV, instances: true, routes: CUSTOMER_ROUTES, skin: { contract: SKIN_CONTRACT } },
    ],
    addOns: ADD_ONS,
    documents: DOCUMENTS,
    navGroups: NAV_GROUPS,
    requiredSchema: { prefixed: true, tables: TABLES },
    pages: pages(),
    roles: ROLES,
    publicKeys: PUBLIC_KEYS,
    publicAccess: PUBLIC_ACCESS,
    outbox: OUTBOX,
    people: PEOPLE,
    emailTemplates: emailTemplates(KINDS),
    // The texts: before the arrival, and when the dates change. Adminium adds each one's opt-out line.
    textTemplates: textTemplates(TEXT_KINDS),
    // A guest's answer ("running late") reaches the manager in Adminium's Texts page.
    textReplies: "on",
    // A stay paid online: one night or the whole stay as it is reserved, and what is left on its folio. Switched on in Adminium's Payments.
    payments: PAYMENTS,
    // The house's legal texts, kept by Adminium per install (0.3.86+): written in Studio, numbered, shown on the guest
    // site's band and pages, and the version a guest was shown kept on their reservation (`tables.ts`).
    legal: LEGAL,
    // What the app decided for every house, for the owner to have checked: in Studio, beside the legal texts.
    points: POINTS_TO_CHECK,
    // The house's own sample; and, while Inventory's sample is in, each room type linked to its "Room turnover" kit.
    sampleData: { file: "seeds/hotel.sample.json", addOns: { inventory: { file: "seeds/hotel.inventory.sample.json" } } },
  };
}

/** The file's text: two-space JSON and a final newline. */
export function manifestText(): string {
  return `${JSON.stringify(buildManifest(), null, 2)}\n`;
}
