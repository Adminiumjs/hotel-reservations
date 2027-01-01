# Hotel Reservations

A small hotel's guest site and front desk, installed into
[Adminium](https://adminium.dev). Guests search dates, reserve a room type and
look after their stay online; the desk checks them in and out, gives each a
room, keeps the folio and records what they pay. Adminium decides every price,
total, reference, room and status — the pages only ask.

**One hotel, one building, settled at the desk.** Unless the house takes
payments online (below), nobody pays on the site: the folio is settled at the
desk. Texts go only to a guest who ticked the box for them, and only once
the house connects Adminium to a text service (below). Stays run
one night to fourteen, and housekeeping is a room's status (ready, being
cleaned, out of service), never a list of jobs.

The demo is dressed as **Wren House**, a fictional 34-room hotel above a
harbour, at 09:05 on a Tuesday in July: twenty-one rooms in use, five arrivals
(one already late), four departures — and one of those four cannot leave yet,
because $1,099.03 is still on the folio.

**Not a certified till.** The desk notes what was paid by card, cash or transfer. It signs nothing and reports nothing
to a tax office. Several countries, among them Germany, Austria, France and Italy, have rules for tills: take the money
at one that fits yours.

**One tax rate.** A stay has one rate for the room, the extras and every charge. Where breakfast, drinks or parking
have another rate in your country, bill them at your till and not here.

**Points to check.** Adminium lists, in Studio beside your legal texts, 27 matters where the law or the tax office may
ask something of a hotel: what the app does, why it can matter, and what we chose. They are product research, not
legal advice, and no lawyer or tax adviser has read them.

**Live demo → [adminium.dev/demo/hotel-reservations](https://adminium.dev/demo/hotel-reservations)**

## What it needs

- Adminium **0.4.34** or later, on SQLite, Postgres or MySQL.
- Nothing else. Three add-ons are offered at install, and the house is whole
  with none of them (a fourth, **Landing pages**, puts your own pages inside
  the guest site: see below):

| Add-on | Offered | What it adds | Without it |
|---|---|---|---|
| **Invoices & Receipts** (1.0.6 or later) | ticked | The desk prints a guest's folio and emails it at check-out; each payment has a receipt. | No print and no email button; everything else is the same. |
| **Inventory** (1.0.9 or later) | unticked | *Linen and supplies.* At check-out the room type's linen goes to the laundry and its amenities are used, as the kit you link to each room type says. Today counts what is in the store and at the laundry; the room rack has "Back from the laundry". | No linen line, no button; a check-out is the save it always was. |
| **Offers & gift cards** (1.0.10 or later) | unticked | *Codes and vouchers:* "Have a code?" on the guest's Reserve page and on the desk's Take a booking — the reduction comes off the room and the extras before the tax, priced by Adminium, and is named on the confirmation, the folio and its email. *Gift cards:* a fourth way to pay at the desk (checked first, then taken for exactly what the check answered), money given back to the card it came from, and a balance page on the guest site. | No code field, no "Gift card" in the payment dialog, no balance page; prices are what they always were. |

What each role holds of an add-on's own tables is written when the add-on is
connected and taken back when it is disconnected: housekeeping moves linen
and reads its counts, and nothing else of Inventory; the front desk does the
same, reads what was taken off a stay, and may look a typed code up — it is
never read a code back. A person given a second role with a plain read of one
of those tables reads all of it.

## What it does

**For guests** (the app's customer side):
- Search dates and a party size and see only the room types open on every
  night of the stay, each priced night by night — a weekend or a summer week
  costs what the house's rates say — with the nights adding up to the total
  beside them. A type that is full says when it is next open.
- Reserve a room type, with extras (breakfast, parking, a late leaving) and an
  arrival time. The price is Adminium's, asked again as the reservation is
  made: a price that moved in between is shown, never taken unseen.
- A confirmation email in the guest's language, with the stay's own link; and,
  the day before they come, a message saying when the room is ready and how
  to find the house.
- "Text me about my stay": a box of its own beside the email tick, unticked
  and never needed to book (see Texts, below).
- The house's legal notice, privacy notice and terms, on their own pages and
  linked from the band under the footer once written; "How your contract is
  made" above the button that books ("Book and pay").
- Their stay, by that link or by signing in with a link emailed to them:
  change the arrival time, add or drop an extra, move the dates (re-priced by
  Adminium) or cancel — no charge for cancelling; after the house's notice it
  is marked as late. A new link, signing out on every device, and deleting
  their details.

**For the desk** (the app's staff side):
- Today: who is arriving, who is in the house and who is leaving, each with
  what they owe. Checking in gives a room only from those ready and of the
  type booked; checking out is refused while money is owed, and names the
  amount.
- The folio: the nights, the extras, charges (from the house's list or
  "something else"), the nights not stayed when a guest leaves early, and
  payments — part payments too, never more than is owed. Voids are a manager's.
- A company and its address on the folio, where a guest needs them: in Take a
  booking and Change, and after the guest has left under **Address on the
  folio**. Print or email the folio again afterwards.
- Taking a booking and changing one, priced by Adminium before it is saved;
  on a phone booking, the box for texts, ticked only once the guest said yes.
- The room rack and a fortnight's calendar; moving a guest to another room;
  closing a room for repair; a no-show and "they came after all".
- Changes made at another desk appear without a reload.

**Roles.** Front desk runs the day; housekeeping sees the rooms and marks them
ready or being cleaned, and reads no names or money; the manager does
everything, including voids and the dashboard.

**In the dashboard** (the Hotel section): the Overview (occupancy and room
income tonight, arrivals, who is leaving with money owing, rooms out of
service), the reservations, guests, charges, nights not stayed, payments and
the emails and texts sent; and the room types, rooms, closures, rate rules, extras,
charge items, house notes and settings — the hotel's name and words, its tax,
its arrival and leaving times, its cancellation notice and the longest stay.

## Paying online

Nothing is taken online until the house says so. Installing or updating the
app asks for no payments right: its payments arrive switched off, and someone
who manages payments switches Hotel Reservations on in Adminium's **Payments**,
once a payment service (Stripe or PayPal) is connected there. Until then — and
on a server where guests cannot reach the pay page — every screen, email and
folio reads exactly as it does without it.

Once it is on:

- *When guests book* (Settings): **nothing online** (the default — guests
  settle at the desk), **let them pay now if they want**, or **ask them to pay
  now**. *How much*: one night of the room with its tax, or the whole stay.
  Asked to pay first, the stay is made waiting for its payment and its room
  is held for a few minutes (*Room held while a guest pays*); the payment
  books it, and a room left unpaid at the end of the hold goes back, with
  nothing taken — never while a payment for it is still on its way. Such a
  stay is paid only by a way that settles at once (a card, a wallet). While
  paying first is the rule and the house can take payments online, the only
  booking the guest site — or anyone calling it — can make is one that waits
  for its payment; with payments off, it books as it always did.
- *The folio*: what a stay still owes can be paid by its **pay link** — the
  desk's **Copy pay link** (on the folio, in Record a payment and at check-out),
  a button in the folio-so-far email, and the code printed on the folio by
  Invoices & Receipts 1.0.13 or later. Pay links work in live mode only.
- *Money given back*: a payment taken online goes back only through
  **Refund** on its line of the folio — a manager's, in two steps (how much
  and why, then the one sentence that says what will happen). It is kept as a
  given-back payment of the stay, naming the payment it returns, and
  Adminium sends it back through the service and says where it stands.
- *Cancelling*: a cancellation before the free-cancellation time — by the
  guest, or by someone at the desk who may refund — gives the money back by
  itself, unless the manager turns **Refund cancellations in time
  automatically** off in Settings (then the folio says **Refund owed**, and a
  manager refunds it). A late cancellation or a no-show keeps the money
  unless the desk gives it back. The guest is told so on the Reserve page, in
  the confirmation, in the folio so far and before they cancel, and also that
  they get the difference back if they show that the house lost less. A pay
  link you copy and the pay code on a printed folio do not say it: tell the
  guest yourself. The desk is reminded where it copies the link.

The guest is never shown a card number: their page says what was paid
online, and the receipt comes from Adminium in its own email. A manager
rehearsing it in test mode sees a band saying so, and their stays are sample
data.

## Texts

Nothing goes by text until someone who sets up text messages connects a
Twilio or Telnyx account in Adminium (**Studio → Texts**): the house's own
account, which Adminium only uses. Until then no box for texts is drawn on
the guest site or at the desk, every text is written in the Messages list as
skipped, saying texts are not set up, and every email goes as it always did.

- **The box.** The guest's reservation asks "Text me about my stay — your
  arrival details, and if your dates change", beside "Email me news and
  offers" and never the same box. It is unticked, and a reservation goes
  through the same with it empty. A tick is kept in Adminium's text consent
  log for the mobile typed beside it, with the words shown and their
  version; ticking the email box never ticks it. A mainland China number
  (+86) cannot be texted, so the box is off for one and says so; the number
  still lets the desk ring them. The desk's booking has the same box, with
  "Ask the guest first. Tick only if they said yes."; the desk's tick is
  kept in the same log as the staff member's yes, in the box's words, and
  unticking it as their no, on a stay with or without a guest account
  behind it.
- **Offers.** A second box, "Text me offers from Wren House", also unticked
  and optional, is a yes to offers by text, kept on its own. It is not shown
  for a number in mainland China, the UAE, Egypt, Saudi Arabia or Taiwan.
  The house sends no offers itself: they go from Adminium's Texts, once its
  marketing texts are open, to the guest's own mobile (the one their first
  reservation gave), and only while it holds their yes to offers.
- **The texts.** Before the arrival (the day before at 10:00 by default: the
  house's *Arrival message, hours before*, or a room type's own), the same
  moment as the new email; and when a stay's dates change. Each opens with
  the house's name and says the date, when the room is ready and the
  reference: no link, no code, no phone number. Adminium adds the way to
  stop: "Reply STOP to opt out" from a number, or the house's phone or email
  from a sender name. The house's *Text guests* switch pauses them.
- **Replies.** A guest's answer ("running late") reaches the manager in
  Adminium's Texts page; a STOP stops every text from the house.

A text about a stay goes to the mobile on that stay, and only while
Adminium's text consent log holds a yes for that number. A number typed
without its country code is read in the business's own country, as set in
Adminium; with none set, only a number with its country can be texted.

## Legal texts

The house writes its legal notice, privacy notice and terms in Adminium,
**Studio → Legal texts** (the manager may), and publishes each as a numbered
version. This is product research, not legal advice: the texts are the
house's own, and the app writes none of them. The legal notice and the
privacy notice are needed wherever the house is; the terms only while the
guest site shows the EU's consumer parts.

- The guest site shows the published texts on their own pages (`legal/terms`,
  `legal/privacy`, `legal/legal-notice`), linked from the "Legal" band under
  the footer once written, and from "Read our Terms and Privacy before you
  book." on the Reserve page. "How your contract is made" is folded above the
  total there and open on the terms page.
- Each reservation keeps the version the guest saw when they pressed "Book
  and pay", and its confirmation e-mail prints that version's terms, its
  number and when it was accepted. Texts published while a guest reserves
  are taken for two hours; after that the guest is shown the new ones and
  presses again, and nothing is reserved meanwhile. New dates are a new duty
  to pay: the guest accepts them under the texts the page shows, and the stay
  keeps that version from then on (never an older one).
- A stay on set dates carries no right of withdrawal: in the EU the line
  "No right of withdrawal: a stay on set dates" stands above the button and
  in the confirmation. There is no withdrawal information and no "Cancel a
  contract".
- The desk's Today tells a manager which texts are still missing.

## Skins, the home page and your pages

- **Skins.** Settings › Skin, or the desk's **Skin** pane (a manager's;
  Adminium's sidebar offers its row to a manager alone):
  **House** (the site's own), **Editorial**, **Soft** or **Postcard**. The
  pane also sets your colours (held so text stays readable), faces, corners,
  the home page's sections in your order, an announcement above the header and
  the footer's contact lines and links. **Preview** opens the site with your
  unsaved changes in a new tab; nothing changes for guests until **Make it
  live**.
- **Your own skin package**, chosen in Studio › Skins, is worn in place of
  the built-in skin for that copy of the app, if it fits the site's skin
  contract (`public/skin-contract.json`, now 1.4; `skins/fernlight/` is an
  example). A package the server's admin chose for every hotel is said so in
  the Skin pane: only someone who manages Studio can change it. On every page
  that prices or reserves it draws only the header
  and footer: the button that books, the total and the legal band stay the
  site's own. `?skin=off` shows the site without it.
- **Landing pages.** With the Landing pages add-on attached and on, each live
  page shows at `/pages/<its address>` inside the site's header and footer.
- **Customer surfaces.** The guest site on a domain of its own can be open to
  everyone, to guests who sign in, to the guests you invite, or switched off;
  the legal pages open behind every gate.

## Installing it

Install Hotel Reservations from Adminium's app catalog and pick the database it
should use. Adminium creates the app's tables, the dashboard pages, the
`front-desk`, `housekeeping` and `manager` roles, the guests' browser keys and
the emails. Tick sample data at the install step to start with Wren House's
Tuesday, or add it later from the app's settings.

Once installed, the desk is served at `/apps/hotel/staff/` and the guest site
at `/apps/hotel/customer/`. A hotel can also give the guest site a domain of
its own.

**Updating to the next version.** It needs Adminium 0.4.34 or later: update Adminium first. It updates a 0.3.16 install
in place and keeps every row. Reservations gain one column, the address on the folio, empty on every one there is.

**Updating to 0.3.16.** 0.3.16 needs Adminium 0.4.0-rc.8 or later, as 0.3.15 did. It updates a 0.3.15 install in place,
changes no table and keeps every row. The icons "beer" and "wine" now draw a plain cup.

**Updating to 0.3.15.** 0.3.15 needs Adminium 0.4.0-rc.8 or later, as 0.3.14 did. It updates a 0.3.14 install in place,
changes no table and keeps every row. The sample house no longer sells alcohol; sample data already added stays as it is.

**Updating to 0.3.14.** 0.3.14 needs Adminium 0.4.0-rc.8 or later, as 0.3.13 did. It updates a 0.3.13 install in place,
changes no table and keeps every row. It is the first version licensed under MIT (earlier versions stay AGPL-3.0).

**Updating to 0.3.13.** 0.3.13 needs Adminium 0.4.0-rc.8 or later: update Adminium first, then the app. It updates a
0.3.12 install in place and keeps every row, and every review as it was: a waiting one stays waiting. The desk's Reviews
screen now sets how new reviews go out: "Check each one first" (where every house starts, updated or new, since no
starting settings row can be written for a house: its name, address and phone are the owner's own), "Publish at once,
hold flagged ones", or "Publish at once, no filter". A note on the screen offers the second once. A change applies to
reviews sent after it. A waiting review says what Adminium's filter found in it (abuse, a web address, a phone
number, copied words, shouting). Adminium's Super Admin and Admin can delete a review for good, with a reason; it
can't be undone. With "Show reviews on the guest site" off, Adminium serves no review and no stars through the site's
key. Adminium asks first to let the guest site read how new reviews go out: allow it, or the update stops. If Forms &
surveys was already on this server for another app, press Connect on this app's page (Studio › Apps › Hotel
Reservations), and allow what it asks: the guest site reads the published reviews only then.

**Moving from 0.3.11.** 0.3.12 needs Adminium 0.3.99, as 0.3.11. It can ask a guest for a review after their stay, by
e-mail, with one reminder. Asking starts off, after the update and on a new install: a manager turns on "Ask guests
for a review" on the desk's Reviews screen. Forms & surveys keeps the reviews (the update suggests it). Adminium asks
first to let the manager role read and answer the reviews, and to let the guest site read the review settings and a
reservation carry "Don't ask me to review this stay": allow them, or the update stops. Nothing is published until a
manager publishes it, and only while "Show reviews on the guest site" is on. It updates a 0.3.11 install in place and
keeps every row.

**Moving from 0.3.10.** 0.3.11 needs Adminium 0.3.99: update Adminium first, then the app. It updates a 0.3.10 install
in place, changes no table and asks nothing new; stays, Landing pages, legal texts and the skin stay as they were.

**Moving from 0.3.9.** 0.3.10 needs Adminium 0.3.98: update Adminium first, then the app. It updates a 0.3.9 install
in place, changes no table and asks nothing new; stays, Landing pages, legal texts and the skin stay as they were.

**Moving from 0.3.8.** 0.3.9 needs Adminium 0.3.96: update Adminium first, then the app. It updates a 0.3.8 install
in place, changes no table and asks nothing new; stays, Landing pages, legal texts and the skin stay as they were.

**Moving from 0.3.7.** 0.3.8 needs Adminium 0.3.93: update Adminium first, then the app. It updates a 0.3.7 install
in place, changes no table and asks nothing new; stays, legal texts and the skin stay as they were.

**Moving from 0.3.6.** 0.3.7 updates a 0.3.6 install in place — update
Adminium to 0.3.89 first, then the app, and every copy of it on the same
server back to back. Nothing in the database changes: the terms count as
needed only while the guest site shows the EU's consumer parts, the date
change may now send the legal version the page shows (Adminium asks you to
allow it), and the Skin row in Adminium's sidebar is offered only to who may
change the house's settings. See
`CHANGELOG.md`.

**Moving from 0.3.5.** 0.3.6 updates a 0.3.5 install in place — update
Adminium to 0.3.88 first, then the app, and every copy of it on the same
server back to back (Adminium hands every copy the newest guest site). There
are no legal texts to carry over: Studio → Legal texts lists the legal
notice, privacy and terms as missing, and Today says so. The site keeps its
own look (skin House, every new setting empty). The update adds empty
columns (the look on the settings; a stay's legal version, when it was
accepted and whether it was assumed) and asks you to allow the manager to
write the legal texts and the guest site to show the look and send the
version. See `CHANGELOG.md`.

**Moving from 0.3.4.** 0.3.5 updates a 0.3.4 install in place, on the same
Adminium (0.3.76 or later). It brings the law for a room booked online: the
button that books says "Book and pay", the line that a stay on set dates
carries no right of withdrawal (in the EU), and prices that include VAT. No
figure moves on the update: a manager answers on the desk's Today whether the
prices already include VAT, or converts them there. See `CHANGELOG.md` for what
to check after updating.

**Moving from 0.3.3.** 0.3.4 updates a 0.3.3 install in place — update
Adminium to 0.3.76 first, then the app. The update adds empty columns: the
box for texts on the stays (unticked on every stay already there), when the
room is ready on the arrival day (worked out when a stay's dates are next
moved, so a stay made before the update has no arrival message unless its
arrival moves), the box for offers by text (unticked), a guest's mobile
(empty for a guest already there), a text's result code on the messages, the house's *Text guests*
switch (on) and *Arrival message, hours before* (24), and a room type's own
lead (empty). The arrival email starts going to new stays at once, under
*Email guests*. Nothing is dropped, renamed or rewritten, and nothing is
written in the text consent log: no guest of 0.3.3 was ever asked. The
update asks you to allow one new thing on the guest site, the box for texts,
and gives the manager the texts guests send back.

**Moving from 0.3.2.** 0.3.3 updates a 0.3.2 install in place — update
Adminium to 0.3.62 first, then the app. The update adds empty columns for
paying online — on the settings (what is asked of a guest who books, nothing
by default; refunds in time automatic), on the stays (what is paid and given
back online, all of it nothing on a stay that was there) and on the payments
(Adminium's own reference, the service, a refund's link and state) — one
more state for a stay waiting for its payment, one more way to pay
("Online") and one more reason a stay was cancelled ("Not paid in time").
Nothing is dropped, renamed or rewritten: every stay's total, paid and
balance are the cents they were. The update asks you to allow the guest site
to read what was paid online on their own stays, and two more ways to
reserve (paying as they book); and it gives the manager role "may refund
online payments", which the review shows. Payments stay off until someone
switches them on.

**Moving from 0.3.1.** 0.3.2 changes no table: it updates a 0.3.1 install in
place — update Adminium to 0.3.49 first, then the app. A house may then
install the desk once per database: each install's screens open at their own
address and say which install they are on every call, so a second
database's desk reads and writes its own house.

**Moving from 0.3.0.** 0.3.1 updates a 0.3.0 install in place — update
Adminium to 0.3.38 first, then the app. The update adds a guest's whole name
(worked out from the two names they have), their language and their yes to
the house's news (no for everyone already there), and the tick a reservation
was made with. Nothing is dropped, renamed or rewritten, and nothing is
written in the consent log: no guest of 0.3.0 was ever asked. From 0.3.1 the
reservation asks "Email me news and offers", unticked; a tick is kept in
Adminium's consent log for the guest, and every email the house sends about a
reservation is service mail, which the do-not-email list never stops. The
update asks you to allow one new thing on the guest site: that tick.

**Moving from 0.2.x.** 0.3.0 updates a 0.2.x install in place — update
Adminium to 0.3.20 first, then the app. The update adds one table (a code
typed on a reservation), new empty columns on reservations, their extras and
payments, and one more way to pay ("Gift card") in the payments' list. Nothing
is dropped, renamed or rewritten: every reservation, payment and total is the
row it was, to the cent, and a reservation that has checked out or been
cancelled is never priced again. Nothing new shows until an add-on is
connected. The update asks you to allow one new thing on the guest site: a
code sent with a reservation.

Three things to know once an add-on is connected:

- *Inventory.* Link each room type to a kit (Inventory → Kits and links); a
  kit line that moves linen names where it goes, and the link or the line
  names where it is kept. Inventory's own sample has a "Room turnover" kit,
  and this app's sample links the four room types to it. A check-out is never
  stopped because something is short — the stock manager finds it under "to
  check". While Inventory is switched off for the house (or
  updating), a guest is checked out all the same; what was linked is caught up
  afterwards.
- *Offers & gift cards.* A code is typed when the reservation is made, and at
  no other time; moving a booked stay's dates prices it again under the same
  offer. Cancelling gives a limited code's use back; a no-show keeps it. While
  Offers & gift cards is switched off for the house (or updating),
  reservations are taken at the plain price; a code is refused rather than
  dropped, and a gift card pays nothing until it is on again.
- *Before disconnecting Offers & gift cards*, give back any gift card money
  that is to go back: afterwards the desk has no "Give back to the card", and
  what a card paid stays on the folio as a payment.

**Coming from 0.1.x?** 0.2.0 is a different app on new tables, and it cannot
update a 0.1.x install in place. Uninstall 0.1.x first (its tables stay unless
you choose to drop them), then install 0.2.0. Nothing is carried over from the
old tables.

## This app's words

Every word the app shows is in `translations/`, the folder Adminium reads from
0.3.99 (format `adminium-translations/1`), in eight languages: English (US),
German, French, Danish, Czech, Arabic (Egypt) and Chinese (Simplified and
Traditional). On a server, the people who run it can change any of these
words, add a language of their own, and switch one off; the app reads what
they wrote over its own words, offers the server's languages on the desk and
on the guest site, and shows English for a word nobody wrote in a language.
Adminium is updated first: an older one never names a change, and the app's
own words stand.

- **A screen writes English.** `tr("Take a booking")`: the sentence is what the
  screen says, and the folder keys it by its words, `house.take-a-booking`
  (with six characters of its hash when two sentences would share a key). The
  English file of its part says which sentence each key is, and the app reads
  it the other way round.
- **The parts.** A sentence only the desk says is in `translations/staff/`,
  one only the guest site says in `customer/`, and one both say in `shared/`,
  beside the sidebar's words (`chrome.*`, written into `surface.json`) and the
  website demo card's (`demo.*`, written into `demo.json`). `manifest/` holds
  the dashboard's labels for this app, keyed by their English. A guest's build
  carries `customer` and `shared` and nothing of `staff`.
- **A new sentence.** Write it in the screen and run `npm run words`: it is
  given its key, in the part of the side that says it, and each language lists
  as partial until its file has the words. A sentence no screen says any more
  leaves the folder. `npm run words -- --check` says whether the folder is in
  order, and the tests run it.
- **Changing a word.** Edit it in its language's file and run `npm test`.
  Changing an English sentence makes it a new sentence: write it again in each
  language. The build writes `manifest.json`'s labels from
  `translations/manifest` (`npm run manifest`), and a test fails when the two
  differ.
- **Plurals.** A sentence that counts is written `{n} night|{n} nights`: one
  form for each of the language's plural categories as `Intl` names them, in
  the order zero, one, two, few, many, other. English, German and Danish take
  two forms, French three, Czech four, Arabic six and Chinese one.
- **Locked words.** The sentences beside the boxes a guest ticks ("Email me
  news and offers from …", "Text me about my stay", "Text me offers from …"
  and the lines under them) are listed in `locked` in
  `translations/index.json`: Adminium's consent logs keep them with each tick
  as the wording agreed to, so no server may change them in the eight
  languages the app ships.
- **The legal words.** "Book and pay" and "No right of withdrawal" are the
  legal kit's, locked in its eight languages. In a language the server added
  they read the words written there for the kit, else the English; "How your
  contract is made" reads English there.
- **The e-mails' words** stay in `src/manifest/email-words.ts` and
  `email-pay-words.ts`, written into `manifest.json` with the e-mail templates,
  in the eight languages.
- **Checking it.** `adminium words check .` reads the folder as a server does;
  `src/i18n/translations-folder.test.ts` runs a copy of the server's reader
  over it.

`npm run words` is the shared app kit's `adminium-app words`
(`@adminiumjs/app-kit`). `scripts/words/config.mjs` says which files are which
side's and which sentences are locked, and `scripts/words/sentences.mjs` is
this app's own reader of the screens' sentences.

## Local development

```bash
npm install
npm run dev
```

Then open the URL Vite prints (default http://localhost:5173): the demo, with
the house's guest site and desk on a browser-only Adminium of their own.

| Script | What it does |
| --- | --- |
| `npm run dev` | Start the Vite dev server (the demo). |
| `npm run build` | Type-check and build to `dist/`. |
| `npm run build:demo` | Build the website's demo, at base `/demo/hotel-reservations/app/`. |
| `npm run build:surface` | Build the two sides Adminium serves (`dist-surface/`). |
| `npm run manifest` | Write `manifest.json` from `src/manifest/`. |
| `npm run sample` | Write the sample (`seeds/hotel.sample.json`) from `src/sample/wren-house.ts`. |
| `npm run words` | Give each new sentence the screens say its key in `translations/`, in its side's part (`-- --check` only checks). |
| `npm test` | Run the suite. |
| `npm run e2e` | Walk the demo in a browser: every screen in light, dark, Arabic and on a phone, swept by axe. |
| `npm run visual` | Screenshot every guest state, each skin and the Skin pane against the Linux baselines (`e2e/visual/`), swept by axe. |

`manifest.json` and the sample are written from the typed modules in
`src/manifest/` and `src/sample/`; edit those and run the script. A test fails
when the two disagree.

### The three-engine contract

With a built Adminium checkout beside this one, the suite also installs the app
on SQLite, Postgres and MySQL and drives every write through the app's own
doors — the guest's and the desk's — including the races (one room to one of
two desks, one check-in of two, the last room sold once). With a built add-ons
checkout too (`ADD_ONS_REPO`) it runs the codes, vouchers, gift cards and
linen, and the house with the add-ons away or unable to answer; and with the
released package of the version in service (`CONTRACT_FROM_TARBALL`) and a
build of the Adminium it was released for (`CONTRACT_FROM_ADMINIUM`), the
update of a live install, row for row:

```bash
ADMINIUM_CONTRACT=1 ADMINIUM_REPO=../adminium npx vitest run src/contract
```

## Project structure

```
manifest.json  what Adminium installs (written from src/manifest/)
translations/  every word the app shows, in eight languages, by part
seeds/         the sample, written from src/sample/
src/
  manifest/    the tables and their rules, the pages, the roles, the guests'
               doors, the emails, the folio and receipt, the Overview
  sample/      Wren House's Tuesday, as one checked source
  app/         the controller, the values each screen draws, the desk's actions
  view/        the guest site, the desk, and the sheets over them
  data/        the doors into Adminium: the guest's (public API) and the desk's
  demo/        the browser-only Adminium the demo runs on, and its moments
  legal/       the law's fixed lines, from Adminium's legal kit
  i18n/        the reader of the app's words, and the languages it offers
  contract/    the three-engine contract
  testing/     the product's manifest validator, vendored for the tests
e2e/           the browser walk (Playwright + axe); visual/ the screenshots
skin-contracts/ every released skin contract (1.0, 1.1, 1.2, 1.3, 1.4)
skins/         fernlight, an example skin package
public/fonts/  self-hosted fonts (woff2) and their OFL texts
```

## License

[MIT](LICENSE) © 2026 Hotel Reservations. A demo shipped with Adminium.

## Building on this app with a coding agent

The Adminium skills teach Claude Code, Codex and other agents to build and change an app:
`npx skills add Adminiumjs/skills` — https://github.com/Adminiumjs/skills
