// @vitest-environment happy-dom
/**
 * The desk's Reviews screen, drawn: how new reviews go out and its one-time note, why a review waits (Adminium's
 * filter), and Delete only for whoever Adminium lets delete, with a reason and "This can't be undone".
 */
import { act } from "react";
import { createRoot, type Root as ReactRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

import { setLocale } from "../i18n/tr.ts";
import type { RvHold } from "../reviews-module/index.ts";
import { noteDue, ReviewsPane, RV_STAFF_WORDS, type ReviewsPaneVals } from "./ReviewsPane.tsx";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: ReactRoot | null = null;
let host: HTMLElement | null = null;
afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = null;
  host = null;
});

const waiting = { id: 7, app: "hotel", subject_key: "12", about_key: "1", about_name: "Harbour room", stars: 5, title: "BEST WEEKEND", body: "PERFECT!!!", shown_name: "Kasia L.", state: "waiting", hide_reason: null, reply: null, submitted_at: "2026-07-20T10:00:00Z" };
const hold: RvHold = { id: "7", reasons: ["shouting"], private: null, mode: "check", held: false };

function valsOf(more: Partial<ReviewsPaneVals> = {}): ReviewsPaneVals {
  return {
    settings: { id: 1, reviews_on: true, reviews_public: true, reviews_publish: "check", reviews_publish_asked: null },
    mayEdit: true,
    houseName: "Wren House",
    typeName: () => "Harbour room",
    read: () => Promise.resolve({ reviews: [waiting], totals: [] }),
    holds: () => Promise.resolve(new Map([["7", hold]])),
    mayDelete: () => Promise.resolve(true),
    deleteReview: vi.fn(() => Promise.resolve(true)),
    saveReview: vi.fn(() => Promise.resolve(true)),
    saveSettings: vi.fn(() => Promise.resolve(true)),
    openStay: () => undefined,
    ...more,
  };
}

async function draw(vals: ReviewsPaneVals): Promise<HTMLElement> {
  setLocale("en-US");
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  await act(async () => root!.render(<ReviewsPane {...vals} />));
  await act(async () => new Promise((resolve) => setTimeout(resolve, 0)));
  return host;
}

const button = (at: HTMLElement, words: string): HTMLButtonElement => [...at.querySelectorAll("button")].find((b) => b.textContent?.trim() === words)!;

describe("the desk's Reviews screen", () => {
  it("shows the house's mode, offers publishing at once once, and keeps the answer", async () => {
    const vals = valsOf();
    const at = await draw(vals);
    const checked = at.querySelector<HTMLInputElement>('input[name="wh-rvp-mode"]:checked');
    expect(checked?.value).toBe("check");
    expect(at.textContent).toContain(RV_STAFF_WORDS["mode.applies"]);
    expect(at.textContent).toContain(RV_STAFF_WORDS["note.title"]);
    await act(async () => button(at, RV_STAFF_WORDS["note.switch"]).click());
    expect(vals.saveSettings).toHaveBeenCalledWith({ reviews_publish: "hold", reviews_publish_asked: expect.stringMatching(/^\d{4}-\d\d-\d\dT/) });
  });

  it("asks the note only while the house checks each first and nobody answered it", () => {
    expect(noteDue({ reviews_publish: "check", reviews_publish_asked: null })).toBe(true);
    expect(noteDue({ reviews_publish: null })).toBe(true);
    expect(noteDue({ reviews_publish: "check", reviews_publish_asked: "2026-07-20T10:00:00Z" })).toBe(false);
    expect(noteDue({ reviews_publish: "hold", reviews_publish_asked: null })).toBe(false);
    expect(noteDue(null)).toBe(false);
  });

  it("says what Adminium's filter found on a waiting review, as advice while each is checked first", async () => {
    const at = await draw(valsOf());
    expect(at.textContent).toContain("The filter found shouting. Check before you publish.");
    expect(button(at, "Publish")).toBeDefined();
  });

  it("never offers Publish for a review Adminium kept private", async () => {
    const at = await draw(valsOf({ holds: () => Promise.resolve(new Map([["7", { ...hold, reasons: [], private: "site-off" as const }]])) }));
    expect(at.textContent).toContain(RV_STAFF_WORDS["held.siteOff"]);
    expect(button(at, "Publish")).toBeUndefined();
  });

  it("deletes for good only with a reason, and says it can't be undone", async () => {
    const vals = valsOf();
    const at = await draw(vals);
    await act(async () => button(at, "Delete").click());
    expect(at.textContent).toContain(RV_STAFF_WORDS["delete.cantUndo"]);
    await act(async () => button(at, "Delete for good").click());
    expect(at.textContent).toContain("Choose a reason first.");
    expect(vals.deleteReview).not.toHaveBeenCalled();
    const looksFake = [...at.querySelectorAll<HTMLInputElement>('input[type="radio"]')].find((r) => r.value === "looks-fake")!;
    await act(async () => looksFake.click());
    await act(async () => button(at, "Delete for good").click());
    expect(vals.deleteReview).toHaveBeenCalledWith(7, "looks-fake");
  });

  it("shows Delete to nobody Adminium doesn't let delete", async () => {
    const at = await draw(valsOf({ mayDelete: () => Promise.resolve(false) }));
    expect(button(at, "Delete")).toBeUndefined();
    expect(button(at, "Hide")).toBeDefined();
  });
});
