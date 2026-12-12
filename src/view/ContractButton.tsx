/**
 * The contract button: every press that makes a reservation makes a duty to
 * pay — paid now or at the desk, and the re-press after the price moved too —
 * so it says so in the law's words ("Book and pay" / "Zahlungspflichtig
 * buchen"), from `legal/texts.ts`, in the page's language, and never carries
 * the amount: the total stands in mono directly above it.
 *
 * It is the skin kit's own locked button (`ContractButton`, class
 * `kit-contract`, mark `data-kit-contract`): drawn in the house's own text face
 * and the house's own colours (`--app-contract-*`, read through the house's
 * accent, `tokens.css`), which no skin, no slot and no translation file
 * reaches. It is never natively disabled: while a press runs it keeps focus,
 * says so (`aria-busy`, `aria-disabled`), swallows another press and says what
 * is happening instead of the law's words; its spinner is drawn by the
 * house's sheet (`guest.css`), so the words stay one string. Its layout, size
 * and states are the house's classes: `full` under the total on the reserve
 * card, `small` in the price-moved box, `sheet` in the change-the-dates sheet
 * (new dates priced again make a new duty to pay: the same button, the new
 * total beside it; `unavailable` until they are priced).
 */
import { ContractButton as KitContractButton } from "@adminiumjs/skin-kit/react";
import type { ReactNode } from "react";

import { legalWords, locale } from "../i18n/tr.ts";
import { bookAndPay as bookAndPayIn } from "../legal/texts.ts";

export function bookAndPay(): string {
  return bookAndPayIn(locale(), legalWords());
}

export function ContractButton(props: { onClick: () => void; busy?: boolean; busyLabel?: string; size: "full" | "small" | "sheet"; icon?: ReactNode; unavailable?: boolean }) {
  const busy = props.busy === true;
  return (
    <KitContractButton type="button" onClick={props.onClick} busy={busy} unavailable={props.unavailable === true} className={`wh-contract wh-contract--${props.size}`} {...(busy || props.icon === undefined ? {} : { icon: props.icon })}>
      {busy && props.busyLabel !== undefined ? props.busyLabel : bookAndPay()}
    </KitContractButton>
  );
}
