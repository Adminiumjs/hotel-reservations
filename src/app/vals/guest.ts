/**
 * What the guest site shows: the home page and its search, the rooms, finding
 * the house, what is open for the dates and what it costs, one room type,
 * reserving, the confirmation, signing in, the guest's reservations and one of
 * them. The values are the design's; what is open comes from Adminium's night
 * availability and every price from its dry run.
 */
import { drawnView, gateNow } from "../gate.ts";
import { lookNow } from "../preview.ts";
import { PAGE_ADDRESS } from "../../surface-nav.ts";
import { announcementOf, contactLinesOf, footerLinksOf, shownSections } from "../theme.ts";
import type { NightAnswer, QuoteReply, TypeAvailability } from "../../data/wire.ts";
import { key, legalWords, locale, tr } from "../../i18n/tr.ts";
import { days, dow, fD, fDW, fT, guestsW, fsi, iso, money, money0, nights, nightsOf, people, plus, strip, taxWords } from "../fmt.ts";
import { codeVals } from "../codes.ts";
import { okEmail, type HouseApp } from "../house.ts";
import { offersBoxVals, textBoxVals } from "../textBox.ts";
import { inclWords, priceNote, vatInside } from "../vat.ts";
import { bookAndPay, noWithdrawal } from "../../legal/texts.ts";
import { bandLinks, blocksOf, isLegalPage, KIND_OF, pageName, reservationHref, stepsFor, written, type LegalPage, type StayFacts } from "../legal.ts";
import { HOSTED } from "../../surface.ts";
import { surfaceBase } from "@adminiumjs/app-kit/url";
import type { ExtraV, StV, TypeV, WorldV } from "../world.ts";
import type { RvVals } from "../../view/reviews.tsx";
import { iconOf } from "../../view/icons.ts";

type V = Record<string, unknown>;

export function pillOf(kind: string): [string, string] {
  const P: Record<string, [string, string]> = {
    info: ["var(--info-soft)", "var(--info)"],
    pos: ["var(--pos-soft)", "var(--pos)"],
    warn: ["var(--warn-soft)", "var(--warn)"],
    danger: ["var(--danger-soft)", "var(--danger)"],
    mute: ["var(--surface-3)", "var(--fg-subtle)"],
    plain: ["var(--surface-3)", "var(--fg-muted)"],
  };
  return P[kind] ?? P["plain"]!;
}

/** A feature's icon, from what it says. */
export function hasIcon(label: string): string {
  const l = label.toLowerCase();
  if (l.includes("sofa") || l.includes("sitting")) return "sofa";
  if (l.includes("bed")) return "bed-double";
  if (l.includes("bath") || l.includes("shower")) return "shower-head";
  if (l.includes("wifi")) return "wifi";
  if (l.includes("tea")) return "coffee";
  if (l.includes("desk") || l.includes("lamp")) return "lamp-desk";
  if (l.includes("garden")) return "trees";
  if (l.includes("water")) return "waves";
  if (l.includes("robe")) return "shirt";
  if (l.includes("window")) return "sun";
  return "check";
}

export const sleepsLine = (n: number) => tr("Sleeps {n}", { n });

/** The house in figures: each counted by its own plural, as a list. */
function houseFacts(rooms: number, floors: number, kinds: number): string {
  return [tr("{n} room|{n} rooms", { n: rooms }), tr("{n} floor|{n} floors", { n: floors }), tr("{n} kind of room|{n} kinds of room", { n: kinds })].map(strip).join(" · ");
}

/** Floors a list of rooms is spread over, said as a sentence. */
export function floorSpread(floors: number[]): string {
  const fs = [...new Set(floors)].sort((a, b) => a - b);
  if (fs.length === 1) return tr("On floor {a}", { a: fs[0]! });
  if (fs.length === 2) return tr("On floors {a} and {b}", { a: fs[0]!, b: fs[1]! });
  return tr("On every floor");
}

/** The times a guest may say they will come. */
export function timeOptions(current: string, lateNote = "") {
  const list = ["15:00", "16:00", "17:00", "18:00", "19:00", "20:00", "21:00", "22:00", "22:30"];
  if (current && !list.includes(current)) list.push(current);
  list.sort();
  return list.map((t) => ({ value: t, label: t === "22:30" ? lateNote || tr("After 22:00 — we will leave your key") : t === "15:00" ? tr("{time} — as early as we can", { time: strip(fT(t)) }) : strip(fT(t)) }));
}

/** An extra's line: what it is and how it adds up on a stay. */
export function extraDetail(per: string, guests: number, n: number, lateUntil: string): string {
  if (per === "person_night") return `${strip(people(guests))} × ${strip(nights(n))}`;
  if (per === "night") return strip(nights(n));
  return tr("the room until {time}", { time: strip(fT(lateUntil)) });
}

/** The nightly rates of a quote, as the rate lists draw them. */
/** Said under a total Adminium did not answer: the stay can still be reserved, and its price is on the confirmation. */
const NO_PRICE = () => tr("We could not work out the price just now. You can still reserve — the total is on your confirmation.");

export function nightList(q: QuoteReply | undefined) {
  return (q?.nights ?? []).map((n) => ({ date: fDW(n.date), rate: money(n.rate), hasTags: n.tags.length > 0, tags: n.tags.join(" · ") }));
}

/** What a type has left over the searched nights: a count when few are, Infinity when the house does not say. */
const leftOf = (a: TypeAvailability | undefined): number => (a === undefined || a.state !== "open" ? 0 : a.left ?? Number.POSITIVE_INFINITY);

export function cancelMoment(app: HouseApp, arrive: string, cancelBy?: number | null): { day: string; time: string } {
  const H = app.world()!.H;
  if (cancelBy != null && !Number.isNaN(cancelBy)) {
    const d = new Date(cancelBy);
    const day = new Intl.DateTimeFormat("en-CA", { timeZone: app.zone }).format(d);
    const hm = new Intl.DateTimeFormat("en-GB", { timeZone: app.zone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(d);
    return { day, time: hm };
  }
  return { day: plus(arrive, -H.cancelDays), time: H.arriveFrom };
}
/** Where "now" is against a stay's cancel line: before it, inside it, or past the arrival afternoon. */
export function cancelStage(app: HouseApp, arrive: string, cancelBy?: number | null): "outside" | "inside" | "desk" {
  const H = app.world()!.H;
  const now = app.nowMin();
  if (now >= app.mins(arrive, H.arriveFrom)) return "desk";
  const m = cancelMoment(app, arrive, cancelBy);
  if (now >= app.mins(m.day, m.time)) return "inside";
  return "outside";
}
export function momentWords(app: HouseApp, arrive: string, cancelBy?: number | null): string {
  const m = cancelMoment(app, arrive, cancelBy);
  return fsi(tr("{time} on {day}", { time: strip(fT(m.time)), day: strip(fDW(m.day)) }));
}
/** What becomes of a payment made online when the guest cancels late or never comes: said before they pay, and after. */
export const keptLess = (): string => tr("If you can show that we lost less, you get the difference back.");
export const keptAfter = (): string => `${tr("After that, or if you don't come, we keep what you paid online.")} ${keptLess()}`;
const keptNow = (): string => `${tr("If you cancel or don't come, we keep what you paid online.")} ${keptLess()}`;

/** When a stay may be cancelled, and what that costs. `pays`: paid online, or about to be — then a late cancellation is not free. */
export function cancelNote(app: HouseApp, arrive: string, booked: boolean, pays: boolean, cancelBy?: number | null): string {
  const H = app.world()!.H;
  const stage = cancelStage(app, arrive, cancelBy);
  if (stage === "desk") {
    const said = booked ? tr("Changes are made at the desk now.") : tr("Once reserved, changes are made at the desk.");
    return pays ? `${said} ${keptNow()}` : said;
  }
  if (stage === "inside") {
    const p = { time: strip(fT(H.arriveFrom)), day: strip(fDW(arrive)) };
    if (pays)
      return `${
        booked
          ? tr("You are inside the notice we ask for. You can still cancel until {time} on {day}; it will be marked as a late cancellation.", p)
          : tr("You would be inside the notice we ask for: you can cancel until {time} on {day}; it is marked as a late cancellation.", p)
      } ${keptNow()}`;
    return booked
      ? tr("You are inside the notice we ask for: you can cancel until {time} on {day}; it is marked as a late cancellation. Nothing is charged.", p)
      : tr("You would be inside the notice we ask for: you can cancel until {time} on {day}; it is marked as a late cancellation. Nothing is charged.", p);
  }
  const free = tr("Cancel at no charge until {moment}.", { moment: strip(momentWords(app, arrive, cancelBy)) });
  return pays ? `${free} ${keptAfter()}` : free;
}
/** Whether the guest pays online as they reserve, as the page stands now. */
const paysNow = (app: HouseApp): boolean => app.payMode() === "required" || (app.payMode() === "optional" && app.state.payPick === "now");

/** A page's address after `/pages/`, as the Landing pages write them. */
const isPageAddress = (page: string | null): page is string => typeof page === "string" && PAGE_ADDRESS.test(page);

/** Whether the site shows reviews: the house's switch, and a door that reads them (Forms & surveys in use). */
const reviewsShown = (app: HouseApp, w: WorldV): boolean => w.H.reviews.shown && app.ports.guest?.reviews !== undefined;

/** What the reviews' screens are given (`../../view/reviews.tsx`): one source a door, the house's words and links. */
function reviewsVals(app: HouseApp, w: WorldV, typeId: string | null): RvVals & { blockOn: boolean; typeId: string } {
  const port = app.ports.guest;
  const shown = reviewsShown(app, w);
  const base = typeof window === "undefined" ? "/" : surfaceBase(window.location.pathname, import.meta.env.BASE_URL);
  return {
    source: shown ? (port?.reviews?.() ?? null) : null,
    locale: locale(),
    business: w.H.name,
    things: w.types.map((t) => ({ key: t.id, name: t.name })),
    allHref: `${base}reviews`,
    goAll: (about) => app.go("reviews", { reviewsAbout: about }),
    about: app.state.reviewsAbout,
    homeHref: base,
    goHome: () => app.go("home"),
    link: app.state.reviewLink,
    read: port?.readReviewLink === undefined ? null : (token) => port.readReviewLink!(token),
    send: port?.sendReviewLink === undefined ? null : (token, review) => port.sendReviewLink!(token, review),
    shown,
    mode: w.H.reviews.mode,
    email: okEmail(w.H.email) ? w.H.email : null,
    elsewhere: w.H.reviews.elsewhere,
    blockOn: shown && typeId !== null,
    typeId: typeId ?? "",
  };
}

export function guestVals(app: HouseApp, w: WorldV): V {
  const s = app.state;
  const H = w.H;
  const narrow = app.narrow();
  // Behind a customer surface's gate, the screen drawn is the gate's (or the sign-in), wherever the view is not open.
  const gate = gateNow();
  const view = s.view === null ? null : drawnView(s.view, gate);
  const sr = s.search;
  const n = nightsOf(sr.arrive, sr.depart);
  const problem = app.problemOf(sr.arrive, sr.depart);
  const guests = Number(sr.guests);
  const today = app.day;
  const rooms = w.rooms;
  const floors = new Set(rooms.map((r) => r.floor)).size;
  const kinds = w.types.length;
  const ex = (code: string) => w.extras.find((e) => e.code === code);
  const signedOk = view === "list" ? s.signedIn !== null : view === "one" ? canSee(app, s.oneId) : true;
  const parking = ex("PRK");

  // What is open for the search, asked of Adminium once the guest has searched.
  const wantAvail = ["results", "type", "reserve", "rooms"].includes(view ?? "") && (s.searched || view === "reserve") && problem === null && n >= 1;
  const availAsk = wantAvail ? app.avail(sr.arrive, sr.depart, guests) : { value: undefined, error: undefined, loading: false };
  const answer: NightAnswer | undefined = availAsk.value;
  const byType = new Map((answer?.types ?? []).map((a) => [a.pool, a]));

  const v: V = {
    showHome: view === "home",
    showRooms: view === "rooms",
    showFind: view === "find",
    showResults: view === "results",
    showType: view === "type" && s.pickedType !== null,
    showReserve: view === "reserve" && s.pickedType !== null,
    showConf: view === "conf" && s.booking !== null,
    showSignin: view === "signin" || ((view === "list" || view === "one") && !signedOk),
    showList: view === "list" && signedOk,
    showOne: view === "one" && signedOk,
    // The balance page is Offers & gift cards': without it in use, this house has no such page.
    showGiftCard: view === "giftcard" && app.cardsOn,
    show404: view === "404" || (view === "giftcard" && !app.cardsOn) || (view === "legal" && !isLegalPage(s.page)) || (view === "page" && !isPageAddress(s.page)) || (view === "reviews" && !reviewsShown(app, w)),
    // Every published review, while the house shows them; and the review e-mail's page, whatever the switch
    // says (off, it promises the review stays with the house).
    showReviews: view === "reviews" && reviewsShown(app, w),
    showReview: view === "review",
    reviews: reviewsVals(app, w, view === "type" ? s.pickedType : null),
    // One of the house's pages (`../../view/OwnerPage.tsx`): its address, and the Landing page read there (undefined
    // while it is read, null for none); the live ones the nav and the footer name.
    showPage: view === "page" && isPageAddress(s.page),
    pageAddress: s.page ?? "",
    pageRead: view === "page" && isPageAddress(s.page) ? app.landingPage(s.page) : null,
    landingList: gate === null ? app.landingList() : [],
    // The customer surface's gate (`../gate.ts`): closed, or for invited guests only; behind the sign-in gate, the
    // sign-in says why it is asked.
    gate,
    showGate: view === "gate",
    gateClosed: gate === "closed",
    gateWhy: gate === "sign-in" && view === "signin" ? tr("{house} keeps this site for its guests. Sign in with your e-mail address to see it.", { house: H.name }) : null,
    gateTitle: gate === "closed" ? tr("This site is closed") : tr("This site is for invited guests"),
    gateLine:
      gate === "closed"
        ? tr("{house} is not taking reservations here just now. The legal pages below are still open.", { house: H.name })
        : tr("You are signed in as {email}, which is not on {house}'s list.", { email: s.signedIn ?? "", house: H.name }),
    gateWrite: gate === "not-member" && okEmail(H.email) ? { href: `mailto:${H.email}`, label: tr("Write to {house}", { house: H.name }) } : null,
    gateOther: () => void app.signOut(false).then(() => app.go("signin")),
    showLegal: view === "legal" && isLegalPage(s.page),
    cardsOn: app.cardsOn,
    goGiftCard: () => app.go("giftcard", { gcCode: "", gcAnswer: null }),
    gc: giftCardVals(app),
    showLookup: false,
    h1Size: narrow ? "var(--text-2xl)" : "var(--text-3xl)",
    heroPad: narrow ? "26px 20px 54px" : "40px 34px 62px",
    heroH: narrow ? "230px" : "300px",
    heroSize: narrow ? "var(--wh-hero-min)" : "var(--wh-hero-max)",
    searchCols: narrow ? "1fr" : "1fr 1fr .8fr auto",
    triCols: narrow ? "1fr" : "repeat(3,1fr)",
    // The home page's sections in the owner's order, the hidden ones left out (`../theme.ts`; the house's own order
    // while the owner sets none). The search stays right under the hero, or first when the hero is hidden.
    homeSections: shownSections(lookNow(app.world()?.H?.look)["home_sections"]),
    searchTop: shownSections(lookNow(app.world()?.H?.look)["home_sections"]).includes("hero") ? "-38px" : "0",
    // The owner's one line above the header, and the footer's own lines and pages elsewhere (contract 1.2; `../theme.ts`).
    announcement: gate === null ? announcementOf(lookNow(app.world()?.H?.look)) : null,
    footLines: contactLinesOf(lookNow(app.world()?.H?.look)["footer_contact"]),
    footSocial: footerLinksOf(lookNow(app.world()?.H?.look)["footer_links"]).map((l) => ({ label: l.network, to: l.to })),
    cardCols: (n: number) => (narrow || n === 1 ? "1fr" : n === 3 ? "repeat(3,1fr)" : `repeat(${String(n)},1fr)`),
    minDate: today,
    minDepart: plus(sr.arrive, 1),
    sArrive: sr.arrive,
    sDepart: sr.depart,
    sGuests: String(sr.guests),
    searchNights: n >= 1 ? nights(n) : iso("—"),
    onArrive: (e: { target: { value: string } }) => {
      const a = e.target.value || sr.arrive;
      app.setState({ search: { ...sr, arrive: a, depart: nightsOf(a, sr.depart) < 1 ? plus(a, 1) : sr.depart } });
    },
    onDepart: (e: { target: { value: string } }) => app.setState({ search: { ...sr, depart: e.target.value || sr.depart } }),
    onGuests: (e: { target: { value: string } }) => app.setState({ search: { ...sr, guests: Number(e.target.value) } }),
    searchMsgOn: problem !== null,
    searchMsg: problem?.msg ?? "",
    searchBad: n < 1,
    searchBtnBg: n < 1 ? "var(--surface-3)" : "var(--accent)",
    searchBtnFg: n < 1 ? "var(--fg-subtle)" : "var(--accent-fg)",
    searchCursor: n < 1 ? "not-allowed" : "pointer",
    doSearch: () => {
      const q = app.state.search;
      if (nightsOf(q.arrive, q.depart) >= 1) app.go("results", { searched: true });
    },
    goRooms: () => app.go("rooms"),
    goFind: () => app.go("find"),
    goSearch: () => app.go("home"),
    goSearchFocus: () => {
      app.go("home");
      app.focusSoon("#s-arrive");
    },
    backToResults: () => app.go("results", { searched: true }),
    backToType: () => app.go("type"),
    houseName: H.name,
    maxNights: String(H.maxNights),
    morningLine: H.morning,
    heroSince: H.since === null ? null : String(H.since),
    heroMark: H.since === null ? H.name.toUpperCase() : tr("{name} · EST {since}", { name: H.name.toUpperCase(), since: H.since }),
    // The counts are the house's rooms; the words about it are its own (settings), never this app's.
    heroLine: `${houseFacts(rooms.length, floors, kinds)}.${H.about ? ` ${H.about}` : ""}`,
    houseLine: `${houseFacts(rooms.length, floors, kinds)}.`,
    // What breakfast costs a person a night, a figure; the home page's morning card says it in its own words.
    breakfastPrice: ex("BRK") === undefined ? null : strip(money0(ex("BRK")!.amount)),
    findingLine: H.finding,
    roomsIntro: tr("{kinds} kinds of room over {floors} floors. Rates move with the night, so the numbers here are where a quiet weeknight starts. Put your dates in and we will show you the real ones.", { kinds, floors }),
    roomsSearchLine: tr("Know your dates? The search on the front page checks all {kinds} at once.", { kinds }),
    trainLine: H.train,
    carLine: `${H.car}${parking?.spaces != null ? ` ${tr("{spaces} spaces behind the house at {price} a night — say the word and we will keep one.", { spaces: parking.spaces, price: strip(money0(parking.amount)) })}` : ""}`,
    footLine2: H.foot,
    lateLine: ex("LATE") === undefined ? "" : tr("A late leaving until {time} can be added to your reservation for {price}.", { time: strip(fT(H.lateUntil)), price: strip(money0(ex("LATE")!.amount)) }),
    breakfastHours: iso(H.breakfastHours),
    address: H.address,
    notes: w.notes,
    typeChips: w.types.map((t) => ({ name: t.name, count: String(rooms.filter((r) => r.type === t.id).length), color: t.flat })),
    resRange: iso(`${strip(fDW(sr.arrive))} → ${strip(fDW(sr.depart))}`),
    resNights: nights(n),
    resGuests: guestsW(guests),
    satRuleOn: problem?.kind === "sat",
    satFix: fDW(plus(sr.arrive, 2)),
    satFixGo: () => app.setState({ search: { ...app.state.search, depart: plus(app.state.search.arrive, 2) } }),
    lenRuleOn: problem?.kind === "len",
    lenRuleMsg: problem?.kind === "len" ? problem.msg : "",
    cancelLine: w.stays === undefined ? "" : cancelNote(app, sr.arrive, false, paysNow(app)),
    cancelBy: momentWords(app, sr.arrive),
  };

  // ── the rooms
  // Said once a list of prices: "Prices incl. VAT" (or, in the EU while the prices are still before tax, so).
  v["vatNote"] = priceNote(w.H);
  v["roomsCols"] = narrow ? "1fr" : "300px 1fr";
  // A room type's card (the Rooms page; a look may show them on the home page too): the slot's props, `RoomItem`.
  v["roomItems"] = w.types.map((t) => {
    const mine = rooms.filter((r) => r.type === t.id);
    const left = problem !== null ? 0 : leftOf(byType.get(t.id));
    const range = `${strip(fDW(sr.arrive))} → ${strip(fDW(sr.depart))}`;
    const open = s.searched && problem === null && answer !== undefined && byType.has(t.id);
    return {
      name: t.name,
      to: `type:${t.id}`,
      code: t.code,
      color: t.flat,
      icon: iconOf(t.icon, "bed-double"),
      sleepsLine: sleepsLine(t.sleeps),
      sleeps: String(t.sleeps),
      long: t.long,
      countLine: fsi(tr("{n} of them", { n: mine.length })),
      count: iso(String(mine.length)),
      floors: floorSpread(mine.map((r) => r.floor)),
      numbers: iso(mine.map((r) => r.n).join("   ")),
      fromPrice: money0(t.base),
      fromNote: tr("on a quiet weeknight — weekends and some seasons are dearer"),
      has: t.has.map((h) => ({ label: h, icon: iconOf(hasIcon(h), "circle") })),
      openNote: !open
        ? null
        : left === Number.POSITIVE_INFINITY
          ? fsi(tr("Open for {range}", { range }))
          : left > 0
            ? fsi(tr("{n} left for {range}", { n: left, range }))
            : fsi(tr("Nothing open for {range}", { range })),
    };
  });

  // On a Saturday the least anyone can book is two nights, so that is what counts as open tonight.
  const span = dow(today) === 6 ? 2 : 1;
  v["openTonightLabel"] = span === 2 ? tr("Open tonight · for two nights") : tr("Open tonight");
  const tonight = view === "home" ? app.avail(today, plus(today, span), 1).value : undefined;
  const tonightBy = new Map((tonight?.types ?? []).map((a) => [a.pool, a]));
  v["openTonight"] = w.types.map((t) => {
    const a = tonightBy.get(t.id);
    const open = a?.state === "open";
    return {
      name: t.name,
      flat: t.flat,
      count: tonight === undefined ? iso("…") : a?.left !== undefined ? iso(String(a.left)) : open ? fsi(tr("open")) : iso("0"),
      fg: open ? "var(--fg)" : "var(--fg-subtle)",
      opacity: open || tonight === undefined ? "1" : ".55",
    };
  });

  // ── results: only the types that sleep the party count
  const fits = w.types.filter((t) => t.sleeps >= guests);
  const openFits = problem !== null ? [] : fits.filter((t) => leftOf(byType.get(t.id)) > 0);
  const quotes = new Map<string, QuoteReply | undefined>();
  if (view === "results" && answer !== undefined) for (const t of openFits) quotes.set(t.id, app.quote(t.id, sr.arrive, sr.depart, guests).value);
  let lo: number | null = null;
  let hi: number | null = null;
  // The band spans only the kinds that sleep the party and are open on every night.
  for (const t of openFits) for (const night of quotes.get(t.id)?.nights ?? []) {
    lo = lo === null ? night.rate : Math.min(lo, night.rate);
    hi = hi === null ? night.rate : Math.max(hi, night.rate);
  }
  const tagged = [...new Set(openFits.flatMap((t) => (quotes.get(t.id)?.nights ?? []).flatMap((x) => x.tags)))];
  const fitWord = fits.length === kinds ? "all" : "party";
  const answered = answer !== undefined;
  v["rangeSum"] = {
    on: problem === null && n >= 1 && fits.length > 0 && answered,
    nights: nights(n),
    bandOn: openFits.length > 0 && lo !== null,
    band: lo === null ? iso("—") : iso(`${strip(money0(lo))} – ${strip(money0(hi))}`),
    kinds:
      openFits.length === 0
        ? tr("nothing that sleeps {n} is open across every night", { n: guests })
        : fits.length === 1
          ? tr("the one kind that sleeps {n} is open across every night", { n: guests })
          : openFits.length === fits.length
            ? fitWord === "all"
              ? tr("all {kinds} kinds are open across every night", { kinds: fits.length })
              : tr("all {kinds} kinds that sleep {n} are open across every night", { kinds: fits.length, n: guests })
            : fitWord === "all"
              ? tr("{open} of the {kinds} kinds are open across every night", { open: openFits.length, kinds: fits.length })
              : tr("{open} of the {kinds} kinds that sleep {n} are open across every night", { open: openFits.length, kinds: fits.length, n: guests }),
    weekendNote: tagged.length === 0 ? tr("No nights with a higher rate, so the rates are the quiet ones.") : tr("{rules} nights cost more — the nightly rates show which is which.", { rules: tagged.join(", ") }),
  };
  const early = answer?.earliest ?? null;
  v["noneFits"] = {
    on: problem === null && n >= 1 && answered && openFits.length === 0,
    title: tr("Nothing open for {guests} on these dates", { guests: strip(guestsW(guests)) }),
    hasEarliest: early !== null,
    noEarliest: early === null,
    nights: nights(n),
    earliest: early === null ? "" : iso(`${strip(fDW(early))} → ${strip(fDW(plus(early, n)))}`),
    goEarliest: () => {
      if (early === null) return;
      app.setState({ search: { ...sr, arrive: early, depart: plus(early, n) } });
      app.go("results", { searched: true });
    },
  };
  // Two rooms for a party no one room sleeps, when two are open across every night.
  if ((v["noneFits"] as V)["on"] && guests >= 2) {
    const all = app.avail(sr.arrive, sr.depart, 1).value;
    const open = w.types.map((t) => ({ t, a: all?.types.find((x) => x.pool === t.id) })).filter((x) => x.a !== undefined && leftOf(x.a) > 0);
    const fitsWith = (x: (typeof open)[number]) => open.some((y) => (y.t.id !== x.t.id || leftOf(x.a) >= 2) && x.t.sleeps + y.t.sleeps >= guests);
    const usable = open.filter(fitsWith);
    if (usable.length > 0) {
      const t1 = usable[0]!;
      const t2 = usable.find((y) => (y.t.id !== t1.t.id || leftOf(t1.a) >= 2) && t1.t.sleeps + y.t.sleeps >= guests)!;
      let g1 = Math.min(t1.t.sleeps, guests - 1);
      if (guests - g1 > t2.t.sleeps) g1 = guests - t2.t.sleeps;
      const list = new Intl.ListFormat(locale(), { type: "conjunction" }).format(
        usable.map((x) => (x.a!.left !== undefined ? `${x.t.name} ×${String(x.a!.left)}` : x.t.name)),
      );
      Object.assign(v["noneFits"] as V, {
        twoOn: true,
        twoLine: tr("Two rooms would sleep {n} — {rooms} are open. Reserve one, then the other (each has its own reference), or ring us.", { n: guests, rooms: list }),
        reserveTwo: () =>
          app.go("reserve", { pair: { types: [t1.t.id, t2.t.id], guests: [g1, guests - g1], step: 0, refs: [] }, pickedType: t1.t.id, rvShown: null, rvAnswer: null, rvBusy: false }),
      });
    }
  }
  v["houseDownOn"] = view === "results" && availAsk.error !== undefined;
  v["retryHouse"] = () => app.forget("avail:");
  if (v["houseDownOn"]) {
    (v["rangeSum"] as V)["on"] = false;
    (v["noneFits"] as V)["on"] = false;
  }
  v["offers"] =
    problem !== null || (v["noneFits"] as V)["on"] || v["houseDownOn"] || !answered
      ? []
      : w.types.map((t) => offer(app, w, t, byType.get(t.id), quotes.get(t.id), n, guests, narrow));

  // ── one room type
  const pt = s.pickedType === null ? null : w.typeById[s.pickedType] ?? null;
  if (pt !== null) {
    const small = guests > pt.sleeps;
    const a = byType.get(pt.id);
    const left = small || problem !== null ? 0 : leftOf(a);
    const priced = s.searched;
    const qa = priced && left > 0 ? app.quote(pt.id, sr.arrive, sr.depart, guests) : undefined;
    const q = qa?.value;
    // Asked and not answered: a dash, and a line saying so — never "…" for ever.
    const wait = iso(qa !== undefined && q === undefined && qa.error ? "—" : "…");
    const earliest = !small && left === 0 ? a?.earliest ?? null : null;
    const mine = rooms.filter((r) => r.type === pt.id);
    v["rt"] = {
      priced,
      askDates: !priced,
      backLabel: priced ? tr("Back to the results") : tr("Back to the rooms"),
      back: () => (priced ? app.go("results", { searched: true }) : app.go("rooms")),
      seePrice: () => {
        if (nightsOf(app.state.search.arrive, app.state.search.depart) >= 1) app.setState({ searched: true });
      },
      cols: narrow ? "1fr" : "1fr 336px",
      sticky: narrow ? "static" : "sticky",
      tint: pt.tint,
      icon: pt.icon,
      chip: `${pt.code} · ${tr("sleeps {n}", { n: pt.sleeps })}`,
      hasLeft: left > 0 && left <= 4,
      leftText: tr("{n} left|{n} left", { n: left }),
      leftBg: left <= 2 ? "var(--warn)" : "var(--wh-left-bg)",
      leftFg: left <= 2 ? "var(--warn-fg)" : "var(--wh-left-fg)",
      name: pt.name,
      sleeps: sleepsLine(pt.sleeps),
      from: money0(pt.base),
      long: pt.long,
      has: pt.has.map((h) => ({ label: h, icon: hasIcon(h) })),
      nights: nightList(q),
      nightsLabel: nights(n),
      numbers: iso(mine.map((r) => r.n).join("   ")),
      floors: floorSpread(mine.map((r) => r.floor)),
      howMany: tr("{n} of them in the house", { n: mine.length }),
      subtotal: q === undefined ? wait : money(q.data["subtotal"]),
      tax: q === undefined ? wait : money(q.data["tax"]),
      total: q === undefined ? wait : money(q.data["total"]),
      ...taxTold(q, w),
      priceNote: qa !== undefined && q === undefined && qa.error ? NO_PRICE() : "",
      open: priced && answered && left > 0,
      soldOut: priced && answered && !small && left === 0 && problem === null,
      small: priced && small,
      problem: priced && problem !== null,
      smallNote: tr("{sleeps} — too small for {n}.", { sleeps: sleepsLine(pt.sleeps), n: guests }),
      hasEarliest: earliest !== null,
      earliest: earliest === null ? "" : iso(`${strip(fDW(earliest))} → ${strip(fDW(plus(earliest, Math.max(1, n))))}`),
      goEarliest: () => {
        if (earliest !== null) app.setState({ search: { ...sr, arrive: earliest, depart: plus(earliest, Math.max(1, n)) } });
      },
      moveDates: () => {
        if (earliest !== null) app.setState({ search: { ...sr, arrive: earliest, depart: plus(earliest, Math.max(1, n)) } });
        else app.go("home");
      },
      reserve: () => app.go("reserve", { rvShown: q === undefined ? null : Number(q.data["total"]).toFixed(2), rvAnswer: null, rvBusy: false }),
    };
  } else v["rt"] = { cols: "1fr", has: [], nights: [], priced: false, askDates: false };

  // ── reserve
  Object.assign(v, legalVals(app, w));
  if (pt !== null) v["rv"] = reserveVals(app, w, pt, n, s.pair === null ? guests : s.pair.guests[s.pair.step], narrow);
  else v["rv"] = { cols: "1fr", extras: [], lines: [], times: [], alts: [], priceRows: [] };

  // ── confirmation
  const b = s.booking;
  const bs = b === null ? null : app.stay(b.id);
  const back = s.payBack !== null && b !== null && s.payBack.id === b.id ? s.payBack : null;
  // Back from the pay page: being checked; or the payment did not finish, for a stay still waiting for it (its room
  // held a while), which is no reservation to show yet.
  const payCard = {
    checkingOn: back?.stage === "checking",
    holdOn: back?.stage === "failed" && back.how === "first",
    // The bank is confirming it: said above the reservation, or — for a stay still waiting for it — on its own.
    bankOn: back?.stage === "bank",
    bankCardOn: back?.stage === "bank" && bs === null,
    retryLabel: s.paying ? tr("Taking you to the secure payment page…") : tr("Pay {amount} now", { amount: strip(money(back?.due ?? 0)) }),
    retryBusy: s.paying ? "true" : "false",
    paying: s.paying,
    retry: () => void app.payAgain(),
  };
  if (b !== null && bs !== null && !payCard.checkingOn && !payCard.holdOn && !payCard.bankCardOn) {
    const bt = w.typeById[bs.type]!;
    const stage = cancelStage(app, bs.arrive, bs.cancelBy);
    v["cf"] = {
      first: b.first,
      email: b.email,
      ref: b.refs.length > 1 ? b.refs.join(" · ") : bs.ref,
      twoCols: narrow ? "1fr" : "1fr 1fr",
      arrive: fDW(bs.arrive),
      depart: fDW(bs.depart),
      arrivalSaid: bs.arrivalTime === "22:30" ? tr("you said after 22:00") : tr("you said about {time}", { time: strip(fT(bs.arrivalTime)) }),
      saidOn: bs.arrivalTime !== H.arriveFrom,
      nightsLabel: nights(nightsOf(bs.arrive, bs.depart)),
      typeName: bt.name,
      tint: bt.tint,
      icon: bt.icon,
      guestsLabel: guestsW(bs.guests),
      leaveBy: fT(bs.lines.some((l) => l.on && l.per === "stay") ? H.lateUntil : H.leaveBy),
      outside: stage === "outside",
      inside: stage === "inside",
      deskOnly: stage === "desk",
      keptNote: bs.pay.online > 0.004 ? keptAfter() : "",
      cancelNote: cancelNote(app, bs.arrive, true, bs.pay.online > 0.004, bs.cancelBy),
      nights: nightList({ nights: b.nights } as QuoteReply),
      lines: [...lineRows(bs, H.lateUntil), ...reductionRows(bs)],
      tax: money(bs.m.tax),
      total: money(bs.m.total),
      vatIn: bs.m.vatIn,
      inclLabel: inclWords(bs.m.taxLabel || H.taxLabel, bs.m.taxRate || H.taxRate),
      emailLine: H.emailsOn
        ? tr("We are sending the details to {email}; this page's link opens your reservation any time.", { email: b.email })
        : tr("Keep this page's link — it opens your reservation any time."),
      moment: momentWords(app, bs.arrive, bs.cancelBy),
      ...payCard,
      ...paidVals(bs),
      // The payment did not finish, for a stay booked anyway: still theirs, to pay again or at the desk.
      failOn: back?.stage === "failed" && back.how === "choice" && bs.pay.online <= 0.004,
      payNote: tr("Nothing is taken online. You settle at the desk."),
      goOne: () => app.openOne(bs.id),
    };
  } else {
    // Until the stay is read back, the heading already greets the guest by the name they gave.
    v["cf"] = { first: b?.first ?? "", nights: [], lines: [], ...payCard, okOn: !payCard.checkingOn && !payCard.holdOn && !payCard.bankCardOn };
  }

  // ── sign in by email
  const a = s.auth;
  const wait = Math.max(0, Math.ceil(60 - (Date.now() - a.sentAt) / 1000));
  v["au"] = {
    endedOn: a.ended !== "",
    ended: a.ended,
    formOn: a.stage === "form",
    sentOn: a.stage === "sent",
    linkOn: a.stage === "link",
    expiredOn: a.stage === "expired",
    email: a.email,
    onEmail: (e: { target: { value: string } }) => app.setAuth({ email: e.target.value }),
    onEmailKey: (e: { key: string }) => {
      if (e.key === "Enter") void app.sendLink(false);
    },
    emailErrOn: a.emailErr !== "",
    emailErr: a.emailErr,
    emailInv: a.emailErr ? "true" : "false",
    emailBorder: a.emailErr ? "var(--danger)" : "var(--border-control)",
    busy: a.busy,
    sendLabel: a.busy ? tr("Sending…") : tr("Send me a link"),
    send: () => {
      if (!app.state.auth.busy) void app.sendLink(false);
    },
    sentLine: tr("If {email} has a reservation with us, a link is on its way.", { email: a.email.trim() }),
    boxes: a.code.map((c, i) => ({
      id: `c${String(i)}`,
      v: c,
      dc: String(i),
      label: tr("Digit {i} of 6", { i: i + 1 }),
      locked: a.tries <= 0,
      onChange: (e: { target: { value: string } }) => app.codeInput(i, e.target.value),
      onKey: (e: { key: string }) => app.codeKey(i, e),
    })),
    codeErrOn: a.err !== "",
    codeErr: a.err,
    codeInv: a.err ? "true" : "false",
    locked: a.tries <= 0,
    canResend: wait === 0,
    cantResend: wait > 0 && a.tries > 0,
    resendLabel: wait === 0 ? tr("Send it again") : tr("Send it again in {wait}", { wait: strip(iso(`${String(Math.floor(wait / 60))}:${String(wait % 60).padStart(2, "0")}`)) }),
    resendFg: wait === 0 ? "var(--accent)" : "var(--fg-subtle)",
    resend: () => {
      if (Math.ceil(60 - (Date.now() - app.state.auth.sentAt) / 1000) <= 0 || app.state.auth.tries <= 0) void app.sendLink(true);
    },
    newLink: () => void app.sendLink(true),
    different: () => {
      app.setAuth({ stage: "form", code: ["", "", "", "", "", ""], err: "", tries: 5 });
      app.focusSoon("#au-email");
    },
    cont: () => {
      if (!app.state.auth.busy) void app.continueLink();
    },
    again: () => {
      if (okEmail(app.state.auth.email)) void app.sendLink(true);
      else app.setAuth({ stage: "form" });
    },
  };

  // ── your reservations
  const gp = (x: StV): [string, string] => {
    if (x.state === "cancelled") return [tr("Cancelled"), "danger"];
    if (x.state === "noshow") return [tr("No-show"), "danger"];
    if (x.state === "out") return [tr("Checked out"), "mute"];
    if (x.state === "in") return x.depart === today ? [tr("Leaving today"), "warn"] : [tr("You are with us"), "pos"];
    if (x.arrive < today) return [tr("Due {day}", { day: strip(fD(x.arrive)) }), "warn"];
    if (x.arrive === today) return [tr("Arriving today"), "info"];
    return [tr("Booked"), "plain"];
  };
  // Adminium answers only the signed-in guest's own stays; a stay opened by a forwarded link is not listed.
  const mine = w.stays.filter((x) => s.signedIn !== null && x.email.toLowerCase() === s.signedIn).sort((p, q) => p.arrive.localeCompare(q.arrive));
  const rowOf = (x: StV) => {
    const p = gp(x);
    const c = pillOf(p[1]);
    const t = w.typeById[x.type]!;
    return {
      id: x.ref,
      ref: x.ref,
      pill: p[0],
      pillBg: c[0],
      pillFg: c[1],
      typeName: t.name,
      flat: t.flat,
      range: iso(`${strip(fDW(x.arrive))} → ${strip(fDW(x.depart))}`),
      nights: nights(nightsOf(x.arrive, x.depart)),
      guests: guestsW(x.guests),
      go: () => app.openOne(x.id),
    };
  };
  const groups = [
    { id: "g1", title: tr("Coming up"), rows: mine.filter((x) => x.state === "booked").map(rowOf) },
    { id: "g2", title: tr("With us now"), rows: mine.filter((x) => x.state === "in").map(rowOf) },
    { id: "g3", title: tr("Past stays"), rows: mine.filter((x) => !(x.state === "in" || x.state === "booked")).map(rowOf) },
  ].filter((g) => g.rows.length);
  const offers = app.ports.guest?.offers ?? { newLink: true, signOutEverywhere: true, forget: true };
  v["ls"] = {
    email: s.signedIn ?? "",
    groups,
    empty: groups.length === 0,
    menuOpen: s.listMenu,
    menuExpanded: s.listMenu ? "true" : "false",
    toggleMenu: () => app.setState({ listMenu: !app.state.listMenu }),
    signOut: () => void app.signOut(false),
    // An action this Adminium does not serve is left out, not offered and refused.
    allOn: offers.signOutEverywhere,
    deleteOn: offers.forget,
    moreOn: offers.signOutEverywhere || offers.forget,
    signOutAll: () => void app.signOut(true),
    askDelete: () => app.setState({ listMenu: false, ddOpen: true }),
  };

  // ── one reservation
  const st = v["showOne"] ? app.stay(s.oneId) : null;
  v["on"] = { found: false, extras: [], rows: [], times: [] };
  if (st !== null) v["on"] = oneVals(app, w, st, gp);
  return v;
}

function canSee(app: HouseApp, id: number | null): boolean {
  if (id === null) return false;
  const st = app.stay(id);
  if (st === null) return false;
  return app.state.linkStay === id || (app.state.signedIn !== null && st.email.toLowerCase() === app.state.signedIn);
}

function offer(app: HouseApp, w: WorldV, t: TypeV, a: TypeAvailability | undefined, q: QuoteReply | undefined, n: number, guests: number, narrow: boolean) {
  const s = app.state;
  const sr = s.search;
  const small = guests > t.sleeps;
  const left = small ? 0 : leftOf(a);
  const open = !small && left > 0;
  const soldOut = !small && left === 0;
  const earliest = soldOut ? a?.earliest ?? null : null;
  const rates = (q?.nights ?? []).map((x) => x.rate);
  return {
    border: open ? "var(--border)" : "var(--border-strong)",
    cols: narrow ? "1fr" : "216px 1fr",
    tileH: narrow ? "150px" : "100%",
    tint: t.tint,
    // Nothing open of it: the picture faded under the card's own ground, its chip kept readable on a darker glass.
    faded: !open,
    tagBg: open ? "var(--wh-tag-glass)" : "var(--wh-tag-faded)",
    icon: t.icon,
    chip: `${t.code} · ${tr("sleeps {n}", { n: t.sleeps })}`,
    hasLeft: open && left <= 4,
    leftText: tr("{n} left|{n} left", { n: left }),
    leftBg: left <= 2 ? "var(--warn)" : "var(--wh-left-bg)",
    leftFg: left <= 2 ? "var(--warn-fg)" : "var(--wh-left-fg)",
    name: t.name,
    sleeps: small ? tr("{sleeps} — too small for {n}", { sleeps: sleepsLine(t.sleeps), n: guests }) : sleepsLine(t.sleeps),
    line: t.line,
    open,
    soldOut,
    small,
    rateFrom: rates.length ? money0(Math.min(...rates)) : money0(t.base),
    total: q === undefined ? iso("…") : money(q.data["total"]),
    nightsLabel: nights(n),
    subtotal: q === undefined ? iso("…") : money(q.data["subtotal"]),
    tax: q === undefined ? iso("…") : money(q.data["tax"]),
    ...taxTold(q, w),
    ratesOpen: !!s.openRates[t.id],
    ratesIcon: s.openRates[t.id] ? "chevron-up" : "chevron-down",
    ratesLabel: s.openRates[t.id] ? tr("Hide the nightly rates") : tr("See the nightly rates"),
    ratesExpanded: s.openRates[t.id] ? "true" : "false",
    toggleRates: () => app.setState({ openRates: { ...app.state.openRates, [t.id]: !app.state.openRates[t.id] } }),
    nights: nightList(q),
    goType: () => app.go("type", { pickedType: t.id }),
    hasEarliest: earliest !== null,
    noEarliest: earliest === null,
    earliest: earliest === null ? "" : fDW(earliest),
    goEarliest: () => {
      if (earliest === null) return;
      app.setState({ search: { ...sr, arrive: earliest, depart: plus(earliest, n) } });
      app.go("results", { searched: true });
      app.toast(tr("Moved to {day} — same length of stay.", { day: strip(fDW(earliest)) }), "info");
    },
  };
}

/**
 * What codes and vouchers took off a stay, one line each as Adminium names
 * them — a voucher as "Voucher · One night", with the last four of its code
 * and never more. When Adminium no longer says what they were (Offers & gift
 * cards has gone since), the stay's own figure stands as one line.
 */
export function reductionRows(st: StV) {
  if (st.applied.length > 0) {
    return st.applied.map((one) => {
      const voucher = one.kind === "voucher" || one.kind === "pack";
      return { label: voucher && one.codeLast4 ? `${one.name} ${iso(`···· ${one.codeLast4}`)}` : one.name, amount: iso(`− ${strip(money(Number(one.amount)))}`) };
    });
  }
  return st.m.discount > 0.004 ? [{ label: tr("Reductions"), amount: iso(`− ${strip(money(st.m.discount))}`) }] : [];
}

/** A stay's extras as money lines: "Breakfast in the dining room · 2 people × 3 nights". */
export function lineRows(st: StV, lateUntil: string) {
  return st.lines.filter((l) => l.on).map((l) => ({ label: `${l.label} · ${extraDetail(l.per, l.guests, l.nights, lateUntil)}`, amount: money(l.amount) }));
}

function reserveVals(app: HouseApp, w: WorldV, pt: TypeV, n: number, guests: number, narrow: boolean): V {
  const s = app.state;
  const sr = s.search;
  const f = s.form;
  const picked = app.pickedExtras(f);
  const qa = app.quote(pt.id, sr.arrive, sr.depart, guests, picked, s.codes);
  const q = qa.value;
  const wait = iso(q === undefined && qa.error ? "—" : "…");
  // A price refused because of a code already applied (another room, other dates): the code comes off with its
  // reason under the field, and the stay is priced again — never "we could not work out the price".
  if (q === undefined && qa.error !== undefined && s.codes.length > 0 && app.aboutCode(qa.error)) queueMicrotask(() => app.dropRefusedCodes(qa.error));
  // "Apply" prices the same stay once more, with the typed code beside the ones it has.
  const code = codeVals(app, q, app.guestCodeAsk, tr("The code you were given"));
  const setF = (k: keyof typeof f) => (e: { target: { value: string } }) => app.setState({ form: { ...app.state.form, [k]: e.target.value } });
  const firstErr = s.formErr && !f.first.trim() ? tr("Your first name") : "";
  const lastErr = s.formErr && !f.last.trim() ? tr("Your surname") : "";
  const emailErr = s.formErr && !okEmail(f.email) ? tr("An email we can write to") : "";
  const A = s.rvAnswer;
  const answer = A?.kind === "gone" ? app.avail(sr.arrive, sr.depart, guests).value : undefined;
  const alts =
    A?.kind === "gone"
      ? w.types
          .filter((t) => t.id !== pt.id && t.sleeps >= guests && leftOf(answer?.types.find((x) => x.pool === t.id)) > 0)
          .map((t) => {
            const tq = app.quote(t.id, sr.arrive, sr.depart, guests, picked).value;
            return {
              label: tq === undefined ? t.name : tr("{type} — {total}", { type: t.name, total: strip(money(tq.data["total"])) }),
              pick: () => app.setState({ pickedType: t.id, rvShown: tq === undefined ? null : Number(tq.data["total"]).toFixed(2), rvAnswer: null }),
            };
          })
      : [];
  const lines = (q?.children?.stay_extras ?? [])
    .map((c) => {
      const d = c.data as Record<string, unknown>;
      return { label: `${String(d["label"])} · ${extraDetail(String(d["per"]), Number(d["guests"]), Number(d["nights"]), w.H.lateUntil)}`, amount: money(d["amount"]) };
    })
    .concat(fixRows(q));
  const total = q === undefined ? null : Number(q.data["total"]).toFixed(2);
  // What the guest saw is what the save expects: the price shown when they pressed Reserve.
  if (total !== null && s.rvShown !== total && !s.rvBusy && s.rvAnswer === null) queueMicrotask(() => app.setState({ rvShown: total }));
  const pay = payVals(app, w, q);
  const ready = app.textsReady("guest");
  const text = textBoxVals(f.textsOk, f.mobile, () => app.setState({ form: { ...app.state.form, textsOk: !app.state.form.textsOk } }), ready);
  const offers = offersBoxVals(f.offersOk, f.mobile, () => app.setState({ form: { ...app.state.form, offersOk: !app.state.form.offersOk } }), w.H.name, ready);
  return {
    ...pay,
    cols: narrow ? "1fr" : "1fr 336px",
    twoCols: narrow ? "1fr" : "1fr 1fr",
    sticky: narrow ? "static" : "sticky",
    typeName: pt.name,
    tint: pt.tint,
    icon: pt.icon,
    sleeps: sleepsLine(pt.sleeps),
    first: f.first,
    last: f.last,
    email: f.email,
    mobile: f.mobile,
    note: f.note,
    onFirst: setF("first"),
    onLast: setF("last"),
    onEmail: setF("email"),
    onMobile: setF("mobile"),
    onNote: setF("note"),
    onTime: setF("arrivalTime"),
    optIn: f.optIn,
    onOptIn: () => app.setState({ form: { ...app.state.form, optIn: !app.state.form.optIn } }),
    optLabel: tr("Email me news and offers from {hotel}", { hotel: w.H.name }),
    optNote: tr("Every email has a link to stop them."),
    // While the house asks for reviews, the line saying so (LEG-5) and the guest's no for this stay.
    noReviewOn: w.H.reviews.asks,
    noReview: f.noReview,
    onNoReview: () => app.setState({ form: { ...app.state.form, noReview: !app.state.form.noReview } }),
    noReviewLabel: tr("Don't ask me to review this stay"),
    noReviewLine: tr("After your stay we'll e-mail you to ask for a review, with one reminder. You can say no at any time, at no charge: use the link in that e-mail or write to {email}.", { email: w.H.email }),
    // The box for texts, beside the email tick and never the same one: ticking one never ticks the other.
    ...text,
    ...offers,
    // What the mobile is for, as the box stands.
    mobileHint: text.textOn ? tr("So the desk can ring you on the day, and text you about your stay.") : tr("Only so the desk can ring you on the day."),
    firstErrOn: !!firstErr,
    firstErr,
    firstInv: firstErr ? "true" : "false",
    firstBorder: firstErr ? "var(--danger)" : "var(--border-control)",
    lastErrOn: !!lastErr,
    lastErr,
    lastInv: lastErr ? "true" : "false",
    lastBorder: lastErr ? "var(--danger)" : "var(--border-control)",
    emailErrOn: !!emailErr,
    emailErr,
    emailInv: emailErr ? "true" : "false",
    emailBorder: emailErr ? "var(--danger)" : "var(--border-control)",
    arrivalTime: f.arrivalTime,
    times: timeOptions(f.arrivalTime, w.H.lateArrival),
    extras: w.extras.map((e: ExtraV) => {
      const on = !!f.extras[e.id];
      const amount = e.per === "person_night" ? e.amount * guests * Math.max(0, n) : e.per === "night" ? e.amount * Math.max(0, n) : e.amount;
      return {
        label: e.label,
        how: e.how,
        icon: e.icon,
        amount: money(amount),
        pressed: on ? "true" : "false",
        amtFg: on ? "var(--fg)" : "var(--fg-subtle)",
        border: on ? "var(--accent)" : "var(--border-strong)",
        bg: on ? "var(--accent-soft)" : "var(--surface-2)",
        trackBg: on ? "var(--accent)" : "var(--border-control)",
        knobStart: on ? "20px" : "3px",
        toggle: () => app.setState({ form: { ...app.state.form, extras: { ...app.state.form.extras, [e.id]: !on } } }),
      };
    }),
    // The stay's dates, as a postmark beside the card says them (a built-in skin's decoration: Postcard).
    range: iso(`${strip(fDW(sr.arrive))} → ${strip(fDW(sr.depart))}`),
    nightsLabel: nights(n),
    roomTotal: q === undefined ? wait : money(q.data["room_total"]),
    code,
    lines,
    tax: q === undefined ? wait : money(q.data["tax"]),
    total: q === undefined ? wait : money(q.data["total"]),
    ...taxTold(q, w),
    // How the contract is made, before the button (legal-kit's words from the house's facts); the house's terms and
    // privacy notice, once written, linked above it; and, after new texts were published while the guest reserved, the
    // line that says so.
    ...reserveLegalVals(app, w),
    // The law's line before the button, while the house's EU parts show: a stay on set dates carries no right of withdrawal.
    noWdOn: w.H.euOn === true,
    noWithdrawal: noWithdrawal(locale(), legalWords()),
    priceNote: q === undefined && qa.error ? NO_PRICE() : "",
    busy: s.rvBusy || s.paying,
    idle: !s.rvBusy && !s.paying,
    // The button itself says the law's words, whatever the way of paying (`ContractButton`): what is paid now stands in
    // the choice above it, never on it. While it works, what is happening.
    busyLabel: pay.payOn ? tr("Taking you to the secure payment page…") : tr("Reserving…"),
    btnBusy: s.rvBusy || s.paying ? "true" : "false",
    confirm: () => {
      if (!app.state.rvBusy && !app.state.codeBusy) app.tryReserve();
    },
    goneOn: A?.kind === "gone",
    alts,
    hasAlts: alts.length > 0,
    priceOn: A?.kind === "price",
    priceMsg: A?.kind === "price" ? tr("The price for these dates is now {total} — it was {was} when you looked.", { total: strip(money(A.total)), was: strip(money(A.was)) }) : "",
    priceRows: A?.kind === "price" ? nightList(app.quote(pt.id, sr.arrive, sr.depart, guests, picked, s.codes).value) : [],
    // The new total stands in mono above the button, which says the law's words as the first press did.
    acceptTotal: A?.kind === "price" ? money(A.total) : "",
    accept: () => void app.reserve(true),
    ruleOn: A?.kind === "rule",
    ruleMsg: A?.msg ?? "",
    downOn: A?.kind === "down",
    changeDates: () => app.go("home", { rvAnswer: null }),
    payNote: tr("Nothing is taken online. You settle at the desk."),
    // The room went because the payment did not come in time; "Try again" is the card as it was.
    unpaidOn: A?.kind === "unpaid",
    retryUnpaid: () => app.setState({ rvAnswer: null }),
  };
}

/**
 * Paying as the guest reserves, by the house's setting — once it takes
 * payments online right now: their choice of now or at the desk; or asked
 * first, the room kept a few minutes while they pay. What it costs now is
 * Adminium's: the price's own `deposit` (one night with its tax, or the whole
 * stay). With payments off, or the house asking nothing, none of this shows.
 */
function payVals(app: HouseApp, w: WorldV, q: QuoteReply | undefined): V {
  const s = app.state;
  const mode = app.payMode();
  const deposit = depositOf(w, q);
  const amount = deposit === null ? "" : strip(money(deposit));
  const now = paysNow(app);
  const busy = s.rvBusy || s.paying;
  const pick = (to: "now" | "desk") => () => {
    if (!busy) app.setState({ payPick: to });
  };
  // Arrows move the choice, as a radio group's do (the other way round where the page reads right to left).
  const onKey = (e: { key: string; preventDefault(): void }) => {
    if (!["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight"].includes(e.key)) return;
    e.preventDefault();
    const to = app.state.payPick === "now" ? "desk" : "now";
    app.setState({ payPick: to });
    app.focusSoon(`#rv-pay-${to}`);
  };
  const opt = (id: "now" | "desk", title: string, sub: string) => {
    const on = s.payPick === id;
    return {
      id,
      domId: `rv-pay-${id}`,
      title,
      sub,
      checked: on ? "true" : "false",
      tab: on ? 0 : -1,
      go: pick(id),
      key: onKey,
      border: on ? "var(--accent)" : "var(--border-strong)",
      bg: on ? "var(--accent-soft)" : "var(--surface)",
      ring: on ? "var(--accent)" : "var(--border-control)",
      dot: on ? "var(--accent)" : "transparent",
    };
  };
  return {
    // Someone who manages payments rehearsing the guest site: said once, above the card.
    payBand: app.payOnline.test && mode !== "none",
    todayOn: mode === "none",
    chooseOn: mode === "optional",
    payOpts: mode === "optional" ? [opt("now", tr("Pay {amount} now", { amount }), tr("You’ll pay on the Stripe or PayPal page.")), opt("desk", tr("Pay at the desk"), tr("Nothing is taken online. You settle at the desk."))] : [],
    askOn: mode === "required",
    askTitle: tr("Pay {amount} now", { amount }),
    payOn: now,
    payLabel: tr("Pay {amount} now", { amount }),
    whereOn: mode === "required",
  };
}

/**
 * What a reservation says was paid online: "Paid" with what, the rest at the
 * desk; or "Paid in full". Nothing paid online: today's line, as ever. Never a
 * card, never the service: the receipt comes in its own email.
 */
function paidVals(st: StV): V {
  const paid = st.pay.online > 0.004;
  const full = paid && st.m.balance <= 0.004;
  return {
    okOn: true,
    paidOn: paid,
    paidChip: full ? tr("Paid in full") : tr("Paid"),
    paidNote: paid && !full ? tr("Paid {amount} online. The rest is settled at the desk.", { amount: strip(money(st.pay.online)) }) : "",
    offOn: !paid,
  };
}

/**
 * A stay that adds tax on top, priced from prices typed with VAT inside: the VAT taken out of them, as its own line,
 * so the lines add up to the total Adminium answered. None on any other price.
 */
function fixRows(q: QuoteReply | undefined): { label: string; amount: string }[] {
  const fix = Number(q?.data["vat_fix"] ?? 0);
  return Math.abs(fix) > 0.004 ? [{ label: tr("Tax already in later prices"), amount: money(fix) }] : [];
}

/** How a price Adminium answered tells its tax: inside its total ("incl. Tax (7%)"), or added on top. */
function taxTold(q: QuoteReply | undefined, w: WorldV): { vatIn: boolean; inclLabel: string } {
  const label = q === undefined || q.data["tax_label"] === undefined || q.data["tax_label"] === null ? w.H.taxLabel : String(q.data["tax_label"]);
  const rate = q === undefined || q.data["tax_rate"] === undefined || q.data["tax_rate"] === null ? w.H.taxRate : Number(q.data["tax_rate"]);
  return { vatIn: vatInside(q?.data), inclLabel: inclWords(label, rate) };
}

/** What a guest pays as they reserve: the price's own figure, or — from a door that does not say — worked out the same way. */
export function depositOf(w: WorldV, q: QuoteReply | undefined): number | null {
  if (q === undefined) return null;
  const said = q.data["deposit"];
  if (said !== null && said !== undefined && said !== "") return Number(said);
  const total = Number(q.data["total"] ?? 0);
  if (w.H.payHowMuch === "whole_stay") return total;
  const nightsN = Number(q.data["nights"] ?? 0);
  if (!(nightsN > 0)) return total;
  const night = ((Number(q.data["room_total"] ?? 0) - Number(q.data["room_discount"] ?? 0)) / nightsN) * (vatInside(q.data) ? 1 : 1 + Number(q.data["tax_rate"] ?? 0) / 100);
  return Math.min(total, Math.round(night * 100) / 100);
}

/** The gift card balance page: one field, and one answer. */
function giftCardVals(app: HouseApp): V {
  const s = app.state;
  const a = s.gcAnswer;
  const check = () => void app.cardBalance({ code: app.state.gcCode });
  const bad = a?.kind === "none" || a?.kind === "short" || a?.kind === "wait" || a?.kind === "down";
  return {
    code: s.gcCode,
    onCode: (e: { target: { value: string } }) => app.setState({ gcCode: e.target.value, gcAnswer: null }),
    onKey: (e: { key: string; preventDefault(): void }) => {
      if (e.key !== "Enter") return;
      e.preventDefault();
      check();
    },
    check,
    busy: s.gcBusy,
    busyAttr: s.gcBusy ? "true" : "false",
    btnLabel: s.gcBusy ? tr("Checking") : tr("See the balance"),
    cardOn: a?.kind === "card",
    balance: a?.kind === "card" ? money(Number(a.balance)) : "",
    expiry: a?.kind === "card" ? (a.expiresOn === null ? tr("Does not expire") : tr("Use it by {date}", { date: strip(fDW(a.expiresOn)) })) : "",
    errOn: bad,
    err: a?.kind === "down" ? tr("We could not check that card just now. Try again in a moment.") : a?.kind === "wait" ? tr("Too many tries at once — wait a moment and try again.") : a?.kind === "short" ? tr("A gift card code has twelve letters and numbers after GC.") : a?.kind === "none" ? tr("That code is not valid.") : "",
    inv: bad ? "true" : "false",
    border: bad ? "var(--danger)" : "var(--border-control)",
  };
}

function oneVals(app: HouseApp, w: WorldV, st: StV, gp: (x: StV) => [string, string]): V {
  const s = app.state;
  const H = w.H;
  const today = app.day;
  const t = w.typeById[st.type]!;
  const p = gp(st);
  const c = pillOf(p[1]);
  const booked = st.state === "booked";
  const stage = cancelStage(app, st.arrive, st.cancelBy);
  const cut = stage === "desk";
  const inside = stage === "inside";
  const live = booked && !cut;
  const n = nightsOf(st.arrive, st.depart);
  const paid = st.m.paid;
  // A note with {phone} is drawn with the house's number as a link (`trx` in the view): its English is the key.
  let deadNote = "";
  if (booked && st.arrive < today) deadNote = key("We expected you on {day} — ring us on {phone} so we keep your room.");
  else if (booked && cut) deadNote = key("It is your arrival day. Anything to change, ring us on {phone}.");
  else if (st.state === "in") deadNote = tr("You are with us — anything you need, ask at the desk.");
  else if (st.state === "out") deadNote = tr("This stay has finished.");
  else if (st.state === "cancelled") deadNote = st.cancelCode === "house" ? tr("We had to cancel this stay on {day}. Ring us on {phone} and we will help you find another room.", { day: strip(fDW(st.cancelled?.date ?? today)), phone: H.phone }) : tr("Cancelled on {day}.", { day: strip(fDW(st.cancelled?.date ?? today)) });
  else if (st.state === "noshow") deadNote = tr("Marked as a no-show on {day} — ring us on {phone} if that is wrong.", { day: strip(fDW(st.noShow?.date ?? today)), phone: H.phone });
  const credits = st.credits.filter((x) => !x.voided);
  const rows = [{ id: "r0", label: tr("{nights} of room", { nights: strip(nights(n)) }), amount: money(st.m.room) }]
    .concat(lineRows(st, H.lateUntil).map((x, i) => ({ id: `x${String(i)}`, ...x })))
    .concat(st.charges.filter((x) => !x.voided).map((x, i) => ({ id: `c${String(i)}`, label: x.label + (x.note ? ` — ${x.note}` : ""), amount: money(x.amount) })))
    .concat(credits.map((x, i) => ({ id: `k${String(i)}`, label: creditLabel(x), amount: iso(`− ${strip(money(x.amount))}`) })))
    .concat(reductionRows(st).map((x, i) => ({ id: `d${String(i)}`, ...x })))
    .concat(st.m.vatFix < -0.004 || st.m.vatFix > 0.004 ? [{ id: "vf", label: tr("Tax already in later prices"), amount: money(st.m.vatFix) }] : [])
    .concat(
      // Prices with VAT inside: the total, then the VAT it holds. Otherwise the tax, added on top, then the total.
      st.m.vatIn
        ? [
            { id: "tt", label: tr("Total"), amount: money(st.m.total) },
            { id: "tx", label: inclWords(st.m.taxLabel || H.taxLabel, st.m.taxRate || H.taxRate), amount: money(st.m.tax) },
          ]
        : [
            { id: "tx", label: taxWords(st.m.taxLabel || H.taxLabel, st.m.taxRate || H.taxRate), amount: money(st.m.tax) },
            { id: "tt", label: tr("Total"), amount: money(st.m.total) },
          ],
    );
  if (paid > 0) rows.push({ id: "pd", label: tr("Paid so far"), amount: iso(`− ${strip(money(paid))}`) });
  const gone = st.state === "cancelled" || st.state === "noshow";
  // Money paid online on a stay that will not happen: on its way back, the hotel's to give back, or kept (a late
  // cancellation, a no-show) unless it gives it back. What the desk took by hand is given back at the desk, as ever.
  const online = st.pay.online;
  const kept = gone && online > 0.004 && (st.state === "noshow" || (st.cancelCode !== "house" && st.cancelledAt !== null && st.cancelBy !== null && st.cancelledAt > st.cancelBy));
  const cx = !gone || (online <= 0.004 && st.pay.back <= 0.004)
    ? null
    : kept
      ? { text: `${tr("Cancelled. The hotel keeps what you paid online unless it refunds it.")} ${keptLess()}`, tone: "plain" as const }
      : online <= 0.004 || (H.autoRefund && st.cancelCode === "self")
        ? { text: tr("Cancelled. {amount} is on its way back to your card.", { amount: strip(money(online > 0.004 ? online : st.pay.back)) }), tone: "pos" as const }
        : { text: tr("Cancelled. The hotel will refund {amount}.", { amount: strip(money(online)) }), tone: "info" as const };
  const byHand = Math.max(0, paid - online);
  // The line about the money says it all: today's "Cancelled on …" is left for a stay with none paid online.
  if (cx !== null && st.state === "cancelled" && st.cancelCode !== "house") deadNote = "";
  const signed = s.signedIn !== null && st.email.toLowerCase() === s.signedIn;
  return {
    found: true,
    ref: st.ref,
    name: st.name,
    typeName: t.name,
    tint: t.tint,
    icon: t.icon,
    range: iso(`${strip(fDW(st.arrive))} → ${strip(fDW(st.depart))}`),
    nightsLabel: nights(n),
    guestsLabel: guestsW(st.guests),
    state: p[0],
    stateBg: c[0],
    stateFg: c[1],
    live,
    dead: !live,
    deadNote,
    deadDay: strip(fDW(st.arrive)),
    deadPhone: booked && cut,
    phone: H.phone,
    outside: live && !inside,
    inside: live && inside,
    lineMoment: momentWords(app, st.arrive, st.cancelBy),
    cutMoment: fsi(tr("{time} on {day}", { time: strip(fT(H.arriveFrom)), day: strip(fDW(st.arrive)) })),
    outsideMsg: `${tr("Cancel at no charge until {moment}.", { moment: strip(momentWords(app, st.arrive, st.cancelBy)) })}${online > 0.004 ? ` ${keptAfter()}` : ""}`,
    // Paid online: nothing more is charged, but what was paid is kept.
    insideMsg:
      online > 0.004
        ? `${tr("You are inside the notice we ask for. You can still cancel until {time} on {day}; it will be marked as a late cancellation.", { time: strip(fT(H.arriveFrom)), day: strip(fDW(st.arrive)) })} ${keptNow()}`
        : tr("You are inside the notice we ask for. You can still cancel until {time} on {day}; it will be marked as a late cancellation. Nothing is charged.", { time: strip(fT(H.arriveFrom)), day: strip(fDW(st.arrive)) }),
    daysAhead: st.state !== "booked" ? "" : st.arrive > today ? tr("{days} from today", { days: strip(days(nightsOf(today, st.arrive))) }) : st.arrive === today ? tr("Today") : "",
    arrivalTime: st.arrivalTime,
    times: timeOptions(st.arrivalTime, H.lateArrival),
    onTime: (e: { target: { value: string } }) => void app.changeTime(st, e.target.value),
    extras: w.extras.map((e) => {
      const on = st.extras.includes(e.id);
      const busy = s.extraBusy === e.id;
      const amount = e.per === "person_night" ? e.amount * st.guests * n : e.per === "night" ? e.amount * n : e.amount;
      return {
        id: e.id,
        label: e.label,
        how: e.how,
        icon: busy ? "loader-circle" : e.icon,
        amount: money(amount),
        busy,
        idle: !busy,
        busyLabel: on ? tr("Taking it off…") : tr("Adding…"),
        pressed: on ? "true" : "false",
        ariaBusy: busy ? "true" : "false",
        amtFg: on ? "var(--fg)" : "var(--fg-subtle)",
        border: on ? "var(--accent)" : "var(--border-strong)",
        bg: on ? "var(--accent-soft)" : "var(--surface-2)",
        trackBg: on ? "var(--accent)" : "var(--border-control)",
        knobStart: on ? "20px" : "3px",
        opacity: s.extraBusy && !busy ? ".6" : "1",
        toggle: () => void app.toggleExtra(st, e.id, on),
      };
    }),
    refusedOn: s.extraRefused !== "",
    refused: s.extraRefused,
    rows,
    dueLabel: gone ? (byHand > 0.004 ? tr("To be given back") : tr("Nothing owing")) : tr("Due when you leave"),
    due: money(gone ? byHand : Math.max(0, st.m.balance)),
    givenBackOn: gone && byHand > 0.004,
    givenBackLine: tr("You paid {amount}. The desk gives it back — ring us on {phone} if you have not had it.", { amount: strip(money(byHand)), phone: H.phone }),
    cxOn: cx !== null,
    cx: cx?.text ?? "",
    cxBg: cx?.tone === "pos" ? "var(--pos-soft)" : cx?.tone === "info" ? "var(--info-soft)" : "var(--surface-3)",
    cxFg: cx?.tone === "pos" ? "var(--pos)" : cx?.tone === "info" ? "var(--info)" : "var(--fg)",
    cxIcon: cx?.tone === "pos" ? "circle-check" : cx?.tone === "info" ? "undo-2" : "calendar-x",
    askCancel: () => app.askCancel(st.id, "guest"),
    // A date change needs a signed-in guest: a forwarded link cannot move a stay.
    canChange: live && !inside && signed,
    ringChange: live && inside,
    signToChange: live && !inside && !signed,
    signToChangeLine: tr("Sign in to change your dates, or ring us on {phone}.", { phone: H.phone }),
    goSignIn: () => app.go("signin"),
    openChg: () => app.openChg(st),
    leave: () => (s.signedIn !== null ? app.go("list") : app.go("home")),
    leaveLabel: s.signedIn !== null ? tr("Back to your reservations") : tr("Back to the front page"),
    canRelink: signed && st.email !== "" && (app.ports.guest?.offers?.newLink ?? true),
    relink: () => void app.relink(st),
  };
}

export function creditLabel(c: { from: string; to: string; reason: string }): string {
  const list: string[] = [];
  for (let d = c.from; d < c.to; d = plus(d, 1)) list.push(strip(fDW(d)));
  return c.reason === "missed" ? tr("Night not stayed — {days}", { days: list.join(", ") }) : tr("Nights not stayed — {days}", { days: list.join(", ") });
}

/** The change-the-dates sheet (a signed-in guest). */
export function chgVals(app: HouseApp, w: WorldV): V {
  const s = app.state;
  const c = s.chg;
  if (c === null) return { cd: { open: false, rows: [], lines: [] } };
  const st = app.stay(c.id);
  if (st === null) return { cd: { open: false, rows: [], lines: [] } };
  const t = w.typeById[st.type]!;
  const n = nightsOf(c.arrive, c.depart);
  const problem = app.problemOf(c.arrive, c.depart);
  const same = c.arrive === st.arrive && c.depart === st.depart;
  const answer = problem === null && !same ? app.avail(c.arrive, c.depart, st.guests, st.id).value : undefined;
  const a = answer?.types.find((x) => x.pool === st.type);
  const free = leftOf(a) > 0;
  const q = problem === null && !same && free ? app.ask(`quote-dates:${String(st.id)}:${c.arrive}:${c.depart}`, () => app.ports.guest!.quoteDates(st.id, c.arrive, c.depart)) : undefined;
  const roomRefused = q?.error !== undefined;
  const quote = q?.value;
  const ok = problem === null && free && !same && quote !== undefined && !roomRefused;
  const stage = cancelStage(app, c.arrive);
  const earliest = problem === null && answer !== undefined && !free ? a?.earliest ?? null : null;
  const total = quote === undefined ? "" : Number(quote.data["total"]).toFixed(2);
  return {
    cd: {
      open: true,
      tint: t.tint,
      icon: t.icon,
      title: tr("Change the dates"),
      sub: iso(`${st.ref} · ${t.name}`),
      close: () => app.setState({ chg: null }),
      arrive: c.arrive,
      depart: c.depart,
      minDate: app.day,
      minDepart: plus(c.arrive, 1),
      onArrive: (e: { target: { value: string } }) => {
        const na = e.target.value || c.arrive;
        app.setState({ chg: { ...c, arrive: na, depart: nightsOf(na, c.depart) < 1 ? plus(na, 1) : c.depart, moved: false, err: "" } });
      },
      onDepart: (e: { target: { value: string } }) => app.setState({ chg: { ...c, depart: e.target.value || c.depart, moved: false, err: "" } }),
      nightsLabel: n >= 1 ? nights(n) : iso("—"),
      guestsLabel: guestsW(st.guests),
      problemOn: problem !== null,
      problem: problem?.msg ?? "",
      openOn: ok,
      noneOn: problem === null && answer !== undefined && !free && !same,
      sameOn: same,
      hasEarliest: earliest !== null,
      earliest: earliest === null ? "" : fDW(earliest),
      moveLabel: earliest === null ? "" : tr("Move to {day}", { day: strip(fDW(earliest)) }),
      goEarliest: () => {
        if (earliest !== null) app.setState({ chg: { ...c, arrive: earliest, depart: plus(earliest, Math.max(1, n)) } });
      },
      rows: ok ? nightList(quote) : [],
      lines: ok
        ? (quote.children?.stay_extras ?? [])
            .filter((x) => (x.data as Record<string, unknown>)["state"] !== "off")
            .map((x, i) => {
              const d = x.data as Record<string, unknown>;
              return { id: `l${String(i)}`, label: `${String(d["label"])} · ${extraDetail(String(d["per"]), Number(d["guests"]), Number(d["nights"]), w.H.lateUntil)}`, amount: money(d["amount"]) };
            })
            .concat(fixRows(quote).map((x) => ({ id: "vf", ...x })))
        : [],
      tax: quote === undefined ? "" : money(quote.data["tax"]),
      total: quote === undefined ? "" : money(quote.data["total"]),
      ...taxTold(quote, w),
      was: tr("was {total}", { total: strip(money(st.m.total)) }),
      lineNew: ok ? cancelNote(app, c.arrive, false, st.pay.online > 0.004) : "",
      lineBg: stage === "outside" ? "var(--pos-soft)" : "var(--warn-soft)",
      lineFg: stage === "outside" ? "var(--pos)" : "var(--warn)",
      lineIcon: stage === "outside" ? "shield-check" : "triangle-alert",
      roomKeptOn: roomRefused,
      movedOn: c.moved,
      movedMsg: tr("The price is now {total}. Press “{button}” to change to these dates at this price.", { total: strip(money(total)), button: bookAndPay(locale(), legalWords()) }),
      // Confirming new dates prices the stay again: a new duty to pay, so the press is the contract button in the law's
      // words (`ContractButton`), never the amount; the new total stands beside it, and in the EU the law's line.
      busy: c.busy,
      cantGo: !ok,
      busyLabel: tr("Changing…"),
      noWdOn: w.H.euOn === true,
      noWithdrawal: noWithdrawal(locale(), legalWords()),
      confirm: () => {
        if (ok) void app.confirmChg(total);
      },
      foot: tr("Your extras follow the new dates."),
    },
  };
}

export { fD };

/** The facts "How your contract is made" is worded from: only what the house can stand behind. */
export function stayFacts(w: WorldV): StayFacts {
  const href = HOSTED && typeof window !== "undefined" ? reservationHref(surfaceBase(window.location.pathname, import.meta.env.BASE_URL)) : undefined;
  return { emailsOn: w.H.emailsOn, page: { name: tr("Your reservation"), ...(href === undefined ? {} : { href }) } };
}

/**
 * The legal texts on every guest screen: the band's links (only the pages written), the footer's read-only copy of
 * them for a skin, and a legal page (`legal/<page>`): its text as the house wrote it, and on the terms page how the
 * contract is made.
 */
export function legalVals(app: HouseApp, w: WorldV): V {
  const s = app.state;
  const legal = app.legalTexts();
  const links = bandLinks(legal);
  const here = s.view === "legal" && isLegalPage(s.page) ? s.page : null;
  const page: LegalPage | null = here;
  const lgBack = s.legalBack;
  return {
    bandOn: links.length > 0,
    band: links.map((link) => ({ page: link.page, label: link.label, current: link.page === here, go: () => app.openLegal(link.page) })),
    // The public client "Visit counting" and the visit banner ask through (Adminium 0.3.98); none in the demo.
    visits: app.ports.guest?.visits ?? null,
    // For a skin's footer: the same links, read-only, by their route ids.
    footLegal: links.map((link) => ({ label: link.label, to: link.page })),
    lg: {
      title: page === null ? "" : pageName(page),
      writtenOn: page !== null && written(legal, page),
      blocks: page === null ? [] : blocksOf(legal.texts[KIND_OF[page]]),
      notWritten: tr("{house} has not written this page yet.", { house: w.H.name }),
      // How the contract is made, on the terms page, whether the terms are written yet or not.
      stepsOn: page === "terms",
      steps: page === "terms" ? stepsFor(stayFacts(w)) : null,
      backOn: lgBack !== null,
      backLabel: lgBack === "reserve" ? tr("Back to reserving") : tr("Back"),
      back: () => (lgBack === null ? app.go("home") : app.go(lgBack)),
    },
  };
}

/** Above the contract button: how the contract is made, the house's terms and privacy notice, and a version that moved. */
function reserveLegalVals(app: HouseApp, w: WorldV): V {
  const legal = app.legalTexts();
  const terms = written(legal, "terms");
  const privacy = written(legal, "privacy");
  const open = (page: LegalPage) => () => app.openLegal(page, "reserve");
  return {
    steps: stepsFor(stayFacts(w)),
    // "Read our Terms and Privacy before you book.", each a link to its page, while the house has written them.
    acceptOn: terms || privacy,
    acceptText: terms && privacy ? tr("Read our {terms} and {privacy} before you book.") : tr("Read our {page} before you book."),
    acceptLinks: [
      ...(terms ? [{ name: privacy ? "terms" : "page", page: "terms", label: pageName("terms"), go: open("terms") }] : []),
      ...(privacy ? [{ name: terms ? "privacy" : "page", page: "privacy", label: pageName("privacy"), go: open("privacy") }] : []),
    ],
    termsMovedOn: app.state.rvAnswer?.kind === "terms",
    termsMoved: tr("Our legal texts changed while you were reserving. Nothing is reserved yet: read them as they are now, then press “{button}” again.", { button: bookAndPay(locale(), legalWords()) }),
    termsMovedLinks: bandLinks(legal).map((link) => ({ page: link.page, label: link.label, go: open(link.page) })),
  };
}
