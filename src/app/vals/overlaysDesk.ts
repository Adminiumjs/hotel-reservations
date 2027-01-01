/**
 * The desk's sheets and dialogs: check-in, check-out, one room, a charge, a
 * payment (or money given back), a void, a move, and keeping a room for a late
 * guest. Every price and every refusal is Adminium's: a sheet shows its dry
 * run, and a write it refuses is said in the house's words.
 *
 * DESK ONLY: `overlays.ts` calls it only in a desk's build, so a guest's page
 * carries none of it.
 */
import { isApiError, type Id } from "../../data/wire.ts";
import { inclWords } from "../vat.ts";
import { tr } from "../../i18n/tr.ts";
import { fD, fDW, fT, guestsW, fsi, iso, money, nights, nightsOf, plus, strip, taxWords } from "../fmt.ts";
import { mintKey, type HouseApp } from "../house.ts";
import type { RoomV, StV, WorldV } from "../world.ts";
import { DESK } from "../sides.ts";
import { closedOn, firstClosed, floorInLine, floorName, freeAcross, hasExtra, heldForOther, holds, inRoom, nightFig, parseMoney, roomStatus, statusWord } from "./desk.ts";
import { backTo, billLines, cardWords, checkCard, copyPayLink, doRefund, onlineChip, payLinkOn, payLinkRule, refundAmount, refundNext, unsure, confirmCheckin, doCheckOut, emailFolio, linen, linenCount, openFolio, openSettle, printFolio, putBackLinen, setRoomStatus } from "../desk.ts";

type V = Record<string, unknown>;


/** The desk's sheets and dialogs, written into the overlay values `v` (see `overlays.ts`). */
export function deskOverlayVals(app: HouseApp, w: WorldV, v: V): void {
  const s = app.state;
  const today = app.day;
  const H = w.H;
  const desk = app.ports.desk!;

  // ── check-out
  const os = app.stay(s.checkoutId);
  if (DESK && os !== null && desk) {
    const t = w.typeById[os.type]!;
    const early = os.depart > today;
    const left = nightsOf(today, os.depart);
    const sameDay = os.arrive === today;
    // A guest who checked in has had the room: on the arrival day the first night is still charged.
    const from = sameDay ? plus(today, 1) : today;
    // The last quote stays on the sheet while the next one comes: the figures never flip back to the booked ones.
    const stayed = early && from < os.depart ? app.get(`take-off:${String(os.id)}:${from}`, () => desk.quoteTakeOff(os.id, from)) : undefined;
    // Rates moved since the stay was priced: the nights not stayed would be priced at today's rates, not the stay's.
    const stayedStale = stayed?.stale ?? false;
    const stayedBlocked = (stayed?.refused ?? false) || stayedStale;
    const mode = early && stayed !== undefined && !stayedBlocked ? s.coMode : "booked";
    const basis = mode === "stayed" && stayed !== undefined ? stayed.data : null;
    const num = (k: string, own: number) => (basis === null ? own : Number(basis[k] ?? 0));
    const total = num("total", os.m.total);
    const paid = os.m.paid;
    const bal = Math.round((num("balance", os.m.balance) + Number.EPSILON) * 100) / 100;
    const owing = bal > 0.004;
    const n = mode === "stayed" ? nightsOf(os.arrive, from) : nightsOf(os.arrive, os.depart);
    const goSettle = () => openSettle(app, os.id, bal.toFixed(2), bal);
    const late = hasExtra(w, os, "LATE");
    v["co"] = {
      open: true,
      tint: t.tint,
      icon: t.icon,
      name: os.name,
      ref: iso(os.ref),
      range: iso(`${strip(fDW(os.arrive))} → ${strip(fDW(os.depart))}`),
      close: () => app.setState({ checkoutId: null, coMode: "booked" }),
      title: early && sameDay ? tr("Leaving on the day they arrived") : early ? tr("Leaving {n} night early|Leaving {n} nights early", { n: left }) : tr("Leaving today"),
      earlyOn: early,
      earlyNote: tr("Booked to {day}. The nights after today go back on sale either way.", { day: strip(fDW(os.depart)) }),
      modes: early
        ? [
            { id: "booked", label: tr("Charge the nights booked ({total})", { total: strip(money(os.m.total)) }), sub: tr("{nights} as booked", { nights: strip(nights(nightsOf(os.arrive, os.depart))) }), disabled: false },
            {
              id: "stayed",
              label: sameDay
                ? tr("Charge the first night only ({total})", { total: stayed === undefined ? "…" : strip(money(stayed.total)) })
                : tr("Charge only the nights stayed ({total})", { total: stayed === undefined ? "…" : strip(money(stayed.total)) }),
              sub: stayedStale
                ? tr("The rates have changed since this stay was booked, so the nights not stayed cannot be priced here")
                : stayedBlocked
                ? tr("They have paid more than the new total — record the money given back first")
                : sameDay
                  ? tr("{day} — they have had the room", { day: strip(fDW(today)) })
                  : tr("{nights} up to today", { nights: strip(nights(nightsOf(os.arrive, today))) }),
              disabled: stayedBlocked || stayed === undefined,
            },
          ].map((m) => ({
            id: m.id,
            label: m.label,
            sub: m.sub,
            disabled: m.disabled,
            checked: mode === m.id ? "true" : "false",
            pick: () => {
              if (!m.disabled) app.setState({ coMode: m.id as "booked" | "stayed" });
            },
            border: mode === m.id ? "var(--accent)" : "var(--border-strong)",
            bg: mode === m.id ? "var(--accent-soft)" : "var(--surface)",
            dot: mode === m.id ? "var(--accent)" : "transparent",
            opacity: m.disabled ? ".55" : "1",
            cursor: m.disabled ? "not-allowed" : "pointer",
            subFg: stayedBlocked && m.id === "stayed" ? "var(--warn)" : "var(--fg-subtle)",
          }))
        : [],
      facts: [
        { id: "f1", label: tr("Room"), value: iso(os.room ?? "—"), font: "var(--mono)" },
        { id: "f2", label: tr("Room type"), value: t.name, font: "inherit" },
        { id: "f3", label: tr("Nights"), value: nights(n), font: "var(--mono)" },
        { id: "f4", label: tr("Leaving by"), value: fT(late ? H.lateUntil : H.leaveBy), font: "var(--mono)" },
      ],
      lines: [{ id: "l0", label: tr("{nights} in the room", { nights: strip(nights(nightsOf(os.arrive, os.depart))) }), amount: money(os.m.room), weight: "600" }]
        .concat(os.lines.filter((l) => l.on).map((l) => ({ id: `e${String(l.id)}`, label: l.label, amount: money(l.amount), weight: "600" })))
        .concat(os.charges.filter((c) => !c.voided).map((c) => ({ id: `c${String(c.id)}`, label: c.label, amount: money(c.amount), weight: "600" })))
        .concat(
          basis === null
            ? os.credits.filter((c) => !c.voided).map((c) => ({ id: `k${String(c.id)}`, label: tr("Nights not stayed"), amount: iso(`− ${strip(money(c.amount))}`), weight: "600" }))
            : [{ id: "k", label: tr("Nights not stayed"), amount: iso(`− ${strip(money(stayed!.credit))}`), weight: "600" }],
        )
        .concat(Math.abs(os.m.vatFix) > 0.004 ? [{ id: "vf", label: tr("Tax already in later prices"), amount: money(os.m.vatFix), weight: "600" }] : [])
        .concat(
          // Prices with VAT inside: the total, then the VAT it holds. Otherwise the tax added on top, then the total.
          (os.m.vatIn
            ? [
                { id: "tt", label: tr("Total"), amount: money(total), weight: "800" },
                { id: "tx", label: inclWords(os.m.taxLabel || w.H.taxLabel, os.m.taxRate || w.H.taxRate), amount: money(num("tax", os.m.tax)), weight: "600" },
              ]
            : [
                { id: "tx", label: taxWords(os.m.taxLabel || w.H.taxLabel, os.m.taxRate || w.H.taxRate), amount: money(num("tax", os.m.tax)), weight: "600" },
                { id: "tt", label: tr("Total"), amount: money(total), weight: "800" },
              ]
          ).concat([{ id: "pd", label: tr("Paid so far"), amount: money(paid), weight: "600" }]),
        ),
      balance: money(bal),
      balFg: owing ? "var(--danger)" : "var(--pos)",
      balNote: owing ? tr("still to settle") : tr("nothing owing"),
      owing,
      clear: !owing,
      blockTitle: tr("Not while there is {amount} on the account", { amount: strip(money(bal)) }),
      // Or let them pay what is owing online, by the stay's pay link.
      payLinkOn: owing && payLinkOn(app, os),
      copyPayLink: () => void copyPayLink(app, os),
      blockBody: tr("Record what they pay — card, cash or a transfer, part of it if that is what they have — and the departure goes straight through."),
      goSettle,
      printOn: app.canPrint(),
      print: () => void printFolio(app, os),
      emailOn: app.folioOn && os.email !== "",
      emailLabel: tr("Email it to {first}", { first: os.first || os.name }),
      email: () => void emailFolio(app, os),
      goFolio: () => {
        app.setState({ checkoutId: null });
        openFolio(app, os.id, "today");
      },
      footNote: early ? tr("The nights after today go back on sale either way.") : owing ? tr("Nothing is checked out while money is owing.") : tr("Room {room} flips to being cleaned.", { room: os.room ?? "" }),
      btnLabel: s.coBusy ? tr("Checking out…") : owing ? tr("Record {amount} first", { amount: strip(money(bal)) }) : tr("Check {first} out", { first: os.first || os.name }),
      btnBg: owing ? "var(--warn)" : "var(--accent)",
      btnFg: owing ? "var(--warn-fg)" : "var(--accent-fg)",
      primary: () => {
        if (app.state.coBusy) return;
        if (owing) goSettle();
        else void doCheckOut(app, os, mode === "stayed" ? from : null);
      },
    };
  }

  // ── one room
  const rr = s.roomN === null ? null : w.rooms.find((r) => r.n === s.roomN) ?? null;
  if (DESK && rr !== null && desk) v["rm"] = roomVals(app, w, rr);

  // ── check-in
  const cs = app.stay(s.checkinId);
  if (DESK && cs !== null && desk) v["ci"] = checkinVals(app, w, cs);

  // ── add a charge
  const fst = app.stay(s.folioId);
  if (DESK && s.chargeOpen && fst !== null && desk) {
    const other = s.chargePick === "other";
    const items = [
      ...w.items.map((i) => ({ id: i.id, label: i.label, amount: i.amount as number | null, detail: i.detail, icon: i.icon, extra: i.extra })),
      { id: "other", label: tr("Something else"), amount: null, detail: tr("put in an amount and what it is for"), icon: "pencil-line", extra: null },
    ];
    const chosen = items.find((x) => x.id === s.chargePick) ?? null;
    const amt = other ? parseMoney(s.chargeAmt) : chosen?.amount ?? Number.NaN;
    const amtErr = other && s.chargeTouched && !(amt > 0) ? tr("Put in an amount") : "";
    const noteErr = other && s.chargeTouched && !s.chargeNote.trim() ? tr("What is it for?") : "";
    const already = chosen?.extra != null && fst.extras.includes(chosen.extra) ? tr("{extra} is already on this stay.", { extra: w.extras.find((e) => e.id === chosen.extra)?.short ?? chosen.label }) : "";
    const ok = chosen !== null && amt > 0 && (!other || !!s.chargeNote.trim());
    v["ch"] = {
      open: true,
      busy: s.sheetBusy === "ch",
      note: s.chargeNote,
      amt: s.chargeAmt,
      other,
      alreadyOn: !!already,
      already,
      close: () => app.setState({ chargeOpen: false, chargePick: null, chargeNote: "", chargeAmt: "", chargeTouched: false }),
      onNote: (e: { target: { value: string } }) => app.setState({ chargeNote: e.target.value }),
      onAmt: (e: { target: { value: string } }) => app.setState({ chargeAmt: e.target.value, chargeTouched: true }),
      amtErrOn: !!amtErr,
      amtErr,
      amtInv: amtErr ? "true" : "false",
      amtBorder: amtErr ? "var(--danger)" : "var(--border-strong)",
      noteErrOn: !!noteErr,
      noteErr,
      noteInv: noteErr ? "true" : "false",
      noteBorder: noteErr ? "var(--danger)" : "var(--border-strong)",
      noteLabel: other ? tr("What is it for?") : tr("A note for the line (optional)"),
      notePlaceholder: other ? tr("A taxi booked for the morning") : tr("Taken in the garden"),
      items: items.map((it) => ({
        id: it.id,
        label: it.label,
        detail: it.detail,
        amount: it.amount !== null ? money(it.amount) : "",
        icon: it.icon,
        checked: s.chargePick === it.id ? "true" : "false",
        border: s.chargePick === it.id ? "var(--accent)" : "var(--border)",
        bg: s.chargePick === it.id ? "var(--accent-soft)" : "var(--surface-2)",
        pick: () => app.setState({ chargePick: it.id, chargeTouched: false }),
      })),
      foot: tr("Tax is added on the folio."),
      btnLabel: ok ? tr("Put {amount} on", { amount: strip(money(amt)) }) : tr("Put it on the folio"),
      btnBg: ok ? "var(--accent)" : "var(--surface-3)",
      btnFg: ok ? "var(--accent-fg)" : "var(--fg-subtle)",
      btnCursor: ok ? "pointer" : "not-allowed",
      confirm: () => {
        if (other && !ok) return app.setState({ chargeTouched: true });
        if (!ok || chosen === null) return;
        const what = app.state.chargeNote.trim();
        const body = other ? { label: what, amount: amt.toFixed(2), note: what } : { itemId: Number(chosen.id), note: what || null };
        void app.once("ch", () =>
          app.write(
            () => desk.addCharge(fst.id, body),
            () => {
              app.setState({ chargeOpen: false, chargePick: null, chargeNote: "", chargeAmt: "", chargeTouched: false });
              app.toast(tr("{label} added — {amount}.", { label: other ? what || chosen.label : chosen.label, amount: strip(money(amt)) }));
            },
          ),
        );
      },
    };
  }

  // ── back from the laundry
  if (DESK && s.linenOpen && desk && app.linenOn) {
    const rows = linen(app);
    const resume = s.linenSent;
    const stores = [...new Set(rows.map((row) => row.store))];
    v["ln"] = {
      open: true,
      sub: iso(`${strip(fDW(today))} · ${strip(fT(app.time))}`),
      store: rows[0]?.store ?? "",
      away: rows[0]?.away ?? "",
      empty: rows.length === 0,
      close: () => {
        if (!app.state.linenBusy) app.setState({ linenOpen: false, linenErr: "", linenSent: false, linenKey: "" });
      },
      rows: rows.map((row) => {
        const id = String(row.itemId);
        const typed = s.linenCounts[id] ?? "";
        const n = linenCount(typed);
        const set = (value: string) => {
          if (!app.state.linenBusy && !app.state.linenSent) app.setState({ linenCounts: { ...app.state.linenCounts, [id]: value }, linenErr: "" });
        };
        return {
          id,
          fieldId: `ln-${id}`,
          errId: `ln-${id}-err`,
          label: row.name,
          // More than one store: each row says where it goes back to.
          where: stores.length > 1 ? tr("{away} → {store}", { away: row.away, store: row.store }) : "",
          value: typed,
          locked: s.linenBusy || resume,
          onChange: (e: { target: { value: string } }) => set(e.target.value.replace(/[^0-9]/g, "").slice(0, 6)),
          minus: () => set(String(Math.max(0, (n ?? 0) - 1))),
          plus: () => set(String((n ?? 0) + 1)),
          // What the row started at: said when the count typed is another.
          noteOn: n !== null && n !== row.atLaundry,
          note: iso(tr("The house had {n}", { n: row.atLaundry })),
          errOn: n === null,
          inv: n === null ? "true" : "false",
          border: n === null ? "var(--danger)" : "var(--border-strong)",
        };
      }),
      errOn: s.linenErr !== "",
      err: s.linenErr,
      busy: s.linenBusy,
      busyAttr: s.linenBusy ? "true" : "false",
      btnLabel: s.linenBusy ? tr("Putting them back") : resume ? tr("Try again") : stores.length === 1 ? tr("Put back in {place}", { place: stores[0]! }) : tr("Put them back"),
      manyStores: stores.length > 1,
      confirm: () => void putBackLinen(app),
    };
  }

  // ── refund money paid online: what and why, then the one sentence that says what will happen
  const rf = s.rf;
  const rst = rf === null ? null : app.stay(rf.stayId);
  const rp = rf === null || rst === null ? undefined : rst.pays.find((x) => x.id === rf.payId);
  if (DESK && rf !== null && rst !== null && rp !== undefined) {
    const amount = refundAmount(rf);
    const upTo = strip(money(rf.cap));
    const paypal = backTo(rp.provider) === "paypal";
    const amountErr = rf.touched && amount === null ? tr("Type an amount up to {amount}.", { amount: upTo }) : "";
    const reasonErr = rf.touched && rf.reason.trim() === "" ? tr("Say why, in a few words.") : "";
    const set = (patch: Partial<NonNullable<typeof rf>>) => app.setState({ rf: { ...app.state.rf!, ...patch } });
    v["rf"] = {
      open: true,
      step1: rf.step === 1,
      step2: rf.step === 2,
      busy: rf.busy,
      busyAttr: rf.busy ? "true" : "false",
      title: paypal ? tr("Refund to the PayPal account") : tr("Refund to the card"),
      sub: iso(`${rst.name} · ${rst.ref} · ${onlineChip(rp.provider)}`),
      amount: rf.amount,
      onAmount: (e: { target: { value: string } }) => set({ amount: e.target.value }),
      help: tr("Up to {amount}.", { amount: upTo }),
      amountErrOn: amountErr !== "",
      amountErr,
      amountInv: amountErr !== "" ? "true" : "false",
      amountBorder: amountErr !== "" ? "var(--danger)" : "var(--border-strong)",
      reason: rf.reason,
      onReason: (e: { target: { value: string } }) => set({ reason: e.target.value }),
      reasonErrOn: reasonErr !== "",
      reasonErr,
      reasonInv: reasonErr !== "" ? "true" : "false",
      reasonBorder: reasonErr !== "" ? "var(--danger)" : "var(--border-strong)",
      sentence: (paypal ? tr("Refund {amount} to the PayPal account {name} paid with, for {ref}. Reason: {reason}.", { amount: strip(money(amount ?? 0)), name: rst.name, ref: rst.ref, reason: rf.reason.trim().replace(/[.。]$/, "") }) : tr("Refund {amount} to the card {name} paid with, for {ref}. Reason: {reason}.", { amount: strip(money(amount ?? 0)), name: rst.name, ref: rst.ref, reason: rf.reason.trim().replace(/[.。]$/, "") })),
      next: () => refundNext(app),
      back: () => {
        set({ step: 1 });
        app.focusSoon("#rf-amount");
      },
      confirm: () => void doRefund(app),
      confirmLabel: rf.busy ? tr("Refunding…") : tr("Refund"),
      close: () => app.setState({ rf: null }),
    };
  }

  // ── record a payment, or money given back
  const sst = app.stay(s.settleId) ?? fst;
  if (DESK && s.settleOpen && sst !== null && desk) {
    const back = s.settleKind === "given_back";
    const cap = s.settleCap !== null ? Math.max(0, s.settleCap) : back ? sst.m.paid : Math.max(0, sst.m.balance);
    const amt = parseMoney(s.settleAmount);
    const bad = !(amt > 0);
    const over = !bad && amt > cap + 0.004;
    const err = !s.settleTouched
      ? ""
      : bad
        ? tr("Put in an amount to record.")
        : over
          ? back
            ? tr("That is more than the {amount} paid — record that or less.", { amount: strip(money(cap)) })
            : tr("That is more than the balance of {amount} — record that or less.", { amount: strip(money(cap)) })
          : "";
    // Money given back says why: Adminium keeps the reason on the line.
    const noteErr = back && s.settleTouched && !s.settleNote.trim() ? tr("Say why it goes back") : "";
    // A gift card pays what the house says it does: no amount is typed, the card is checked and then taken.
    const gift = !back && s.settleMethod === "gift_card";
    // Money back to the gift card a payment came from: that payment is named, never a code.
    const toCard = back && s.settleAgainst !== null;
    const check = gift ? s.cardCheck : null;
    const ok = (gift ? check !== null && !s.cardBusy : !bad && !over && !(back && !s.settleNote.trim()));
    const METHODS: { id: "card" | "cash" | "transfer" | "gift_card"; label: string }[] = [
      { id: "card", label: tr("Card") },
      { id: "cash", label: tr("Cash") },
      { id: "transfer", label: tr("Transfer") },
      // Only while Offers & gift cards is in use: without it there is no such way to pay.
      ...(app.cardsOn && !back ? [{ id: "gift_card" as const, label: tr("Gift card") }] : []),
    ];
    const runCheck = () => void checkCard(app, sst.id);
    v["se"] = {
      open: true,
      busy: s.sheetBusy === "se",
      back,
      // "Or let them pay online": the stay's pay link, for what is owing, to send by email or read out.
      payLinkOn: !back && payLinkOn(app, sst),
      payLinkHint: tr("A pay link opens the pay page for {amount}. Send it by email, or read it out.", { amount: strip(money(Math.max(0, sst.m.balance))) }) + (payLinkRule(app, sst) === "" ? "" : ` ${payLinkRule(app, sst)}`),
      copyPayLink: () => void copyPayLink(app, sst, true),
      title: back ? tr("Record money given back") : tr("Record a payment"),
      balanceLabel: back ? tr("To give back") : tr("Balance"),
      balance: money(cap),
      amount: s.settleAmount,
      refNo: s.settleRefNo,
      note: s.settleNote,
      onNote: (e: { target: { value: string } }) => app.setState({ settleNote: e.target.value }),
      noteErrOn: !!noteErr,
      noteErr,
      noteInv: noteErr ? "true" : "false",
      noteBorder: noteErr ? "var(--danger)" : "var(--border-strong)",
      isTransfer: s.settleMethod === "transfer",
      gift,
      toCard,
      showMethods: !toCard,
      showAmount: !gift,
      showRef: !gift && !toCard,
      card: {
        code: s.cardCode,
        onCode: (e: { target: { value: string } }) => app.setState({ cardCode: e.target.value, cardErr: "", cardCheck: null }),
        onKey: (e: { key: string; preventDefault(): void }) => {
          if (e.key !== "Enter") return;
          e.preventDefault();
          runCheck();
        },
        check: runCheck,
        busy: s.cardBusy,
        busyAttr: s.cardBusy ? "true" : "false",
        checkLabel: s.cardBusy ? tr("Checking the card") : tr("Check the card"),
        errOn: s.cardErr !== "",
        err: s.cardErr,
        inv: s.cardErr !== "" ? "true" : "false",
        border: s.cardErr !== "" ? "var(--danger)" : "var(--border-strong)",
        answerOn: check !== null,
        taken: check === null ? "" : money(Number(check.amount)),
        keeps: check === null ? "" : Number(check.balanceAfter) > 0.004 ? tr("The card keeps {amount}", { amount: strip(money(Number(check.balanceAfter))) }) : tr("Nothing left on the card"),
        left: check === null ? "" : money(Number(check.due)),
      },
      close: () => app.setState({ settleOpen: false, settleCap: null }),
      onAmount: (e: { target: { value: string } }) => app.setState({ settleAmount: e.target.value, settleTouched: true }),
      onRefNo: (e: { target: { value: string } }) => app.setState({ settleRefNo: e.target.value }),
      methods: METHODS.map((m) => ({
        id: m.id,
        label: m.label,
        pressed: s.settleMethod === m.id ? "true" : "false",
        pick: () => app.setState({ settleMethod: m.id, cardErr: "", cardCheck: null }),
        bg: s.settleMethod === m.id ? "var(--accent-soft)" : "var(--surface-2)",
        fg: s.settleMethod === m.id ? "var(--accent)" : "var(--fg-muted)",
        border: s.settleMethod === m.id ? "var(--accent)" : "var(--border-strong)",
      })),
      quick: [
        { id: "q1", label: tr("All of it — {amount}", { amount: strip(money(cap)) }), use: () => app.setState({ settleAmount: cap.toFixed(2), settleTouched: true }) },
        { id: "q2", label: tr("Half"), use: () => app.setState({ settleAmount: (Math.round(cap * 50) / 100).toFixed(2), settleTouched: true }) },
      ],
      errOn: !!err,
      err,
      inv: err ? "true" : "false",
      inputBorder: err ? "var(--danger)" : "var(--border-strong)",
      foot: toCard
        ? tr("It goes back onto the gift card it came from.")
        : gift
          ? tr("The house takes it from the card as you record it.")
          : back
            ? tr("Give the money back first — this records it.")
            : tr("Take the money on your card machine, in cash or by transfer first — this records it."),
      btnLabel: gift
        ? check !== null
          ? tr("Take {amount} from the card", { amount: strip(money(Number(check.amount))) })
          : tr("Take it from the card")
        : toCard && ok
          ? tr("Give {amount} back to the card", { amount: strip(money(amt)) })
          : ok
            ? tr("Record {amount}", { amount: strip(money(amt)) })
            : back
              ? tr("Record the money given back")
              : tr("Record the payment"),
      btnBg: ok ? "var(--accent)" : "var(--surface-3)",
      btnFg: ok ? "var(--accent-fg)" : "var(--fg-subtle)",
      btnCursor: ok ? "pointer" : "not-allowed",
      confirm: () => {
        if (!ok) return app.setState({ settleTouched: true });
        const S = app.state;
        // A save whose answer never came may have been made. The account has been read again by now (every write
        // is, before its failure is told): the dialog stays open on it, and pressed again the same key goes with the
        // save, so the house never takes or gives twice.
        const lost = () => {
          const said = tr("The house did not answer. Press again — nothing is taken or given twice.");
          if (gift) app.setState({ cardErr: said });
          else app.toast(said, "warn");
        };
        if (gift && check !== null) {
          void app.once("se", () => app.write(
            () => desk.recordCardPayment(sst.id, S.cardCode, check.amount, S.settleKey),
            (paid) => {
              app.setState({ settleOpen: false, settleCap: null, blockId: null, cardCode: "", cardCheck: null });
              const after = app.stay(sst.id);
              const taken = strip(money(Number(paid["amount"] ?? check.amount)));
              app.toast(after !== null && after.m.balance > 0.004 ? tr("{amount} from the gift card — {left} still on the account.", { amount: taken, left: strip(money(after.m.balance)) }) : tr("{amount} from the gift card. Nothing owing.", { amount: taken }));
            },
            // The card was spent, or the account moved, since the check: it is said under the field, and checked again.
            (error) => (unsure(error) ? lost() : app.setState({ cardCheck: null, cardErr: cardWords(app, error), settleKey: mintKey() })),
          ));
          return;
        }
        if (toCard) {
          void app.once("se", () => app.write(
            () => desk.giveBackToCard(sst.id, S.settleAgainst!, amt.toFixed(2), S.settleNote.trim(), S.settleKey),
            () => {
              app.setState({ settleOpen: false, settleCap: null, settleAgainst: null, blockId: null });
              app.toast(tr("{amount} back on the gift card.", { amount: strip(money(amt)) }));
            },
            (error) => {
              if (unsure(error)) return lost();
              // Refused for good: nothing was given back, and the next try is a new one.
              app.setState({ settleKey: mintKey() });
              app.toast(cardWords(app, error), "warn");
            },
          ));
          return;
        }
        void app.once("se", () => app.write(
          () =>
            desk.recordPayment(sst.id, {
              kind: S.settleKind,
              amount: amt.toFixed(2),
              method: S.settleMethod === "gift_card" ? "card" : S.settleMethod,
              reference: S.settleMethod === "transfer" && S.settleRefNo.trim() ? S.settleRefNo.trim() : null,
              note: S.settleNote.trim() || null,
            }),
          () => {
            app.setState({ settleOpen: false, settleCap: null, blockId: null });
            const after = app.stay(sst.id);
            const leftOn = after === null ? cap - amt : back ? 0 : after.m.balance;
            app.toast(
              back
                ? tr("{amount} given back — recorded.", { amount: strip(money(amt)) })
                : leftOn > 0.004
                  ? tr("{amount} recorded — {left} still on the account.", { amount: strip(money(amt)), left: strip(money(leftOn)) })
                  : tr("{amount} recorded. Nothing owing.", { amount: strip(money(amt)) }),
            );
          },
          (error) => {
            // Another desk moved the account first: the sheet shows it as it is now.
            const code = isApiError(error) ? error.code : "";
            if (code === "BALANCE_EXCEEDED" || code === "WRITE_CONFLICT" || code === "STATE_UNCHANGED") {
              const now = app.stay(sst.id);
              const fresh = now === null ? 0 : back ? now.m.paid : Math.max(0, now.m.balance);
              app.setState({ settleCap: null, settleAmount: fresh.toFixed(2), settleTouched: false });
              app.toast(tr("Someone changed this a moment ago — here it is now."), "warn");
            } else app.toast(app.refused(error), "warn");
          },
        ));
      },
    };
  }

  // ── void a charge, a payment or a credit
  const vt = s.voidT;
  if (DESK && vt !== null && desk) {
    const vs = app.stay(vt.stay);
    if (vs !== null) {
      const err = s.voidTouched && !s.voidReason.trim() ? tr("Say why it is voided") : "";
      // Money never runs backwards on a stay: Adminium refuses a void that leaves more paid than the total.
      const q = vt.isPay ? undefined : app.get(`void:${vt.table}:${String(vt.id)}`, () => desk.quoteVoid(vt.table, vt.id));
      const refused = q?.refused ?? false;
      v["vd"] = {
        open: true,
        title: vt.isPay
          ? tr("Void the {amount} {how} payment?", { amount: strip(money(vt.amount)), how: vt.what })
          : tr("Void “{what}” — {amount}?", { amount: strip(money(vt.amount)), what: vt.what }),
        body: vt.isPay
          ? tr("The payment stays on the folio, struck through, and the balance goes back up by {amount}.", { amount: strip(money(vt.amount)) })
          : vt.table === "stay_credits"
            ? tr("The line stays on the folio, struck through, and the nights are charged again.")
            : tr("The line stays on the folio, struck through, and comes off the total."),
        refused,
        notRefused: !refused,
        refusedLine: tr("They have paid {amount} — more than the total would be. Record the money given back first.", { amount: strip(money(q?.paid ?? vs.m.paid)) }),
        btnBg: refused ? "var(--surface-3)" : "var(--danger-solid, var(--danger))",
        btnFg: refused ? "var(--fg-subtle)" : "#fff",
        btnCursor: refused ? "not-allowed" : "pointer",
        reason: s.voidReason,
        onReason: (e: { target: { value: string } }) => app.setState({ voidReason: e.target.value, voidTouched: true }),
        errOn: !!err,
        err,
        inv: err ? "true" : "false",
        border: err ? "var(--danger)" : "var(--border-strong)",
        close: () => app.setState({ voidT: null, voidReason: "", voidTouched: false }),
        confirm: () => {
          if (refused || !app.isManager()) return;
          const why = app.state.voidReason.trim();
          if (!why) {
            app.setState({ voidTouched: true });
            app.focusSoon("#vd-reason");
            return;
          }
          void app.write(
            () => desk.voidRow(vt.table, vt.id, why),
            () => {
              app.setState({ voidT: null, voidReason: "", voidTouched: false });
              app.toast(tr("Voided — {amount}.", { amount: strip(money(vt.amount)) }));
            },
            (error) => {
              app.setState({ voidT: null, voidReason: "", voidTouched: false });
              app.toast(app.refused(error), "warn");
            },
          );
        },
      };
    }
  }

  // ── move to another room (the rest of the stay), or give a room ahead
  const ms = app.stay(s.moveId);
  if (DESK && ms !== null && desk) v["mv"] = moveVals(app, w, ms);

  // ── a company and its address on a folio already closed: a guest who asks for it after leaving
  const ba = app.stay(s.billId);
  if (DESK && ba !== null && desk) {
    const close = () => app.setState({ billId: null, billText: null });
    v["ba"] = {
      open: true,
      sub: iso(`${ba.ref} · ${ba.name}`),
      text: s.billText ?? ba.billTo ?? "",
      onText: (e: { target: { value: string } }) => app.setState({ billText: e.target.value }),
      close,
      confirm: () => {
        const lines = billLines(app.state.billText ?? ba.billTo ?? "");
        if (lines === (ba.billTo || null)) return close();
        void app.write(
          () => desk.edit(ba.id, { bill_to: lines }),
          () => {
            close();
            app.toast(tr("The folio of {ref} is saved. Print or email it again.", { ref: ba.ref }));
          },
        );
      },
    };
  }

  // ── keep the room for a late guest
  const es = app.stay(s.expectId);
  if (DESK && es !== null && desk) {
    const first = plus(es.arrive, 1) < today ? today : plus(es.arrive, 1);
    const last = plus(es.depart, -1);
    const list: string[] = [];
    for (let d = first; d <= last; d = plus(d, 1)) list.push(d);
    const pick = s.expectPick;
    v["ex"] = {
      open: true,
      title: tr("Keep the room until"),
      sub: iso(`${es.ref} · ${es.name}`),
      body: tr("If they have not come by {time} the morning after, the stay is marked as a no-show.", { time: strip(fT(w.H.noShowAt)) }),
      days: list.map((d) => ({
        id: d,
        label: fDW(d),
        checked: pick === d ? "true" : "false",
        pick: () => app.setState({ expectPick: d }),
        border: pick === d ? "var(--accent)" : "var(--border-strong)",
        bg: pick === d ? "var(--accent-soft)" : "var(--surface)",
        dot: pick === d ? "var(--accent)" : "transparent",
      })),
      clearOn: es.expectBy !== null,
      clear: () =>
        void app.write(
          () => desk.expectBy(es.id, null),
          () => {
            app.setState({ expectId: null, expectPick: null });
            app.toast(tr("{ref} is expected on the day booked.", { ref: es.ref }), "info");
          },
        ),
      close: () => app.setState({ expectId: null, expectPick: null }),
      cant: pick === null,
      btnLabel: pick === null ? tr("Pick a day") : tr("Keep it until {day}", { day: strip(fDW(pick)) }),
      btnBg: pick !== null ? "var(--accent)" : "var(--surface-3)",
      btnFg: pick !== null ? "var(--accent-fg)" : "var(--fg-subtle)",
      btnCursor: pick !== null ? "pointer" : "not-allowed",
      confirm: () => {
        if (pick === null) return;
        void app.write(
          () => desk.expectBy(es.id, pick),
          () => {
            app.setState({ expectId: null, expectPick: null });
            app.toast(tr("{first}'s room is kept until {day}.", { first: es.first || es.name, day: strip(fDW(pick)) }));
          },
        );
      },
    };
  }

}

function roomVals(app: HouseApp, w: WorldV, rr: RoomV): V {
  const s = app.state;
  const today = app.day;
  const desk = app.ports.desk!;
  const t = w.typeById[rr.type]!;
  const st = roomStatus(rr, today);
  const who = inRoom(w, rr.id);
  const next = w.stays.filter((x) => x.roomId === rr.id && x.state === "booked").sort((p, q) => p.arrive.localeCompare(q.arrive))[0] ?? null;
  const o = s.oos;
  const end = o.to && o.to >= o.from ? plus(o.to, 1) : plus(o.from, 14);
  const span = { arrive: o.from, depart: end };
  // What closing it would do: nights over-sold, guests given the room ahead, a guest in it.
  let by = 0;
  const overNights: string[] = [];
  if (o.from)
    for (let d = o.from; d < end; d = plus(d, 1)) {
      if (closedOn(rr, d)) continue;
      const f = nightFig(app, w, rr.type, d);
      if (f.sold > f.cap - 1) {
        overNights.push(d);
        by = Math.max(by, f.sold - (f.cap - 1));
      }
    }
  const touching = o.from ? w.stays.filter((x) => holds(x) && x.roomId === rr.id && x.arrive < span.depart && span.arrive < x.depart) : [];
  const inGuests = touching.filter((x) => x.state === "in");
  const given = touching.filter((x) => x.state === "booked");
  const oversell =
    overNights.length === 0
      ? ""
      : overNights.length === 1
        ? tr("{type}: over-sold by {n} on {day} — someone will need moving.", { type: t.name, n: by, day: strip(fDW(overNights[0]!)) })
        : tr("{type}: over-sold by {by} on {day} and {n} more night — someone will need moving.|{type}: over-sold by {by} on {day} and {n} more nights — someone will need moving.", {
            type: t.name,
            by,
            day: strip(fDW(overNights[0]!)),
            n: overNights.length - 1,
          });
  const inBlock = inGuests.length > 0;
  const warn = !inBlock && (!!oversell || given.length > 0);
  const dateBad = s.oosTried && (!o.from || (!!o.to && o.to < o.from));
  const current = rr.closures.filter((c) => c.to === null || c.to >= today);
  // One closure a night: a second on the same nights would take a second room off the type.
  const lastOut = o.to && o.to >= o.from ? o.to : null;
  const overlapping = o.from ? current.filter((c) => (lastOut === null || c.from <= lastOut) && (c.to === null || c.to >= o.from)) : [];
  const closedAlready = overlapping.length > 0;
  const closeRoom = () => {
    const S = app.state.oos;
    if (!S.from || (S.to && S.to < S.from) || inBlock || closedAlready) return app.setState({ oosTried: true });
    void app.once("oos", () => app.write(
      () => desk.closeRoom({ room_id: rr.id, from_date: S.from, to_date: S.to || null, reason: S.reason.trim() || null }),
      () => {
        app.setState({ oos: { from: app.day, to: "", reason: "" }, oosTried: false });
        const range = S.to ? (S.to === S.from ? strip(fDW(S.from)) : `${strip(fDW(S.from))} – ${strip(fDW(S.to))}`) : "";
        // a stay that was given this room ahead now needs one — each is named.
        const moved = given.map((g) => `${g.name} (${g.ref})`).join(", ");
        app.toast(
          (S.to
            ? tr("Room {room} is out of service {range}, back {day}.", { room: rr.n, range, day: strip(fDW(plus(S.to, 1))) })
            : tr("Room {room} is out of service from {day} until further notice.", { room: rr.n, day: strip(fDW(S.from)) })) + (moved ? ` ${tr("{names} now need a room.", { names: moved })}` : ""),
        );
      },
      (error) => app.setState({ rmMsg: app.refused(error) }),
    ));
  };
  // Who may move this room: a room with a guest in it is the manager's to send to cleaning, and no one's to call ready.
  const mayPick = (k: "ready" | "cleaning") => who === null || (k === "cleaning" && app.isManager());
  return {
    open: true,
    n: iso(rr.n),
    tint: t.tint,
    icon: t.icon,
    code: iso(t.code),
    typeName: t.name,
    floor: floorName(rr.floor),
    close: () => app.setState({ roomN: null, rmMsg: "" }),
    statusLabel: statusWord(st),
    statusColor: st === "ready" ? "var(--pos)" : st === "occupied" ? "var(--accent)" : st === "cleaning" ? "var(--warn)" : "var(--fg-subtle)",
    occupiedOn: who !== null,
    occupiedLine: who === null ? "" : tr("Occupied — {name} is in this room until {day}.", { name: who.name, day: strip(fDW(who.depart)) }),
    msgOn: !!s.rmMsg,
    msg: s.rmMsg,
    options: (["ready", "cleaning"] as const).map((k) => {
      const on = rr.status === k && who === null;
      const may = mayPick(k);
      return {
        id: k,
        label: statusWord(k),
        icon: k === "ready" ? "check" : "spray-can",
        pressed: on ? "true" : "false",
        disabled: !on && !may,
        pick: () => {
          if (!on && may) void setRoomStatus(app, rr.n, k);
        },
        border: on ? "var(--accent)" : "var(--border-strong)",
        bg: on ? "var(--accent-soft)" : "var(--surface-2)",
        fg: on ? "var(--accent)" : !may ? "var(--fg-subtle)" : "var(--fg-muted)",
        cursor: on ? "default" : may ? "pointer" : "not-allowed",
      };
    }),
    closures: current.map((c) => ({
      id: `cl${String(c.id)}`,
      line: iso(strip(fDW(c.from)) + (c.to !== null ? (c.to === c.from ? "" : ` – ${strip(fDW(c.to))}`) + " · " + tr("back {day}", { day: strip(fDW(plus(c.to, 1))) }) : ` → ${tr("until further notice")}`)),
      reason: c.reason ?? tr("No reason written down"),
      now: c.from <= today,
      when: c.from <= today ? tr("Now") : tr("Next"),
      endLabel: c.from <= today ? tr("End it now") : tr("Remove it"),
      end: () =>
        void app.once("oos-end", () =>
          app.write(
            () => desk.endClosure(c.id),
            // a room back in service is being cleaned first; a closure that had not begun is only taken away.
            () => app.toast(c.from <= today ? tr("Room {room} is back in service — being cleaned first.", { room: rr.n }) : tr("The closure of room {room} is taken away.", { room: rr.n })),
            (error) => app.setState({ rmMsg: app.refused(error) }),
          ),
        ),
    })),
    hasClosures: current.length > 0,
    oosFrom: o.from,
    oosTo: o.to,
    oosReason: o.reason,
    minFrom: today,
    minTo: o.from || today,
    onFrom: (e: { target: { value: string } }) => app.setState({ oos: { ...app.state.oos, from: e.target.value } }),
    onTo: (e: { target: { value: string } }) => app.setState({ oos: { ...app.state.oos, to: e.target.value } }),
    onReason: (e: { target: { value: string } }) => app.setState({ oos: { ...app.state.oos, reason: e.target.value } }),
    clearTo: () => app.setState({ oos: { ...app.state.oos, to: "" } }),
    toHint: tr("the last night it is out of service — empty means until further notice"),
    dateErrOn: dateBad || (s.oosTried && closedAlready),
    dateErr: closedAlready ? tr("Room {room} is already out of service on some of those nights.", { room: rr.n }) : tr("The last night can't be before the first."),
    dateInv: dateBad ? "true" : "false",
    oversellOn: !!oversell && !inBlock,
    oversell,
    warnOn: warn,
    guests: inBlock ? [] : given.map((g) => ({ id: `g${String(g.id)}`, line: tr("{name} ({ref}) is given this room ahead — {name} will need another room.", { name: g.name, ref: g.ref }) })),
    inOn: inBlock,
    inLine: inBlock ? tr("{name} ({ref}) is in this room on those nights — move them first.", { name: inGuests[0]!.name, ref: inGuests[0]!.ref }) : "",
    moveThem: () => {
      if (inBlock) app.setState({ moveId: inGuests[0]!.id, movePick: null, moveUp: null });
    },
    closeLabel: warn ? tr("Close the room anyway") : tr("Close the room"),
    closeOff: inBlock || s.sheetBusy === "oos",
    closeBg: inBlock ? "var(--surface-3)" : "var(--fg)",
    closeFg: inBlock ? "var(--fg-subtle)" : "var(--bg)",
    closeCursor: inBlock ? "not-allowed" : "pointer",
    closeBtn: () => {
      if (!inBlock) closeRoom();
    },
    changeDates: () => app.focusSoon("#oos-from"),
    hasWho: who !== null,
    whoName: who?.name ?? "",
    whoLine: who === null ? "" : fsi(tr("{ref} · in until {day}", { ref: who.ref, day: strip(fDW(who.depart)) })),
    openFolio: () => {
      app.setState({ roomN: null });
      if (who !== null) openFolio(app, who.id, "rack");
    },
    hasNext: next !== null,
    nextName: next?.name ?? "",
    nextLine: next === null ? "" : iso(`${next.ref} · ${strip(fDW(next.arrive))} → ${strip(fDW(next.depart))}${next.given ? ` · ${tr("given ahead")}` : ""}`),
    emptyNext: next === null && who === null,
    emptyNote: tr("Nobody is given this room ahead — it is open on the calendar."),
    footNote: tr("Housekeeping marks a room ready or being cleaned. Out of service takes it off sale for the dates you set."),
  };
}

function checkinVals(app: HouseApp, w: WorldV, cs: StV): V {
  const s = app.state;
  const today = app.day;
  const typeId = s.ciType ?? cs.type;
  const t = w.typeById[typeId]!;
  const picked = s.pickedRoom;
  const span = { id: cs.id, arrive: cs.arrive < today ? today : cs.arrive, depart: cs.depart };
  const readyNow = (r: RoomV) => roomStatus(r, today) === "ready" && inRoom(w, r.id) === null;
  const readyOfType = w.rooms.filter((r) => r.type === typeId && readyNow(r));
  const givenFirst = cs.given && typeId === cs.type ? readyOfType.filter((r) => r.id === cs.roomId) : [];
  const rest = readyOfType.filter((r) => !(cs.given && r.id === cs.roomId));
  const list = givenFirst.concat(rest).map((r) => {
    const other = heldForOther(w, r.id, span);
    const shut = firstClosed(r, span.arrive, cs.depart);
    const on = picked === r.n;
    const given = cs.given && r.id === cs.roomId;
    const off = other !== null || shut !== null;
    return {
      id: `r${r.n}`,
      n: r.n,
      floor: floorName(r.floor),
      disabled: off,
      checked: on ? "true" : "false",
      hasNote: off || given || r.note !== null,
      note: shut !== null ? tr("Out of service on {day}", { day: strip(fDW(shut)) }) : other !== null ? tr("Held for {ref} from {day}", { ref: other.ref, day: strip(fDW(other.arrive)) }) : given ? tr("Given to them ahead") : r.note ?? "",
      noteFg: given && !off ? "var(--accent)" : "var(--fg-subtle)",
      pick: () => {
        if (!off) app.setState({ pickedRoom: r.n, ciErr: "" });
      },
      border: on ? "var(--accent)" : "var(--border-strong)",
      bg: on ? "var(--accent-soft)" : "var(--surface)",
      dotBorder: on ? "var(--accent)" : "var(--border-strong)",
      dotInner: on ? "var(--accent)" : "transparent",
      opacity: off ? ".5" : "1",
      cursor: off ? "not-allowed" : "pointer",
      tag: shut !== null ? tr("Closed") : other !== null ? tr("Held") : tr("Ready"),
      tagBg: off ? "var(--surface-3)" : "var(--pos-soft)",
      tagFg: off ? "var(--fg-subtle)" : "var(--pos)",
    };
  });
  const pickable = list.filter((x) => !x.disabled).length;
  const cleaning = w.rooms.filter((r) => r.type === typeId && roomStatus(r, today) === "cleaning").length;
  const oos = w.rooms.filter((r) => r.type === typeId && roomStatus(r, today) === "oos").length;
  const bodyBits: string[] = [];
  if (cleaning) bodyBits.push(tr("{n} room of this type is being cleaned.|{n} rooms of this type are being cleaned.", { n: cleaning }));
  if (oos) bodyBits.push(tr("{n} room of this type is out of service.|{n} rooms of this type are out of service.", { n: oos }));
  // Another type at its own price: Adminium prices the change.
  const alts = w.types
    .filter((x) => x.id !== cs.type && x.sleeps >= cs.guests && freeAcross(app, w, x.id, span.arrive, cs.depart, cs.id) > 0)
    .map((x) => {
      const q = app.get(`quote-edit:${String(cs.id)}:type:${x.id}`, () => app.ports.desk!.quoteEdit(cs.id, { room_type_id: Number(x.id) }));
      const on = s.ciType === x.id && !s.ciUp;
      return {
        id: x.id,
        label: q === undefined ? x.name : tr("{type} — {total}, was {was}", { type: x.name, total: strip(money(q.data["total"])), was: strip(money(cs.m.total)) }),
        checked: on ? "true" : "false",
        pick: () => app.setState({ ciType: on ? null : x.id, ciUp: false, pickedRoom: null, ciErr: "" }),
        border: on ? "var(--accent)" : "var(--border-strong)",
        bg: on ? "var(--accent-soft)" : "var(--surface)",
        dot: on ? "var(--accent)" : "transparent",
      };
    });
  // A better room at the price they booked, when one is ready for the whole stay.
  const bookedT = w.typeById[cs.type]!;
  const readyFor = (r: RoomV) => readyNow(r) && heldForOther(w, r.id, span) === null && firstClosed(r, span.arrive, cs.depart) === null;
  const ups = w.types
    .filter((x) => x.id !== cs.type && x.base > bookedT.base && x.sleeps >= cs.guests && freeAcross(app, w, x.id, span.arrive, cs.depart, cs.id) > 0 && w.rooms.some((r) => r.type === x.id && readyFor(r)))
    .map((x) => {
      const on = s.ciType === x.id && s.ciUp;
      return {
        id: `up${x.id}`,
        label: tr("Give them a {type} room at the booked price", { type: x.name }),
        checked: on ? "true" : "false",
        pick: () => app.setState({ ciType: on ? null : x.id, ciUp: !on, pickedRoom: null, ciErr: "" }),
        border: on ? "var(--accent)" : "var(--border-strong)",
        bg: on ? "var(--accent-soft)" : "var(--surface)",
        dot: on ? "var(--accent)" : "transparent",
      };
    });
  const late = cs.arrive < today;
  // a no-show who came after all: the night they missed is charged or not.
  const missedDay = cs.state === "noshow" ? cs.expectBy ?? cs.arrive : null;
  const MISSED = [
    { id: "charge" as const, label: tr("Charge it"), sub: tr("the room was kept") },
    { id: "free" as const, label: tr("Don't charge it"), sub: "" },
  ];
  const extrasShort = cs.extras.map((id) => w.extras.find((e) => e.id === id)?.short ?? "").filter(Boolean);
  return {
    open: true,
    tint: t.tint,
    icon: t.icon,
    name: cs.name,
    ref: cs.ref,
    range: iso(`${strip(fDW(cs.arrive))} → ${strip(fDW(cs.depart))}`),
    close: () => app.setState({ checkinId: null, pickedRoom: null, ciAlt: false, ciType: null, ciUp: false, ciErr: "" }),
    dueOn: late,
    dueNote:
      cs.arrive === plus(today, -1)
        ? tr("Due {day}. The stay still ends {end}.", { day: strip(fDW(cs.arrive)), end: strip(fDW(cs.depart)) })
        : tr("Due {day}. The stay still ends {end}.", { day: strip(fDW(cs.arrive)), end: strip(fDW(cs.depart)) }),
    missedOn: missedDay !== null,
    missedTitle: missedDay === null ? "" : tr("They missed {day}.", { day: strip(fDW(missedDay)) }),
    missed: MISSED.map((m) => {
      const on = s.ciMissed === m.id;
      return {
        id: m.id,
        label: m.label,
        sub: m.sub,
        hasSub: !!m.sub,
        checked: on ? "true" : "false",
        pick: () => app.setState({ ciMissed: m.id }),
        border: on ? "var(--accent)" : "var(--border-strong)",
        bg: on ? "var(--accent-soft)" : "var(--surface)",
        dot: on ? "var(--accent)" : "transparent",
      };
    }),
    facts: [
      { id: "f1", label: tr("Room type"), value: bookedT.name + (s.ciType !== null ? ` → ${t.name}` : ""), font: "inherit" },
      { id: "f2", label: tr("Nights"), value: nights(nightsOf(cs.arrive, cs.depart)), font: "var(--mono)" },
      { id: "f3", label: tr("Guests"), value: guestsW(cs.guests), font: "var(--mono)" },
      { id: "f4", label: tr("Said they would get here"), value: cs.arrivalTime === "22:30" ? tr("after 22:00") : fT(cs.arrivalTime), font: "var(--mono)" },
      { id: "f5", label: tr("Added on"), value: extrasShort.length ? extrasShort.join(", ") : tr("Nothing yet"), font: "inherit" },
      { id: "f6", label: tr("On the account"), value: money(cs.m.balance), font: "var(--mono)" },
    ],
    noteOn: !!cs.note,
    note: cs.note,
    pickerNote: tr("ready, of the type they booked, and not held for anyone else"),
    hasRooms: list.length > 0 && pickable > 0,
    noRooms: pickable === 0,
    rooms: list,
    noRoomsTitle: tr("None of the {type} rooms is ready yet", { type: t.name }),
    noRoomsBody: bodyBits.join(" ") + (bodyBits.length ? " " : "") + tr("Mark one ready on the rack the moment housekeeping is done and this check-in goes straight through."),
    goRack: () => {
      app.setState({ checkinId: null, pickedRoom: null });
      app.go("rack");
    },
    altOpen: s.ciAlt || pickable === 0,
    altToggle: () => app.setState({ ciAlt: !app.state.ciAlt }),
    altExpanded: s.ciAlt || pickable === 0 ? "true" : "false",
    alts,
    hasAlts: alts.length > 0 || ups.length > 0,
    noAlts: alts.length === 0 && ups.length === 0,
    altNote: tr("The stay is priced at the new type."),
    ups,
    hasUps: ups.length > 0,
    upNote: tr("The stay keeps its {type} price.", { type: bookedT.name }),
    hasOwnAlts: alts.length > 0,
    errOn: !!s.ciErr,
    err: s.ciErr,
    footNote:
      picked !== null
        ? tr("Room {room} will be marked occupied.", { room: picked }) +
          (s.ciType !== null ? ` ${s.ciUp ? tr("The stay keeps its {type} price.", { type: bookedT.name }) : tr("The stay is priced at the new type.")}` : "")
        : tr("Pick a room to carry on."),
    cantConfirm: picked === null || s.ciBusy,
    confirmLabel: s.ciBusy ? tr("Checking in…") : picked !== null ? tr("Check in to {room}", { room: picked }) : tr("Check in"),
    confirmBg: picked !== null && !s.ciBusy ? "var(--accent)" : "var(--surface-3)",
    confirmFg: picked !== null && !s.ciBusy ? "var(--accent-fg)" : "var(--fg-subtle)",
    confirmCursor: picked !== null && !s.ciBusy ? "pointer" : "not-allowed",
    confirm: () => void confirmCheckin(app),
  };
}

function moveVals(app: HouseApp, w: WorldV, ms: StV): V {
  const s = app.state;
  const today = app.day;
  const desk = app.ports.desk!;
  const ahead = ms.state === "booked";
  const span = { id: ms.id, arrive: ahead ? ms.arrive : today, depart: ms.depart };
  const freeRoom = (r: RoomV) =>
    r.id !== ms.roomId && (ahead || roomStatus(r, today) === "ready") && inRoom(w, r.id) === null && heldForOther(w, r.id, span) === null && firstClosed(r, span.arrive, ms.depart) === null;
  const list = w.rooms.filter((r) => r.type === ms.type && freeRoom(r));
  const pick = s.movePick;
  const bookedT = w.typeById[ms.type]!;
  const ups = ahead
    ? []
    : w.types
        .filter((x) => x.base > bookedT.base && x.sleeps >= ms.guests && freeAcross(app, w, x.id, today, ms.depart, ms.id) > 0)
        .flatMap((x) => {
          const room = w.rooms.find((r) => r.type === x.id && freeRoom(r));
          if (room === undefined) return [];
          const on = pick === room.n;
          return [
            {
              id: `u${x.id}`,
              label: tr("Give them a {type} room at the booked price", { type: x.name }),
              sub: fsi(tr("Room {room} · {floor}", { room: room.n, floor: floorInLine(room.floor) })),
              checked: on ? "true" : "false",
              pick: () => app.setState({ movePick: room.n, moveUp: x.id }),
              border: on ? "var(--accent)" : "var(--border-strong)",
              bg: on ? "var(--accent-soft)" : "var(--surface)",
              dotBorder: on ? "var(--accent)" : "var(--border-strong)",
              dotInner: on ? "var(--accent)" : "transparent",
            },
          ];
        });
  const who = ms.first || ms.name;
  return {
    open: true,
    title: ahead ? tr("Give {first} a room ahead", { first: who }) : tr("Move {first} to another room", { first: who }),
    sub: ahead
      ? fsi(tr("{ref} · {from} → {to}", { ref: ms.ref, from: strip(fDW(ms.arrive)), to: strip(fDW(ms.depart)) }))
      : fsi(tr("{ref} · room {room} · until {day}", { ref: ms.ref, room: ms.room ?? "—", day: strip(fDW(ms.depart)) })),
    rooms: list.map((r) => ({
      id: `m${r.n}`,
      n: r.n,
      floor: floorName(r.floor),
      checked: pick === r.n ? "true" : "false",
      hasNote: r.note !== null,
      note: r.note ?? "",
      pick: () => app.setState({ movePick: r.n, moveUp: null }),
      border: pick === r.n ? "var(--accent)" : "var(--border-strong)",
      bg: pick === r.n ? "var(--accent-soft)" : "var(--surface)",
      dotBorder: pick === r.n ? "var(--accent)" : "var(--border-strong)",
      dotInner: pick === r.n ? "var(--accent)" : "transparent",
    })),
    hasRooms: list.length > 0 || ups.length > 0,
    noRooms: list.length === 0 && ups.length === 0,
    hasSame: list.length > 0,
    ups,
    hasUps: ups.length > 0,
    upNote: tr("The stay keeps its {type} price.", { type: bookedT.name }),
    noRoomsText: ahead
      ? tr("No {type} is open for the whole stay.", { type: bookedT.name.toLowerCase() })
      : tr("No other {type} is ready and open for the rest of the stay.", { type: bookedT.name.toLowerCase() }),
    foot: ahead ? tr("The key can be left out for them. The room is theirs from the day they arrive.") : tr("Room {room} goes to being cleaned. A different room type is chosen before or at check-in only.", { room: ms.room ?? "" }),
    close: () => app.setState({ moveId: null, movePick: null, moveUp: null }),
    btnLabel: pick !== null ? (ahead ? tr("Give them {room}", { room: pick }) : tr("Move to {room}", { room: pick })) : tr("Pick a room"),
    cant: pick === null,
    btnBg: pick !== null ? "var(--accent)" : "var(--surface-3)",
    btnFg: pick !== null ? "var(--accent-fg)" : "var(--fg-subtle)",
    btnCursor: pick !== null ? "pointer" : "not-allowed",
    confirm: () => {
      const n = app.state.movePick;
      if (n === null) return;
      const room = w.rooms.find((r) => r.n === n)!;
      const old = ms.room;
      void app.write(
        () => (ahead ? desk.giveRoom(ms.id, room.id) : desk.moveRoom(ms.id, room.id)),
        () => {
          app.setState({ moveId: null, movePick: null, moveUp: null });
          app.toast(ahead ? tr("Room {room} is given to {first} ahead.", { room: n, first: who }) : tr("{first} is moving to room {room}. Room {old} is being cleaned.", { first: who, room: n, old: old ?? "" }));
        },
        (error) => {
          app.setState({ movePick: null });
          app.toast(isApiError(error) && error.code === "CAPACITY_FULL" ? tr("That room is taken on those nights.") : app.refused(error), "warn");
        },
      );
    },
  };
}

export type { Id };
export { fD };
