/**
 * A customer surface Adminium closed with nothing to serve (its key taken back,
 * or its host's surface gone: the config answered `503 SURFACE_CLOSED`): the
 * title and one line, in the visitor's language, and nothing else: no header,
 * footer, band or skin, since there is no house to read them from.
 */
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { locale, setLocale, tr } from "../i18n/tr.ts";
import { dirFor } from "../i18n/locales.ts";

import "../app/tokens.css";
import "./guest.css";

function ClosedAlone() {
  return (
    <main className="wh-closed" data-wh-closed="">
      <h1>{tr("This site is closed")}</h1>
      <p>{tr("There is nothing to show here just now. Please try again later.")}</p>
    </main>
  );
}

/** Draw the closed site on the page, in the visitor's language and theme. */
export function showClosedAlone(mount: HTMLElement, lang: string, theme: "light" | "dark"): void {
  setLocale(lang);
  document.documentElement.lang = locale();
  document.documentElement.dir = dirFor(locale());
  document.documentElement.dataset["theme"] = theme;
  document.title = tr("This site is closed");
  createRoot(mount).render(
    <StrictMode>
      <ClosedAlone />
    </StrictMode>,
  );
}
