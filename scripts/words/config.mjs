// SPDX-License-Identifier: AGPL-3.0-only
/**
 * THIS APP'S WORDS: WHERE THEY WERE, AND WHICH PART EACH GOES TO.
 *
 * `convert.mjs` reads this. The other scripts here are the same in every app;
 * an app that copies them writes its own of this file.
 */
import { SURFACE_STAFF_ONLY } from '../../src/surface-nav.ts';

export default {
  /** `|` plural forms, one per plural category of the language. */
  plural: 'pipe',

  /**
   * The plural categories the app's own runtime wrote each language's `|` forms in before the folder (its
   * `PLURAL_ORDER`): a word moves with every category given the form that runtime showed (`pipe.mjs`).
   */
  pluralOrder: {
    'en-US': ['one', 'other'],
    'de-DE': ['one', 'other'],
    'fr-FR': ['one', 'other'],
    'da-DK': ['one', 'other'],
    'cs-CZ': ['one', 'few', 'other'],
    'zh-CN': ['other'],
    'zh-TW': ['other'],
    'ar-EG': ['zero', 'one', 'two', 'few', 'many', 'other'],
  },

  /**
   * The screens' words before the folder, in two layouts:
   *
   *   - area modules (`areas`): the sidebar's words (`nav`, written into `surface.json`) and the website demo card's
   *     (`demo-card`, written into `demo.json`), each keyed by dotted words;
   *   - the screens' own sentences (`sentences`): the English is what a screen writes (`tr("Take a booking")`), and
   *     each sentence is keyed `house.<its words>` in the folder.
   */
  screens: [
    { layout: 'areas', dir: 'src/i18n/strings', areas: ['nav', 'demo-card'] },
    {
      layout: 'sentences',
      dir: 'src/i18n/strings/house',
      prefix: 'house',
      /** Where the screens say their sentences: `tr("…")`, `trx("…")` (a view's) and `key("…")` (said where drawn). */
      scan: { paths: ['src/app', 'src/view', 'src/demo/scenes.ts'], calls: ['tr', 'trx', 'key'] },
      /**
       * The files only one side draws: the desk's modules (the list the surface gate holds), and the guest site's
       * own, with the built-in skins, which draw the guest site only. The demo's scenes draw both sides and decide
       * nothing.
       */
      sides: {
        staff: [...SURFACE_STAFF_ONLY],
        customer: [
          'src/app/vals/guest.ts',
          'src/view/GuestView.tsx',
          'src/view/reviews.tsx',
          'src/view/skin/house.tsx',
          'src/view/skin/hosts.tsx',
          'src/view/skin/slot.tsx',
          'src/view/PreviewBand.tsx',
          'src/view/OwnerPage.tsx',
          'src/view/ClosedAlone.tsx',
          'src/view/skins/',
        ],
        either: ['src/demo/scenes.ts'],
      },
    },
  ],

  /** The manifest's labels before the folder: modules keyed by the English label (layout `english-keyed`). */
  manifest: {
    layout: 'english-keyed',
    modules: [
      { file: 'src/manifest/words.ts', name: 'WORDS' },
      { file: 'src/manifest/words-theme.ts', name: 'THEME_WORDS' },
    ],
  },

  /**
   * The area modules' keys both go to `shared`: the sidebar names screens of both sides, and the demo card's words
   * are no side's. Once the old modules are gone each key stays in the part the folder has it in.
   */
  areaParts: { areas: { nav: 'shared', 'demo-card': 'shared' }, other: 'shared' },

  /** No review ledger: the app kept none before the folder, so there is no `translations/status/` to write. */
  status: undefined,

  /**
   * Keys nobody may change on a server in the languages the app ships: the sentences beside the boxes a guest ticks
   * (news by email, texts about the stay, offers by text). The consent logs keep them with each tick as the wording
   * the guest agreed to (`src/manifest/people.ts`), so the words on the page must be the words shipped. A first run
   * writes these into `index.json`; after that the folder's own list stands.
   */
  locked: [
    'house.email-me-news-and-offers-from-hotel',
    'house.every-email-has-a-link-to-stop-them',
    'house.text-me-about-my-stay',
    'house.your-arrival-details-and-if-your-dates-change',
    'house.optional-you-can-stop-at-any-time-each-text-tells-you-how',
    'house.text-me-offers-from-hotel',
  ],

  /** Keys read on signed-out screens, or announced: none named. */
  sensitive: [],
  accessibleNames: [],
};
