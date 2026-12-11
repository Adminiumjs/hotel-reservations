/**
 * The house on screen: one controller, its values worked out on every change,
 * and the design's screens drawn from them — the guest site or the desk, the
 * sheets and dialogs over either, and the toasts.
 */
import { Component, useEffect, useLayoutEffect, useRef, useSyncExternalStore, type ReactNode } from "react";

import { DeskView } from "../view/DeskView.tsx";
import { GuestView } from "../view/GuestView.tsx";
import { OverlaysView } from "../view/OverlaysView.tsx";
import { ToastsView } from "../view/ToastsView.tsx";
import { isRulesScreen, SKIN } from "../view/skin/kit.tsx";
import { skinFor, skinOf, useWornSkin, WornSkin } from "../view/skins/index.ts";
import { tr } from "../i18n/tr.ts";
import type { HouseApp } from "./house.ts";
import type { OwnerTheme } from "@adminiumjs/skin-kit";
import { VisitBanner } from "@adminiumjs/skin-kit/visits";

import { applyBrand, packageLook } from "./brand.ts";
import { useGate } from "./gate.ts";
import { usePreview } from "./preview.ts";
import { DESK, GUEST } from "./sides.ts";
import { renderVals } from "./vals/base.ts";
import { useCountedVisits } from "./visits.ts";

import "./tokens.css";
import "./house.css";

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

/** The sheet or dialog on top, if one is open. */
function topLayer(): HTMLElement | null {
  const all = [...document.querySelectorAll<HTMLElement>('[role="dialog"],[role="alertdialog"],aside[data-sheet],aside[data-nav-sheet]')];
  return all[all.length - 1] ?? null;
}

/**
 * A sheet or dialog keeps the keyboard inside it: the safe choice is focused
 * as it opens (the element marked `data-autofocus`, else the first control),
 * Tab goes round its own controls, and closing it gives focus back to what
 * opened it.
 */
function useLayerFocus(): void {
  const layer = useRef<{ el: HTMLElement; opener: Element | null } | null>(null);
  useEffect(() => {
    const top = topLayer();
    const now = layer.current;
    if (top !== null && top !== now?.el) {
      layer.current = { el: top, opener: now?.opener ?? document.activeElement };
      const first = top.querySelector<HTMLElement>("[data-autofocus]") ?? top.querySelector<HTMLElement>(FOCUSABLE);
      first?.focus();
    } else if (top === null && now !== null) {
      layer.current = null;
      if (now.opener instanceof HTMLElement && now.opener.isConnected) now.opener.focus();
    }
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const top = topLayer();
      if (top === null) return;
      const items = [...top.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null);
      if (items.length === 0) return;
      const first = items[0]!;
      const last = items[items.length - 1]!;
      const at = document.activeElement;
      if (!top.contains(at)) {
        e.preventDefault();
        first.focus();
      } else if (e.shiftKey && at === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && at === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}

/** One bad row must never blank the whole site: the screens that failed say so, and a reload tries again. */
class Safe extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }
  override componentDidCatch(error: unknown): void {
    console.error(error);
  }
  override render(): ReactNode {
    if (!this.state.failed) return this.props.children;
    return (
      <main style={{ maxInlineSize: "34rem", margin: "12vh auto", padding: "0 20px", fontFamily: "system-ui, sans-serif", lineHeight: 1.55 }}>
        <h1 style={{ fontSize: "calc(var(--text-2xl) - 2px)", margin: "0 0 10px" }}>{tr("This page could not be drawn.")}</h1>
        <p style={{ margin: "0 0 16px" }}>{tr("Something in it did not add up. Reloading usually puts it right.")}</p>
        <button onClick={() => window.location.reload()} style={{ padding: "10px 16px", borderRadius: "var(--radius-control)", border: "1px solid currentColor", background: "transparent", color: "inherit", font: "inherit", fontWeight: "var(--weight-bold)", cursor: "pointer" }}>
          {tr("Reload")}
        </button>
      </main>
    );
  }
}

export function HouseRoot({ app }: { app: HouseApp }) {
  return (
    <Safe>
      <House app={app} />
    </Safe>
  );
}

function House({ app }: { app: HouseApp }) {
  useSyncExternalStore(app.subscribe, app.snapshot);
  // A preview tab draws again as the desk's unsaved skin changes (`./preview.ts`).
  usePreview();
  // Behind a customer surface's gate the site draws the gate's screen, and again as the gate moves (`./gate.ts`).
  useGate();
  useLayerFocus();
  useEffect(() => {
    const onResize = () => {
      const narrow = window.innerWidth < 900;
      if (narrow !== app.state.isNarrow) app.setState({ isNarrow: narrow });
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") app.closeTop();
    };
    window.addEventListener("resize", onResize);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("keydown", onKey);
    };
  }, [app]);
  const v = renderVals(app);
  // Each screen the guest is shown, and each room type they look at, told to Adminium once a change (Visitors).
  useCountedVisits(app.persona === "guest" ? app.ports.guest : undefined, v, app.state.pickedType);
  // The built-in skin the house wears on its guest site (Settings › Skin; the demo's `?skin=`), never on the desk.
  const brand = v["brand"] as { skin: string | null; theme: OwnerTheme };
  const guest = v["isGuest"] === true;
  const worn = skinOf(brand.skin);
  useWornSkin(guest ? worn : null);
  // An install's own skin package over the built-in skin, while one is loaded: the owner's colours are held to its own.
  const loaded = useSyncExternalStore(SKIN.subscribe, () => SKIN.getState().skin);
  // The owner's theme on the guest site (`theme.ts`), every colour held to AA in both themes over the look it wears.
  const themeKey = JSON.stringify(brand.theme);
  useEffect(() => {
    if (!guest) return undefined;
    return applyBrand(JSON.parse(themeKey) as OwnerTheme, packageLook(skinFor(worn).look, loaded?.tokens ?? null), { packageWorn: loaded !== null });
  }, [guest, worn, themeKey, loaded]);
  // Before the paint: the theme's tokens are on `<html>` (`tokens.css`), where a skin's sit too, never on the house's
  // inner root, so the first frame is drawn in the theme it was asked in.
  useLayoutEffect(() => {
    document.documentElement.lang = String(v["langCode"]);
    document.documentElement.dir = String(v["dir"]);
    document.documentElement.dataset["theme"] = String(v["themeAttr"]);
  });
  // The guest's sheets and dialogs (a reservation's menu, cancelling it, changing its dates, deleting their details)
  // open over its rules screens and are part of them: under a skin they keep the house's own faces too.
  const overlays = <OverlaysView v={v} />;
  return (
    <div data-wh-root="" data-theme={String(v["themeAttr"])} dir={String(v["dir"])} lang={String(v["langCode"])} style={{ minBlockSize: "100vh", background: "var(--surface-3)", color: "var(--fg)" }}>
      <div data-wh-frame="">
        <div style={{ minBlockSize: "100vh", display: "flex", flexDirection: "column", background: "var(--bg)" }}>
          {GUEST ? (
            <WornSkin.Provider value={guest ? worn : "house"}>
              <GuestView v={v} />
            </WornSkin.Provider>
          ) : null}
          {DESK ? <DeskView v={v} /> : null}
          {/* The visit banner, once, outside every slot: what Adminium asks this guest, in its words (0.3.98). */}
          {GUEST && guest ? <VisitBanner client={app.ports.guest?.visits ?? null} language={String(v["langCode"])} /> : null}
          {guest && isRulesScreen(String(v["view"])) ? <div className="wh-rules-layer" data-kit-rules-main="">{overlays}</div> : overlays}
          <ToastsView v={v} />
          <div id="wh-said" className="wh-sr" role="status" aria-live="polite" />
        </div>
      </div>
    </div>
  );
}
