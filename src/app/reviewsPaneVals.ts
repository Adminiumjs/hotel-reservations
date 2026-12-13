/**
 * What the desk hands its Reviews screen (`../view/ReviewsPane.tsx`): the house's settings row as Adminium
 * answered it, whether this person may move reviews and set the switches (a manager), how Forms & surveys' reviews
 * are read and moved, and the room types' names. Staff only.
 */
import type { Id } from "../data/wire.ts";
import { tr } from "../i18n/tr.ts";
import type { ReviewsPaneVals } from "../view/ReviewsPane.tsx";
import type { HouseApp } from "./house.ts";

/** One reader per door, so the screen asks once per visit and not on every draw. */
const readers = new WeakMap<object, ReviewsPaneVals["read"]>();
const none: ReviewsPaneVals["read"] = () => Promise.resolve(null);

export function reviewsPaneVals(app: HouseApp): ReviewsPaneVals {
  const desk = app.ports.desk;
  const settings = app.deskHouse()?.settings ?? null;
  let read = none;
  if (desk?.reviews !== undefined) {
    read = readers.get(desk) ?? (() => desk.reviews!());
    readers.set(desk, read);
  }
  const types = app.world()?.typeById ?? {};
  return {
    settings,
    mayEdit: app.isManager() && desk?.saveReview !== undefined,
    houseName: app.world()?.H.name ?? "",
    typeName: (id) => types[id]?.name ?? "",
    read,
    saveReview: async (id: Id, values) => {
      if (desk?.saveReview === undefined) return false;
      try {
        await desk.saveReview(id, values);
        app.toast(values.reply !== undefined ? tr("Reply posted.") : values.state === "published" ? tr("Published.") : tr("Hidden."));
        return true;
      } catch (error) {
        app.toast(app.refused(error), "warn");
        return false;
      }
    },
    saveSettings: async (values) => {
      if (desk?.saveReviewSettings === undefined || settings === null) return false;
      try {
        await desk.saveReviewSettings(settings["id"] as Id, values);
        app.toast(tr("Saved."));
        app.reloadHouse();
        return true;
      } catch (error) {
        app.toast(app.refused(error), "warn");
        return false;
      }
    },
    openStay: (id) => app.go("folio", { folioId: Number(id) }),
  };
}
