/**
 * What the desk hands its Skin pane (`../view/SkinPane.tsx`): the house's
 * settings row as Adminium answered it (its columns say what this install can
 * take), whether this person may set the skin (a manager), how a change is
 * saved, where the guest site is for Preview, the install's own skin package
 * (and whether the server's admin chose it), and whether this person may open
 * Studio's Skins. Staff only.
 */
import type { PreviewValues } from "@adminiumjs/skin-kit/preview";

import type { SkinWorn } from "../data/ports.ts";
import { tr } from "../i18n/tr.ts";
import type { HouseApp } from "./house.ts";

export interface SkinPaneVals {
  settings: Readonly<Record<string, unknown>> | null;
  mayEdit: boolean;
  save: (values: Record<string, string | boolean | null>) => Promise<boolean>;
  customerAt: string | null;
  skinPackage: () => Promise<SkinWorn | null>;
  mayOpenStudioSkins: () => Promise<boolean>;
  previewHere?: (values: PreviewValues, makeLive: () => Promise<boolean>) => void;
}

const none = (): Promise<SkinWorn | null> => Promise.resolve(null);
const no = (): Promise<boolean> => Promise.resolve(false);
/** One pair of readers per door, so the pane asks once per desk. */
const readers = new WeakMap<object, { skinPackage: () => Promise<SkinWorn | null>; mayOpenStudioSkins: () => Promise<boolean> }>();

export function skinPaneVals(app: HouseApp): SkinPaneVals {
  const desk = app.ports.desk;
  const settings = app.deskHouse()?.settings ?? null;
  const save = async (values: Record<string, string | boolean | null>): Promise<boolean> => {
    if (desk?.saveLook === undefined || settings === null) return false;
    try {
      await desk.saveLook(settings["id"] as never, values);
      app.toast(tr("Live. Guests see it now."));
      app.reloadHouse();
      return true;
    } catch (error) {
      app.toast(app.refused(error), "warn");
      return false;
    }
  };
  let read = { skinPackage: none, mayOpenStudioSkins: no };
  if (desk !== undefined) {
    read = readers.get(desk) ?? {
      skinPackage: desk.skinPackage === undefined ? none : () => desk.skinPackage!(),
      mayOpenStudioSkins: desk.mayOpenStudioSkins === undefined ? no : () => desk.mayOpenStudioSkins!(),
    };
    readers.set(desk, read);
  }
  return {
    settings,
    mayEdit: app.isManager() && desk?.saveLook !== undefined,
    save,
    customerAt: desk?.customerAddress?.() ?? null,
    skinPackage: read.skinPackage,
    mayOpenStudioSkins: read.mayOpenStudioSkins,
    ...(app.demo?.previewHere === undefined ? {} : { previewHere: app.demo.previewHere }),
  };
}
