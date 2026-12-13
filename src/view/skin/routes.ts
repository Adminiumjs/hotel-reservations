/**
 * THE GUEST SIDE'S ROUTE IDS: where a slot's link may go.
 *
 * A skin's link names a route id, never an address: the page follows it with
 * its own navigation (`follow`), so a skin can send a guest to the rooms or a
 * room's page but nowhere the house does not go. The house routes by state
 * (`app.go(view)`); these are the guest screens a link may open (the legal
 * pages from contract 1.1, the guests' reviews from 1.5), and two parametrised kinds, a room type's page
 * (`type:<id>`) and one of the house's pages at `/pages/<address>`
 * (`page:<address>`, the kit's own kind).
 */
import type { View } from "../../app/views.ts";
import { PAGE_ADDRESS } from "../../surface-nav.ts";

export const ROUTES = ["home", "rooms", "find", "account", "giftcard", "legal-notice", "terms", "privacy", "reviews"] as const;
export type Route = (typeof ROUTES)[number];
/** A room type's own page. */
export const TYPE_PREFIX = "type:";
/** One of the house's pages at `/pages/<address>` (a live Landing page, or the worn skin package's own). */
export const PAGE_PREFIX = "page:";
export type RouteId = Route | `type:${string}` | `page:${string}`;

/** A page's route id, by its address. */
export const pageRoute = (address: string): `page:${string}` => `${PAGE_PREFIX}${address}`;

/** Where a route id goes: the view, and what the house sets as it goes there; null for no route of the page's. */
export function routeOf(to: string, signedIn: boolean): { view: View; patch?: Record<string, unknown> } | null {
  if (to.startsWith(PAGE_PREFIX)) {
    const address = to.slice(PAGE_PREFIX.length);
    return PAGE_ADDRESS.test(address) ? { view: "page", patch: { page: address } } : null;
  }
  if (to.startsWith(TYPE_PREFIX)) {
    const id = to.slice(TYPE_PREFIX.length);
    return id === "" ? null : { view: "type", patch: { pickedType: id } };
  }
  switch (to) {
    case "home":
    case "rooms":
    case "find":
    // The guests' published reviews (contract 1.5).
    case "reviews":
      return { view: to };
    case "account":
      return { view: signedIn ? "list" : "signin" };
    case "giftcard":
      return { view: "giftcard", patch: { gcCode: "", gcAnswer: null } };
    // The house's legal pages (contract 1.1): a page the house has not written is never linked, by the house or a skin.
    case "legal-notice":
    case "terms":
    case "privacy":
      return { view: "legal", patch: { page: to } };
    default:
      return null;
  }
}
