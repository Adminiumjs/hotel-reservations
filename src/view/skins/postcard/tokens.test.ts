/**
 * EVERY COLOUR PAIR A SKIN IS HELD TO, MEASURED ON POSTCARD'S OWN TOKENS, both
 * themes, over the house's own (`../tokenSuite.ts`: the family's cases as
 * Maker Shop, Print Shop and Bookings hold their skins to them, the kit's
 * pairs, the house's own and the contract button in the skin's accent).
 */
import { describeSkinTokens } from "../tokenSuite.ts";
import { POSTCARD_LOOK } from "./index.tsx";

describeSkinTokens({
  id: "postcard",
  name: "Postcard",
  look: POSTCARD_LOOK,
  faces: { display: /^"Young Serif", "Noto Naskh Arabic"/, heading: /^"Young Serif", "Noto Naskh Arabic"/, text: /^"Karla", "Noto Naskh Arabic"/ },
  generic: ["Georgia", "serif", "sans-serif", "system-ui"],
  faceCount: 5,
  licences: ["OFL-YoungSerif.txt", "OFL-Karla.txt", "OFL-NotoNaskhArabic.txt"],
  arabic: "Noto Naskh Arabic",
});
