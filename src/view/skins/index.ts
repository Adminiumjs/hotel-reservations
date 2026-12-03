/**
 * THE BUILT-IN SKINS: the house's own, and the three a house may wear instead
 * (Settings › Skin): Editorial and Soft, the family every shop app wears, and
 * Postcard, Hotel's own.
 *
 * A built-in skin is ours, compiled into the site: its tokens and faces in a
 * stylesheet of its own, scoped to `:root[data-skin="<id>"]` and loaded only
 * while it is worn, and its own drawing of a slot where its layout is not the
 * house's. Every skin draws the same screens with the same behaviour; a slot a
 * skin does not draw is the house's.
 *
 * Which drawing a slot gets, in order: an install's own skin package (the
 * kit, `../skin/kit.tsx`), then the chosen built-in skin's, then the house's.
 *
 * What no skin moves: the contract button ("Book and pay"), the figures and
 * totals, the no-withdrawal line, the legal band and the guest's controls
 * (they keep the house's markup, faces and order; a skin's tokens colour them
 * as they colour the page, and the contract button wears the skin's accent,
 * the owner's rule). The rules screens (what is open, a room's prices,
 * reserving, the confirmation, the guest's reservations) are inline-styled on
 * tokens: a skin reaches them through its tokens and, Postcard only,
 * with its postmark beside the dates (a built-in skin may decorate the house's
 * blocks: decoration from the house's data, hidden from screen readers).
 */
import { useEffect, useLayoutEffect, type ComponentType } from "react";

import { DEMO } from "../../surface.ts";
import type { SlotId, SlotProps } from "../skin/props.ts";
import { EDITORIAL } from "./editorial/index.tsx";
import { isSkinId, LOOKS, SKIN_IDS, type SkinId, type SkinLook } from "./looks.ts";
import { POSTCARD } from "./postcard/index.tsx";
import { SOFT } from "./soft/index.tsx";

export { isSkinId, SKIN_IDS, type SkinId };
export { useWorn, WornSkin } from "./worn.ts";

export interface BuiltInSkin {
  /** Its own drawing of a slot, where its layout is not the house's. */
  drawings: { [K in SlotId]?: ComponentType<SlotProps[K]> };
  /** Its stylesheet (tokens, faces, rules), loaded while it is worn. The house's is the site's own sheet. */
  sheet?: () => Promise<unknown>;
  /** Its colours and faces as the owner's theme is held to them (`looks.ts`; its `tokens.test.ts` holds them to its `tokens.css`). */
  look: SkinLook;
}

const SKINS: Record<SkinId, BuiltInSkin> = {
  house: { drawings: {}, look: LOOKS.house },
  editorial: { drawings: EDITORIAL, sheet: () => import("./editorial/editorial.css"), look: LOOKS.editorial },
  soft: { drawings: SOFT, sheet: () => import("./soft/soft.css"), look: LOOKS.soft },
  postcard: { drawings: POSTCARD, sheet: () => import("./postcard/postcard.css"), look: LOOKS.postcard },
};

/** The address as the page opened: the demo's `?skin=` must outlive anything that rewrites it. */
const OPENED_WITH = typeof window === "undefined" ? "" : window.location.search;

/**
 * The skin the site wears: the house's choice, or its own. The demo also takes `?skin=<id>`, read as the page opens,
 * so the visual run can show each (a hosted site reads only `?skin=off`, the kit's, which takes a skin package off).
 */
export function skinOf(chosen: unknown, search: string = OPENED_WITH): SkinId {
  if (DEMO) {
    const asked = new URLSearchParams(search).get("skin");
    if (isSkinId(asked)) return asked;
  }
  return isSkinId(chosen) ? chosen : "house";
}

export function skinFor(id: SkinId): BuiltInSkin {
  return SKINS[id];
}

/** Name the skin on the page (its tokens and rules hang on it) and load its sheet. Resolves once the sheet is in. */
export async function wearSkin(id: SkinId): Promise<void> {
  if (typeof document === "undefined") return;
  if (id === "house") delete document.documentElement.dataset["skin"];
  else document.documentElement.dataset["skin"] = id;
  await SKINS[id].sheet?.();
}

const useBeforePaint = typeof document === "undefined" ? useEffect : useLayoutEffect;

/**
 * Wear a skin while the guest's pages are drawn, and take it off when they go (the demo draws the house's desk on the
 * same page, which no skin reaches). `null`: no skin (the desk).
 */
export function useWornSkin(id: SkinId | null): void {
  useBeforePaint(() => {
    if (id === null || id === "house") {
      delete document.documentElement.dataset["skin"];
      return undefined;
    }
    void wearSkin(id);
    return () => {
      if (document.documentElement.dataset["skin"] === id) delete document.documentElement.dataset["skin"];
    };
  }, [id]);
}
