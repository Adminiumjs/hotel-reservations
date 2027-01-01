# Changelog

What changed in each release of Hotel Reservations, for the house that runs it. Earlier releases are described
under "Installing it" in the README.

## 0.3.17 (January 2027)

**Needs Adminium 0.4.34 or later**: update Adminium first. It updates a 0.3.16 install in place and keeps every row.
Folios, payments and prices stay as they were.

- **Points to check.** Adminium lists, in Studio beside your legal texts, 27 matters where the law or the tax office may
  ask something of a hotel: what the app does, why it can matter, and what we chose. Each says whether to ask a lawyer or
  a tax adviser, and for which countries it is. In eight languages.
- **Guests who pay online are told what a late cancellation keeps, before they pay.** The Reserve page and the
  confirmation said that cancelling costs nothing, although a payment made online stays with the house after a late
  cancellation or a no-show. They now say what you keep, and that the guest gets the difference back if they show that
  you lost less. Look at it once if you take payments online.
- **The e-mails say the same.** For a guest who paid online or is paying, they no longer begin with "Cancelling costs
  nothing": they name the time until which cancelling is at no charge, or say that it is over. An e-mail about a late
  cancellation or a no-show no longer shows "Nothing is charged" in the inbox when you keep a payment.
- **A guest who pays later by a pay link is told by you.** The link does not say what a late cancellation keeps; where you
  copy it, the app reminds you to tell them.
- **"Email the folio" works after the guest has left.** Adminium refused it, because a finished stay was locked. The
  folio is sent again, and everything else on a finished stay stays locked. A booking that has not arrived or was
  cancelled gets no settled folio.
- **A company and its address on the folio.** Write them while you take or change a booking, or after the guest has left.
  The folio from Invoices & Receipts prints them above the lines. They stay on a past folio when a guest's own data is
  erased, as the name and the sums do.
- The README says what goes on while Inventory or Offers & gift cards is switched off.

## 0.3.16 (December 2026)

**Needs Adminium 0.4.0-rc.8 or later**, as 0.3.15 did. It updates a 0.3.15 install in place and keeps every row.

- The app no longer draws a beer or a wine glass. A charge, a note or a skin that uses either icon name shows a plain cup.

## 0.3.15 (December 2026)

**Needs Adminium 0.4.0-rc.8 or later**, as 0.3.14 did. It updates a 0.3.14 install in place and keeps every row.

- The sample house no longer sells alcohol: a pot of tea, a jug of lemonade and a picnic basket took the place of the
  wine and the ale, at the same prices. Your own list of charges, and sample data already added, stay as they are.

## 0.3.14 (December 2026)

**Needs Adminium 0.4.0-rc.8 or later**, as 0.3.13 did. It updates a 0.3.13 install in place and keeps every row.

- Licensed under MIT from this version (earlier versions stay AGPL-3.0); built on Adminium's MIT packages 0.4.4.

## 0.3.13 (December 2026)

How new reviews go out, why one waits, and Delete. **Needs Adminium 0.4.0-rc.8 or later**: update Adminium first. It
updates a house on 0.3.12 in place and keeps every row: stays, guests, reviews, your Landing pages, the legal texts
and the skin stay as they were, and a review waiting before the update stays waiting.

### Updating

1. **Every house checks each new review first**, updated or new, as 0.3.12 did. No starting settings row can be
   written for a new house (its name, address and phone are the owner's own), so a new house starts as an updated
   one. The Reviews screen offers "Publish at once, hold flagged ones" once, in a note.
2. **Adminium asks before it updates** to let the guest site read how new reviews go out, so the review page can say
   what happens to a review. Allow it in the dashboard, or the update stops.
3. **Forms & surveys already on this server for another app?** Press **Connect** on this app's page (Studio › Apps ›
   Hotel Reservations) and allow what it asks, or the desk shows no Reviews screen and the guest site no reviews.
4. **New columns only.** The settings gain how new reviews go out and when its note was answered; nothing is removed
   or changed.

### How new reviews go out

- **Three ways, on the desk's Reviews screen** (a manager's): **Check each one first** (every review waits for a
  manager), **Publish at once, hold flagged ones** (a review goes on the guest site as it is sent; one Adminium's filter
  flags waits), or **Publish at once, no filter**. Web and e-mail addresses are refused in every way. A change applies
  to reviews sent after it.
- **Why a review waits.** A waiting review says what the filter found: abuse, a web address, a phone number, the same
  words as another guest's review, or shouting. While each is checked first, that is advice for whoever publishes.
- **"How was your stay?" says what will happen**, from the house's settings: read first, on the site now, or only for
  the house. After sending, it says whether the review is on the site or will be checked first.
- **"Show reviews on the guest site" off** now means Adminium serves no review and no stars through the site's key,
  and publishes none. A review sent while it is off can never be published.
- **Delete, for good.** Adminium's Super Admin and Admin can delete a review with a reason from the same list as
  Hide (never for its stars). It can't be undone: the review leaves the stars and the count, and its stay can't be
  reviewed again. The house's manager can hide a review, not delete it.
- **On the guest site** the reviews keep the Latin digits the house's other figures use, in Arabic too.

## 0.3.12 (December 2026)

The house can ask a guest for a review after their stay, by e-mail, with one reminder. On **Adminium 0.3.99 or
later**, as 0.3.11. It updates a house on 0.3.11 in place and keeps every row: stays, guests, your Landing pages, the
legal texts and the skin stay as they were.

### Updating

1. **Asking starts off**, after the update and on a new install alike. Nobody is asked until a manager turns on
   **Ask guests for a review** on the desk's **Reviews** screen (or in the house's settings in the dashboard). A stay
   from before the update is never asked, even when it checks out after.
2. **Forms & surveys keeps the reviews.** The update suggests it (1.0.34 or later). Without it the house sends no
   review e-mail, and the guest site shows no reviews.
3. **Adminium asks before it updates.** The manager role may read the guests' reviews and their totals in Forms &
   surveys, and publish, hide and answer them. The guest site may read whether the house asks for reviews and shows
   them, and its link on a review site, and a reservation may carry the guest's "Don't ask me to review this stay".
   Allow them in the dashboard, or the update stops.
4. **New columns only.** Stays and the settings gain the review's columns; nothing is removed or changed.

### Asking for a review

- **One e-mail the day after a guest leaves**, at 10:00: "How was your stay?", five stars to tap and a button to write
  a review. **One reminder four days later**, only while no review came. In the app's eight languages.
- **Who is asked:** a stay with a guest account, reserved on the guest site, or taken at the desk with **Told about
  the review e-mail** ticked (the desk reads the guest a sentence first; the tick is offered only for a guest the
  house knows, and only as the booking is made). Never a stay whose guest said no.
- **Saying no.** The reservation shows "Don't ask me to review this stay", with a line saying the house will ask.
  Every review e-mail carries a way to say no: Adminium's stop link, or where it can make none, the house's address
  to write to.
- **"How was your stay?"** is the page the e-mail's link opens: the stars, an optional title, the words, the name a
  published review shows ("Agnes P."), and what happens to it. After sending, every guest is offered the house's
  page on a review site where the house gives one, whatever the stars.

### Showing reviews

- **Nothing is published by itself.** A review waits on the desk's **Reviews** screen until a manager publishes it,
  and only while **Show reviews on the guest site** is on. A review sent while it was off stays with the house.
- **The Reviews screen** (a manager's): waiting, published and hidden; Publish, Hide with a reason (abusive, names
  another person, not about us, looks fake, the author asked) and Reply; the two switches and the "Review us on
  Google" link.
- **On the guest site:** a room type's page shows its published reviews once it has one, and `/reviews` lists them
  all, newest first, with the house's replies.
- **The skin contract is 1.5.** It adds the reviews' route and their two screens, which a skin dresses only around
  (header and footer). A skin written for 1.0 to 1.4 works unchanged.
- The sample privacy notice says the house may e-mail a guest after a stay to ask for a review, and what a published
  review shows.

## 0.3.11 (December 2026)

On **Adminium 0.3.99 or later** (0.3.10 needed 0.3.98): update Adminium first. It updates a house on 0.3.10 in place,
changes no table and asks nothing new: stays, your Landing pages, the legal texts and the skin stay as they were, and
every screen says what it said before.

- **Change the app's words on your server.** In Studio › Translations you can change any word the desk, the guest site
  or the dashboard shows for Hotel Reservations, for this install or for every install, and the change stays across
  updates.
- **Your server's languages on the app's screens.** A language your server adds is offered in the guest site's
  language menu and followed on the desk. Until its words are written there, they read in English.
- **The words beside the boxes a guest ticks stay as shipped.** "Email me news and offers", "Text me about my stay",
  "Text me offers" and the lines under them cannot be changed in the app's eight languages: Adminium keeps them with
  each tick as what the guest agreed to.
- **"Book and pay" and "No right of withdrawal"** stay the legal kit's own words in its languages. In a language your
  server adds they read the words written there for the kit, else English.
- **Counted words in French and Czech** are written with every form the language has (French three, Czech four). Each
  number reads as it did.

## 0.3.10 (December 2026)

On **Adminium 0.3.98 or later** (0.3.9 needed 0.3.96): update Adminium first. It updates a house on 0.3.9 in place,
changes no table and asks nothing new: stays, your Landing pages, the legal texts and the skin stay as they were.

- **Visit counting.** The guest site tells Adminium which screen a guest is shown (home, rooms, a room type, the
  booking form and the rest, by the names the app gives them), and Adminium counts it on the Visitors tab where you
  turn visit counting on. Nothing is sent while the site loads, behind the gate, on a page that is not there, or from
  the desk.
- **Room types are counted as looks.** Opening one room type's page counts as a view of that room type ("Room types"
  on the Visitors tab). Lists, stays, payments and a guest's details are never counted.
- **The visit banner and a "Visit counting" link.** Where Adminium asks guests first, the guest site shows its banner
  once. Where Adminium counts more than page views, or holds a guest's answer, a "Visit counting" link sits in the
  legal band beside your legal pages (under the page when none is written).

## 0.3.9

On **Adminium 0.3.96 or later** (0.3.8 needed 0.3.93): update Adminium first. It updates a house on 0.3.8 in place,
changes no table and asks nothing new: stays, your Landing pages, the legal texts and the skin stay as they were.

- **Landing pages in the site page format.** The guest site asks Adminium for the pages you make with Landing pages in
  the new site page format, and draws them with the renderer Adminium draws its own pages with. A server that still
  sends the older page format is drawn as before, so your pages keep showing whichever one Adminium serves.
- **The skin contract is 1.4.** It only says the guest site takes its pages in the site format (kit 1.3). A skin
  written for 1.0 to 1.3 works unchanged, and a skin's own pages may now be written in the site format too.
- A page may show any of the site format's icons, the arrows, menu, search, bag, cutlery, coffee, scissors, camera,
  music, gift, home and info among them.

## 0.3.8

On **Adminium 0.3.93 or later** (0.3.7 needed 0.3.89): update Adminium first. It updates a house on 0.3.7 in place,
changes no table and asks nothing new: stays, the legal texts, the skin and your words stay as they were.

- **Skins that use only the published contract may be under any licence.** The licence says so now in plain words
  (AGPL section 7 permission). The files of the skins built into Hotel Reservations are MIT, so a copy may reuse them.
- **The Skin pane says who chose the skin.** When a skin package is worn, or was chosen by the server's admin for
  every hotel, the pane names it and, for people who may manage add-ons, links to Studio, Skins.
- **The skin contract is 1.3.** The contract's button follows the guest site's corner radius.
- **The built-in looks are listed in the skin contract** (House, Editorial, Soft, Postcard), so a copy of Hotel
  Reservations can be asked to wear one by name for a single visit. Nothing is stored by that.

## 0.3.7

A small release after 0.3.6, on **Adminium 0.3.89 or later** (0.3.6 needed 0.3.88): update Adminium first. It updates
a house on 0.3.6 in place. This is product research, not legal advice.

### Updating

1. **Update Adminium to 0.3.89 or later first**, then the app, and every copy of it on one server back to back. The
   add-ons stay where they were.
2. **Adminium asks before it updates**: a guest moving their dates may now send the version of the legal texts their
   page showed. Allow it, or the update stops.
3. **Nothing in the database changes**, and the guest site looks as it did.

### Legal texts

- **The terms are needed only while the guest site shows the EU's consumer parts.** The legal notice and the privacy
  notice are still needed wherever the house is. A house outside the EU is no longer told by Studio and Today that
  its terms are missing.
- **New dates are accepted under the texts the page shows.** Moving a stay's dates is a new duty to pay, pressed on
  "Book and pay" as in 0.3.6; now the stay also records the version of the legal texts the guest saw when they
  pressed it, with the moment again (Adminium 0.3.89). A stay never goes back to an older version. If the house
  publishes new texts while the guest is moving their dates, nothing is changed: the sheet says "Our legal texts
  changed while you were changing your dates. Nothing is changed yet: read them as they are now, then press “Book
  and pay” again."

### The Skin pane

- **Adminium's sidebar offers the Skin row only to who may change the house's settings** (the manager). Before, a
  dashboard role that may open the desk but not change the settings saw it too, and was told "The skin is a manager's
  to set." when they opened it; that line stays for anyone who opens the pane by its address. The front desk and
  housekeeping open the desk's own screens, whose sidebar always showed Skin to the manager alone.
- The House skin now names its own second accent (its words' colour), so the pane's thumbnail shows it as the
  skin's own rather than borrowing the text colour.

### For developers

- The contract button's lock icon keeps its own corners through the skin kit (0.3.89) rather than a reset of the
  app's own.

## 0.3.6

Your legal texts kept **in Adminium**, for this house, as numbered versions, and a guest site you can dress: three
built-in skins, your own colours and faces, the home page's sections in your order, an announcement, your Landing
pages and customer surfaces. It needs **Adminium 0.3.88 or later** (0.3.5 needed 0.3.76): update Adminium first. It
updates a house on 0.3.5 in place. This is product research, not legal advice: the legal texts are your own, and the
app writes none of them.

### Updating

1. **Update Adminium to 0.3.88 or later first**, then the app. The add-ons stay where they were (Invoices & Receipts
   1.0.6, Inventory 1.0.9, Offers & gift cards 1.0.10 or later).
2. **Update every copy of the app on one server back to back.** Adminium hands every copy the newest guest site it
   holds, so a copy still on 0.3.5 is already shown this one. It keeps reserving as it did (the house's own look, no
   legal band, nothing new sent with a reservation), and it looks and reads as this release only once it is updated
   too.
3. **Adminium asks before it updates.** The manager role may now write this house's legal texts in Studio (and no
   other house's), the guest site may show your logo, your skin and its settings (on every customer surface, so a
   closed one can still name the house), and a reservation may carry the version of the legal texts the guest saw.
   Allow them, or the update stops.
4. **There are no legal texts to import.** 0.3.5 kept none of its own, so the update copies nothing: **Studio › Legal
   texts** lists the legal notice, the privacy notice and the terms as missing, and the desk's **Today** tells a
   manager so ("Your guest site has no terms yet.", "Write them in Adminium: Studio › Legal texts."). Until you
   publish them, the guest site links none of them, and a page reached by its address says "Wren House has not
   written this page yet." (your house's name). Reservations go through meanwhile. The business named on the texts is
   your house's name, address, e-mail and phone from Settings until you name it in Studio.
5. **The guest site looks as it did.** The skin stays **House**, the site's own; the home page shows its sections in
   their usual order; there is no announcement; every new setting is added empty. Two things are new on the Reserve
   page whatever you choose: the folded "How your contract is made" above the total, and "Read our Terms and Privacy
   before you book." once those texts exist.
6. **Check your own texts.** If you edited a confirmation e-mail (*Reservation made*, *made at the desk*, *paying
   online*) in Adminium and it lacks one of the new legal blocks (the terms and their version, the no-withdrawal line,
   "keep this e-mail"), Adminium adds the app's own block at the end of the mail it sends; your edited copy stays as
   you wrote it. Every e-mail's foot now names the business as Adminium keeps it for this house.

**What the update adds.** Columns only; nothing is dropped, renamed or rewritten, and no figure moves:

- Settings: the logo, a tagline, the accent (light and dark), the skin, and your theme over it (a second accent, the
  page and surface colours, each light and dark; the heading and text faces; the corners; the home page's sections;
  the announcement, its link and its link's words; the footer's contact lines and links). All empty.
- Reservations: the version of the legal texts a stay was made under, when the guest accepted them, and whether the
  version was assumed. Empty on every stay already there: a stay made before the update keeps no version.

### Your legal texts live in Adminium

- **You write and publish them in Studio › Legal texts**: a legal notice, a privacy notice and terms, each needed
  wherever the house is. A published version is locked. A stay on set dates carries no right of withdrawal, so there
  is no withdrawal information and no "Cancel a contract" in this app.
- **Each reservation keeps the version** of the texts the guest saw when they pressed "Book and pay", and its
  confirmation prints that version's terms with "The legal texts that apply are version N." and when the guest
  accepted them, never a text published since. A stay made at the desk takes the newest version.
- **If you publish new texts while a guest is reserving**, the press within two hours still reserves under the texts
  the page showed; after that nothing is reserved, the page reads the new texts and says "Our legal texts changed
  while you were reserving. Nothing is reserved yet: read them as they are now, then press “Book and pay” again."
- **The legal band** ("Legal", under the footer on every page of the guest site) links each text once it is written,
  and each opens on its own page (`legal/terms`, `legal/privacy`, `legal/legal-notice`) with its headings, lists and
  links; "Back to reserving" when it was opened from the Reserve page.
- **"How your contract is made"**: the steps from looking to a confirmed stay, in every language the site speaks,
  folded above the total on the Reserve page and open on the terms page. It says the confirmation e-mail carries the
  contract only while the house e-mails its guests.
- **The fixed legal lines come from Adminium's legal kit**, one source for every app: "Book and pay" ("Zahlungspflichtig
  buchen" in German) and "No right of withdrawal: a stay on set dates", in the same words as 0.3.5.
- **The confirmation e-mails** (*Reservation made*, *made at the desk*, *paying online*) carry the terms of the
  stay's own version, the version and when it was accepted; in the EU also the line to keep the e-mail and the
  no-withdrawal line.

### The button that books

- **Changing the dates is a "Book and pay" press now.** New dates price the stay again, and the guest owes the new
  total, so both presses of the change-the-dates sheet are the same locked button as on the Reserve page, with the new
  total beside it, never on it, and the no-withdrawal line under it in the EU. The stay keeps the legal version it was
  reserved under.
- The button stays reachable with Tab while it can't be pressed yet, and says why; while a reservation is sent it
  keeps the focus and a screen reader hears that it is working. Its face, shape and words never change; its colour
  follows the skin's accent, or yours.

### Skins

- **Settings › Skin** chooses the guest site's skin: **House** (the site's own, as before), **Editorial** (a
  magazine's ruled pages), **Soft** (rounded, on a sage ground) or **Postcard** (the house's own: stamps, a postcard
  beside the hero, the rooms as postcards, a guest-book footer, and a postmark beside the stay on the Reserve page, the
  confirmation and a guest's reservation). Each reads in light and dark, on a phone and in Arabic.
- **Your name, logo and accent.** Settings take a logo (shown in the bird's place), a tagline under the name and an
  accent colour, light and dark. Left empty, the site shows its own bird and navy.

### The Skin pane

On the desk, **Skin** in the sidebar (a manager's; anyone else is told "The skin is a manager's to set."): what guests
see of the site, set without a build of your own. Nothing changes for guests until you press **Make it live** ("Live.
Guests see it now."); **Preview** opens the guest site in a new tab with your unsaved changes, marked "Preview: not
live", with Make it live there too.

- **The skin**: House, Editorial, Soft or Postcard, each thumbnail drawn in your colours, faces and corners.
- **Colours**: the accent, a second accent, the page background and the surface, each a light value and an optional
  dark one. A colour that would make text hard to read is shown as a nearby one that keeps it readable, and the pane
  says so ("Shown as #… so text stays readable.").
- **Faces and corners**: headings and text from the chosen skin's own faces, Manrope or the device's own; square,
  slightly rounded or round corners.
- **Home page sections**: the hero, the house, the morning, finding us and the rooms, in your order, each shown or
  hidden. The search stays right under the hero, or comes first when the hero is hidden. The house's own look draws
  no rooms section on the home page; the built-in skins do.
- **Announcement**: one line above the header on every page, with an optional link to the rooms, Find us, a guest's
  reservation, the gift card balance, or an https: or mailto: address.
- **Footer**: your own contact lines (shown in place of the "© year · address" line) and links to your pages on
  Instagram, Facebook, Pinterest, LinkedIn or Mastodon (https: only).

A field that can't be saved keeps **Make it live** off, and the bar names it. Preview opens the site at its own
address with a one-time number after `#`, never in the address a server sees; the values stay in that tab. A copy of
the app not yet updated says "Update Hotel Reservations to choose a skin and its colours here".

### Your own skin package

Attached to Hotel Reservations in Studio › Apps, a package is worn in place of the built-in skin, for that copy of
the app only. One that does not fit the site or breaks a rule (a remote picture, a script, hidden controls, text that
can't be read) is not worn: the site keeps its own look, and Studio says why. `?skin=off` on the site's address shows
it without the package. Your colours and corners still apply over a package, held to its own colours; its faces
stay. On every page that prices or reserves (a room type's page, the results, Reserve, the confirmation, a guest's
reservations, sign-in, the gift card balance, the legal pages) a package draws only the header and footer; the
button that books, the total, the legal band and the reserving lines are always the site's own. `skins/fernlight/` is
an example package.

### Landing pages and customer surfaces

- **Your Landing pages inside the site.** With the Landing pages add-on attached to Hotel Reservations and switched
  on, each live page shows at `/pages/<its address>` inside the site's header and footer, in the skin it wears, and the
  nav and the footer list them (in the order Adminium lists them). A draft, a page switched off and an address nobody
  made show the site's own "That page is not here". Without the add-on nothing changes.
- **Customer surfaces** (set on the app's page in Studio): the guest site on its own domain, for everyone, for guests
  who sign in, for the guests you invite, or switched off. Switched off: "This site is closed", with the legal pages
  still open. For guests who sign in: "Wren House keeps this site for its guests. Sign in with your e-mail address to
  see it." above the site's own sign-in. Someone signed in whom you have not invited reads "This site is for invited
  guests", who is signed in, "Write to Wren House" and "Sign in with another address". Behind any of these the nav,
  the announcement and your Landing pages are gone, and the legal band stays. A sign-in link for another of your
  surfaces, opened here, goes to that surface. A surface whose key was taken back shows only that the site is
  closed.

### Easier to read and to use

- Every field, select, code box, choice and switch has an edge that reads at 3:1, in light and dark.
- Words on pictures read at 4.5:1: the hero's line and the Find us label sit on a darkened foot of their picture, and
  a room type that is full keeps its chip readable on its faded tile. The hero and the Find us map are a little darker
  at the bottom.
- The desk's top bar (its search and your name) is a landmark for screen readers.

### Fixed

- **Two copies of the app on the dashboard's host no longer share a guest's sign-in.** At
  `/apps/hotel/<name>/customer/` each copy keeps its own signed-in guest, reservation link and payment under way. The
  site at its bare address or on its own domain keeps what guests had.
- The desk unticking "Text me about my stay" on a stay with no guest account behind it is kept in the consent log
  (Adminium 0.3.77 and later; on 0.3.76 only the tick given as the booking was made was).

### For skin authors

The site's skin contract is **1.2** (`public/skin-contract.json`; packages written for 1.0 and 1.1 keep working).
Slots: `header`, `footer`, `home.hero`, `home.story`, `home.morning`, `home.visit`, `home.rooms`, `room.card` (a room
type: its name, code, sleeps, how many there are, their floors and numbers, the from price and what it has) and
`announcement` (1.2: `text`, and `link` with `label` and a checked `to`), drawn above the header on every page but a
rules page. The footer carries the legal links read-only (1.1) and gains the optional `lines` and `social` (1.2).
Free pages: home, rooms, Find us, not found and your pages (`page`, links to them are `page:<address>` routes); every
other page, the legal pages (1.1) and the gate (1.2) included, is a rules page, where a package draws only the header
and footer. A room type's own colour is not given to a skin.

### Known limits

- Changing a stay's dates keeps the legal version the stay was reserved under: Adminium records the version once, as
  the stay is made.
- The demo's sample legal texts are English in every language, and say they are samples.

## 0.3.5

The law for a room booked online, in force. This is product research, not legal advice: have the wording checked
for your country.

### What your guests now see

- **The button that books says "Book and pay"**, in every language the site speaks ("Zahlungspflichtig buchen" in
  German), whether the guest pays now or at the desk: booking makes a duty to pay either way. It says the same when
  the price changed since the guest looked. The total stands just above the button. What is paid now stands in the
  guest's choice ("Pay €185.30 now" / "Pay at the desk"), never on the button.
- **"No right of withdrawal: a stay on set dates"**, above the button and in the confirmation e-mail, while your
  house sells to guests in the EU: your country is in the EU, or not set yet, or you switched *Sells to consumers in
  the EU* on in Settings. Your own cancellation rules (free until your notice, then marked late) stay exactly as they
  are; the law's line is a different thing.
- **Prices marked once on each list**: "Prices incl. VAT" (your own tax name) when your prices include VAT, and
  "Prices before VAT" in the EU while they do not yet. Outside the EU, nothing changes.
- **Prices that include VAT**: the guest pays the prices you typed, and the VAT inside the total is shown under it
  ("incl. MwSt. (7%)") on the site, at the desk and in the confirmation. The folio's subtotal is the amount before
  tax, so subtotal, tax and total add up.

### What you must do after updating

1. **Update Adminium to 0.3.76 or later first** (no change from 0.3.4), then the app.
2. **Set your country** in Settings, *The house's country* (two letters: DE, AT, FR …). Until you do, the EU parts
   show. The desk's Today asks a manager for it.
3. **Check your prices.** Nothing about your prices changes on the update: every rate, extra and charge and every
   reservation is worked out exactly as before, with the tax added on top. On the desk's Today a manager is asked:
   - **"My prices already include VAT"**: your prices stay as they are; from now on they are read as including it.
   - **"Convert my prices"**: shows every price (room rates, rate rules, extras and charge items, offered or not),
     what it is now, your tax rate and what it becomes with the tax inside, rounded to the cent; nothing is written
     until you press *Convert*. A conversion that stops half way is finished from Today, and never converts a price
     twice; a price you changed by hand in between is left as it is.
4. **Reservations made before you convert keep their totals.** Moved to other dates, or given an extra or a charge at
   a converted price later, they never pay the tax twice: the VAT inside the new price is taken out first, and the
   tax added on top as the reservation was made. A folio may then show one line, "Tax already in later prices".
5. **Edited e-mail templates**: if you changed the confirmation e-mails (*Reservation made*, *made at the desk*,
   *paying online*), they do not get the new lines. Reset them, or add the no-withdrawal line and the VAT line by
   hand.
6. **Several copies of the app on one server**: update them back to back. A copy still on 0.3.4 keeps booking with
   the new guest site (it sends nothing new), but shows none of the EU parts until it is updated.

A house set up fresh on 0.3.5 in the EU starts with prices that include VAT; Today asks it once whether that is
right, so a later change of country never turns the prices over unseen.

### What the update adds

Columns only; nothing is dropped, renamed or rewritten, and no figure moves:

- Settings: *The house's country*, *Sells to consumers in the EU* (empty), *Prices and VAT* (empty: your answer),
  when the house was set up (empty on a house from before), a conversion in progress (empty), and two values
  Adminium works out (whether the EU parts show; whether prices include VAT: no, on a house from before).
- Room types, rate rules, extras, charge items: whether the price was typed with VAT inside (no, on every row there).
- Reservations, their extras, charges and nights not stayed: whether their prices are read with VAT inside (no, on
  every row there) and the figures that take VAT out of a price typed with it on a reservation that adds tax on top
  (nothing, on every row there).

### Known limits

- A reservation made before you converted and moved to other dates afterwards: its printed folio (Invoices &
  Receipts) lists the nights at the converted rates and the amount before tax under them; the line "Tax already in
  later prices" shows at the desk and on the guest's reservation page, not on the printed folio.
- On such a reservation, the extras' share of a credit for nights not stayed is taken at what the extras cost a
  night, whatever way their prices were typed.

### Not in this release

The legal notice, privacy and terms pages on the guest site, and owner-written terms in the e-mails, come with the
legal-texts work in a later release.
