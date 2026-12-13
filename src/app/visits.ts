/**
 * What the guest site tells Adminium for the owner's Visitors tab (Adminium 0.3.98): the screen the guest is shown,
 * by the name the manifest's customer `routes` give it, and a look at one room type, by reading its row.
 *
 * The screen is the one DRAWN (`vals/guest.ts`'s `show…` flags): behind the gate, a sign-in asked for in place of a
 * guest's stays, or a page that is not here are what the guest sees, whatever the view asked for. Once a change, never
 * a render: each is an effect keyed on plain values (the screen's name and which one, the room type's id), never on a
 * function. Nothing is sent while the site loads, for the gate, or for the not-found page. Adminium decides whether
 * any of it is counted, and asks the guest first where the owner said so; the site keeps no consent of its own.
 */
import { useEffect } from "react";

import type { GuestPort } from "../data/ports.ts";

type V = Record<string, unknown>;

/** Each drawn screen, by its `show…` flag, and its name in the manifest's customer `routes`, in the order they are told apart. */
export const SHOWN_SCREENS: readonly (readonly [flag: string, name: string])[] = [
  ["showHome", "home"],
  ["showRooms", "rooms"],
  ["showFind", "find"],
  ["showResults", "results"],
  ["showType", "roomType"],
  ["showReserve", "reserve"],
  ["showConf", "confirmation"],
  ["showSignin", "signIn"],
  ["showList", "reservations"],
  ["showOne", "reservation"],
  ["showGiftCard", "giftCard"],
  ["showLegal", "legal"],
  ["showPage", "page"],
  // The guests' reviews, and the review e-mail's page.
  ["showReviews", "reviews"],
  ["showReview", "review"],
];

/** Screens that are a new one for each room type, page or legal text they show. */
const BY_WHICH: Readonly<Record<string, (v: V, picked: string | null) => string>> = {
  roomType: (_v, picked) => picked ?? "",
  page: (v) => String(v["pageAddress"] ?? ""),
  legal: (v) => String(v["pageAddress"] ?? ""),
};

/** The screen drawn now and which one it is (`roomType\n3`); null while the site loads, for the gate and the not-found page. */
export function shownScreen(v: V, picked: string | null): string | null {
  if (v["isGuest"] !== true || v["loading"] === true || v["loadError"] === true) return null;
  if (v["showGate"] === true || v["show404"] === true) return null;
  const found = SHOWN_SCREENS.find(([flag]) => v[flag] === true);
  if (found === undefined) return null;
  const which = BY_WHICH[found[1]];
  return which === undefined ? found[1] : `${found[1]}\n${which(v, picked)}`;
}

/** The room type whose page is drawn now, by its id; null on any other screen. */
export function lookedType(v: V, picked: string | null): string | null {
  return v["isGuest"] === true && v["loading"] !== true && v["showType"] === true && picked !== null ? picked : null;
}

/** Tell Adminium each screen the guest is shown, and each room type they look at: once a change. */
export function useCountedVisits(port: Pick<GuestPort, "seen" | "looked"> | undefined, v: V, picked: string | null): void {
  const shown = shownScreen(v, picked);
  const looked = lookedType(v, picked);
  useEffect(() => {
    if (shown !== null) port?.seen?.(shown.split("\n")[0]!);
  }, [port, shown]);
  useEffect(() => {
    if (looked !== null) port?.looked?.(looked);
  }, [port, looked]);
}
