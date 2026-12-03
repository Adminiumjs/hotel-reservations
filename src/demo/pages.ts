/**
 * Wren House's "The house's story", a Landing page its owner made on the
 * dashboard and switched live: what the site's own read (`_pages/`) would
 * answer for it while the Landing pages add-on is attached, as the kit's
 * served page document. In the Landing blocks a page on the guest site may
 * hold: no form, and no picture (the demo carries none). "Weddings" is a
 * draft: its address is the site's own 404, as any page that isn't live.
 *
 * Served only when the demo is opened with `?pages=on`, read once as the page
 * opens (the demo's start rewrites the address): the demo as an install with
 * no Landing pages add-on is the default, so its pages look as they always did.
 *
 * DEMO BUILD ONLY: nothing in a real build imports it.
 */
import type { PageEntry, ServedPage } from "../app/pages.ts";

/** The address as the page opened: `?pages=on` must outlive the demo's start. */
const OPENED_WITH = typeof window === "undefined" ? "" : window.location.search;

/** Whether the demo serves its Landing pages (`?pages=on`). */
export const pagesAsked = (search: string = OPENED_WITH): boolean => new URLSearchParams(search).get("pages") === "on";

const ADDRESS = "our-story";

const STORY: ServedPage = {
  v: 1,
  title: "Our story",
  description: "How a harbour master's house on Quay Steps became a house of thirty-four rooms.",
  language: "en-US",
  blocks: [
    {
      id: "hero",
      kind: "hero",
      heading: "Our story",
      text: "How a harbour master's house on Quay Steps became thirty-four rooms above the water.",
    },
    { id: "start", kind: "heading", text: "It started with one room" },
    {
      id: "start-text",
      kind: "text",
      text: "In 1974 the Tremaynes let the top room of the old harbour master's house to a sailor waiting out a storm.\n\nHe came back every summer, and brought friends. One room became four, then a floor, then the house next door.",
    },
    {
      id: "how",
      kind: "features",
      title: "How we keep house",
      items: [
        { icon: "clock", heading: "No rush", text: "Breakfast when you want it, and nobody knocking at eleven." },
        { icon: "map-pin", heading: "On the quay", text: "Every room looks at the harbour or the garden behind it." },
        { icon: "heart", heading: "Free to change", text: "Move or cancel your stay online up to two days before." },
      ],
    },
    { id: "said", kind: "quote", text: "We booked one night and stayed four.", who: "Ana and Tomás, Lisbon" },
    {
      id: "asked",
      kind: "questions",
      title: "Questions guests ask",
      items: [
        { question: "Can we arrive late?", answer: "Yes. Tell us when you book and we leave your key in the box by the door." },
        { question: "Is there parking?", answer: "A few spaces behind the house; book one with your room." },
      ],
    },
  ],
};

/** The demo's live pages. */
export function demoPageList(): PageEntry[] {
  return [{ address: ADDRESS, title: STORY.title, language: STORY.language ?? "" }];
}

/** A live page by its address, as the read answers it: null for any other (the draft, "weddings", is one of those). */
export function demoPage(address: string): ServedPage | null {
  return address === ADDRESS ? structuredClone(STORY) : null;
}
