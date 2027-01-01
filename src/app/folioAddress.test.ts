/**
 * The company and address on a folio, as the desk writes them: a line each, sent only when they changed, cleared by
 * emptying the box; and on an install whose stays have no such column yet, no box and nothing sent.
 */
import { describe, expect, it } from "vitest";

import { DemoAdminium } from "../demo/adminium.ts";
import { PEOPLE } from "../demo/desk.ts";
import { blankNb, nbChanged, nbValues, openEdit } from "./desk.ts";
import { HouseApp } from "./house.ts";
import { renderVals } from "./vals/base.ts";

async function atDesk() {
  const demo = new DemoAdminium();
  demo.desk.person = PEOPLE.manager;
  const app = new HouseApp({ guest: demo.guest, desk: demo.desk }, "desk");
  await app.start();
  for (let i = 0; i < 8; i += 1) {
    app.world();
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
  return { demo, app, old: () => app.world()!.stays.find((st) => st.state === "in" || st.state === "booked")! };
}

describe("the folio's address", () => {
  it("is kept a line each, with no empty ones, and is none while the box is empty", async () => {
    const { app } = await atDesk();
    const nb = blankNb(app);
    expect(nbValues(nb)).not.toHaveProperty("bill_to");
    expect(nbValues({ ...nb, billTo: " Brennan Boats Ltd \n\n 4 Dock Road\r\nBellhaven \n" })["bill_to"]).toBe("Brennan Boats Ltd\n4 Dock Road\nBellhaven");
  });

  it("is sent with a change only when it moved, and emptied by emptying the box", async () => {
    const { app, old } = await atDesk();
    openEdit(app, old());
    const nb = app.state.nb!;
    expect(renderVals(app)["nb"]).toMatchObject({ billOn: true, billTo: "" });
    expect(nbChanged(old(), nb)).not.toHaveProperty("bill_to");
    expect(nbChanged(old(), { ...nb, billTo: "Brennan Boats Ltd" })).toEqual({ bill_to: "Brennan Boats Ltd" });
    expect(nbChanged({ ...old(), billTo: "Brennan Boats Ltd" }, { ...nb, billTo: "" })).toEqual({ bill_to: null });
  });

  it("is not asked for, and never sent, where the stays have no such column yet", async () => {
    const { app, old } = await atDesk();
    openEdit(app, old());
    for (const st of app.world()!.stays) st.billTo = null;
    expect(renderVals(app)["nb"]).toMatchObject({ billOn: false });
    expect(nbValues(app.state.nb!)).not.toHaveProperty("bill_to");
    expect(nbChanged(old(), app.state.nb!)).not.toHaveProperty("bill_to");
  });
});

describe("after the guest has left", () => {
  it("is written from the folio, saved a line each, and offered only where the stays have the box", async () => {
    const { app } = await atDesk();
    const gone = app.world()!.stays.find((st) => st.state === "out")!;
    app.go("folio", { folioId: gone.id });
    type V = Record<string, never>;
    const acts = () => ((renderVals(app)["fo"] as V)["actions"] as unknown as { id: string; go: () => void }[]).map((a) => a.id);
    expect(acts()).toContain("ad");
    ((renderVals(app)["fo"] as V)["actions"] as unknown as { id: string; go: () => void }[]).find((a) => a.id === "ad")!.go();
    const box = () => renderVals(app)["ba"] as unknown as { open: boolean; text: string; onText: (e: { target: { value: string } }) => void; confirm: () => void };
    expect([box().open, box().text]).toEqual([true, ""]);
    box().onText({ target: { value: "Brennan Boats Ltd\n\n4 Dock Road " } });
    box().confirm();
    for (let i = 0; i < 20; i += 1) await new Promise((resolve) => setTimeout(resolve, 5));
    expect(app.state.billId).toBeNull();
    expect(app.world()!.stays.find((st) => st.id === gone.id)!.billTo).toBe("Brennan Boats Ltd\n4 Dock Road");
    for (const st of app.world()!.stays) st.billTo = null;
    expect(acts()).not.toContain("ad");
  });

  it("is emailed still: a finished stay keeps everything but that, its address and its language", async () => {
    const { demo, app } = await atDesk();
    const gone = app.world()!.stays.find((st) => st.state === "out")!;
    const sent = await demo.desk.emailFolio(gone.id, false);
    expect([sent["status"], typeof sent["folio_sent_at"]]).toEqual(["departed", "string"]);
    await expect(demo.desk.edit(gone.id, { guests: 1 })).rejects.toMatchObject({ code: "RECORD_LOCKED" });
  });
});
