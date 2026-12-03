/**
 * What the desk hands its Skin pane (`../view/SkinPane.tsx`): the house's
 * settings row as Adminium answered it (its columns say what this install can
 * take), whether this person may set the skin (a manager), how a change is
 * saved, where the guest site is for Preview, and the install's own skin
 * package. Staff only.
 */
import type { PreviewValues } from "@adminiumjs/skin-kit/preview";

import { tr } from "../i18n/tr.ts";
import type { HouseApp } from "./house.ts";

export interface SkinPaneVals {
  settings: Readonly<Record<string, unknown>> | null;
  mayEdit: boolean;
  save: (values: Record<string, string | boolean | null>) => Promise<boolean>;
  customerAt: string | null;
  skinPackage: () => Promise<string | null>;
  previewHere?: (values: PreviewValues, makeLive: () => Promise<boolean>) => void;
}

const none = (): Promise<string | null> => Promise.resolve(null);
/** One reader per door, so the pane asks once per desk. */
const packages = new WeakMap<object, () => Promise<string | null>>();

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
  let skinPackage = none;
  if (desk?.skinPackage !== undefined) {
    skinPackage = packages.get(desk) ?? (() => desk.skinPackage!());
    packages.set(desk, skinPackage);
  }
  return {
    settings,
    mayEdit: app.isManager() && desk?.saveLook !== undefined,
    save,
    customerAt: desk?.customerAddress?.() ?? null,
    skinPackage,
    ...(app.demo?.previewHere === undefined ? {} : { previewHere: app.demo.previewHere }),
  };
}
