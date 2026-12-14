/**
 * The house's legal parts on the guest site, drawn by the house and never in a slot: the band after the footer, a
 * legal page, "How your contract is made", and a text the house wrote.
 *
 * A text is the house's own small Markdown (legal-kit's `parse`): headings under the page's own title, paragraphs,
 * lists, and links to web, e-mail and phone addresses only. Every part is a text node: nothing of it is ever read as
 * markup. Styles are the house's classes (`guest.css`), on tokens.
 */
import type { Block, ContractSteps, Inline } from "@adminiumjs/legal-kit";
import { VisitCountingLink, type VisitChoiceClient } from "@adminiumjs/skin-kit/visits";
import { Fragment, type MouseEvent, type ReactNode } from "react";

import { tr } from "../i18n/tr.ts";
import { SURFACE_PARAMS } from "../surface-nav.ts";
import { pathForParam, surfaceBase } from "@adminiumjs/app-kit/url";

/** A line's words, its links as real links (a web address in a new tab). */
function Words({ parts }: { parts: Inline[] }) {
  return (
    <>
      {parts.map((part, i) =>
        part.kind === "link" ? (
          <a key={i} href={part.href} className="wh-legal-a" {...(/^https?:/.test(part.href) ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
            {part.text}
          </a>
        ) : (
          <Fragment key={i}>{part.text}</Fragment>
        ),
      )}
    </>
  );
}

/** Blocks of the small Markdown, as text. `top` is the level of the page's own heading the text's headings sit under. */
export function LegalBlocks({ blocks, top = 1 }: { blocks: readonly Block[]; top?: 1 | 2 }) {
  return (
    <div className="wh-legal-text" dir="auto">
      {blocks.map((block, i) => {
        switch (block.kind) {
          case "heading": {
            // "#" and "##" are the text's own parts, one under the page's heading; "###" a part of a part.
            const level = Math.min(6, top + Math.max(1, block.level - 1));
            const H = `h${String(level)}` as "h2" | "h3" | "h4" | "h5";
            return (
              <H key={i} className="wh-legal-h">
                {block.text}
              </H>
            );
          }
          case "para":
            return (
              <p key={i}>
                <Words parts={block.text} />
              </p>
            );
          case "list": {
            const L = block.ordered ? "ol" : "ul";
            return (
              <L key={i}>
                {block.items.map((item, j) => (
                  <li key={j}>
                    <Words parts={item} />
                  </li>
                ))}
              </L>
            );
          }
        }
      })}
    </div>
  );
}

/** "How your contract is made", as legal-kit words it from the house's facts: its title, then its list and lines. */
export function StepsSection({ steps, id }: { steps: ContractSteps; id: string }) {
  return (
    <section className="wh-steps" data-legal="contract-steps" aria-labelledby={id}>
      <h2 id={id} className="wh-steps-title">
        {steps.title}
      </h2>
      <LegalBlocks blocks={steps.blocks} top={2} />
    </section>
  );
}

/** The same before the contract button, folded to its title until the guest opens it. */
export function StepsFold({ steps }: { steps: ContractSteps }) {
  return (
    <details className="wh-steps wh-steps--fold" data-legal="contract-steps">
      <summary className="wh-steps-sum">{steps.title}</summary>
      <LegalBlocks blocks={steps.blocks} top={2} />
    </details>
  );
}

/** A sentence with `{name}` parts that are links, in the language's own word order. */
export function Linked({ text, links }: { text: string; links: { name: string; page: string; label: string; go: () => void }[] }): ReactNode {
  return text.split(/(\{\w+\})/).map((part, i) => {
    const name = /^\{(\w+)\}$/.exec(part)?.[1];
    const link = links.find((l) => l.name === name);
    return <Fragment key={i}>{link === undefined ? part : <LegalLink page={link.page} label={link.label} go={link.go} />}</Fragment>;
  });
}

/**
 * A link to a legal page: its own address under the site's mount (a new tab, a copied link), and the house's own
 * navigation on a plain click.
 */
export function LegalLink({ page, label, go, current = false, className = "wh-legal-a" }: { page: string; label: string; go: () => void; current?: boolean; className?: string }) {
  const path = pathForParam(SURFACE_PARAMS, "legal", page);
  const href = typeof window === "undefined" || path === null ? undefined : `${surfaceBase(window.location.pathname, import.meta.env.BASE_URL)}${path}`;
  const onClick = (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    go();
  };
  return (
    <a href={href ?? "#"} onClick={onClick} className={className} {...(current ? { "aria-current": "page" as const } : {})}>
      {label}
    </a>
  );
}

/**
 * After the footer on every guest screen, outside every slot: the house's legal pages, only those written, and "Visit
 * counting" beside them where Adminium counts more than page views or holds an answer (0.3.98). With no page written
 * there is no band, and the visit banner draws "Visit counting" under the page itself.
 */
export function LegalBand({ links, visits = null, language }: { links: { page: string; label: string; current: boolean; go: () => void }[]; visits?: VisitChoiceClient | null; language?: string }) {
  return (
    <nav className="wh-band" data-kit-band="" data-legal-band="" aria-label={tr("Legal")}>
      <div className="wh-band-in">
        {links.map((link) => (
          <LegalLink key={link.page} page={link.page} label={link.label} go={link.go} current={link.current} className="wh-band-link" />
        ))}
        <VisitCountingLink client={visits} className="wh-band-link" {...(language === undefined ? {} : { language })} />
      </div>
    </nav>
  );
}
