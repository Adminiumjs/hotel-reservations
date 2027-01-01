/**
 * The house's screens, as one controller: what is on screen (`state`), what
 * Adminium answered (`ask`), and what a button does (the actions below). The
 * values the screens draw are worked out from these by `vals/*.ts`.
 *
 * Everything the design's own logic decided — a price, what is open, a
 * reference, whether a move is allowed — is Adminium's here: the controller
 * asks through the ports (`../data/ports.ts`) and shows the answer, or the
 * refusal's words.
 */
import type { PageEntry, ServedPage } from "./pages.ts";
import type { PreviewValues } from "@adminiumjs/skin-kit/preview";
import { browserKey, KEYS } from "../browser-keys.ts";
import type { DeskHouse, DeskPort, GuestPort, StayWithLines } from "../data/ports.ts";
import { isApiError, NO_LEGAL, yes, type CardCheck, type Id, type LegalTexts, type LiveFrame, type NightAnswer, type QuoteReply, type Row, type StayBody } from "../data/wire.ts";
import { legalWords, loadChanged, locale, tr, setLocale } from "../i18n/tr.ts";
import { bookAndPay } from "../legal/texts.ts";
import { reviewLinkFromHash } from "../reviews-module/index.ts";
import { venueDay, venueMinutes } from "../lib/venueTime.ts";
import { fDW, money, nightsOf, plus, setCurrency, strip } from "./fmt.ts";
import { offersOkFor, textsOkFor } from "./textBox.ts";
import { worldOf, type StV, type WorldV } from "./world.ts";

import type { View } from "./views.ts";
export type { View };

/** Who is coming: what the guest site and the desk both ask. */
export interface Details {
  first: string;
  last: string;
  email: string;
  mobile: string;
  arrivalTime: string;
  note: string;
  extras: Record<string, boolean>;
  /** "Text me about my stay": its own box, off until it is ticked, never needed to book (`textBox.ts`). */
  textsOk: boolean;
}
/** The guest site's reservation form. */
export interface Form extends Details {
  /** "Email me news and offers": the guest's own tick on their reservation, off until they tick it. The desk asks no such thing. */
  optIn: boolean;
  /** "Text me offers from …": the guest's own second box for texts, off until they tick it. The desk asks no such thing. */
  offersOk: boolean;
  /** "Don't ask me to review this stay": the guest's own, for this stay; shown only while the house asks. */
  noReview: boolean;
}
/** A retry key a form mints once: 48 random characters. */
/** A retry key: 48 hex characters from the browser's own random source (`randomUUID` is not there on a plain-http page). */
export const mintKey = (): string => Array.from(crypto.getRandomValues(new Uint8Array(24)), (byte) => byte.toString(16).padStart(2, "0")).join("");

/** No code in hand: the field shut, nothing typed, nothing said. */
export const NO_CODES = { codes: [] as string[], codeOpen: false, codeText: "", codeErr: "", codeBusy: false };

export interface Nb extends Details {
  /** The form's retry key: a save sent again after a reply that never came lands on the same stay. */
  key: string;
  arrive: string;
  depart: string;
  guests: number;
  type: string | null;
  link: "yes" | "no" | null;
  language: string;
  /** The company and address on the folio, a line each. */
  billTo: string;
  /** The desk read the guest the review e-mail's sentence and ticked it (LEG-6). Sent only as it is made. */
  told: boolean;
}
export interface Auth {
  stage: "form" | "sent" | "link" | "expired";
  email: string;
  /** The sign-in link's own code, while its page waits for Continue. */
  token: string | null;
  busy: boolean;
  sentAt: number;
  code: string[];
  tries: number;
  err: string;
  emailErr: string;
  /** Why the guest is signing in again: their session was ended elsewhere. */
  ended: string;
}
export interface Toast {
  id: string;
  msg: string;
  kind: "ok" | "info" | "warn";
}

const CODE0 = ["", "", "", "", "", ""];
export const blankDetails = (): Details => ({ first: "", last: "", email: "", mobile: "", arrivalTime: "15:00", note: "", extras: {}, textsOk: false });
export const blankForm = (): Form => ({ ...blankDetails(), optIn: false, offersOk: false, noReview: false });
export const blankAuth = (): Auth => ({ stage: "form", email: "", token: null, busy: false, sentAt: 0, code: CODE0.slice(), tries: 5, err: "", emailErr: "", ended: "" });

export function fresh(day: string) {
  return {
    view: null as View | null,
    /**
     * The screen's own parameter, kept in the address bar: the house's page a guest asked for (`/pages/<address>`), or
     * the legal page they read (`/legal/<page>`), while they are on it; null elsewhere.
     */
    page: null as string | null,
    /** Where a legal page's "Back" goes: the screen it was opened from (reserving), or none. */
    legalBack: null as View | null,
    navOpen: false,
    search: { arrive: plus(day, 6), depart: plus(day, 8), guests: 2 },
    searched: false,
    pickedType: null as string | null,
    openRates: {} as Record<string, boolean>,
    form: blankForm(),
    formErr: false,
    rvBusy: false,
    rvAnswer: null as null | { kind: "gone" | "price" | "rule" | "down" | "unpaid" | "terms"; msg?: string; total?: string; was?: string },
    rvShown: null as string | null,
    booking: null as null | { id: Id; nights: QuoteReply["nights"]; email: string; first: string; refs: string[] },
    /** Two rooms for a party no one room sleeps: reserved one after the other, the details kept. */
    pair: null as null | { types: [string, string]; guests: [number, number]; step: 0 | 1; refs: string[] },
    auth: blankAuth(),
    signedIn: null as string | null,
    signedAt: 0,
    linkStay: null as Id | null,
    oneId: null as Id | null,
    listMenu: false,
    ddOpen: false,
    extraBusy: null as string | null,
    extraRefused: "",
    chg: null as null | { id: Id; arrive: string; depart: string; busy: boolean; moved: boolean; shown: string | null; err: string },
    cancelId: null as Id | null,
    cancelVoice: "guest" as "guest" | "desk",
    cancelWho: "guest_asked" as "guest_asked" | "house",
    checkinId: null as Id | null,
    pickedRoom: null as string | null,
    ciAlt: false,
    ciType: null as string | null,
    ciUp: false,
    ciErr: "",
    ciBusy: false,
    ciMissed: "charge" as "charge" | "free",
    checkoutId: null as Id | null,
    coMode: "booked" as "booked" | "stayed",
    coBusy: false,
    folioId: null as Id | null,
    folioBack: "today" as View,
    blockId: null as Id | null,
    chargeOpen: false,
    chargePick: null as string | null,
    chargeNote: "",
    chargeAmt: "",
    chargeTouched: false,
    settleOpen: false,
    settleId: null as Id | null,
    settleCap: null as number | null,
    settleAmount: "",
    settleMethod: "card" as "card" | "cash" | "transfer" | "gift_card",
    settleRefNo: "",
    settleTouched: false,
    settleKind: "taken" as "taken" | "given_back",
    settleNote: "",
    voidT: null as null | { table: "charges" | "payments" | "stay_credits"; id: Id; amount: number; what: string; isPay: boolean; stay: Id },
    voidReason: "",
    voidTouched: false,
    rowMenu: null as string | null,
    tipKey: null as string | null,
    moveId: null as Id | null,
    movePick: null as string | null,
    moveUp: null as string | null,
    /** The reservation whose folio is given a company and its address, and what is typed (null: not touched yet). */
    billId: null as Id | null,
    billText: null as string | null,
    expectId: null as Id | null,
    expectPick: null as string | null,
    deskQuery: "",
    resFilter: "all",
    resQuery: "",
    resLimit: 50,
    calDay: null as string | null,
    nb: null as Nb | null,
    nbBusy: false,
    nbErr: "",
    nbTouched: false,
    editId: null as Id | null,
    newId: null as Id | null,
    roomN: null as string | null,
    rmMsg: "",
    oos: { from: day, to: "", reason: "" },
    oosTried: false,
    rackFilter: null as string | null,
    staffMenu: false,
    /** The codes applied to the stay being reserved or booked, in the order typed; and the field they are typed in. */
    codes: [] as string[],
    codeOpen: false,
    codeText: "",
    codeBusy: false,
    codeErr: "",
    /** A gift card in the payment dialog: its code as typed, what the house answered, and the payment money goes back to. */
    cardCode: "",
    cardBusy: false,
    cardErr: "",
    cardCheck: null as CardCheck | null,
    settleAgainst: null as Id | null,
    /** The payment dialog's retry key: one for each time it opens, kept while a save is tried again. */
    settleKey: "",
    /** "Back from the laundry": the counts typed, by item; a transfer a line of which is still to move. */
    linenOpen: false,
    linenCounts: {} as Record<string, string>,
    linenBusy: false,
    linenErr: "",
    /** The sheet's retry key, and whether it was pressed: pressed again, it goes on with the same transfers. */
    linenKey: "",
    linenSent: false,
    /** The gift card balance page: the code typed, and what the house answered. */
    gcCode: "",
    gcBusy: false,
    gcAnswer: null as null | { kind: "card"; balance: string; expiresOn: string | null } | { kind: "none" } | { kind: "wait" } | { kind: "short" } | { kind: "down" },
    /** The review e-mail's link this page was opened by (`/review#<token>&star=4`): its code and the star chosen in the mail. */
    reviewLink: null as null | { token: string | null; star: number },
    /** The room type the full reviews page opens filtered by (its id: the block that led there), or none. */
    reviewsAbout: null as string | null,
    /** The sheet whose write is on its way: its button waits. */
    sheetBusy: null as string | null,
    /** Today's card on the law: the country typed and its refusal; the price conversion's preview open; a write on its way. */
    lawCountry: "",
    lawCountryErr: "",
    lawPreview: false,
    lawBusy: false,
    /** The desk's live stream is down and being opened again. */
    reconnecting: false,
    /** Paying as the guest reserves (where the house lets them choose): now, or at the desk. */
    payPick: "now" as "now" | "desk",
    /** On the way to the pay page: "Taking you to the secure payment page…". */
    paying: false,
    /** Back from the pay page: what became of the payment, as the stay now says. */
    payBack: null as PayBack | null,
    /** The desk's refund of money paid online: two steps, what and why, then the one sentence that says what will happen. */
    rf: null as null | { stayId: Id; payId: Id; cap: number; step: 1 | 2; amount: string; reason: string; touched: boolean; key: string; busy: boolean },
  };
}

/**
 * Back from the pay page, for one stay: being checked; paid; not finished
 * (the room still reserved, or still held while the guest may try again); or
 * the room gone because the payment did not come in time.
 */
export interface PayBack {
  /** `bank`: the bank is confirming it (some ways take days); the room is kept, and the guest is not to pay again. */
  stage: "checking" | "paid" | "failed" | "bank";
  id: Id;
  /** `first`: the stay waited for the payment (its room held); `choice`: it was booked at once. */
  how: "choice" | "first";
  /** What is due online now, as the stay last said. */
  due: number;
}

/** What the tab keeps while the guest is on the pay page: the stay, how it was reserved, and its confirmation. */
interface PayingMark {
  id: Id;
  how: "choice" | "first";
  at: number;
  booking: { id: Id; nights: QuoteReply["nights"]; email: string; first: string; refs: string[] };
}
/** Named per install on a shared host (`../browser-keys.ts`). */
const payingSlot = (): string => browserKey(KEYS.paying);
const PAYING_FOR = 2 * 60 * 60_000;

function keptPaying(): PayingMark | null {
  try {
    const raw = typeof sessionStorage === "undefined" ? null : sessionStorage.getItem(payingSlot());
    const mark = raw === null ? null : (JSON.parse(raw) as PayingMark);
    return mark !== null && typeof mark.at === "number" && Date.now() - mark.at < PAYING_FOR ? mark : null;
  } catch {
    return null;
  }
}
function keepPaying(mark: PayingMark | null): void {
  try {
    if (typeof sessionStorage === "undefined") return;
    if (mark === null) sessionStorage.removeItem(payingSlot());
    else sessionStorage.setItem(payingSlot(), JSON.stringify(mark));
  } catch {
    // storage refused: the guest comes back to their reservation by its link instead
  }
}
export type State = ReturnType<typeof fresh> & {
  theme: "light" | "dark";
  lang: string;
  isNarrow: boolean;
  toasts: Toast[];
  loadError: boolean;
};

interface Cached {
  value?: unknown;
  error?: unknown;
  loading: boolean;
  done?: Promise<void>;
}

export interface Ports {
  guest?: GuestPort;
  desk?: DeskPort;
}

export class HouseApp {
  readonly ports: Ports;
  persona: "guest" | "desk";
  state: State;
  zone = "UTC";
  /** Invoices & Receipts is attached: the folio prints and emails. */
  folioOn = false;
  /** Inventory is in use: Today counts the linen, the rack puts it back. */
  linenOn = false;
  /** Offers & gift cards is in use: a booking takes a code, a payment a gift card, the guest site reads a balance. */
  codesOn = false;
  cardsOn = false;
  /** The guest site: whether the house takes payments online right now, and whether someone is rehearsing it. */
  payOnline = { online: false, test: false };
  /** The desk: whether the house takes payments, guests can pay online now, this person rehearses it, and may refund. */
  payDesk = { on: false, online: false, test: false, refund: false };
  now = Date.now();
  private skew = 0;
  private version = 0;
  private listeners = new Set<() => void>();
  private cache = new Map<string, Cached>();
  private worldMemo: { key: unknown; w: WorldV } | null = null;
  /** Set by the demo build: a clock the demo card moves, and a fault it arms. */
  demo: {
    onClock?: (fn: (now: number) => void) => () => void;
    /** The demo's own guest side shows the Skin pane's unsaved skin, in the page, with "Make it live" saving it. */
    previewHere?: (values: PreviewValues, makeLive: () => Promise<boolean>) => void;
  } | null = null;

  constructor(ports: Ports, persona: "guest" | "desk", opts: { lang?: string; theme?: "light" | "dark" } = {}) {
    this.ports = ports;
    this.persona = persona;
    this.state = {
      ...fresh(venueDay(Date.now(), "UTC")),
      theme: opts.theme ?? "light",
      lang: opts.lang ?? "en-US",
      isNarrow: typeof window !== "undefined" && window.innerWidth < 900,
      toasts: [],
      loadError: false,
    };
    this.takeLang(this.state.lang);
  }

  /**
   * The screens' words follow the reader's language: the ones people changed for it in Adminium show at once when
   * they were read already, else the screens are drawn again once they arrive (none are asked where the server names
   * no folder).
   */
  private takeLang(tag: string): void {
    setLocale(tag);
    void loadChanged(locale()).then((changed) => {
      if (changed) this.bump();
    });
  }

  // ── the React side ──────────────────────────────────────────────────────

  subscribe = (fn: () => void): (() => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };
  snapshot = (): number => this.version;
  private bump(): void {
    this.version += 1;
    for (const fn of this.listeners) fn();
  }
  setState(patch: Partial<State> | ((s: State) => Partial<State>)): void {
    const p = typeof patch === "function" ? patch(this.state) : patch;
    this.state = { ...this.state, ...p };
    if (p.lang !== undefined) this.takeLang(p.lang);
    this.bump();
  }

  // ── Adminium's answers, asked once and kept until something is written ──

  /** The answer to a question, asked in the background the first time it is wanted. */
  ask<T>(key: string, fn: () => Promise<T>): { value: T | undefined; error: unknown; loading: boolean } {
    let c = this.cache.get(key);
    if (c === undefined) {
      c = { loading: true };
      this.cache.set(key, c);
      const entry = c;
      entry.done = fn().then(
        (value) => {
          if (this.cache.get(key) !== entry) return;
          entry.value = value;
          entry.loading = false;
          this.bump();
        },
        (error: unknown) => {
          if (this.cache.get(key) !== entry) return;
          entry.error = error;
          entry.loading = false;
          // The desk's session is gone: nothing more can be read — sign in again and come back.
          if (this.persona === "desk" && isApiError(error) && (error.status === 401 || error.code === "UNAUTHENTICATED")) this.ports.desk?.signInAgain?.();
          // The guest's list is gone with their session (it timed out): sign in again, and say so.
          if (this.persona === "guest" && key.startsWith("guest:mine") && isApiError(error) && error.code === "PUBLIC_REF_NOT_FOUND") setTimeout(() => this.sessionEnded("idle"), 0);
          this.bump();
        },
      );
    }
    return { value: c.value as T | undefined, error: c.error, loading: c.loading };
  }
  /** Forget what Adminium answered (everything, or the keys starting with `prefix`): the next read asks again. */
  forget(prefix = ""): void {
    for (const key of [...this.cache.keys()]) if (key.startsWith(prefix)) this.cache.delete(key);
    this.bump();
  }
  /** Forget answers and the last ones kept on screen: what was signed out of must not linger. */
  drop(prefix: string): void {
    for (const key of [...this.stale.keys()]) if (key.startsWith(prefix)) this.stale.delete(key);
    this.forget(prefix);
  }
  /** After a write: ask again (everything, or the answers `which` names), keeping what is on screen until the answers come. */
  private refresh(which: (key: string) => boolean = () => true): void {
    // Keep the last answer on screen while the new one comes: a list never flashes empty.
    for (const [key, c] of [...this.cache]) {
      if (!which(key)) continue;
      this.cache.delete(key);
      if (!c.loading && c.value !== undefined) this.stale.set(key, c.value);
    }
    this.bump();
  }
  private stale = new Map<string, unknown>();
  /** The desk's house as Adminium answered it: every row of its lists, offered or not. */
  deskHouse(): DeskHouse | undefined {
    return this.persona === "desk" ? this.get("desk:house", () => this.ports.desk!.house()) : undefined;
  }
  /** After the house's own settings or prices were written: the house is read again (the screens keep the last until then). */
  reloadHouse(): void {
    this.refresh((key) => key === "desk:house");
  }
  /** An answer, or the last one while the next is on its way. */
  get<T>(key: string, fn: () => Promise<T>): T | undefined {
    const a = this.ask(key, fn);
    if (a.value !== undefined) {
      this.stale.delete(key);
      return a.value;
    }
    return this.stale.get(key) as T | undefined;
  }

  /**
   * Whether the house's texts are set up in Adminium (a provider and a sender, not switched off), asked once per side:
   * the boxes for texts are drawn only while they are. Unknown, or a server that cannot say: no.
   */
  textsReady(side: "guest" | "desk"): boolean {
    const port = side === "guest" ? this.ports.guest : this.ports.desk;
    if (port === undefined || port === null) return false;
    return this.get(`texts:ready:${side}`, () => port.textsReady().catch(() => false)) === true;
  }

  /** An answer Adminium just gave to a question, kept as if it had been asked here. */
  prime(key: string, value: unknown): void {
    this.cache.set(key, { loading: false, value });
    this.bump();
  }

  /** What Adminium last answered to a question, without asking it. */
  peek<T>(key: string): T | undefined {
    const c = this.cache.get(key);
    return (c?.value ?? this.stale.get(key)) as T | undefined;
  }

  // ── the clock and the house ─────────────────────────────────────────────

  async start(): Promise<void> {
    try {
      const config = this.persona === "desk" ? await this.ports.desk!.config() : await this.ports.guest!.config();
      this.zone = config.timezone ?? "UTC";
      this.folioOn = "folio" in config && config.folio === true;
      this.linenOn = "linen" in config && config.linen === true;
      this.codesOn = ("codes" in config && config.codes === true) || ("offers" in config && config.offers === true);
      this.cardsOn = ("giftCards" in config && config.giftCards === true) || ("offers" in config && config.offers === true);
      if ("payments" in config && config.payments !== undefined) this.payDesk = config.payments;
      setCurrency(config.currency);
      if (config.now) this.skew = Date.parse(config.now) - Date.now();
      this.now = Date.now() + this.skew;
      const today = this.day;
      const roles = this.persona === "desk" ? (await this.ports.desk!.me()).roles : [];
      // Paying online: asked once, beside the house; a door that cannot, or does not answer, leaves every screen as it always was.
      if (this.persona === "guest")
        void this.ports.guest!.payments?.().then(
          (said) => {
            this.payOnline = said;
            this.bump();
          },
          () => undefined,
        );
      const view: View = this.persona === "desk" ? (onlyHousekeeping(roles) ? "rack" : "today") : "home";
      this.setState({ ...fresh(today), view, loadError: false });
    } catch {
      this.setState({ loadError: true });
    }
    // The clock and the stream start once, however many times the house is loaded again.
    if (this.ticking) return;
    this.ticking = true;
    if (this.demo?.onClock) this.demo.onClock((now) => this.setClock(now));
    // The desk hears every change on its stream: its clock only moves the time, and the day's answers at midnight.
    else if (this.persona === "desk") setInterval(() => this.tick(Date.now() + this.skew), 30_000);
    else setInterval(() => this.setClock(Date.now() + this.skew), 30_000);
    // Signed out elsewhere (or the details deleted): nothing of theirs stays on this screen.
    if (this.persona === "guest") this.ports.guest?.onSessionEnded?.((reason) => this.sessionEnded(reason));
    if (this.persona === "desk" && this.ports.desk)
      this.ports.desk.subscribe(
        (frame: LiveFrame) => this.onFrame(frame),
        (state) => {
          if ((state === "reconnecting") !== this.state.reconnecting) this.setState({ reconnecting: state === "reconnecting" });
        },
      );
  }
  private ticking = false;
  /** The desk's clock: the time moves on; at a new day, every answer is asked again. */
  private tick(now: number): void {
    const dayBefore = this.day;
    this.now = now;
    if (this.day !== dayBefore) {
      this.refresh();
      this.setState({ calDay: null });
    } else this.bump();
  }
  /** The clock moved (the demo card, or time passing): what Adminium answered may have moved with it. */
  setClock(now: number): void {
    const dayBefore = this.day;
    this.now = now;
    this.refresh();
    if (this.day !== dayBefore) this.setState({ calDay: null });
  }
  /** Changes heard on the stream, gathered for a moment: a check-in is a stay and a room at once. */
  private heard = new Set<string>();
  private hearing: ReturnType<typeof setTimeout> | null = null;
  private onFrame(frame: LiveFrame): void {
    this.heard.add(frame.table);
    if (this.hearing !== null) return;
    this.hearing = setTimeout(() => {
      const tables = [...this.heard];
      this.heard.clear();
      this.hearing = null;
      this.refresh((key) => answersOf(key, tables));
    }, 250);
  }
  get day(): string {
    return venueDay(this.now, this.zone);
  }
  get time(): string {
    const m = venueMinutes(this.now, this.zone);
    return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  }
  /** Minutes since the epoch at a wall time of a day of the house (compared with `nowMin`). */
  mins(day: string, hhmm: string): number {
    const [h, m] = hhmm.split(":").map(Number) as [number, number];
    return Date.parse(`${day}T00:00:00Z`) / 60_000 + h * 60 + m;
  }
  nowMin(): number {
    return this.mins(this.day, this.time);
  }

  /** The house and — at the desk — every stay on the book, as the screens read them. */
  world(): WorldV | null {
    const house = this.persona === "desk" ? this.get("desk:house", () => this.ports.desk!.house()) : this.get("guest:house", () => this.ports.guest!.house());
    if (house === undefined) return null;
    let stays: StayWithLines[] = [];
    if (this.persona === "desk") {
      // The door reads only what the person may: housekeeping, a stay's room, dates and status.
      const all = this.get("desk:stays", () => this.ports.desk!.stays());
      if (all === undefined) return null;
      stays = all;
    } else {
      stays = [...(this.mine() ?? []), ...(this.linked() ? [this.linked()!] : [])];
    }
    const key = [house, stays];
    if (this.worldMemo !== null && this.worldMemo.key instanceof Array && this.worldMemo.key[0] === house && this.worldMemo.key[1] === stays) return this.worldMemo.w;
    const w = worldOf(house, stays, this.zone);
    this.worldMemo = { key, w };
    return w;
  }
  /** The reader's language: the screens' words, dates and money follow it. */
  setLang(tag: string): void {
    this.setState({ lang: tag });
    this.forget("");
  }
  /** Which side of the house is on screen (the demo card switches it). */
  setPersona(p: "guest" | "desk"): void {
    if (p === this.persona) return;
    this.persona = p;
    this.worldMemo = null;
    const keep = { theme: this.state.theme, lang: this.state.lang, isNarrow: this.state.isNarrow, toasts: this.state.toasts, loadError: false };
    this.setState({ ...fresh(this.day), ...keep, view: p === "desk" ? (this.isHousekeeping() ? "rack" : "today") : "home" });
  }
  me() {
    return this.get("desk:me", () => this.ports.desk!.me()) ?? { name: "", roles: [] as string[] };
  }
  isManager(): boolean {
    return this.me().roles.includes("manager");
  }
  /** Housekeeping and nothing else: a person who also holds the desk works the desk. */
  isHousekeeping(): boolean {
    return onlyHousekeeping(this.me().roles);
  }
  /** Whether this person may open a printed document: a screens-only role cannot yet. */
  canPrint(): boolean {
    return this.folioOn && this.isManager();
  }
  /** One write at a time from a sheet: a second press while the first is on its way does nothing. */
  async once(name: string, run: () => Promise<unknown>): Promise<void> {
    if (this.state.sheetBusy !== null) return;
    this.setState({ sheetBusy: name });
    try {
      await run();
    } finally {
      this.setState({ sheetBusy: null });
    }
  }
  private mine(): StayWithLines[] | undefined {
    if (this.state.signedIn === null) return [];
    return this.get(`guest:mine:${this.state.signedIn}`, () => this.ports.guest!.myStays());
  }
  private linked(): StayWithLines | null {
    if (this.state.linkStay === null) return null;
    return this.get(`guest:linked:${String(this.state.linkStay)}`, () => this.ports.guest!.linkedStay()) ?? null;
  }
  stay(id: Id | null): StV | null {
    if (id === null) return null;
    return this.world()?.stays.find((x) => x.id === id) ?? null;
  }

  /**
   * The house's legal texts as Adminium keeps them for this install, read once and kept until a reservation is told
   * they moved; none on the desk, on a door that cannot read them, and until the first answer.
   */
  legalTexts(): LegalTexts {
    const port = this.ports.guest;
    if (this.persona !== "guest" || port === undefined || port === null || port.legal === undefined) return NO_LEGAL;
    return this.get("guest:legal", () => port.legal!()) ?? NO_LEGAL;
  }

  /** The texts read again, now: the screens show them as soon as they come, and the next press sends their version. */
  async rereadLegal(): Promise<void> {
    const port = this.ports.guest;
    if (port?.legal === undefined) return;
    try {
      this.prime("guest:legal", await port.legal());
    } catch {
      this.forget("guest:legal");
    }
  }

  /**
   * The house's live Landing pages (`pages.ts`), in Adminium's order, read once and again when the tab is shown again;
   * none on the desk, on a door that serves none, and until the first answer.
   */
  landingList(): PageEntry[] {
    const port = this.ports.guest;
    if (this.persona !== "guest" || port?.landingPages === undefined) return [];
    return this.get("guest:pages", () => port.landingPages!()) ?? [];
  }

  /** One live Landing page by its address: undefined while it is read, null for none (a draft is none). */
  landingPage(address: string): ServedPage | null | undefined {
    const port = this.ports.guest;
    if (this.persona !== "guest" || port?.landingPage === undefined) return null;
    return this.get(`guest:page:${address}`, () => port.landingPage!(address));
  }

  /** A legal page, and where its "Back" returns. */
  openLegal(page: string, from: View | null = null): void {
    this.go("legal", { page, legalBack: from });
  }

  // ── moving about ────────────────────────────────────────────────────────

  go(view: View, patch: Partial<State> = {}): void {
    // A code belongs to the stay it was typed on: going anywhere — to another screen, or to a fresh form on this one —
    // starts with none, and lets go of a check that is still out.
    this.codeAsk += 1;
    this.setState({ view, page: null, legalBack: null, navOpen: false, deskQuery: "", calDay: null, rowMenu: null, staffMenu: false, listMenu: false, newId: null, ...NO_CODES, ...patch });
    this.scrollTop();
    this.announce(view);
  }
  scrollTop(): void {
    try {
      window.scrollTo(0, 0);
    } catch {
      // not in a browser
    }
  }
  /** A new screen: its heading takes focus, so a screen reader says where it is. */
  private announce(_view: View): void {
    if (typeof document === "undefined") return;
    setTimeout(() => {
      const h = document.querySelector<HTMLElement>("main h1, section h1");
      if (h !== null) {
        if (!h.hasAttribute("tabindex")) h.setAttribute("tabindex", "-1");
        h.focus({ preventScroll: true });
        const house = this.world()?.H.name ?? "";
        document.title = house === "" ? h.textContent ?? "" : `${h.textContent ?? ""} — ${house}`;
        // Said once, politely, for a screen reader that did not follow the focus.
        const said = document.getElementById("wh-said");
        if (said !== null) said.textContent = document.title;
      }
    }, 60);
  }
  toast(msg: string, kind: Toast["kind"] = "ok", ms = 3600): void {
    const id = `t${String(Date.now())}${String(Math.random())}`;
    this.setState((s) => ({ toasts: [...s.toasts, { id, msg, kind }] }));
    setTimeout(() => this.setState((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) })), ms);
  }
  focusSoon(sel: string): void {
    if (typeof document === "undefined") return;
    setTimeout(() => document.querySelector<HTMLElement>(sel)?.focus(), 40);
  }
  narrow(): boolean {
    return this.state.isNarrow;
  }
  closeTop(): void {
    const s = this.state as unknown as Record<string, unknown>;
    const K: [string, unknown][] = [
      ["rowMenu", null], ["rf", null], ["voidT", null], ["settleOpen", false], ["chargeOpen", false], ["cancelId", null], ["ddOpen", false], ["billId", null], ["expectId", null],
      ["moveId", null], ["blockId", null], ["checkinId", null], ["checkoutId", null], ["chg", null], ["roomN", null],
      ["linenOpen", false], ["calDay", null], ["navOpen", false], ["staffMenu", false], ["listMenu", false], ["deskQuery", ""],
    ];
    for (const [k, off] of K) {
      if (!s[k]) continue;
      this.setState({ [k]: off } as Partial<State>);
      return;
    }
  }

  /** A refusal in the house's words, and a toast; a bare error says the house did not answer. */
  refused(error: unknown): string {
    if (!isApiError(error)) return tr("The house did not answer. Try again in a moment.");
    const p = error.params as Record<string, unknown>;
    switch (error.code) {
      case "WRITE_CONFLICT":
      case "STATE_UNCHANGED":
      case "RECORD_LOCKED":
        return tr("Someone changed this a moment ago — here it is now.");
      case "STATE_MOVE_REFUSED":
        if (p["roles"] !== undefined) return tr("That is not for your role.");
        if (p["requires"] === "time") return tr("Not yet — that can be done later in the day.");
        if (p["requires"] === "balance") return tr("Not while money is owing.");
        return tr("Someone changed this a moment ago — here it is now.");
      case "BALANCE_EXCEEDED":
        return tr("That would leave more paid than the stay costs.");
      case "ADJUST_REFUSED":
        if (p["reason"] === "frozen") return tr("This stay is closed, and is not priced again.");
        return this.codeWords(error, this.state.codes[this.state.codes.length - 1] ?? "");
      case "POSTING_REFUSED":
        return this.postingWords(error);
      case "CAPACITY_FULL":
      case "PUBLIC_NO_ROOM":
        return p["column"] === "room_id" ? tr("That room is taken on those nights.") : tr("There is no room of that type on those nights.");
      case "PRICE_CHANGED":
      case "PUBLIC_PRICE_CHANGED":
        return tr("The price has changed since it was shown — look at it again.");
      case "PUBLIC_TOO_LATE":
        return tr("Changes are made at the desk now.");
      case "FORBIDDEN":
      case "COLUMN_FORBIDDEN":
      case "TABLE_FORBIDDEN":
      case "APP_SCREENS_ONLY":
        return tr("That is not for your role.");
      case "UNIQUE_VIOLATION":
        return tr("That is recorded already.");
      case "VALIDATION_FAILED":
      case "PUBLIC_WRITE_REFUSED":
        return tr("Some of that is not something the house can take — look at it again.");
      case "RATE_LIMITED":
      case "PUBLIC_RATE_LIMITED":
        return tr("Too many tries at once — wait a moment and try again.");
      case "UNAUTHENTICATED":
      case "PUBLIC_REF_NOT_FOUND":
        return this.persona === "desk" ? tr("You are signed out — sign in again.") : tr("Please sign in again.");
      case "PUBLIC_NETWORK_UNAVAILABLE":
      case "PUBLIC_UPSTREAM_UNAVAILABLE":
        return tr("The house did not answer. Try again in a moment.");
      default:
        // Adminium's own words are for the console, never the screen: they are English and name its tables.
        if (typeof console !== "undefined") console.warn(error.code, error.message);
        return tr("That did not go through. Try again in a moment.");
    }
  }
  /** Until every answer on its way has come. */
  private async settled(): Promise<void> {
    await Promise.allSettled([...this.cache.values()].filter((c) => c.loading && c.done !== undefined).map((c) => c.done));
  }
  /** One write: busy while it runs, everything asked again after (and answered before `done` reads it), a refusal said. */
  async write<T>(run: () => Promise<T>, done?: (result: T) => void, failed?: (error: unknown) => void): Promise<T | undefined> {
    try {
      const result = await run();
      this.refresh();
      this.world();
      await this.settled();
      done?.(result);
      return result;
    } catch (error) {
      this.refresh();
      this.world();
      await this.settled();
      if (failed) failed(error);
      else this.toast(this.refused(error), "warn");
      return undefined;
    }
  }

  // ── the guest's side: what is open, and what it costs ──────────────────

  /** The night availability for the search (or any dates and party). */
  avail(arrive: string, depart: string, guests: number, exclude?: Id) {
    return this.ask(`avail:${arrive}:${depart}:${String(guests)}:${String(exclude ?? "")}`, () =>
      this.ports.guest!.availability({ from: arrive, to: depart, guests, earliest: 42, ...(exclude === undefined ? {} : { exclude }) }),
    ) as { value: NightAnswer | undefined; error: unknown; loading: boolean };
  }
  /** Adminium's price for a stay of a type, with extras, written nowhere. */
  quote(type: string, arrive: string, depart: string, guests: number, extras: string[] = [], codes: string[] = [], more: Record<string, unknown> = {}) {
    const body: StayBody = {
      values: { room_type_id: Number(type), arrive, depart, guests, ...more },
      children: { stay_extras: extras.map((extra_id) => ({ values: { extra_id: Number(extra_id) } })), ...this.typedCodes(codes) },
    };
    const who = Object.keys(more).length === 0 ? "" : `:${JSON.stringify(more)}`;
    return this.ask(`quote:${type}:${arrive}:${depart}:${String(guests)}:${extras.join(",")}${codes.length === 0 ? "" : `:${codes.join(",")}`}${who}`, () =>
      this.persona === "desk" ? this.ports.desk!.quote(body) : this.ports.guest!.quote(body),
    ) as { value: QuoteReply | undefined; error: unknown; loading: boolean };
  }

  // ── a code on a stay ────────────────────────────────────────────────────

  /** The codes a save or a quote carries: none sent when none was typed, so a stay with no code is the stay it always was. */
  typedCodes(codes: string[]): { stay_codes?: { values: { typed: string } }[] } {
    return this.codesOn && codes.length > 0 ? { stay_codes: codes.map((typed) => ({ values: { typed } })) } : {};
  }

  /**
   * "Apply": the stay priced once more with the typed code beside the ones
   * already applied. It joins them only when the house takes it; a code that
   * is refused, or that another offer beats, is said under the field and
   * never sent with the save.
   */
  async applyCode(ask: (codes: string[]) => Promise<QuoteReply>): Promise<QuoteReply | null> {
    const s = this.state;
    const typed = s.codeText.trim();
    if (typed === "" || s.codeBusy) return null;
    if (s.codes.some((code) => code.toUpperCase() === typed.toUpperCase())) {
      this.setState({ codeText: "", codeOpen: false, codeErr: "" });
      this.focusSoon("#code-link");
      return null;
    }
    // The answer is for this question only: a form reset, another stay or another press since lets it go unheard.
    const mine = (this.codeAsk += 1);
    this.setState({ codeBusy: true, codeErr: "" });
    try {
      const reply = await ask([...s.codes, typed]);
      if (mine !== this.codeAsk) return null;
      const beaten = (reply.told ?? []).find((told) => told.note === "better-offer-applied");
      // It joins the stay's codes only when the answer has a reduction for it: one that takes nothing off is said so.
      const taken = (reply.applied ?? []).filter((one) => one.typed).length > this.state.codes.length;
      if (!taken) {
        this.setState({ codeBusy: false, codeErr: beaten !== undefined ? tr("{name} is already taking more off.", { name: beaten.name }) : tr("That code takes nothing off this stay.") });
        this.focusSoon("#code-field");
        return null;
      }
      this.setState({ codes: [...this.state.codes, typed], codeText: "", codeOpen: false, codeBusy: false, codeErr: "", rvAnswer: null });
      // The field is gone: the link that opens it again takes the focus it had.
      this.focusSoon("#code-link");
      return reply;
    } catch (error) {
      if (mine !== this.codeAsk) return null;
      this.setState({ codeBusy: false, codeOpen: true, codeErr: this.codeWords(error, typed) });
      this.focusSoon("#code-field");
      return null;
    }
  }
  private codeAsk = 0;
  removeCode(code: string): void {
    this.codeAsk += 1;
    this.setState({ codes: this.state.codes.filter((one) => one !== code), codeErr: "", codeBusy: false, rvAnswer: null });
    this.focusSoon("#code-link");
  }
  /** Whether a refusal is about a code on the stay (and not its dates, its room or its guest). */
  aboutCode(error: unknown): boolean {
    if (!isApiError(error)) return false;
    const p = error.params as Record<string, unknown>;
    if (error.code === "ADJUST_REFUSED") return p["reason"] !== "frozen";
    return (error.code === "PUBLIC_WRITE_REFUSED" || error.code === "POSTING_REFUSED") && p["column"] === "typed";
  }
  /**
   * A price refused because of a code already on the stay (the room or the dates changed under it): the codes
   * come off, the reason is said under the field, and the stay is priced again without them.
   */
  dropRefusedCodes(error: unknown): void {
    if (this.state.codes.length === 0 || !this.aboutCode(error)) return;
    const last = this.state.codes[this.state.codes.length - 1] ?? "";
    this.codeAsk += 1;
    this.setState({ codes: [], codeOpen: true, codeText: "", codeBusy: false, codeErr: this.codeWords(error, last) });
  }
  /** The guest's stay in hand priced with these codes, written nowhere: what "Apply" asks. */
  guestCodeAsk = (codes: string[]): Promise<QuoteReply> => {
    const s = this.state;
    const guests = s.pair === null ? s.search.guests : s.pair.guests[s.pair.step];
    return this.ports.guest!.quote({
      values: { room_type_id: Number(s.pickedType), arrive: s.search.arrive, depart: s.search.depart, guests },
      children: { stay_extras: this.pickedExtras(s.form).map((extra_id) => ({ values: { extra_id: Number(extra_id) } })), stay_codes: codes.map((typed) => ({ values: { typed } })) },
    });
  };
  /** Why a code was not taken. A guest is told only what tells them nothing about anybody's code; the desk, the plain reason. */
  codeWords(error: unknown, typed: string): string {
    if (!isApiError(error)) return tr("The house did not answer. Try again in a moment.");
    const p = error.params as Record<string, unknown>;
    const reason = String(p["reason"] ?? "");
    if (error.code === "RATE_LIMITED" || error.code === "PUBLIC_RATE_LIMITED" || error.status === 429) return tr("Too many tries at once — wait a moment and try again.");
    if (reason === "add-on-unavailable") return this.persona === "desk" ? tr("Codes cannot be checked right now. Ask the owner.") : tr("That code is not valid.");
    if (reason === "needs-minimum") return tr("This code needs a stay of {amount} or more.", { amount: strip(money(Number(p["amount"] ?? 0))) });
    if (reason === "not-for-these-items") return tr("This code is not for this room.");
    if (reason === "needs-sign-in") return tr("Sign in to use this code.");
    if (this.persona === "desk") {
      if (reason === "needs-customer") return tr("{code} is for a named guest · Add the guest's email", { code: typed.toUpperCase() });
      if (reason === "used-up") return tr("That code has been used up.");
      if (reason === "expired") return tr("That code has run out.");
      if (reason === "over-limit") return tr("This guest has used that code already.");
      if (reason === "inactive" || reason === "void" || reason === "not-yet") return tr("That code is not in use.");
    }
    return tr("That code is not valid.");
  }

  /** What an add-on's ledger refused, in the desk's words: a gift card, a code used too late, or a rule that could not run. */
  postingWords(error: unknown): string {
    const p = isApiError(error) ? (error.params as Record<string, unknown>) : {};
    const reason = String(p["reason"] ?? "");
    const card = p["ledger"] === "value" || p["posting"] === "card" || p["posting"] === "card-refund";
    switch (reason) {
      case "not-valid":
      case "unknown":
        return tr("The house does not know that card. Check the code on the back.");
      case "void":
        return tr("This card was cancelled.");
      case "inactive":
        return tr("This card is not active yet.");
      case "expired":
        return tr("This card has run out.");
      case "empty":
        return tr("Nothing left on this card.");
      case "not-allowed":
        return tr("Nothing is owing on this stay.");
      case "refund-over":
        return tr("That is more than the {left} this card payment can take back.", { left: strip(money(Number(p["left"] ?? 0))) });
      case "receipt-open":
        return tr("A code can be used only when the stay is booked.");
      case "mapped-changed":
        return tr("This is recorded already, and is not changed.");
      case "add-on-unavailable":
        if (p["column"] === "typed") return tr("Codes cannot be checked right now. Ask the owner.");
        return card ? tr("Gift cards are switched off. Take the payment another way.") : tr("Offers can't answer right now, so this stay can't be saved. Ask the owner.");
      default:
        return p["ledger"] === "stock" || p["posting"] === "turnover"
          ? tr("The linen could not be recorded, so the guest is not checked out yet. Try again; if it keeps happening, ask the owner to switch the stock rule off.")
          : tr("The house could not record that. Try again in a moment.");
    }
  }

  // ── the guest's side: a gift card's balance ────────────────────────────

  /** What is on a gift card, by the code typed or the link its email carried. One sentence for everything that is not a card in use. */
  async cardBalance(by: { code: string } | { token: string }): Promise<void> {
    if (this.state.gcBusy) return;
    if ("code" in by && by.code.replace(/[^A-Za-z0-9]/g, "").replace(/^GC/i, "").length !== 12) return this.setState({ gcAnswer: { kind: "short" } });
    this.setState({ gcBusy: true, gcAnswer: null });
    try {
      const found = await this.ports.guest!.cardBalance(by);
      this.setState({ gcBusy: false, gcAnswer: found === null ? { kind: "none" } : { kind: "card", balance: found.balance, expiresOn: found.expiresOn } });
    } catch (error) {
      const wait = isApiError(error) && (error.status === 429 || error.code === "PUBLIC_RATE_LIMITED" || error.code === "RATE_LIMITED");
      // "Not valid" is said of a code the house answered about. One it could not ask about (no connection, a server
      // that stumbled) is said as that: the card may be perfectly good.
      const answered = isApiError(error) && error.status >= 400 && error.status < 500;
      this.setState({ gcBusy: false, gcAnswer: wait ? { kind: "wait" } : answered ? { kind: "none" } : { kind: "down" } });
    }
  }

  // ── the guest's side: reserving ────────────────────────────────────────

  pickedExtras(f: Details): string[] {
    return Object.entries(f.extras)
      .filter(([, on]) => on)
      .map(([id]) => id);
  }
  tryReserve(): void {
    const f = this.state.form;
    if (!f.first.trim() || !f.last.trim() || !okEmail(f.email)) {
      this.setState({ formErr: true });
      this.focusSoon(!f.first.trim() ? "#rv-first" : !f.last.trim() ? "#rv-last" : "#rv-email");
      return;
    }
    void this.reserveWithCode();
  }
  /**
   * Reserve, with a code still in the field: it is applied first, as "Apply" would — taken, the stay is reserved at
   * the price the house then answered; refused, nothing is reserved and its reason is under the field.
   */
  async reserveWithCode(): Promise<void> {
    if (this.codesOn && this.state.codeText.trim() !== "") {
      this.setState({ codeOpen: true });
      const reply = await this.applyCode(this.guestCodeAsk);
      if (this.state.codeText.trim() !== "" || this.state.codeErr !== "") return;
      if (reply !== null) this.setState({ rvShown: Number(reply.data["total"]).toFixed(2) });
    }
    await this.reserve(false);
  }
  private clientKey = "";
  /** What the house asks of a guest who reserves, as it stands now: nothing, unless it takes payments online right now. */
  payMode(): "none" | "optional" | "required" {
    const mode = this.world()?.H.payAtBooking ?? "none";
    return this.payOnline.online && this.ports.guest?.reserveAndPay !== undefined && this.state.pair === null ? mode : "none";
  }
  async reserve(accepted: boolean): Promise<void> {
    const s = this.state;
    const t = s.pickedType;
    if (t === null) return;
    const mode = this.payMode();
    const how: "choice" | "first" | null = mode === "required" ? "first" : mode === "optional" && s.payPick === "now" ? "choice" : null;
    if (!this.clientKey) this.clientKey = mintKey();
    const f = s.form;
    const shown = accepted ? s.rvAnswer?.total ?? s.rvShown : s.rvShown;
    const legal = this.legalTexts();
    this.setState({ rvBusy: true, rvAnswer: null, formErr: false });
    const body: StayBody = {
      values: {
        room_type_id: Number(t),
        arrive: s.search.arrive,
        depart: s.search.depart,
        guests: s.pair === null ? s.search.guests : s.pair.guests[s.pair.step],
        first_name: f.first.trim(),
        last_name: f.last.trim(),
        email: f.email.trim(),
        mobile: f.mobile.trim(),
        arrival_time: f.arrivalTime,
        note: f.note.trim(),
        language: this.state.lang,
        client_key: this.clientKey,
        // Unticked writes nothing in Adminium's consent log: it takes back no yes the guest gave before.
        opt_in: f.optIn,
        // The box for texts, its own: a tick is a yes to texts about this stay, for the mobile typed beside it.
        texts_ok: textsOkFor(f.textsOk, f.mobile, this.textsReady("guest")),
        // The box for offers, its own: a yes to offers by text, for the same mobile.
        offers_ok: offersOkFor(f.offersOk, f.mobile, this.textsReady("guest")),
        // "Don't ask me to review this stay": sent only ticked, and only while the house asks for reviews.
        ...(f.noReview && this.world()?.H.reviews.asks === true ? { no_review_request: true } : {}),
      },
      children: { stay_extras: this.pickedExtras(f).map((extra_id) => ({ values: { extra_id: Number(extra_id) } })), ...this.typedCodes(s.codes) },
      ...(shown ? { expect: { total: shown } } : {}),
      // The version of the legal texts this page showed: the door sends it only where the install takes one.
      ...(legal.version === null ? {} : { legalVersion: legal.version }),
    };
    try {
      const reply = how === null ? await this.ports.guest!.reserve(body, this.clientKey) : await this.ports.guest!.reserveAndPay!(body, this.clientKey, how);
      this.clientKey = "";
      const guests = s.pair === null ? s.search.guests : s.pair.guests[s.pair.step];
      const quote = this.quote(t, s.search.arrive, s.search.depart, guests, this.pickedExtras(f), s.codes).value;
      // A code is for the stay it was typed on: the next one starts with none.
      this.setState({ ...NO_CODES });
      this.forget("guest:mine");
      const ref = String(reply.data["ref"]);
      // The stay is made whatever happens next: its own link opens here if it can, and the email carries it anyway.
      const linked = reply.link === undefined ? false : await this.ports.guest!.openLink(reply.link.token).then(() => true, () => false);
      this.forget("guest:linked");
      this.forget("avail:");
      if (s.pair !== null && s.pair.step === 0) {
        // The first of two rooms: the same details go on the second.
        this.setState({ linkStay: linked ? reply.data.id : this.state.linkStay, rvBusy: false, rvShown: null, pair: { ...s.pair, step: 1, refs: [ref] }, pickedType: s.pair.types[1] });
        this.go("reserve");
        this.toast(tr("Reserved — {ref}. Now the second room.", { ref }));
        return;
      }
      const refs = s.pair === null ? [ref] : [...s.pair.refs, ref];
      const booking = { id: reply.data.id, nights: quote?.nights ?? [], email: f.email.trim(), first: f.first.trim(), refs };
      // Paid as it is made: off to the pay page, the confirmation kept for the way back.
      if (how !== null && (reply.payUrl ?? null) !== null && linked) {
        this.setState({ linkStay: reply.data.id, rvBusy: false, booking, rvShown: null, pair: null });
        this.handOff({ id: reply.data.id, how, at: Date.now(), booking }, reply.payUrl!);
        return;
      }
      this.setState({ linkStay: linked ? reply.data.id : this.state.linkStay, rvBusy: false, booking, form: blankForm(), rvShown: null, pair: null });
      // Asked to pay first and no pay page to go to just now: the stay waits for its payment, which the guest may try again.
      if (how === "first") {
        this.go("conf", { payBack: { stage: "failed", id: reply.data.id, how, due: Number(reply.data["pay_due"] ?? 0) } });
        return;
      }
      this.go("conf");
      this.toast(tr("Reserved — {ref}.", { ref: refs.join(" · ") }));
    } catch (error) {
      const code = isApiError(error) ? error.code : "";
      if (code === "LEGAL_VERSION_MOVED") {
        // The house published new legal texts while the guest was reserving: nothing is reserved. The texts are read
        // again (the button stays busy until they are), the line above the button says so and takes the focus once,
        // and the next press sends the version now shown.
        await this.rereadLegal();
        this.setState({ rvBusy: false, rvAnswer: { kind: "terms" } });
        this.focusSoon("#rv-terms-moved");
      } else if (code === "PUBLIC_PRICE_CHANGED") {
        const total = String((error as { params: Record<string, unknown> }).params["total"]);
        this.setState({ rvBusy: false, rvAnswer: { kind: "price", total, was: shown ?? "" } });
        this.forget("quote:");
      } else if (code === "PUBLIC_NO_ROOM") {
        this.clientKey = "";
        this.forget("avail:");
        this.setState({ rvBusy: false, rvAnswer: { kind: "gone" } });
      } else if (code === "PUBLIC_WRITE_REFUSED" && (error as { params: Record<string, unknown> }).params["column"] === "typed") {
        // A code that stopped being good between the price and the save: it is taken off, and said under its field.
        this.clientKey = "";
        this.forget("quote:");
        this.setState({ rvBusy: false, codes: [], codeOpen: true, codeErr: this.codeWords(error, s.codes[s.codes.length - 1] ?? "") });
      } else if (code === "PUBLIC_WRITE_REFUSED") {
        this.clientKey = "";
        // The house cannot price a stay just now (what it asks of an add-on is not answering): said plainly, nothing named.
        const unable = (error as { params: Record<string, unknown> }).params["reason"] === "add-on-unavailable";
        this.setState({ rvBusy: false, rvAnswer: { kind: "rule", msg: unable ? tr("We can't take reservations right now — please try again soon.") : this.ruleWords(error) } });
      } else {
        // The house did not answer: the retry key is kept, so trying again cannot make a second stay.
        this.setState({ rvBusy: false, rvAnswer: { kind: "down" } });
      }
    }
  }
  ruleWords(error: unknown): string {
    const p = isApiError(error) ? (error.params as Record<string, unknown>) : {};
    if (p["column"] === "guests") return tr("That room type does not sleep that many.");
    // A column the guest typed: said about that field, never as the dates.
    if (p["column"] === "first_name" || p["column"] === "last_name") return tr("Please write your name in letters only.");
    if (p["column"] === "email") return tr("An email we can write to");
    if (p["column"] === "mobile") return tr("That does not look like a mobile number — check it, or leave it empty.");
    if (p["column"] === "note") return tr("Please shorten your note.");
    const s = this.state.search;
    return this.problemOf(s.arrive, s.depart)?.msg ?? tr("Those dates are not ones we can take.");
  }
  /** The stay rules, said before anything is asked. */
  problemOf(a: string, d: string, desk = false): { kind: "len" | "sat"; msg: string } | null {
    const n = nightsOf(a, d);
    const most = this.world()?.H.maxNights ?? 14;
    if (n < 1) return { kind: "len", msg: tr("Leaving has to be at least one night after arriving.") };
    if (n > most)
      return {
        kind: "len",
        msg: desk ? tr("A stay is one to {most} nights — this is {n}.", { most, n }) : tr("A stay here runs from one night to {most} — that is {n}. Shorten it a touch and we will sort you out.", { most, n }),
      };
    if (new Date(`${a}T12:00:00Z`).getUTCDay() === 6 && n < 2)
      return { kind: "sat", msg: desk ? tr("A Saturday arrival needs at least two nights.") : tr("A Saturday arrival needs at least two nights — we would rather you had the whole weekend.") };
    return null;
  }

  // ── the guest's side: signing in ───────────────────────────────────────

  setAuth(patch: Partial<Auth>): void {
    this.setState({ auth: { ...this.state.auth, ...patch } });
  }
  async sendLink(resend: boolean): Promise<void> {
    const em = this.state.auth.email.trim();
    if (!okEmail(em)) {
      this.setAuth({ emailErr: tr("An email we can write to") });
      this.focusSoon("#au-email");
      return;
    }
    this.setAuth({ busy: true, emailErr: "" });
    try {
      await this.ports.guest!.requestSignIn(em, this.state.lang);
      this.setAuth({ stage: "sent", busy: false, sentAt: Date.now(), code: CODE0.slice(), tries: 5, err: "" });
      if (resend) this.toast(tr("A new link is on its way."), "info");
      this.focusSoon('[data-code="0"]');
    } catch (error) {
      this.setAuth({ busy: false, emailErr: isApiError(error) && error.code === "PUBLIC_RATE_LIMITED" ? tr("Too many links asked for — try again in a few minutes.") : tr("The house did not answer. Try again in a moment.") });
    }
  }
  codeInput(i: number, raw: string): void {
    const a = this.state.auth;
    if (a.tries <= 0) return;
    const digits = String(raw).replace(/\D/g, "");
    const code = a.code.slice();
    if (digits.length > 1) for (let k = 0; k < 6; k += 1) code[k] = digits[k] ?? "";
    else code[i] = digits;
    this.setAuth({ code, err: "" });
    if (digits.length === 1 && i < 5) this.focusSoon(`[data-code="${String(i + 1)}"]`);
    if (code.every((c) => c !== "")) setTimeout(() => void this.checkCode(code.join("")), 60);
  }
  codeKey(i: number, e: { key: string }): void {
    if (e.key === "Backspace" && !this.state.auth.code[i] && i > 0) this.focusSoon(`[data-code="${String(i - 1)}"]`);
  }
  async checkCode(c: string): Promise<void> {
    const a = this.state.auth;
    try {
      await this.ports.guest!.verifyCode(a.email.trim(), c);
      this.signedIn(a.email.trim().toLowerCase());
    } catch (error) {
      const code = isApiError(error) ? error.code : "";
      const left = isApiError(error) && typeof error.params["triesLeft"] === "number" ? (error.params["triesLeft"] as number) : 0;
      const tries = code === "PUBLIC_CODE_WRONG" ? left : 0;
      this.setAuth({
        tries,
        code: CODE0.slice(),
        err:
          code === "PUBLIC_CODE_EXPIRED"
            ? tr("That code has run out. Send yourself a new link.")
            : tries > 0
              ? tr("That code is not right — {n} try left.|That code is not right — {n} tries left.", { n: tries })
              : tr("Too many tries. You can ask for a new link tomorrow — or ring us on {phone}.", { phone: this.world()?.H.phone ?? "" }),
      });
      if (tries > 0) this.focusSoon('[data-code="0"]');
    }
  }
  /**
   * Where a guest's page was opened from: a sign-in link (`c#<code>`) waits for Continue; a stay's own link
   * (`r#<code>`) opens that stay; otherwise a session this tab kept brings the guest back as they were.
   */
  async arrive(place: "c" | "r" | "g" | "p" | "v" | null, token: string | null): Promise<void> {
    const guest = this.ports.guest;
    if (guest === undefined) return;
    if (place === "v") {
      // A review e-mail's link: its page, the star chosen in the mail. Nothing is saved until it is sent.
      this.setState({ reviewLink: reviewLinkFromHash(token ?? "") });
      this.go("review");
      return;
    }
    // Back from the pay page: the stay this tab was paying for, by the link it opened. Nothing kept: as any arrival.
    if (place === "p" && (await this.backFromPaying())) return;
    if (place === "g") {
      // A gift card's own link, from its email: its balance, read once by the link's code.
      this.go("giftcard");
      if (token !== null) void this.cardBalance({ token });
      return;
    }
    if (place === "c" && token !== null) {
      this.setState({ auth: { ...blankAuth(), stage: "link", token } });
      this.go("signin");
      return;
    }
    if (place === "r" && token !== null) {
      try {
        await guest.openLink(token);
        const opened = await guest.linkedStay();
        this.setState({ linkStay: opened.stay.id });
        this.openOne(opened.stay.id);
      } catch {
        this.setState({ auth: { ...blankAuth(), stage: "expired" } });
        this.go("signin");
      }
      return;
    }
    const [who, linked] = await Promise.all([guest.signedIn().catch(() => null), guest.linkedStay().catch(() => null)]);
    if (who !== null) this.setState({ signedIn: who.email.toLowerCase(), signedAt: Date.parse(who.at) });
    if (linked !== null) this.setState({ linkStay: linked.stay.id });
  }
  /** Continue, on a sign-in link's page: the link is used, once, and the guest is in. */
  async continueLink(): Promise<void> {
    const a = this.state.auth;
    const guest = this.ports.guest!;
    if (a.token === null) {
      this.signedIn(a.email.trim().toLowerCase());
      return;
    }
    this.setAuth({ busy: true });
    try {
      await guest.verifyLink(a.token);
      const who = await guest.signedIn();
      if (who === null) throw new Error("no session");
      this.signedIn(who.email.toLowerCase());
    } catch {
      this.setAuth({ ...blankAuth(), stage: "expired" });
    }
  }
  signedIn(em: string): void {
    this.setState({ signedIn: em, signedAt: Date.now(), auth: blankAuth() });
    this.forget("guest:mine");
    this.go("list");
  }
  /** Adminium ended this browser's session: back to signing in, with a line saying why. */
  sessionEnded(reason: "elsewhere" | "forgotten" | "idle"): void {
    if (this.state.signedIn === null && this.state.linkStay === null) return;
    const why = reason === "forgotten" ? tr("Your details were deleted, so you were signed out.") : reason === "idle" ? tr("You were signed out after a while away.") : tr("You were signed out on every device.");
    // A link-opened stay outlives a timed-out sign-in: only the signed-in half goes.
    const linkStay = reason === "idle" ? this.state.linkStay : null;
    this.setState({ signedIn: null, linkStay, listMenu: false, ddOpen: false, chg: null, auth: { ...blankAuth(), ended: why } });
    this.drop("guest:");
    if (this.state.view === "list" || this.state.view === "one") this.go("signin");
  }
  async signOut(all: boolean): Promise<void> {
    await (all ? this.ports.guest!.signOutEverywhere() : this.ports.guest!.signOut());
    this.setState({ signedIn: null, linkStay: null, listMenu: false, auth: blankAuth() });
    this.drop("guest:");
    this.go("signin");
    this.toast(all ? tr("Signed out on every device.") : tr("Signed out."), "info");
  }
  async deleteDetails(): Promise<void> {
    try {
      await this.ports.guest!.forget();
      this.setState({ ddOpen: false, signedIn: null, signedAt: 0, linkStay: null, auth: blankAuth() });
      this.drop("guest:");
      this.go("signin");
      this.toast(tr("Your account is deleted. You are signed out everywhere, and your confirmation links have stopped."), "info");
    } catch (error) {
      if (isApiError(error) && error.code === "PUBLIC_CODE_STEP_UP") this.setState({ signedAt: 0 });
      else this.toast(this.refused(error), "warn");
    }
  }
  openOne(id: Id): void {
    this.go("one", { oneId: id, extraRefused: "", chg: null });
  }

  // ── the guest's side: paying online ────────────────────────────────────

  /** "Taking you to the secure payment page…": the tab keeps what it needs for the way back, then goes. */
  private handOff(mark: PayingMark, payUrl: string): void {
    this.setState({ paying: true, payBack: null });
    const guest = this.ports.guest!;
    if (guest.payInDemo !== undefined) {
      // The demo's pay page: no money moves, and the guest is back at once, paid.
      void (async () => {
        await new Promise((resolve) => setTimeout(resolve, 900));
        await guest.payInDemo!(mark.id);
        this.forget("guest:linked");
        this.forget("guest:mine");
        this.setState({ paying: false, form: blankForm() });
        this.go("conf", { booking: mark.booking, linkStay: mark.id, payBack: { stage: "paid", id: mark.id, how: mark.how, due: 0 } });
      })();
      return;
    }
    keepPaying(mark);
    window.location.assign(payUrl);
  }
  /** Pay again, for a stay whose payment did not finish: what is due is Adminium's. */
  async payAgain(): Promise<void> {
    const back = this.state.payBack;
    const booking = this.state.booking;
    if (back === null || booking === null || this.state.paying) return;
    this.setState({ paying: true });
    try {
      const url = await this.ports.guest!.startPay!(back.id);
      this.handOff({ id: back.id, how: back.how, at: Date.now(), booking }, url);
    } catch (error) {
      this.setState({ paying: false });
      // The room went meanwhile (the hold ended), or there is nothing to pay any more: read the stay again and say so.
      void this.checkPayment(0);
      this.toast(this.refused(error), "warn");
    }
  }
  /** Back from the pay page (`…/paid`): the stay the tab was paying for, read again until it says what happened. */
  async backFromPaying(): Promise<boolean> {
    const mark = keptPaying();
    keepPaying(null);
    if (mark === null) return false;
    this.setState({ linkStay: mark.id, booking: mark.booking, payBack: { stage: "checking", id: mark.id, how: mark.how, due: 0 } });
    this.go("conf");
    await this.checkPayment(8);
    return true;
  }
  /**
   * Reads the stay being paid for: paid online, it is paid; the room gone for want of the payment, the reserve
   * card says so; otherwise asked again, a few times, before it says the payment did not finish.
   */
  async checkPayment(tries: number): Promise<void> {
    const back = this.state.payBack;
    if (back === null) return;
    const guest = this.ports.guest!;
    // What Adminium says of the payment, and what the stay now says; either may not answer, and then the other speaks.
    const [said, row] = await Promise.all([
      guest.paymentState === undefined ? Promise.resolve(null) : guest.paymentState(back.id).catch(() => null),
      guest.linkedStay().then((got) => got.stay, () => null),
    ]);
    if (this.state.payBack?.id !== back.id) return;
    const again = async (ms: number, left: number) => {
      await new Promise((resolve) => setTimeout(resolve, ms));
      if (this.state.payBack?.id === back.id) return this.checkPayment(left);
    };
    if (said !== null && said.state !== "paid") {
      if (row !== null && row["status"] === "cancelled" && yes(row["pay_lapsed"])) return this.roomNotKept(row);
      // The service has not said yet: "Checking your payment…", and asked again — sooner at first, then now and then.
      if (said.state === "open") {
        if (back.stage !== "checking") this.setState({ payBack: { ...back, stage: "checking" } });
        if (tries > 0) return again(2_500, tries - 1);
        void again(15_000, 0);
        return;
      }
      // The bank is confirming it: the room is kept, and the guest is told not to pay again.
      if (said.state === "confirming") {
        this.setState({ payBack: { ...back, stage: "bank", due: Number(row?.["pay_due"] ?? back.due) } });
        void again(60_000, 0);
        return;
      }
      // Failed, expired, or none started: it did not finish, and nothing was taken.
      this.setState({ payBack: { ...back, stage: "failed", due: Number(row?.["pay_due"] ?? back.due) } });
      if (back.how === "first") void again(30_000, 0);
      return;
    }
    if (row !== null && Number(row["paid_online"] ?? 0) > 0.004) {
      this.forget("guest:linked");
      this.forget("guest:mine");
      this.setState({ payBack: { ...back, stage: "paid", due: Number(row["pay_due"] ?? 0) } });
      return;
    }
    if (row !== null && row["status"] === "cancelled" && yes(row["pay_lapsed"])) {
      this.roomNotKept(row);
      return;
    }
    // Paid, and the stay not saying so yet (its write is on its way); or a door that cannot say: the stay is read again.
    if (tries > 0) return again(2_000, tries - 1);
    if (said?.state === "paid") return again(5_000, 0);
    this.setState({ payBack: { ...back, stage: "failed", due: Number(row?.["pay_due"] ?? back.due) } });
    // A room held while its guest pays: still held for a while; looked at again, so the page says when it goes.
    if (back.how === "first") setTimeout(() => void (this.state.payBack?.stage === "failed" && this.state.payBack.id === back.id ? this.checkPayment(0) : undefined), 30_000);
  }
  /** The hold ended before the payment came: the reserve card again, for the same room and dates, saying so. */
  private roomNotKept(row: Row): void {
    const f = this.state.form;
    this.setState({
      payBack: null,
      paying: false,
      pickedType: String(row["room_type_id"]),
      search: { arrive: String(row["arrive"]).slice(0, 10), depart: String(row["depart"]).slice(0, 10), guests: Number(row["guests"] ?? 2) },
      form: { ...f, first: String(row["first_name"] ?? f.first), last: String(row["last_name"] ?? f.last), email: String(row["email"] ?? f.email) },
    });
    this.go("reserve", { rvAnswer: { kind: "unpaid" }, rvBusy: false });
  }

  // ── the guest's side: one reservation ──────────────────────────────────

  async toggleExtra(st: StV, extraId: string, on: boolean): Promise<void> {
    if (this.state.extraBusy) return;
    const w = this.world();
    const e = w?.extras.find((x) => x.id === extraId);
    this.setState({ extraBusy: extraId, extraRefused: "" });
    const before = st.m.total;
    const line = st.lines.find((l) => l.extra === extraId);
    await this.write(
      () => (line !== undefined ? this.ports.guest!.setExtra(line.id, on ? "off" : "on", st.id) : this.ports.guest!.addExtra(st.id, Number(extraId))),
      async () => {
        this.setState({ extraBusy: null });
        const after = this.stay(st.id)?.m.total ?? before;
        this.toast(on ? tr("{extra} taken off.", { extra: e?.short ?? "" }) : tr("{extra} added — {amount} on the account.", { extra: e?.short ?? "", amount: strip(money(after - before)) }));
      },
      (error) => this.setState({ extraBusy: null, extraRefused: isApiError(error) && error.code === "PUBLIC_TOO_LATE" ? tr("Changes are made at the desk now.") : this.refused(error) }),
    );
  }
  async changeTime(st: StV, t: string): Promise<void> {
    await this.write(
      () => this.ports.guest!.changeStay(st.id, { arrival_time: t }),
      () => this.toast(t === "22:30" ? tr("Noted — we will look for you after 22:00.") : tr("Noted — we will look for you about {time}.", { time: t })),
    );
  }
  openChg(st: StV): void {
    this.setState({ chg: { id: st.id, arrive: st.arrive, depart: st.depart, busy: false, moved: false, shown: null, err: "" } });
  }
  /**
   * New dates, at the total the guest was shown: priced again, a new duty to pay, so it is pressed on the contract
   * button, and accepted under the legal texts this page shows (Adminium 0.3.89 records that version on the stay;
   * an install whose door takes none keeps the stay's own). Texts published meanwhile: nothing is changed, the texts
   * are read again and the sheet says so; the next press sends the version now shown.
   */
  async confirmChg(total: string): Promise<void> {
    const c = this.state.chg;
    if (c === null || c.busy) return;
    this.setState({ chg: { ...c, busy: true } });
    const version = this.legalTexts().version;
    await this.write(
      () => this.ports.guest!.moveDates(c.id, c.arrive, c.depart, total, version),
      () => {
        this.setState({ chg: null });
        this.toast(tr("Your dates are changed — {from} → {to}.", { from: strip(fDW(c.arrive)), to: strip(fDW(c.depart)) }));
      },
      async (error) => {
        if (isApiError(error) && error.code === "LEGAL_VERSION_MOVED") {
          await this.rereadLegal();
          this.setState({ chg: { ...c, busy: false, moved: false, err: tr("Our legal texts changed while you were changing your dates. Nothing is changed yet: read them as they are now, then press “{button}” again.", { button: bookAndPay(locale(), legalWords()) }) } });
          return;
        }
        const moved = isApiError(error) && error.code === "PUBLIC_PRICE_CHANGED";
        this.forget("quote-dates");
        this.setState({ chg: { ...c, busy: false, moved, err: moved ? "" : this.refused(error) } });
      },
    );
  }
  askCancel(id: Id, voice: "guest" | "desk"): void {
    this.setState({ cancelId: id, cancelVoice: voice, cancelWho: "guest_asked" });
  }
  async doCancel(): Promise<void> {
    const s = this.state;
    const st = this.stay(s.cancelId);
    if (st === null) return;
    const run = () => (s.cancelVoice === "desk" ? this.ports.desk!.cancel(st.id, s.cancelWho) : this.ports.guest!.changeStay(st.id, { status: "cancelled", cancel_code: "self" }));
    await this.write(run, () => {
      this.setState({ cancelId: null });
      this.toast(tr("{ref} is cancelled.", { ref: st.ref }));
    }, (error) => {
      this.setState({ cancelId: null });
      this.toast(this.refused(error), "warn");
    });
  }
  async relink(st: StV): Promise<void> {
    await this.write(() => this.ports.guest!.newLink(st.id), (r) => this.toast(tr("A new link is on its way to {email}.", { email: r.sentTo || (this.state.signedIn ?? "") }), "info"));
  }

  // ── the desk ───────────────────────────────────────────────────────────

}

/** Housekeeping and no desk role. */
export function onlyHousekeeping(roles: readonly string[]): boolean {
  return roles.includes("housekeeping") && !roles.includes("front-desk") && !roles.includes("manager");
}

/** The tables whose rows each answer is made of: a change heard on one of them asks that answer again. */
const BOOK = ["stays", "stay_extras", "charges", "stay_credits", "payments", "customers"];
const HOUSE = ["rooms", "room_closures", "room_types", "rate_rules", "extras"];
function answersOf(key: string, tables: readonly string[]): boolean {
  if (tables.includes("*")) return true;
  const book = tables.some((t) => BOOK.includes(t));
  const house = tables.some((t) => HOUSE.includes(t));
  if (key === "desk:me") return false;
  if (key === "desk:house") return house;
  // Counts, the book, a folio and every quote read both: a stay's rows and the rooms and rates that price them.
  return book || house;
}

export const okEmail = (e: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(e || "").trim());
