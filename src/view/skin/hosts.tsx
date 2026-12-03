/**
 * THE PAGE'S OWN CONTROLS A SLOT MAY PLACE, IN ONE PLACE.
 *
 * A skin draws the header and the footer from data, but it never draws the
 * nav, the theme switch, the guest's reservation, "Search your dates" or the
 * language switch: those are the page's, with their behaviour, their words and
 * their accessibility, and a slot only says where each one goes. The house's
 * own look places the nav and the theme switch in its header and the language
 * switch in its footer, where they always were; the others are there for a
 * look that places them.
 */
import { Fragment, type ReactNode } from "react";

import { tr } from "../../i18n/tr.ts";
import { Icon } from "../dom.tsx";
import { useOwnerPages } from "../OwnerPage.tsx";
import { useValues } from "./context.ts";
import type { HostId } from "./props.ts";

function NavHost() {
  const v = useValues();
  const pages = useOwnerPages(v.landingList ?? []);
  return (
    <nav className="wh-nav">
      {(v.guestNav ?? []).map((g: { id: string; label: string; current: string; go: () => void }, i: number) => (
        <Fragment key={i}>
          <button onClick={g.go} aria-current={g.current as "page" | "false"} className="wh-nav-link">
            {g.label}
          </button>
        </Fragment>
      ))}
      {/* The house's pages after its own places: the live Landing pages, then the worn skin package's own. */}
      {pages.map((p) => (
        <button key={`page:${p.address}`} onClick={() => v.goPage?.(p.address)} aria-current={v.view === "page" && v.pageAddress === p.address ? "page" : "false"} className="wh-nav-link">
          {p.title}
        </button>
      ))}
    </nav>
  );
}

function ThemeHost() {
  const v = useValues();
  return (
    <button onClick={v.toggleTheme} aria-label={tr("Switch between light and dark")} title={v.themeTitle} className="wh-icon-button">
      <span data-icon={v.themeIcon} className="wh-icon-16"><Icon name={v.themeIcon} /></span>
    </button>
  );
}

function AccountHost() {
  const v = useValues();
  const mine = (v.guestNav ?? []).find((g: { id: string }) => g.id === "signin") as { label: string; current: string; go: () => void } | undefined;
  if (mine === undefined) return null;
  return (
    <button onClick={mine.go} aria-current={mine.current as "page" | "false"} className="wh-nav-link">
      {mine.label}
    </button>
  );
}

function CheckHost() {
  const v = useValues();
  return (
    <button onClick={v.goSearchFocus} className="wh-check">
      <span data-icon="calendar-search" className="wh-icon-14"><Icon name="calendar-search" /></span>
      {tr("Search your dates")}
    </button>
  );
}

function LanguageHost() {
  const v = useValues();
  return (
    <label className="wh-lang">
      <span data-icon="languages" className="wh-icon-14"><Icon name={"languages"} /></span>
      <span className="wh-sr">{v.langLabel}</span>
      <select value={v.lang} onChange={v.onLang} className="wh-lang-select">
        {(v.languages ?? []).map((o: { value: string; label: string }, i: number) => (
          <Fragment key={i}>
            <option value={o.value} lang={o.value}>
              {o.label}
            </option>
          </Fragment>
        ))}
      </select>
    </label>
  );
}

/** What each host draws: the page's own control (C3 hands these to the kit's runtime). */
export const HOST_DRAWERS: { readonly [K in HostId]: () => ReactNode } = {
  nav: () => <NavHost />,
  theme: () => <ThemeHost />,
  account: () => <AccountHost />,
  check: () => <CheckHost />,
  language: () => <LanguageHost />,
};

/** A host placed by the house's own drawing. */
export function Host({ id }: { id: HostId }): ReactNode {
  return HOST_DRAWERS[id]();
}
