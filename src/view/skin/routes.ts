/**
 * THE GUEST SIDE'S ROUTE IDS: where a slot's link may go.
 *
 * A skin's link names a route id, never an address: the page follows it with
 * its own navigation (`follow`), so a skin can send a guest to the rooms or a
 * room's page but nowhere the house does not go. The house routes by state
 * (`app.go(view)`); these are the guest screens a link may open, and one
 * parametrised kind, a room type's page (`type:<id>`).
 */
import type { View } from "../../app/views.ts";

export const ROUTES = ["home", "rooms", "find", "account", "giftcard"] as const;
export type Route = (typeof ROUTES)[number];
/** A room type's own page. */
export const TYPE_PREFIX = "type:";
export type RouteId = Route | `type:${string}`;

/** Where a route id goes: the view, and what the house sets as it goes there; null for no route of the page's. */
export function routeOf(to: string, signedIn: boolean): { view: View; patch?: Record<string, unknown> } | null {
  if (to.startsWith(TYPE_PREFIX)) {
    const id = to.slice(TYPE_PREFIX.length);
    return id === "" ? null : { view: "type", patch: { pickedType: id } };
  }
  switch (to) {
    case "home":
    case "rooms":
    case "find":
      return { view: to };
    case "account":
      return { view: signedIn ? "list" : "signin" };
    case "giftcard":
      return { view: "giftcard", patch: { gcCode: "", gcAnswer: null } };
    default:
      return null;
  }
}
