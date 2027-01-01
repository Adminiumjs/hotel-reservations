# Declared diffs: what the skin seam moved on purpose

The baselines under `__screenshots__/linux/` are Hotel's guest side as it is
in 0.3.5 (the default look). A later step that moves pixels on purpose is
listed here, with what moved and why; a state not listed as moved must still
match its baseline. Linux baselines are made again in the Playwright image
(`mcr.microsoft.com/playwright:v1.62.1-noble`) only for the steps below.

## 1. The skin seam: no pixel moved

The guest side moved onto the shared token set (`src/app/tokens.css`): every
radius, type size, weight, face and colour of the guest screens' inline styles,
`house.css` and the values bags now reads a token (`src/app/sheets.test.ts`
guards it). One literal, one name, the same value: a size or corner off a
step is the step plus an offset (`calc(var(--text-xs) + 0.5px)`), so no two
values were merged. Proven on the Mac with a zero-tolerance compare against the
A0 baselines (`maxDiffPixels: 0`, `threshold: 0`): 93 of 95 identical, two
differing in 8 and 7 pixels by 1/255 (anti-aliasing at a dialog scrim's and a
field's edge). No baseline was remade for it.

## 2. The default look's AA fixes (ruled for the skin seam): every state moved

| Where | Was | Now | Ratio |
|---|---|---|---|
| A control's edge (fields, selects, the note, the code boxes, the pay choice's ring, the extras' toggle track when off, the theme switch, the list's More, a sheet's Close) | `--border-strong` `#e2e2e8` / white 13% | `--border-control` `#84848f` / `#8b8b96` | 1.14–1.29 → 3.28–3.70 (light); 1.38–1.51 → 4.57–5.87 (dark) |
| The hero's small mark ("WREN HOUSE · EST 1974") | white 70% | white 94% | 3.6 → 4.59+ on the hero's lightest stop; drawn under the search card today, so no pixel moved for it |

The header's theme switch carries the control edge, so **all 95 states moved**
(a zero-tolerance compare: 95 of 95); 27 of them past the run's 0.2% tolerance
(every reserve state at 1280, the phone home, sign-in, the confirmation, one
reservation, the gift card's balance, the change of dates). All 95 Linux
baselines are remade for it (in the Playwright image).

Not moved here, and named in the run (`PICTURE_ALLOWED`, each with its measured
ratio as a floor): words on the house's pictures that read under AA today, found
by the new `words on pictures read at AA` test (axe cannot measure over a
gradient) and not in the design check's list: the hero's line (4.40 at 1280; 2.45
at 390, where it crosses the bird drawn behind it), "Find us" on the map picture
(3.76 / 3.11), and an unavailable room's chip on its tile faded to 45% (2.29).
Left for the owner to rule; each needs its picture darkened under the words, not
a token.

## 3. The contract button is the skin kit's locked one: no move

Both presses that create a duty to pay ("Book and pay" on the reserve card, and
again in the price-moved box) are the kit's `ContractButton` (`kit-contract`,
`data-kit-contract`), laid out by `src/view/guest.css` (`wh-contract--full`,
`--small`). A zero-tolerance compare against the AA-fix baselines (section 2's): the 17 states
that show the button with its lock differ in 8–32 pixels each, all on the lock's
strokes, by at most 6/255 (the kit paints the button's colour behind the icon
too); nothing else moved. No baseline remade for it.

## 4. The slots and their hosts: no move

The header, the footer, the home page's hero and three cards, and a room
type's card are slots (`src/view/skin/`), each drawn by the house's own look
from its props, element for element, with its styles moved from inline values
onto classes (`src/view/guest.css`, the same declarations on the same tokens).
The home page gains an empty `home.rooms` slot point (no box). A
zero-tolerance compare against the AA-fix baselines: every state identical but
the dialog-scrim and field-edge noise of section 1, and one state,
`reserve-pay-first--light-390-en-US`, whose sticky header's bird mark
rasterises differently on two runs in three (up to 199 pixels, at most 38/255,
scrolled to the button); it passes the run's tolerance six times in six. No
baseline remade for it.

## 5. The confirmation is the confirmation: four states remade

A0's `conf` state was reached with the card's own `go("conf")`, which books
through the demo's pay page and lands on the confirmation a moment after it
returns, so its four shots (light and dark 1280, 390, Arabic 390) were of the
home page. The run now reserves through the form, paid at the desk, and proves
the state by the confirmation's card; each state also checks that a rules
screen carries no slot in its main (the check that found it). Those four
baselines are remade as the confirmation; `conf-paid` and `conf-no-emails`
were right and keep theirs.

## 6. The house's own look from its settings: no move

New settings columns (`logo`, `tagline`, `accent`, `accent_dark`) reach the
header slot and the accent (held to AA by the kit's hold, written as the
house's own `--wh-accent`). The demo sets none, so nothing shows; the accent's
tint is now mixed from the accent (`color-mix`) and draws the same pixels. A
zero-tolerance compare: every state identical but section 1's scrim noise.

## 7. The skin contract and the skin start-up: no move

The guest side speaks the skin contract 1.0 (`public/skin-contract.json`) and
wears an install's own skin through the kit's start-up when its served config
hands one (the demo never does). With none worn nothing is drawn differently:
the main gains an id and, on a rules screen, the kit's mark; the guest's
sheets over a rules screen sit in a layer that draws no box; the dark theme's
tokens are set on the page root only (no longer re-set on the house's inner
root, where they outweighed a skin's), before the first paint; a room type's
icon from the house's data is held to one the house draws. Mac run against
section 6's baselines: 105 of 105 at the run's tolerance. No baseline remade.

## 8. Words on the house's pictures read at AA: fourteen states remade

The three failures section 2 left as floors are fixed in the default look by
darkening the picture under the words; `PICTURE_ALLOWED` is empty, so every
word on a picture must read at AA from now on.

| Where | Was | Now | Ratio (Mac, worst pixel) |
|---|---|---|---|
| The hero's line ("34 rooms · 3 floors …", white 86%) | on the gradient and the bird | a scrim over the picture and the bird, darkest at the foot (`--wh-hero-scrim`, near-black 58% → 36% at mid-height → clear at 92%) | 1280: 4.40 → 7.25; 390: 2.45 → 4.95. The title (large) 3.71+ at 390 |
| "Find us" on the map picture (11.5 px) | white 72% | white 94% (`--wh-find-label`) on the map darkened toward its foot (`--wh-find-scrim`, 56% → 40% at 60% → clear); the home page's visit card keeps its map as it was | 1280: 3.76 → 7.22; 390: 3.11 → 5.56. The address (large) 8.10 / 5.57+ |
| An unavailable room type's chip ("SNG · sleeps 1", "LFT · sleeps 4") | the whole tile at 45% opacity, chip included | the picture faded by the card's own ground laid over it at 55% (`--wh-fade`, the same pixels as the 45% tile), the chip above it on a darker glass (`--wh-tag-faded`, near-black 62%) | 2.29 → 7.85–8.24 |

Moved, and remade in the Playwright image (Linux) and on the Mac: `home` (light
and dark 1280, 390, Arabic 390, dark 390), `home-saturday`, `find` (1280, 390),
`results` (light and dark 1280, 390, Arabic 390), `results-eu` (1280, Arabic
390). `results-four` and `results-offline` were remade and came out byte for
byte the same. Every other state unchanged: PC compare 105 of 105.

## 9. The house's legal texts (legal wiring): fifty states moved, seventeen added

The demo's Adminium keeps Wren House's sample legal texts as version 1, so
every guest screen now draws the legal band after the footer ("Legal notice",
"Terms", "Privacy": only the pages written), outside every slot. Reserving
gains, above the total and the button, "How your contract is made" folded to
its title (legal-kit's `contractSteps`, kind `book`) and "Read our Terms and
Privacy before you book."; the change-the-dates sheet's press is the kit's
contract button ("Book and pay", never the amount) with the new total beside
it. Nothing else moved.

Moved (remade in the Playwright image on the PC, and on the Mac):

- The band in view (the page short enough, or shot whole): `home` (light and
  dark 1280, whole page, 38 px taller), `not-found` (1280, Arabic 390),
  `signin` (1280, 390, Arabic 390), `signin-refused`, `signin-sent` (light and
  dark), `signin-unknown`, `signin-link`, `signin-expired`, `list` (light and
  dark 1280, 390, Arabic 390), `list-menu`, `list-rafe`, `giftcard`,
  `giftcard-refused`, `giftcard-balance` (1280, 390), `results-four`,
  `results-offline`, `type-priced` (Arabic 390).
- The reserve card (the steps fold and the terms line above the total):
  `reserve` (1280), `reserve-book` (light and dark 1280, 390, Arabic 390),
  `reserve-book-eu` (light and dark 1280, 390, Arabic 390, German 390),
  `reserve-pay-desk` (1280, Arabic 390), `reserve-pay-first` (1280, 390),
  `reserve-refused`, `reserve-room-goes`, `reserve-offline`, `reserve-code`,
  `reserve-price-moved` (1280, 390), `reserve-price-moved-eu`.
- The change-the-dates sheet's press: `change-dates` (light and dark 1280,
  390). (`change-dates-closed` keeps its baseline: its footer is below the
  fold.)

Added (new states; `legal-band` is shot on the home page, a free screen):
`legal-band` (light and dark 1280, Arabic 390, scrolled to the band),
`legal-terms` (light and dark 1280, 390, Arabic 390), `legal-terms-steps`
(1280, German 390, scrolled to how the contract is made), `legal-notice`
(1280, 390), `legal-privacy` (1280), `reserve-steps` (the fold opened: 1280,
390, Arabic 390), `reserve-terms-moved` (the card's "New terms are published":
the press refused, the texts read again, the line said: 1280, 390).

Axe: no new violation and no new `ALLOWED` entry. Runs: Mac 122/122 after the
update and again on compare; PC (`offload-runner:pw1.62.1`) 122/122 on update
and 122/122 on compare. Linux: 112 PNGs.

## 10. The built-in skins (Editorial, Soft, Postcard): no move, 102 added

No state of the house's own table moved: the skins are scoped to `:root[data-skin=…]` and loaded only while worn,
the postmark draws nothing unless Postcard is worn, and the contract button's tokens now read `--accent` (the
house's `--wh-accent` under it: the same navy). Mac 224/224 (the 122 old states compared against their baselines);
PC (`offload-runner:pw1.62.1`) `--update-snapshots=missing` matched all 122 old Linux baselines and wrote the new
ones, then a compare 224/224.

Added, per skin (`<skin>-<state>--…`, opened with the demo's `?skin=<id>`), the reduced table, 34 a skin:

- free screens: `home` (light and dark 1280, whole page at light 1280; light and dark 390; Arabic 390, standing in
  for the phone menu: the guest header has none), `rooms` (light and dark 1280 and 390), `find` (1280, 390),
  `not-found` (1280), `legal-band` (1280);
- rules screens at light 1280 and dark 390: `results`, `type`, `reserve-book` (Postcard's postmark inside the
  card), `conf` (the postmark over the ticket), `signin`, `list`, `one` (the postmark over the stay), `legal-terms`;
  once at 1280: `reserve-price-moved`, `giftcard`, the overlays `cancel` and `change-dates`;
- the German contract button at 390 with the EU parts on: `reserve-book-eu--light-390-de-DE`.

Each shot holds the house's checks (no slot in a rules screen's main; every contract button the kit's, outside
every slot, its words locked) and two more: the button's face is the house's Manrope, and its colour is the
worn skin's accent in that theme (the owner's rule, 2026-12-03). Axe with contrast and target size on: green
everywhere, no `ALLOWED` entry added. Linux: 214 PNGs, 21 MB (was 112, 10 MB: Editorial, Soft and Postcard
about 3.7 MB each).

## 11. The owner's theme over the skin: no move, 8 added

The theme layer writes nothing while the owner sets nothing (the demo sets none), the home page's sections in the
house's own order draw exactly as before, and the announcement and the footer's own lines draw nothing while unset:
none of the 224 states moved (Mac and PC, compared).

Added, opened with the demo's `?owner=on` (an accent `#7a2e1f`, sections `hero,rooms,story,visit,-morning`, a
one-line announcement linking the rooms, two footer lines and an Instagram link): `owner-theme` (light and dark 1280,
Arabic 390: the line above the header on the held accent, the morning hidden, the cards two side by side),
`owner-theme-footer` (1280, scrolled to the footer: its own lines and link), `owner-theme-rules` (reserving: the line
above a rules screen is the house's, the contract button on the owner's held accent), and `<skin>-owner-theme` at
1280 for Editorial (the line on the page under a rule), Soft (on the sage, its ring the sage's words) and Postcard
(the airmail band). Axe green with contrast and target size on; no `ALLOWED` entry added.

Runs: Mac 232/232 (the 224 old compared); PC (`offload-runner:pw1.62.1`, slot 4) `=missing` matched the 224 old
Linux baselines and wrote the 8 new, then a compare 232/232 (2.6 min). Linux: 222 PNGs, 22 MB.

## 12. The desk's Skin pane and its preview: no move, 7 added

The preview band draws only in a tab the pane opened (or, in the demo, on its guest side after the pane's Preview),
and the desk's new Skin screen is reached only from its own sidebar row: none of the 232 states moved.

Added, each opened as the demo's manager (Owen Tremayne) on the desk's Skin screen:
`skin-pane` (light and dark 1280, Arabic 390: the bar "Everything here is live.", the four skins as thumbnails in
the house's colours, the colours card), `skin-pane-invalid` (1280, scrolled to the colours: an accent typed as
`navy`, so the bar names "Accent, light theme" and "Make it live" is off; a card ground `#333333` too dark for the
words, shown as the colour the site would draw), `skin-pane-changed` (1280, at the home page's sections: Postcard
chosen, the rooms moved up, the announcement written; the bar names the three parts not yet live), and
`skin-preview` (1280 and 390: the demo's guest side in the unsaved Postcard with the announcement, under the band
"Preview: not live" with Make it live and Close preview). The desk is staff: no skin reaches the pane.

Axe with contrast and target size on: green, with one `ALLOWED` entry for the pane's three states only: `region` on
the desk's own top bar (its search field sits outside a landmark: the desk's shell as it always was, not the pane).
Section 15 makes the top bar a landmark and drops that entry.

## 13. The house's Landing pages at /pages/<address>: no move, 8 added

The demo serves no Landing page unless it is opened with `?pages=on` (an install with no Landing pages add-on is the
default), so the nav and the footer name nothing new in any earlier state: none of the 239 states moved.

Added, opened with `?pages=on` ("Our story" live, "Weddings" a draft): `owner-page` (light and dark 1280, Arabic 390:
"Our story" drawn by the kit's page renderer inside the site's header and footer, opened from the nav, which names it
as the page showing), `owner-page-footer` (1280, at the footer: its link first, before the gift card's balance),
`owner-page-draft` (1280: the draft's address is the site's own "That page is not here"), and
`<skin>-owner-page` at 1280 for Editorial, Soft and Postcard (the page is a free screen, so the skin dresses its
header and footer). Axe green with contrast and target size on; no `ALLOWED` entry added.

## 14. The customer surface's gate: no move, 7 added

The demo is one surface open to all unless it is opened with `?surface=`, so no gate draws in any earlier state: none
of the 247 states moved.

Added: `gate-closed` (`?surface=closed`, light and dark 1280, Arabic 390: "This site is closed" in place of the home
page, no nav, no announcement, the footer linking nothing the gate keeps shut, the legal band after it),
`gate-terms` (1280: the terms page opens behind the closed gate), `gate-sign-in` (`?surface=sign-in`, 1280 and 390:
the rooms asked for, the site's own sign-in drawn with a word of why above it), `gate-not-member`
(`?surface=invited`, 1280: someone else signed in, "Write to Wren House" and "Sign in with another address"). Each is
a rules screen (no slot in its main). Axe green with contrast and target size on; no `ALLOWED` entry added.

Runs for sections 12 to 14: Mac 254/254 (the 232 old compared); PC (`offload-runner:pw1.62.1`, slot 4) `=missing` matched the
232 old Linux baselines and wrote the 22 new, then a compare 254/254 (2.7 min). Linux: 244 PNGs, 24 MB.

## 15. The desk's top bar as a landmark: no move

The desk's top bar (its search, the theme switch and the person's menu) is a `<header>` now, not a `<div>`: a
banner landmark, so axe's `region` rule passes on the Skin pane's three states and their `ALLOWED` entry is gone. A
`<header>` draws as the `<div>` did: no state moved. PC (`offload-runner:pw1.62.1`, slot 1) compare 254/254 (2.6 min)
against the committed Linux baselines, axe green with contrast and target size on everywhere.

## 16. The guests' reviews (skin contract 1.5): 5 moved, 16 added

What moved, all on purpose:

| State | What moved | Why |
|---|---|---|
| `type-priced` (1280 en-US, 390 ar-EG) | under "Which rooms these are", the room type's reviews block ("Reviews", its average and stars) now shows at the foot of the viewport | each room type's page shows its guests' published reviews (the demo has some for every room type) |
| `editorial-type`, `postcard-type` (1280 en-US) | the same block, drawn within the top of the viewport under the skin's shorter room-type card | as above |
| `legal-privacy` (1280 en-US) | one line more in the sample privacy text: a review request after a stay, and the name a published review shows | the privacy text names the review e-mail (legitimate interest) and what a review shows |

The block is not drawn in the viewport of `type` at either width or theme, nor in any `soft-type` state: those did not
move. With "Ask guests for a review" off (the demo's house as installed), the reservation form shows neither the
notice line nor "Don't ask me to review this stay": no reserve state moved.

Added: `reviews` (light and dark, 1280 and 390, en-US and ar-EG: the full page: the
average with its bars per star, how reviews are checked and when one is taken down, the reviews newest first with
the house's reply under one), `type-reviews` (1280 en-US and
390 ar-EG, scrolled to the room type's block) and `review-link` (light and dark 1280 and 390 en-US, light and dark 390
ar-EG: "How was your stay?" as a review e-mail's link opens it, four stars chosen in the mail, nothing sent). The
reviews page and "How was your stay?" are rules screens (no slot in their main). Axe green with contrast and target
size on; no `ALLOWED` entry added.

Runs: PC (Playwright v1.62.1 container) `--update-snapshots=missing` compared the 254 old states (249 matched, the 5
above moved) and wrote the 16 new; then `--update-snapshots -g` for the 21 named here, then a full compare 270/270
(3.4 min). Linux: 260 PNGs.

## 17. The reviews looked at as a whole: 6 moved, 24 added

What moved, all on purpose:

| State | What moved | Why |
|---|---|---|
| `review-link` (light and dark 1280 and 390 en-US, light and dark 390 ar-EG) | the title and words fields draw their edge on the house's control edge (`--border-control`), not `--border-strong` | the reviews module draws its fields, filters and pages on `--border-strong` (1.2:1 on the card); every other field of the default look is on the control edge since section 2 (`src/view/guest.css`) |
| `review-link` (light and dark 390 ar-EG) | "…فسيظهر باسم “Agnes P.”." keeps the name's full stop inside the quotes | the guest's name is set into the sentence isolated from the words around it (U+2068 … U+2069, `src/view/reviews.tsx`) |

The full page's filters and pages show only from ten reviews; the demo has nine published, so no `reviews` state moved.

Added, so every new screen is seen at both widths, in both themes and right to left:

- `type-reviews` dark (1280 and 390): a room type's block in the dark theme.
- `review-link-sent` (light and dark 1280, Arabic 390): the thanks, with the house's "Review us on another site too"
  (the demo's settings given a `review_link` for the state), whatever the stars.
- `reserve-no-review` (light and dark 1280, 390, Arabic 390): with "Ask guests for a review" on, the reservation's
  "Don't ask me to review this stay" and, under it, the line saying the house will ask, with one reminder, and how to
  say no.
- `desk-reviews` (light and dark 1280 and 390, Arabic 390): the desk's Reviews screen as a manager opens it on a house
  that asks nobody yet (as every install starts): the note, the switches, the "Review us on Google" link and the
  waiting review with Publish, Hide and Reply.
- `desk-reviews-hide` (1280, Arabic 390): Hide's five reasons (Forms' own, "The author asked" among them).
- `desk-reviews-hidden` (1280, Arabic 390): the hidden tab, the reason under the review, "Show it again" (Forms moves
  a hidden review only to published).
- `desk-reviews-site-off` (1280, Arabic 390): "Show reviews on the guest site" off: the warning that published
  reviews stay readable through the site's public key until the next Adminium release, the note that none can be
  published, and no Publish on the waiting review.
- `newbooking-told` (light and dark 1280, 390, Arabic 390): the desk taking a booking for a guest it knows (Priya,
  linked), with "Told about the review e-mail" ticked and the sentence to read out.

The desk's states are a manager's or the front desk's own screens (no slot in them). Axe green with contrast and
target size on; no `ALLOWED` entry added.

Runs: PC (Playwright v1.62.1 container) `--update-snapshots=missing` wrote the 24 new; `--update-snapshots -g
"review-link--"` remade the 390 four (the two at 1280 moved under the run's tolerance and were remade with
`--update-snapshots=all`); then a full compare 294/294 (3.9 min). Linux: 284 PNGs.

## 18. How new reviews go out, why one waits, and Delete: 30 moved, 11 added

The reviews module's second version and the house's own parts around it. Moved, and remade in the Playwright image:

| State | What moved | Why |
|---|---|---|
| `desk-reviews` (all five looks) | "How new reviews go out" (three choices, the line that a change applies to reviews sent after it) under the switches; the one-time note offering "Publish at once, hold flagged ones"; the switch's line says off means no reviews and no stars through the site's key; Delete on every card; a second waiting review (the demo's flagged one) | the house's mode, the note, Delete (the demo's manager is shown it, as Adminium's Admin is) |
| `desk-reviews-hide`, `desk-reviews-hidden` (1280, Arabic 390) | the same screen above the part shot | as above |
| `desk-reviews-site-off` (1280, Arabic 390) | the warning that published reviews stay readable through the site's public key is gone; the switch off | Adminium now serves no review and no stars while the switch is off |
| the desk's Arabic states | the card's average, dates and counts in Latin digits; the guest's name and words set in their own direction | the house's figures are Latin in Arabic everywhere else (`src/app/fmt.ts`); "Ines V." drew its full stop on the wrong side |
| `review-link` (all six looks) | the fields on the control edge (the two at 1280 still held the old edge); the name choice under "Show it with"; the promise line | the module's second version |
| `review-link-sent` (light and dark 1280, Arabic 390) | "We'll check it before it goes up." under the thanks | the thanks say where the review went, from Adminium's answer |
| `reviews` (all eight looks), `type-reviews` (Arabic 390), `type-priced` (Arabic 390) | in Arabic, the stars' average, the counts and dates in Latin digits; the module's layout fixes in every language | the house's numbering passed to the module; the module's second version |

Added:

- `review-link-sent-now` (1280, Arabic 390): the thanks where the house publishes at once: "It's on our site now."
- `desk-reviews-held` (light and dark 1280, Arabic 390): a waiting review with what the filter found ("The filter found
  shouting. Check before you publish."), Publish still offered while each is checked first.
- `desk-reviews-delete` (light and dark 1280, Arabic 390): Delete's reasons, "This can't be undone." and the danger
  button.
- `desk-reviews-hold` (light and dark 1280, Arabic 390): the house publishing at once with flagged ones held, the note
  answered.

Axe green with contrast and target size on; no `ALLOWED` entry added.

## 0.3.17 (what the house keeps, a company on the folio)

### States that moved
- `results*`, `type-priced`, `reserve-*` and the same in Soft, Editorial and Postcard: beside "Cancel at no charge until …" stands what the house keeps afterwards, and that the guest gets the difference back if the house lost less.
- `newbooking-told`: the field "Company and address for the folio".
