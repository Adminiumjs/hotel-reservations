/**
 * Wren House's "The house's story", a Landing page its owner made on the
 * dashboard and switched live: what the site's own read (`_pages/`) would
 * answer for it while the Landing pages add-on is attached. It is in the site
 * page format, as a server with sites serves it (`?v=2`): a one-page site
 * document, its words in the page's one language. In what a page on the guest
 * site may hold: no form, and no picture (the demo carries none). "Weddings"
 * is a draft: its address is the site's own 404, as any page that isn't live.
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
  v: 2,
  rev: 0,
  defaultLanguage: "en-US",
  languages: ["en-US"],
  pages: [
    {
      id: "page",
      title: "page.title",
      description: "page.description",
      sections: [
        {
          id: "hero",
          kind: "section",
          children: [
            { id: "hero-1", kind: "text", as: "heading", level: 1, text: "b.hero.heading" },
            { id: "hero-2", kind: "text", as: "paragraph", text: "b.hero.text" },
          ],
          style: { padding: "xl" },
        },
        {
          id: "start",
          kind: "section",
          children: [{ id: "start-1", kind: "text", as: "heading", level: 2, text: "b.start.text" }],
        },
        {
          id: "start-text",
          kind: "section",
          children: [{ id: "start-text-1", kind: "text", as: "paragraph", text: "b.start-text.text" }],
        },
        {
          id: "how",
          kind: "section",
          children: [
            { id: "how-1", kind: "text", as: "heading", level: 2, text: "b.how.title" },
            {
              id: "how-2",
              kind: "grid",
              style: { columns: 3, gap: "l" },
              tablet: { columns: 2 },
              phone: { columns: 1 },
              children: [
                {
                  id: "how-6",
                  kind: "stack",
                  style: { gap: "s" },
                  children: [
                    { id: "how-3", kind: "icon", icon: "clock" },
                    { id: "how-4", kind: "text", as: "heading", level: 3, text: "b.how.items.0.heading" },
                    { id: "how-5", kind: "text", as: "paragraph", text: "b.how.items.0.text" },
                  ],
                },
                {
                  id: "how-10",
                  kind: "stack",
                  style: { gap: "s" },
                  children: [
                    { id: "how-7", kind: "icon", icon: "map-pin" },
                    { id: "how-8", kind: "text", as: "heading", level: 3, text: "b.how.items.1.heading" },
                    { id: "how-9", kind: "text", as: "paragraph", text: "b.how.items.1.text" },
                  ],
                },
                {
                  id: "how-14",
                  kind: "stack",
                  style: { gap: "s" },
                  children: [
                    { id: "how-11", kind: "icon", icon: "heart" },
                    { id: "how-12", kind: "text", as: "heading", level: 3, text: "b.how.items.2.heading" },
                    { id: "how-13", kind: "text", as: "paragraph", text: "b.how.items.2.text" },
                  ],
                },
              ],
            },
          ],
          style: { background: "surface" },
        },
        {
          id: "said",
          kind: "section",
          children: [{ id: "said-1", kind: "quote", text: "b.said.text", who: "b.said.who" }],
        },
        {
          id: "asked",
          kind: "section",
          children: [
            { id: "asked-1", kind: "text", as: "heading", level: 2, text: "b.asked.title" },
            {
              id: "asked-2",
              kind: "disclosure",
              summary: "b.asked.items.0.question",
              children: [{ id: "asked-3", kind: "text", as: "paragraph", text: "b.asked.items.0.answer" }],
            },
            {
              id: "asked-4",
              kind: "disclosure",
              summary: "b.asked.items.1.question",
              children: [{ id: "asked-5", kind: "text", as: "paragraph", text: "b.asked.items.1.answer" }],
            },
          ],
        },
      ],
    },
  ],
  words: {
    "en-US": {
      "b.hero.heading": "Our story",
      "b.hero.text": "How a harbour master's house on Quay Steps became thirty-four rooms above the water.",
      "b.start.text": "It started with one room",
      "b.start-text.text": "In 1974 the Tremaynes let the top room of the old harbour master's house to a sailor waiting out a storm.\n\nHe came back every summer, and brought friends. One room became four, then a floor, then the house next door.",
      "b.how.title": "How we keep house",
      "b.how.items.0.heading": "No rush",
      "b.how.items.0.text": "Breakfast when you want it, and nobody knocking at eleven.",
      "b.how.items.1.heading": "On the quay",
      "b.how.items.1.text": "Every room looks at the harbour or the garden behind it.",
      "b.how.items.2.heading": "Free to change",
      "b.how.items.2.text": "Move or cancel your stay online up to two days before.",
      "b.said.text": "We booked one night and stayed four.",
      "b.said.who": "Ana and Tomás, Lisbon",
      "b.asked.title": "Questions guests ask",
      "b.asked.items.0.question": "Can we arrive late?",
      "b.asked.items.0.answer": "Yes. Tell us when you book and we leave your key in the box by the door.",
      "b.asked.items.1.question": "Is there parking?",
      "b.asked.items.1.answer": "A few spaces behind the house; book one with your room.",
      "page.title": "Our story",
      "page.description": "How a harbour master's house on Quay Steps became a house of thirty-four rooms.",
    },
  },
};

/** The demo's live pages. */
export function demoPageList(): PageEntry[] {
  return [{ address: ADDRESS, title: "Our story", language: "en-US" }];
}

/** A live page by its address, as the read answers it: null for any other (the draft, "weddings", is one of those). */
export function demoPage(address: string): ServedPage | null {
  return address === ADDRESS ? structuredClone(STORY) : null;
}
