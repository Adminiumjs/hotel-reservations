/**
 * The desk's actions: what a button at the front desk does — open a folio,
 * check a guest in or out, take a booking, record what they pay, move a room.
 * Each asks Adminium through the desk's door and shows what it answers, as the
 * controller's shared actions do (`house.ts`).
 *
 * DESK ONLY: the guest's build never imports this module, so a guest's page
 * carries none of it (the surface gate holds that, `surface-nav.ts`).
 */
import { isApiError, type Id, type LinenRow, type QuoteReply, type StayBody } from "../data/wire.ts";
import { tr } from "../i18n/tr.ts";
import { mailable } from "../lib/mail.ts";
import { money, nightsOf, plus, strip } from "./fmt.ts";
import { blankDetails, mintKey, NO_CODES, type HouseApp, type Nb, type View } from "./house.ts";
import { textsOkFor } from "./textBox.ts";
import { momentWords } from "./vals/guest.ts";
import type { StV } from "./world.ts";

export function openFolio(app: HouseApp, id: Id, from?: View): void {
  app.go("folio", { folioId: id, folioBack: from ?? app.state.view ?? "today", blockId: null, settleOpen: false, chargeOpen: false });
}

/** A stay's nights, each priced as Adminium prices it (the folio's). */
export function folio(app: HouseApp, id: Id) {
  return app.get(`desk:folio:${String(id)}`, () => app.ports.desk!.folio(id));
}

export function counts(app: HouseApp) {
  return app.get(`desk:counts:${app.day}`, () => app.ports.desk!.counts(plus(app.day, -1), 16));
}

export async function doCheckOut(app: HouseApp, st: StV, credit: string | null): Promise<void> {
  app.setState({ coBusy: true });
  if (credit !== null) {
    const ok = await app.write(() => app.ports.desk!.takeOffNights(st.id, credit));
    if (ok === undefined) return app.setState({ coBusy: false });
  }
  await app.write(
    () => app.ports.desk!.checkOut(st.id),
    () => {
      app.setState({ checkoutId: null, coMode: "booked", coBusy: false, blockId: null });
      app.toast(tr("{name} checked out. Room {room} is being cleaned.", { name: st.name, room: st.room ?? "" }));
    },
    (error) => {
      app.setState({ coBusy: false });
      if (isApiError(error) && error.params["requires"] === "balance") {
        app.go("folio", { blockId: st.id, folioId: st.id, checkoutId: null });
        app.toast(tr("Cannot check out — {amount} still on the account.", { amount: strip(money(app.stay(st.id)?.m.balance ?? st.m.balance)) }), "warn");
      } else app.toast(app.refused(error), "warn");
    },
  );
}

export function openSettle(app: HouseApp, id: Id, amount?: string, cap?: number, kind: "taken" | "given_back" = "taken"): void {
  const st = app.stay(id);
  const bal = st === null ? 0 : Math.max(0, st.m.balance);
  app.setState({
    settleOpen: true,
    settleId: id,
    settleCap: cap ?? null,
    settleAmount: amount ?? (kind === "given_back" ? (st?.m.paid ?? 0).toFixed(2) : bal.toFixed(2)),
    settleMethod: "card",
    settleRefNo: "",
    settleTouched: false,
    settleKind: kind,
    settleNote: "",
    cardCode: "",
    cardBusy: false,
    cardErr: "",
    cardCheck: null,
    settleAgainst: null,
    settleKey: mintKey(),
  });
}

/** "Give back to the card": money back to the gift card one payment came from, up to what that payment can still return. */
export function openGiveBackToCard(app: HouseApp, stayId: Id, paymentId: Id, cap: number): void {
  openSettle(app, stayId, cap.toFixed(2), cap, "given_back");
  app.setState({ settleAgainst: paymentId, settleMethod: "gift_card", rowMenu: null });
}

// ── paying online ───────────────────────────────────────────────────────────

/** The service a payment went through, by its plain name: "Stripe", "PayPal" — never a logo, never possessive. */
export function serviceWord(provider: string): string {
  if (provider === "payments-stripe") return "Stripe";
  if (provider === "payments-paypal") return "PayPal";
  if (provider === "payments-square") return "Square";
  return "";
}
/** The chip beside a payment taken online: "Online · Stripe". */
export const onlineChip = (provider: string): string => (serviceWord(provider) === "" ? tr("Online") : tr("Online · {service}", { service: serviceWord(provider) }));
/** Where money paid online goes back to: the card, or the PayPal account the guest paid with. */
export const backTo = (provider: string): "paypal" | "card" => (provider === "payments-paypal" ? "paypal" : "card");

/**
 * Whether the desk offers a stay's pay link: the house takes payments online right now (never while a payment
 * manager rehearses it: a pay link is live money), the stay is still to come or in the house, and something is owed.
 */
export function payLinkOn(app: HouseApp, st: StV): boolean {
  return app.payDesk.online && !app.payDesk.test && app.ports.desk?.payLink !== undefined && (st.state === "booked" || st.state === "in") && st.m.balance > 0.004;
}

/** What to tell a guest before they pay by a link for a stay still to come; nothing once they are here. */
export function payLinkRule(app: HouseApp, st: StV): string {
  return st.state === "booked" ? tr("Tell them first: after {moment}, or if they don't come, you keep what they paid online.", { moment: strip(momentWords(app, st.arrive, st.cancelBy)) }) : "";
}

/** "Copy pay link": the one the guest already holds while it works, else a new one; said with what it asks. */
export async function copyPayLink(app: HouseApp, st: StV, short = false): Promise<void> {
  await app.once("pay-link", async () => {
    try {
      const link = await app.ports.desk!.payLink!(st.id);
      try {
        await navigator.clipboard.writeText(link.url);
        // `short`: the sheet it is copied on says the rest beside it.
        const rule = short ? "" : payLinkRule(app, st);
        app.toast(short ? tr("Pay link copied.") : `${tr("Pay link copied. It opens the pay page for {amount}.", { amount: strip(money(st.m.balance)) })}${rule === "" ? "" : ` ${rule}`}`, "ok", rule === "" ? undefined : 9000);
      } catch {
        // The browser would not copy: the address is said, to copy by hand.
        app.toast(tr("The pay link is made, but this browser would not copy it: {url}", { url: link.url }), "info");
      }
    } catch (error) {
      app.toast(app.refused(error), "warn");
    }
  });
}

/** What an online payment can still give back: what it took, less what went back of it (and was not refused). */
export function refundable(st: StV, payId: Id): number {
  const p = st.pays.find((x) => x.id === payId);
  if (p === undefined || !p.online || p.voided) return 0;
  const back = st.pays.filter((x) => x.kind === "given_back" && !x.voided && x.refundOf === p.id && x.refundState !== "not-sent").reduce((sum, x) => sum + x.amount, 0);
  return Math.max(0, Math.round((p.amount - back) * 100) / 100);
}

/** Refund: what and why first. */
export function openRefund(app: HouseApp, st: StV, payId: Id): void {
  const cap = refundable(st, payId);
  app.setState({ rowMenu: null, rf: { stayId: st.id, payId, cap, step: 1, amount: cap.toFixed(2), reason: "", touched: false, key: mintKey(), busy: false } });
  app.focusSoon("#rf-amount");
}
/** The typed amount, when it is one the payment can give back. */
export function refundAmount(rf: NonNullable<HouseApp["state"]["rf"]>): number | null {
  const n = Number(rf.amount.trim());
  return rf.amount.trim() !== "" && Number.isFinite(n) && n > 0.004 && n <= rf.cap + 0.004 ? Math.round(n * 100) / 100 : null;
}
/** Next: the sentence that says what will happen, once the amount and the reason are said. */
export function refundNext(app: HouseApp): void {
  const rf = app.state.rf;
  if (rf === null) return;
  if (refundAmount(rf) === null || rf.reason.trim() === "") {
    app.setState({ rf: { ...rf, touched: true } });
    app.focusSoon(refundAmount(rf) === null ? "#rf-amount" : "#rf-reason");
    return;
  }
  app.setState({ rf: { ...rf, step: 2 } });
  app.focusSoon("#rf-confirm");
}
/** Refund: the house's given-back row, naming the payment; Adminium sends the money back. Pressed again, never twice. */
export async function doRefund(app: HouseApp): Promise<void> {
  const rf = app.state.rf;
  const amount = rf === null ? null : refundAmount(rf);
  if (rf === null || amount === null || rf.busy) return;
  const st = app.stay(rf.stayId);
  const p = st?.pays.find((x) => x.id === rf.payId);
  app.setState({ rf: { ...rf, busy: true } });
  await app.write(
    () => app.ports.desk!.refundOnline!(rf.stayId, rf.payId, amount.toFixed(2), rf.reason, rf.key),
    () => {
      app.setState({ rf: null });
      app.toast(backTo(p?.provider ?? "") === "paypal" ? tr("Refunded {amount} to the PayPal account.", { amount: strip(money(amount)) }) : tr("Refunded {amount} to the card.", { amount: strip(money(amount)) }));
    },
    (error) => {
      const now = app.state.rf;
      if (now !== null) app.setState({ rf: { ...now, busy: false } });
      app.toast(app.refused(error), "warn");
    },
  );
}

/** "Check the card": what it would pay of what the stay owes, written nowhere. */
export async function checkCard(app: HouseApp, stayId: Id): Promise<void> {
  const code = app.state.cardCode.trim();
  if (code === "" || app.state.cardBusy) return;
  app.setState({ cardBusy: true, cardErr: "", cardCheck: null });
  // The answer is for the card typed on the dialog that asked: closed, or another code typed since, it goes unheard.
  const still = () => app.state.settleOpen && app.state.settleId === stayId && app.state.settleMethod === "gift_card" && app.state.cardCode.trim() === code;
  try {
    // What the code is, as this person may know it: a voucher or a discount code typed here is said to be one.
    const found = await app.ports.desk!.lookUpCode(code).catch(() => null);
    if (!still()) return;
    if (found !== null && found.kind !== "gift-card") {
      app.setState({ cardBusy: false, cardErr: found.kind === "code" ? tr("That is a discount code, not a gift card. A code is typed when the stay is booked.") : tr("That is a voucher, not a gift card. A voucher is typed when the stay is booked.") });
      return;
    }
    const check = await app.ports.desk!.quoteCard(stayId, code);
    if (!still()) return;
    app.setState({ cardBusy: false, cardCheck: check });
  } catch (error) {
    if (!still()) return;
    app.setState({ cardBusy: false, cardErr: cardWords(app, error) });
  }
}

/** Whether a save may have been made though its answer never came: no answer at all, or a server that stumbled. */
export const unsure = (error: unknown): boolean => !isApiError(error) || error.status === 0 || error.status >= 500 || error.status === 408;

/** Why a card was not taken, in the desk's words. */
export function cardWords(app: HouseApp, error: unknown): string {
  if (isApiError(error) && error.code === "VALIDATION_FAILED") {
    const fields = (error.params["fields"] ?? {}) as Record<string, { code?: string }>;
    if (fields["card_code"] !== undefined) return tr("The house does not know that card. Check the code on the back.");
  }
  if (isApiError(error) && (error.code === "COLUMN_FORBIDDEN" || error.code === "FORBIDDEN")) return tr("That is not for your role.");
  if (isApiError(error) && error.code === "POSTING_REFUSED") {
    // "Not allowed" is the card's answer both when nothing is owing and when less is owing than was asked of it
    // (somebody paid since the check): the account as it stands says which.
    const owing = app.stay(app.state.settleId)?.m.balance ?? 0;
    if (error.params["reason"] === "not-allowed" && owing > 0.004) return tr("The account has changed since the card was checked. Check the card again.");
    return app.postingWords(error);
  }
  return app.refused(error);
}

export function openCheckin(app: HouseApp, id: Id): void {
  app.setState({ checkinId: id, pickedRoom: null, ciAlt: false, ciType: null, ciUp: false, ciErr: "", ciBusy: false, ciMissed: "charge" });
}

export async function confirmCheckin(app: HouseApp): Promise<void> {
  const s = app.state;
  const cs = app.stay(s.checkinId);
  const w = app.world();
  const n = s.pickedRoom;
  if (cs === null || n === null || s.ciBusy || w === null) return;
  const room = w.rooms.find((r) => r.n === n)!;
  app.setState({ ciBusy: true, ciErr: "" });
  const desk = app.ports.desk!;
  await app.write(
    async () => {
      // Another type priced at its own rate is a change of the stay first; a better room at the booked price is only the room.
      // …at the price the sheet showed for it: a price moved since is refused, never taken unseen.
      if (s.ciType !== null && !s.ciUp && s.ciType !== cs.type) {
        const shown = app.peek<QuoteReply>(`quote-edit:${String(cs.id)}:type:${s.ciType}`);
        await desk.edit(cs.id, { room_type_id: Number(s.ciType) }, shown === undefined ? undefined : String(shown.data["total"]));
      }
      if (cs.state === "noshow") return desk.cameAfterAll(cs.id, { roomId: room.id, chargeMissed: s.ciMissed === "charge" });
      return desk.checkIn(cs.id, room.id);
    },
    () => {
      app.setState({ checkinId: null, pickedRoom: null, ciAlt: false, ciType: null, ciUp: false, ciBusy: false });
      openFolio(app, cs.id, s.view === "folio" ? s.folioBack : s.view ?? "today");
      app.toast(tr("{first} is in room {room}.", { first: cs.first, room: n }));
    },
    (error) => app.setState({ ciBusy: false, pickedRoom: null, ciErr: isApiError(error) && (error.code === "CAPACITY_FULL" || error.params["requires"] === "linked") ? tr("Room {room} has just been given to another guest — pick another.", { room: n }) : app.refused(error) }),
  );
}

export async function markNoShow(app: HouseApp, st: StV): Promise<void> {
  await app.write(() => app.ports.desk!.noShow(st.id), () => app.toast(tr("{ref} is marked as a no-show.", { ref: st.ref }), "info"));
}

export async function cameAfterAll(app: HouseApp, st: StV): Promise<void> {
  const w = app.world()!;
  // After the no-show time the guest is checked in straight away (the check-in sheet asks about the missed night).
  const deadline = app.mins(plus(st.expectBy ?? st.arrive, 1), w.H.noShowAt);
  if (app.nowMin() >= deadline || st.arrive < app.day) {
    openCheckin(app, st.id);
    return;
  }
  await app.write(() => app.ports.desk!.cameAfterAll(st.id, null), () => app.toast(tr("{ref} is back in the book.", { ref: st.ref })));
}

export function openEdit(app: HouseApp, st: StV): void {
  const extras: Record<string, boolean> = {};
  for (const id of st.extras) extras[id] = true;
  app.go("newbooking", {
    editId: st.id,
    nbErr: "",
    nbTouched: false,
    nb: {
      key: "",
      link: null,
      arrive: st.arrive,
      depart: st.depart,
      guests: st.guests,
      type: st.type,
      first: st.first,
      last: st.last,
      email: st.email,
      mobile: st.mobile,
      arrivalTime: st.arrivalTime || "15:00",
      note: st.note,
      billTo: st.billTo ?? "",
      extras,
      language: st.language ?? "en-US",
      textsOk: st.textsOk,
      // Said only as a booking is taken: an edit never sends it.
      told: false,
    },
  });
}

/** Whether this install's stays have the folio's address: an app not yet updated has none, and no box is drawn for it. */
export const takesBillTo = (app: HouseApp): boolean => app.world()?.stays?.every((st) => st.billTo !== null) ?? false;

export function blankNb(app: HouseApp): Nb {
  const d = app.day;
  return { ...blankDetails(), key: mintKey(), arrive: plus(d, 6), depart: plus(d, 8), guests: 2, type: null, link: null, language: "en-US", billTo: "", told: false };
}

export function walkIn(app: HouseApp): void {
  const d = app.day;
  app.go("newbooking", { editId: null, nbErr: "", nbTouched: false, nb: { ...blankNb(app), arrive: d, depart: plus(d, 1) } });
}

/** The address as it is kept: a line each, no empty ones; none written is none. */
export const billLines = (typed: string): string | null => {
  const lines = typed.split(/\r?\n/).map((line) => line.trim()).filter((line) => line !== "");
  return lines.length === 0 ? null : lines.join("\n");
};

/** The booking as the desk saves it. `ready`: the house's texts are set up, so the box for texts was there to tick. */
export function nbValues(nb: Nb, ready = true): Record<string, unknown> {
  return {
    room_type_id: nb.type === null ? null : Number(nb.type),
    arrive: nb.arrive,
    depart: nb.depart,
    guests: nb.guests,
    first_name: nb.first.trim(),
    last_name: nb.last.trim() === "" ? null : nb.last.trim(),
    email: nb.email.trim() === "" ? null : nb.email.trim(),
    mobile: nb.mobile.trim() === "" ? null : nb.mobile.trim(),
    arrival_time: nb.arrivalTime,
    note: nb.note.trim() === "" ? null : nb.note.trim(),
    language: nb.language,
    // Named only when one is written: an install not yet updated has no such column.
    ...(billLines(nb.billTo) === null ? {} : { bill_to: billLines(nb.billTo) }),
    // Ticked only once the guest said yes on the telephone or at the desk; never for a number no text can go to.
    texts_ok: textsOkFor(nb.textsOk, nb.mobile, ready),
  };
}

/** The booking in the form priced with these codes, written nowhere: what the desk's "Apply" asks. */
export function deskCodeAsk(app: HouseApp, codes: string[], customerId?: Id): Promise<QuoteReply> {
  const nb = app.state.nb!;
  return app.ports.desk!.quote({
    values: { room_type_id: Number(nb.type), arrive: nb.arrive, depart: nb.depart, guests: nb.guests, ...(customerId === undefined ? {} : { customer_id: customerId }) },
    children: { stay_extras: app.pickedExtras(nb).map((extra_id) => ({ values: { extra_id: Number(extra_id) } })), stay_codes: codes.map((typed) => ({ values: { typed } })) },
  });
}

/** The columns a change to a stay writes: only what the form moved. A new arrival lets go of the day the room was kept to. */
export function nbChanged(old: StV, nb: Nb): Record<string, unknown> {
  const was: Record<string, unknown> = {
    room_type_id: Number(old.type),
    arrive: old.arrive,
    depart: old.depart,
    guests: old.guests,
    first_name: old.first,
    last_name: old.last || null,
    email: old.email || null,
    mobile: old.mobile || null,
    arrival_time: old.arrivalTime,
    note: old.note || null,
    bill_to: old.billTo || null,
    language: old.language ?? "en-US",
    texts_ok: old.textsOk,
  };
  const changed = Object.fromEntries(Object.entries(nbValues(nb)).filter(([k, v]) => v !== was[k]));
  if (old.billTo && billLines(nb.billTo) === null) changed["bill_to"] = null;
  if ("arrive" in changed && old.expectBy !== null) changed["expect_by"] = null;
  return changed;
}

export function openRoom(app: HouseApp, n: string): void {
  app.setState({ roomN: n, rmMsg: "", oos: { from: app.day, to: "", reason: "" }, oosTried: false });
}

export function signOutStaff(app: HouseApp): void {
  app.setState({ staffMenu: false });
  if (app.ports.desk?.signOut) void app.ports.desk.signOut();
  else app.toast(tr("Signed out of the desk."), "info");
}

/** Whether a new booking says the desk told the guest about the review e-mail: ticked, for a linked guest, while the house asks. */
export function toldReviews(app: HouseApp, nb: Nb, known: { customerId: Id } | null): boolean {
  return nb.told && known !== null && nb.link === "yes" && app.state.editId === null && app.world()?.H.reviews.asks === true;
}

export async function saveNb(app: HouseApp, andCheckIn: boolean, known: { customerId: Id } | null, expectTotal: string | undefined): Promise<void> {
  const s = app.state;
  const nb = s.nb;
  if (nb === null || s.nbBusy) return;
  if (!nb.first.trim() || !nb.last.trim()) {
    app.setState({ nbTouched: true });
    app.focusSoon(!nb.first.trim() ? "#nb-first" : "#nb-last");
    return;
  }
  // A code still in the field is applied first, as "Apply" would: refused, nothing is saved and its reason is under
  // the field; taken, the booking is saved at the price the house then answered.
  if (s.editId === null && app.codesOn && s.codeText.trim() !== "") {
    app.setState({ codeOpen: true });
    const reply = await app.applyCode((codes) => deskCodeAsk(app, codes, known?.customerId));
    if (app.state.codeText.trim() !== "" || app.state.codeErr !== "") return;
    if (reply !== null) expectTotal = Number(reply.data["total"]).toFixed(2);
    if (app.state.nb === null || app.state.nbBusy) return;
  }
  app.setState({ nbBusy: true, nbErr: "", nbTouched: false });
  const desk = app.ports.desk!;
  const values = nbValues(nb, app.textsReady("desk"));
  if (s.editId !== null) {
    const old = app.stay(s.editId)!;
    const changed = nbChanged(old, nb);
    // The stay and its extras, each put on or dropped as the form says, in one write.
    const toggles = app.world()!
      .extras.filter((e) => !!nb.extras[e.id] !== old.extras.includes(e.id))
      .map((e) => ({ extraId: Number(e.id), on: !!nb.extras[e.id] }));
    await app.write(
      async () => {
        if (Object.keys(changed).length > 0 || toggles.length > 0) await desk.edit(old.id, changed, expectTotal, toggles);
        return old;
      },
      () => {
        app.setState({ nbBusy: false, editId: null, nb: null });
        openFolio(app, old.id, s.folioBack);
        app.toast(tr("{ref} is changed.", { ref: old.ref }));
      },
      (error) => app.setState({ nbBusy: false, nbErr: app.refused(error) }),
    );
    return;
  }
  // One key per booking form: a save sent again after a reply that never came lands on the same stay.
  const key = nb.key || mintKey();
  const body: StayBody = {
    values: {
      ...values,
      ...(known !== null && nb.link === "yes" ? { customer_id: known.customerId } : {}),
      // The desk read the guest the review e-mail's sentence (LEG-6). Only as the stay is made, only for a
      // known guest (a stay with no guest account is never asked for a review), and only while the house asks.
      ...(toldReviews(app, nb, known) ? { told_reviews: true } : {}),
    },
    children: { stay_extras: app.pickedExtras(nb).map((extra_id) => ({ values: { extra_id: Number(extra_id) } })), ...app.typedCodes(app.state.codes) },
    ...(expectTotal ? { expect: { total: expectTotal } } : {}),
    clientKey: key,
  };
  await app.write(
    () => desk.book(body),
    (reply) => {
      const id = reply.data.id;
      const ref = String(reply.data["ref"]);
      app.setState({ nbBusy: false, nb: null, ...NO_CODES });
      app.toast(tr("{ref} · {name} · {nights} in the book.", { ref, name: `${nb.first.trim()} ${nb.last.trim()}`.trim(), nights: strip(tr("{n} night|{n} nights", { n: nightsOf(nb.arrive, nb.depart) })) }));
      if (andCheckIn) {
        app.go("today", { newId: id });
        openCheckin(app, id);
      } else app.go(nb.arrive === app.day ? "today" : "reservations", { newId: id });
    },
    (error) => {
      // Refused for good (Adminium named why): the next save is a new booking. Unanswered, or a server that
      // stumbled after it may have saved: the same key tries again, and lands on the stay if it was made.
      const refusedForGood = isApiError(error) && error.status >= 400 && error.status < 500 && error.status !== 408 && error.status !== 429;
      const t = app.world()?.typeById[nb.type ?? ""];
      app.setState({ nb: { ...nb, key: refusedForGood ? mintKey() : key }, nbBusy: false, nbErr: isApiError(error) && error.code === "CAPACITY_FULL" ? tr("The last {type} went while you were typing — pick another type.", { type: t?.name ?? "" }) : app.refused(error) });
    },
  );
}

export async function setRoomStatus(app: HouseApp, n: string, status: "ready" | "cleaning"): Promise<void> {
  const r = app.world()?.rooms.find((x) => x.n === n);
  if (r === undefined) return;
  await app.write(
    () => app.ports.desk!.setRoom(r.id, { status }),
    () => app.toast(status === "ready" ? tr("Room {room} is ready.", { room: n }) : tr("Room {room} is being cleaned.", { room: n })),
    (error) => (app.state.roomN === n ? app.setState({ rmMsg: app.refused(error) }) : app.toast(app.refused(error), "warn")),
  );
}

/** The folio drawn by Invoices & Receipts, opened to print. */
export async function printFolio(app: HouseApp, st: StV): Promise<void> {
  await app.write(
    () => app.ports.desk!.printFolio(st.id),
    (r) => {
      if (r.url !== null && typeof window !== "undefined") window.open(r.url, "_blank", "noopener");
      app.toast(tr("The folio for {ref} is open to print.", { ref: st.ref }), "info");
    },
  );
}

/** The folio emailed with the document: settled, or so far while money is owing (Adminium's balance decides). */
export async function emailFolio(app: HouseApp, st: StV): Promise<void> {
  if (!st.email) {
    app.toast(tr("There is no email on this stay."), "warn");
    return;
  }
  const soFar = st.state === "in" && st.m.balance > 0.004;
  await app.once("folio-email", () =>
    app.write(
      () => app.ports.desk!.emailFolio(st.id, soFar),
      // Adminium mails no reserved address (a sample guest's): say so, not "on its way".
      () => (mailable(st.email) ? app.toast(tr("The folio is on its way to {email}.", { email: st.email })) : app.toast(tr("No email was sent: {email} is a sample address.", { email: st.email }), "warn")),
    ),
  );
}

// ── linen ───────────────────────────────────────────────────────────────────

/** The linen the house sends to the laundry, and what the books hold of it; none without Inventory. */
export function linen(app: HouseApp): LinenRow[] {
  if (!app.linenOn) return [];
  return app.get("desk:linen", () => app.ports.desk!.linen()) ?? [];
}

/** "Back from the laundry": the sheet opens on what the books say is there, with a retry key of its own. */
export function openLinen(app: HouseApp): void {
  const start = linen(app);
  const counts = (rows: LinenRow[]) => Object.fromEntries(rows.map((row) => [String(row.itemId), String(row.atLaundry)]));
  app.setState({ linenOpen: true, linenCounts: counts(start), linenBusy: false, linenErr: "", linenKey: mintKey(), linenSent: false });
  // Asked afresh as it opens, beside what Today last read (which stays on the sheet meanwhile): a count nobody has
  // touched moves to the books' figure as it stands now; one already typed is left as typed.
  void app.ports.desk!.linen().then(
    (rows) => {
      const now = app.state;
      if (!now.linenOpen || now.linenBusy || now.linenSent) return;
      const next = { ...now.linenCounts };
      for (const row of rows) {
        const id = String(row.itemId);
        const was = start.find((one) => one.itemId === row.itemId);
        if (next[id] === undefined || (was !== undefined && next[id] === String(was.atLaundry))) next[id] = String(row.atLaundry);
      }
      app.prime("desk:linen", rows);
      app.setState({ linenCounts: next });
    },
    () => undefined,
  );
}

/** A count as typed: a whole number of 0 or more, or null. */
export const linenCount = (typed: string | undefined): number | null => (typed !== undefined && /^\d{1,6}$/.test(typed.trim()) ? Number(typed.trim()) : null);

/**
 * "Put back": one transfer to each store, each kind its own line. Pressed again — after a reply that never came,
 * or a line that failed — the same key goes with it, so the house goes on with the transfers it has and makes no
 * second.
 */
export async function putBackLinen(app: HouseApp): Promise<void> {
  const s = app.state;
  const rows = linen(app);
  if (s.linenBusy) return;
  const counts = rows.map((row) => ({ row, qty: linenCount(s.linenCounts[String(row.itemId)]) }));
  if (!s.linenSent && counts.some((one) => one.qty === null)) return app.setState({ linenErr: tr("A count of 0 or more.") });
  if (!s.linenSent && counts.every((one) => one.qty === 0)) return app.setState({ linenErr: tr("Nothing to put back.") });
  const key = s.linenKey || mintKey();
  app.setState({ linenBusy: true, linenErr: "", linenKey: key, linenSent: true });
  try {
    const reply = await app.ports.desk!.putBackLinen(counts.map((one) => ({ itemId: one.row.itemId, qty: one.qty ?? 0 })), key);
    app.forget("desk:linen");
    if (!reply.done) return app.setState({ linenBusy: false, linenErr: tr("Some of it did not go through. Press again to finish.") });
    const stores = [...new Set(reply.transfers.map((one) => one.store))];
    const over = reply.over.map((one) => tr("{n} more {item} than the house had there", { n: one.by, item: rows.find((row) => row.itemId === one.itemId)?.name ?? "" }));
    app.setState({ linenOpen: false, linenBusy: false, linenSent: false, linenKey: "", linenCounts: {} });
    app.toast([tr("Back in {place}.", { place: stores.join(", ") }), ...over].join(" "));
  } catch (error) {
    app.forget("desk:linen");
    // Nothing is known of what was made: the counts stay as sent, and pressing again goes on from wherever it stopped.
    app.setState({ linenBusy: false, linenErr: unsure(error) ? tr("The house did not answer. Press again — nothing is put back twice.") : isApiError(error) && error.code === "POSTING_REFUSED" ? tr("The house could not record that. Try again in a moment.") : app.refused(error) });
  }
}
