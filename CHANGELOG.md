# Changelog

What changed in each release of Hotel Reservations, for the house that runs it. Earlier releases are described
under "Installing it" in the README.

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
