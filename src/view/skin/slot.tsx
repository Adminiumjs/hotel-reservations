/**
 * A SLOT POINT: where the guest side hands a part of its chrome or its home
 * page to the look.
 *
 * The page gives a slot its props (`props.ts`) and the slot's own words in the
 * guest's language (`t`, the house's own messages), and the look draws it: a
 * skin package the house wears, through the skin kit's slot (`makeSlot`), with
 * the house's own look as the fallback; the built-in skin the house wears
 * (`../skins/`), where it draws the slot; the house's own look (`house.tsx`)
 * otherwise. The wrapper is `display: contents` (`.wh-slot`), so it draws no
 * box and the page lays out as it always did; it marks where a slot's DOM
 * begins and ends (`data-slot`).
 */
import { makeSlot } from "@adminiumjs/skin-kit/react";
import type { ComponentType } from "react";

import { tr } from "../../i18n/tr.ts";
import { skinFor } from "../skins/index.ts";
import { useWorn } from "../skins/worn.ts";
import { HOUSE } from "./house.tsx";
import type { SlotId, SlotProps } from "./props.ts";

type T = typeof tr;

/** Each slot's own words, from the house's messages (`tr`, so the words collector finds each sentence). */
export const WORDS: { [K in SlotId]: (t: T) => SlotProps[K]["t"] } = {
  announcement: () => ({ label: tr("Announcement") }),
  header: () => ({}),
  footer: () => ({}),
  "home.hero": () => ({}),
  "home.story": () => ({ title: tr("The house") }),
  "home.morning": () => ({ title: tr("In the morning") }),
  "home.visit": () => ({ title: tr("Finding us") }),
  "home.rooms": () => ({ title: tr("The rooms"), look: tr("Look at this room") }),
  "room.card": () => ({ look: tr("Look at this room") }),
};

const useT = (): T => tr;
/** The worn built-in skin's drawing of a slot, where it draws one; the house's otherwise. */
const useDrawing = <K extends SlotId>(id: K): ComponentType<SlotProps[K]> => {
  const worn = useWorn();
  return (skinFor(worn).drawings[id] ?? HOUSE[id]) as unknown as ComponentType<SlotProps[K]>;
};

/** `<Slot id="home.hero" props={…} />`: the look's drawing of the slot. */
export const Slot = makeSlot<SlotProps, T>({ className: "wh-slot", words: WORDS, useT, useDrawing });

export type SlotInput<K extends SlotId> = Omit<SlotProps[K], "t">;
