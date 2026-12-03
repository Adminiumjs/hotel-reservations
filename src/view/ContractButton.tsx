/**
 * The contract button: every press that makes a reservation makes a duty to
 * pay — paid now or at the desk, and the re-press after the price moved too —
 * so it says so in the law's words ("Book and pay" / "Zahlungspflichtig
 * buchen"), from `legal/texts.ts`, in the page's language, and never carries
 * the amount: the total stands in mono directly above it. Locked here, in the
 * app's own face: no skin, no slot and no translation file reaches the words.
 * While it is busy it says what is happening instead.
 */
import type { ReactNode } from "react";

import { locale } from "../i18n/tr.ts";
import { BOOK_AND_PAY } from "../legal/texts.ts";
import { st } from "./dom.tsx";

export function bookAndPay(): string {
  return BOOK_AND_PAY[locale()];
}

export function ContractButton(props: { onClick: () => void; busy?: boolean; busyLabel?: string; disabled?: boolean; style: string; className?: string; icon?: ReactNode }) {
  const busy = props.busy === true;
  return (
    <button
      data-legal="contract-button"
      onClick={props.onClick}
      aria-busy={busy ? "true" : "false"}
      disabled={props.disabled === true || busy}
      style={st(`${props.style};font-family:inherit;font-variant:normal;text-transform:none;letter-spacing:normal`)}
      className={props.className}
    >
      {busy ? <span aria-hidden="true" style={st("inline-size:14px;block-size:14px;border-radius:var(--radius-pill);border:2px solid currentColor;border-inline-end-color:transparent;animation:wh-spin .7s linear infinite")}></span> : (props.icon ?? null)}
      {busy && props.busyLabel !== undefined ? props.busyLabel : bookAndPay()}
    </button>
  );
}
