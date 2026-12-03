/**
 * WHAT THE THEME LAYER KNOWS OF EACH BUILT-IN SKIN, AS PLAIN DATA: its
 * colours in each theme (the grounds an owner's colour is held to, every text
 * token drawn on them, its accents and their words), its own accent, and the
 * faces an owner may choose over it for headings and for text. No drawing and
 * no stylesheet: the guest site (`../../app/brand.ts`) and the desk's skin
 * pane read the same values, so what an owner reads is what a guest sees. Each
 * skin's `tokens.test.ts` holds its colours equal to its `tokens.css`.
 *
 * THE FACES. A skin offers its own faces (the ones its sheet serves, so a
 * chosen face is always loaded while it is worn), Manrope (the house's own,
 * always served) and three stacks every device has. A script face (Pacifico)
 * is only ever a heading. The first of each list is the skin's own.
 */
import type { FaceCatalogue, HoldLook } from "@adminiumjs/skin-kit";

import { HOUSE_LOOK } from "../../app/houseLook.ts";

/** The skins, the house's own first: it keeps its id, and its shown name is the house's own ("House"). */
export const SKIN_IDS = ["house", "editorial", "soft", "postcard"] as const;
export type SkinId = (typeof SKIN_IDS)[number];

export const isSkinId = (value: unknown): value is SkinId => typeof value === "string" && (SKIN_IDS as readonly string[]).includes(value);

/**
 * Every face a skin may offer, by the id the settings keep: its stack as the skin's `tokens.css` writes it (the Arabic
 * face each skin loads beside it in the same stack), and whether it is a heading face only.
 */
export const FACES = {
  manrope: { stack: '"Manrope", system-ui, sans-serif', name: "Manrope" },
  system: { stack: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif', name: null },
  serif: { stack: 'ui-serif, "Iowan Old Style", "Palatino Linotype", Palatino, Georgia, Cambria, "Times New Roman", serif', name: null },
  rounded: { stack: 'ui-rounded, "Hiragino Maru Gothic ProN", Quicksand, Comfortaa, Manjari, "Arial Rounded MT", "Arial Rounded MT Bold", Calibri, sans-serif', name: null },
  fraunces: { stack: '"Fraunces", "Markazi Text", Georgia, serif', name: "Fraunces" },
  "libre-franklin": { stack: '"Libre Franklin", "Markazi Text", system-ui, sans-serif', name: "Libre Franklin" },
  nunito: { stack: '"Nunito", "Baloo Bhaijaan 2", ui-rounded, sans-serif', name: "Nunito" },
  pacifico: { stack: '"Pacifico", "Baloo Bhaijaan 2", ui-rounded, cursive', name: "Pacifico", script: true },
  "young-serif": { stack: '"Young Serif", "Noto Naskh Arabic", Georgia, serif', name: "Young Serif" },
  karla: { stack: '"Karla", "Noto Naskh Arabic", system-ui, sans-serif', name: "Karla" },
} as const satisfies Record<string, { stack: string; name: string | null; script?: boolean }>;
export type FaceId = keyof typeof FACES;
export const FACE_IDS = Object.keys(FACES) as FaceId[];
export const isFaceId = (value: unknown): value is FaceId => typeof value === "string" && Object.hasOwn(FACES, value);

/** The catalogue as the skin kit reads it (`holdOwnerTheme`'s `faces`, `allowedFace`). */
export const FACE_CATALOGUE: FaceCatalogue = Object.fromEntries(
  FACE_IDS.map((id) => {
    const face: { stack: string; script?: boolean } = FACES[id];
    return [id, face.script === true ? { stack: face.stack, script: true } : { stack: face.stack }];
  }),
);

/** The faces every skin offers besides its own: Manrope and the device's three. */
const SHARED_FACES = ["manrope", "system", "serif", "rounded"] as const satisfies readonly FaceId[];

/** A skin as the theme layer reads it, its faces by id. */
export interface SkinLook extends HoldLook {
  faces: { heading: readonly FaceId[]; text: readonly FaceId[] };
  /** The accent's share in its tint (`--accent-soft`) per theme, where it is not the family's .10 and .20. */
  accentSoft?: Readonly<Record<"light" | "dark", number>>;
}

/** The house's own (`../../app/tokens.css`; `../../app/tokens.test.ts` holds them equal). */
export const HOUSE_SKIN_LOOK: SkinLook = { ...HOUSE_LOOK, faces: { heading: SHARED_FACES, text: SHARED_FACES } };

/** Editorial's colours (`editorial/tokens.css`): the family's, as Maker Shop, Print Shop and Bookings wear them. */
export const EDITORIAL_LOOK: SkinLook = {
  accent: { light: "#8a1d14", dark: "#f2a091" },
  tokens: {
    light: { "--bg": "#f4f0e8", "--surface": "#fbf9f4", "--surface-2": "#f7f3ec", "--surface-3": "#ebe5d9", "--fg": "#17150f", "--fg-muted": "#47423a", "--fg-subtle": "#57513f", "--pos": "#0a6b4c", "--warn": "#8c4a00", "--danger": "#b01e32", "--info": "#1a52cc", "--border-control": "#8c8270", "--accent-fg": "#ffffff", "--accent-2": "#1f3a5f", "--accent-2-fg": "#ffffff" },
    dark: { "--bg": "#12110e", "--surface": "#1a1915", "--surface-2": "#211f1a", "--surface-3": "#2b2822", "--fg": "#f2eee4", "--fg-muted": "#c8c1b2", "--fg-subtle": "#ada596", "--pos": "#3ecf8e", "--warn": "#e0a458", "--danger": "#ff6b6b", "--info": "#6ea8ff", "--border-control": "#8d8676", "--accent-fg": "#17150f", "--accent-2": "#a9c2e3", "--accent-2-fg": "#12110e" },
  },
  faces: { heading: ["fraunces", "libre-franklin", ...SHARED_FACES], text: ["libre-franklin", "fraunces", ...SHARED_FACES] },
};

/** Soft's colours (`soft/tokens.css`): the family's. */
export const SOFT_LOOK: SkinLook = {
  accent: { light: "#a83c62", dark: "#f4a9c3" },
  tokens: {
    light: { "--bg": "#fbf6f2", "--surface": "#ffffff", "--surface-2": "#fdf9f6", "--surface-3": "#f6ece6", "--fg": "#2b2131", "--fg-muted": "#584b5c", "--fg-subtle": "#66596a", "--pos": "#0a6b4c", "--warn": "#8c4a00", "--danger": "#b01e32", "--info": "#1a52cc", "--border-control": "#8e7870", "--accent-fg": "#ffffff", "--accent-2": "#dfeee4", "--accent-2-fg": "#244a37" },
    dark: { "--bg": "#16121a", "--surface": "#1f1a24", "--surface-2": "#26202c", "--surface-3": "#2f2836", "--fg": "#f7eff4", "--fg-muted": "#d2c4cd", "--fg-subtle": "#b8aab3", "--pos": "#3ecf8e", "--warn": "#e0a458", "--danger": "#ff6b6b", "--info": "#6ea8ff", "--border-control": "#8a7c8f", "--accent-fg": "#1d1219", "--accent-2": "#2a3b31", "--accent-2-fg": "#b9e3c9" },
  },
  faces: { heading: ["nunito", "pacifico", ...SHARED_FACES], text: ["nunito", ...SHARED_FACES] },
};

/** Postcard's colours (`postcard/tokens.css`): Hotel's own, the comp's. */
export const POSTCARD_LOOK: SkinLook = {
  accent: { light: "#13695b", dark: "#6fcfba" },
  tokens: {
    light: { "--bg": "#f3ecdf", "--surface": "#fcf8f0", "--surface-2": "#f8f2e7", "--surface-3": "#ebe2d1", "--fg": "#1c2420", "--fg-muted": "#434c46", "--fg-subtle": "#525a53", "--pos": "#2c6a1e", "--warn": "#8a4600", "--danger": "#a3211a", "--info": "#1d4f8c", "--border-control": "#7f705a", "--accent-fg": "#ffffff", "--accent-2": "#b42a1f", "--accent-2-fg": "#ffffff" },
    dark: { "--bg": "#141715", "--surface": "#1c201d", "--surface-2": "#222723", "--surface-3": "#2b312c", "--fg": "#f2ecdf", "--fg-muted": "#cdc5b5", "--fg-subtle": "#b2ab9c", "--pos": "#86d36f", "--warn": "#e8ad5f", "--danger": "#ff8a7e", "--info": "#8db9f2", "--border-control": "#8f9a90", "--accent-fg": "#0f1d19", "--accent-2": "#ff8b7c", "--accent-2-fg": "#1d0d0a" },
  },
  faces: { heading: ["young-serif", "karla", ...SHARED_FACES], text: ["karla", ...SHARED_FACES] },
  accentSoft: { light: 0.08, dark: 0.2 },
};

export const LOOKS: Readonly<Record<SkinId, SkinLook>> = { house: HOUSE_SKIN_LOOK, editorial: EDITORIAL_LOOK, soft: SOFT_LOOK, postcard: POSTCARD_LOOK };
