/**
 * THE NAMES THE GUEST SITE KEEPS THINGS UNDER IN THE BROWSER, ONE SET PER INSTALL.
 *
 * Adminium serves one install of the house per database. A house on a domain of
 * its own has an origin of its own, so what the tab keeps is its own. But every
 * install is also served on the dashboard's host, at `/apps/hotel/<name>/customer/`:
 * two houses opened there share one origin, and with fixed names they shared one
 * guest's session, one reservation's link and one payment on its way. There,
 * every name carries the install's `<name>` (`wh.session.customer@<name>`).
 *
 * The bare mount (`/apps/hotel/customer/`), a mapped domain and the demo keep
 * the names they always had, so a guest signed in there stays signed in through
 * this change. The house keeps its theme and language in the address and its
 * own state, never in the browser's storage.
 */

/** Every name, as the bare mount and a mapped domain use it. */
export const KEYS = {
  /** The tab's storage: a stay on its way through the pay page (`app/house.ts`). */
  paying: "wh.paying",
  /** The tab's storage: the guest's own session (`data/keptSession.ts`). */
  customerSession: "wh.session.customer",
  /** The tab's storage: the session a stay's own link opened. */
  linkSession: "wh.session.link",
} as const;

/**
 * The install a page is served for: the `<name>` of
 * `/apps/<app>/<name>/customer/…`, or null on the bare mount (`base`), a
 * domain of the house's own, the demo or the desk.
 */
export function instanceOf(pathname: string, base: string): string | null {
  const m = /^\/apps\/[^/]+\/([^/]+)\/customer(?:\/|$)/.exec(pathname);
  if (m === null || m[1] === "customer" || m[1] === "staff") return null;
  const mount = base.endsWith("/") ? base : `${base}/`;
  if (mount !== "/" && pathname.startsWith(mount)) return null;
  return decodeURIComponent(m[1]!);
}

function here(): string | null {
  if (typeof window === "undefined" || typeof window.location === "undefined") return null;
  return instanceOf(window.location.pathname, import.meta.env.BASE_URL ?? "/");
}

/** A name as this page keeps it: with `@<name>` when the house is served for one install on a shared host. */
export function browserKey(name: string, instance: string | null = here()): string {
  return instance === null ? name : `${name}@${instance}`;
}
