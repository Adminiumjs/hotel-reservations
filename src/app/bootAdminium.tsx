/**
 * The house on a real Adminium: the desk served by Adminium to the person
 * signed in to it, or the guest site through the house's browser keys — the
 * same screens the demo draws, through the real doors (`../data/adminium*.ts`).
 *
 * The staff build reads its whole start from the staff `surface-config.json`;
 * the guest site from the customer one, or from a standalone build's baked
 * address and key. Nothing here falls back to invented rows: a build with no
 * Adminium to reach says so and stops.
 */
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { resolveLocale } from "../i18n/locales.ts";
import { changedWords } from "../i18n/served.ts";
import { HOSTED, SURFACE_SIDE } from "../surface.ts";
import { HouseRoot } from "./HouseRoot.tsx";
import { HouseApp } from "./house.ts";

export type StartupFailure = (detail: string, code: string | null) => void;

/**
 * Where a guest's page was opened: a sign-in link (`…/c#<code>`), a stay's own link (`…/r#<code>`), back from the
 * pay page (`…/paid`, never with a code), or none of them.
 */
export function entryOf(pathname: string, hash: string): { place: "c" | "r" | "g" | "p" | "v" | null; token: string | null } {
  // A page of the house's (`…/pages/<address>`) is no link of a guest's, whatever its address says.
  if (/\/pages\/[^/]+\/?$/.test(pathname)) return { place: null, token: null };
  const last = pathname.replace(/\/+$/, "").split("/").pop() ?? "";
  if (last === "paid") return { place: "p", token: null };
  // A review e-mail's link (`…/review#<token>&star=4`): the fragment whole, read by the review page.
  if (last === "review") return { place: "v", token: hash };
  const token = hash.replace(/^#/, "").split("&")[0] ?? "";
  // A gift card's emailed link lands on the balance page (`…/gift-card#<code>`), with or without a code.
  const place = last === "c" || last === "r" ? last : last === "gift-card" && token !== "" ? "g" : null;
  return { place, token: place !== null && /^[A-Za-z0-9_-]{8,128}$/.test(token) ? token : null };
}

/** The origin of an address (the Adminium the site talks to), or the page's own where it is none. */
function originOf(url: string): string {
  try {
    return new URL(url, window.location.href).origin;
  } catch {
    return window.location.origin;
  }
}

/**
 * The language the page opens in: the browser's best match among the languages the page offers, which the config
 * just read may have named (a language the server added), with the words people changed in Adminium for it read
 * before the first frame (none are asked where the config names no folder).
 */
async function openingLang(): Promise<string> {
  const lang = resolveLocale(typeof navigator === "undefined" ? [] : navigator.languages);
  await changedWords(lang);
  return lang;
}

export async function bootAdminium(mount: HTMLElement, fail: StartupFailure): Promise<void> {
  const theme = window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  let app: HouseApp;

  // Each side loads only its own door: the branch not taken folds away, and its imports with it.
  if (HOSTED && SURFACE_SIDE === "staff") {
    const [{ loadStaffConfig }, { createSessionTransport }, { AdminiumDesk }] = await Promise.all([import("../staffConnection.ts"), import("@adminiumjs/app-kit/staff"), import("../data/adminiumDesk.ts")]);
    const staff = await loadStaffConfig();
    if (staff === null) {
      fail("This Adminium did not answer the desk's configuration. It may be older than this app, or the app is not installed.", "NO_BACKEND");
      return;
    }
    if (staff.user === null || staff.csrfToken === null) {
      window.location.assign(`/login?next=${encodeURIComponent(window.location.pathname)}`);
      return;
    }
    const transport = createSessionTransport({
      tableOfRef: staff.tables,
      connectionId: staff.connectionId ?? undefined,
      installId: staff.installId,
      staff: { csrfToken: staff.csrfToken, timezone: staff.timezone, timezoneSource: staff.timezoneSource, serverTimezone: staff.serverTimezone, currency: staff.currency },
      refreshToken: async () => (await loadStaffConfig())?.csrfToken ?? null,
    });
    app = new HouseApp({ desk: new AdminiumDesk(transport, staff) }, "desk", { lang: await openingLang(), theme });
  } else {
    const [{ resolveSurfaceConfig }, { AdminiumGuest }] = await Promise.all([import("../publicConfig.ts"), import("../data/adminiumGuest.ts")]);
    const served = await resolveSurfaceConfig();
    if (served === null) {
      fail(
        "This build has no backend configured. A hosted guest site needs a key bound to it in Studio (or VITE_ADMINIUM_PUBLISHABLE_KEY baked at build time); a standalone build needs that and VITE_ADMINIUM_API_BASE_URL.",
        "NO_BACKEND",
      );
      return;
    }
    // Adminium closed this surface with nothing to read by (its key taken back, its host's surface gone): the site says
    // so, in the visitor's language, and draws nothing else.
    if (served === "closed") {
      const { showClosedAlone } = await import("../view/ClosedAlone.tsx");
      showClosedAlone(mount, resolveLocale(typeof navigator === "undefined" ? [] : navigator.languages), theme);
      return;
    }
    // The customer surface the site was served for (`./gate.ts`): one the owner switched off is behind its gate from
    // the start, and only what every surface keeps open is read.
    const { leaveForHome, setGate, whenElsewhere } = await import("./gate.ts");
    if (served.surface?.open === false) setGate("closed");
    app = new HouseApp({ guest: new AdminiumGuest(served) }, "guest", { lang: await openingLang(), theme });
    const guestApp = app;
    // A sign-in link (or its code) for another surface, refused here having spent nothing: that surface's own address,
    // where the same link opens (or the same code is typed).
    whenElsewhere((home) => {
      const token = guestApp.state.auth.token;
      leaveForHome(home, typeof token === "string" && token !== "" ? `c#${token}` : "my-reservation");
    });
    // A tab the desk's Skin pane opened as its preview takes the unsaved skin from it, and only from it: the site's own
    // origin and the Adminium's it talks to, from the served config (`./preview.ts`). Never inside Adminium's frame.
    if (window.parent === window) {
      const { startSkinPreview } = await import("./preview.ts");
      startSkinPreview([window.location.origin, originOf(served.baseUrl)]);
    }
    // A preview or throwaway server's built-in skin, worn for this page load only (stored nowhere); a package draws over it.
    const { takeServedLook } = await import("./preview.ts");
    takeServedLook(served.look);
    // The install's own skin, when it has one: loaded within the kit's budget or not at all, before the first paint.
    // An open tab asks the config again when it is shown: a skin taken away drops at once.
    if (served.skin !== undefined) {
      const { bootSkin } = await import("../view/skin/kit.tsx");
      await bootSkin(served.skin, async () => {
        const again = await resolveSurfaceConfig();
        return again === null || again === "closed" ? null : (again.skin ?? null);
      });
    }
  }

  await app.start();
  const entry = app.persona === "guest" ? entryOf(window.location.pathname, window.location.hash) : { place: null, token: null };
  // The link's code leaves the address bar at once: a reload must not spend it again.
  if (entry.place === "g") window.history.replaceState(window.history.state, "", window.location.pathname);
  // A review link spends nothing as it is read: it stays, so a reload opens the same review page.
  else if (entry.place !== null && entry.place !== "v") window.history.replaceState(window.history.state, "", window.location.pathname.replace(/\/(c|r|paid)\/?$/, "/"));
  // The address bar's screen first, then where the guest's link or kept session takes them: the link wins.
  if (HOSTED) await attachToHost(app);
  if (app.persona === "guest") {
    // The built-in skin the house chose (Settings › Skin), or the served config's for this load, on before the first
    // paint; an install's own package draws over it.
    const [{ skinOf, wearSkin }, { servedLook }] = await Promise.all([import("../view/skins/index.ts"), import("./preview.ts")]);
    await wearSkin(skinOf(servedLook() ?? app.world()?.H?.skin));
    await app.arrive(entry.place, entry.token);
    // Signed in behind the sign-in gate: the site is read again as the guest may see it (a guest the house did not
    // invite is then told so: the next refusal puts the site behind that gate).
    const { gateNow, setGate } = await import("./gate.ts");
    app.subscribe(() => {
      if (gateNow() === "sign-in" && app.state.signedIn !== null) {
        setGate(null);
        app.forget("");
        app.go("home");
      }
    });
    // The house's Landing pages are read again when the tab is shown again: a page switched on or off meanwhile shows.
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") app.forget("guest:page");
    });
    // "Your reservation" is the list for a guest already signed in.
    if (app.state.view === "signin" && app.state.signedIn !== null && entry.place === null) app.go("list");
  }

  createRoot(mount).render(
    <StrictMode>
      <HouseRoot app={app} />
    </StrictMode>,
  );
}

/**
 * Hosted inside Adminium: the address bar follows the screen, and the
 * dashboard's frame — its theme, its language, its sidebar — drives the app.
 */
async function attachToHost(app: HouseApp): Promise<void> {
  const [{ attachUrlSync }, { connectToHost }, { SURFACE_NAV, SURFACE_PARAMS, APP_KEY }] = await Promise.all([import("@adminiumjs/app-kit/url"), import("@adminiumjs/app-kit/embed"), import("../surface-nav.ts")]);
  let bridge: { navigated: (path: string) => void } | null = null;
  const sync = attachUrlSync({
    nav: SURFACE_NAV,
    params: SURFACE_PARAMS,
    side: SURFACE_SIDE,
    bakedBase: import.meta.env.BASE_URL,
    // A page's address is the screen's own value (`pages/<address>`): a reload keeps it.
    go: (view, rest) => app.go(view, rest === undefined ? {} : { page: rest }),
    current: () => app.state.view ?? "home",
    currentRest: () => app.state.page,
    onPath: (path) => bridge?.navigated(path),
  });
  bridge = await connectToHost(APP_KEY, SURFACE_SIDE as "staff" | "customer", sync.path(), {
    onTheme: (theme) => app.setState({ theme }),
    onLocale: (tag) => app.setLang(resolveLocale([tag])),
    onPath: (path) => sync.applyPath(path),
  });
  let last = app.state.view;
  let lastPage = app.state.page;
  app.subscribe(() => {
    if (app.state.view === last && app.state.page === lastPage) return;
    last = app.state.view;
    lastPage = app.state.page;
    sync.reflect();
  });
}
