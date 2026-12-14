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
/** Whether this person may delete: asked once per door. */
const deleters = new WeakMap<object, ReviewsPaneVals["mayDelete"]>();
const never: ReviewsPaneVals["mayDelete"] = () => Promise.resolve(false);

/** Why reviews wait: one reader per door, so the screen's reload is not asked again on every draw. */
const holders = new WeakMap<object, ReviewsPaneVals["holds"]>();
const noHolds: ReviewsPaneVals["holds"] = () => Promise.resolve(new Map());

function holdsOf(desk: HouseApp["ports"]["desk"]): ReviewsPaneVals["holds"] {
  if (desk?.reviewHolds === undefined) return noHolds;
  let read = holders.get(desk);
  if (read === undefined) {
    read = (ids) => desk.reviewHolds!(ids);
    holders.set(desk, read);
  }
  return read;
}

function mayDeleteOf(desk: HouseApp["ports"]["desk"]): ReviewsPaneVals["mayDelete"] {
  if (desk?.mayDeleteReviews === undefined || desk.deleteReview === undefined) return never;
  let ask = deleters.get(desk);
  if (ask === undefined) {
    const once = desk.mayDeleteReviews();
    ask = () => once;
    deleters.set(desk, ask);
  }
  return ask;
}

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
    holds: holdsOf(desk),
    mayDelete: mayDeleteOf(desk),
    deleteReview: async (id: Id, reason) => {
      if (desk?.deleteReview === undefined) return false;
      try {
        await desk.deleteReview(id, reason);
        app.toast(tr("Review deleted."));
        return true;
      } catch (error) {
        app.toast(app.refused(error), "warn");
        return false;
      }
    },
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
