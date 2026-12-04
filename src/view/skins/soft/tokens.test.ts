/**
 * EVERY COLOUR PAIR A SKIN IS HELD TO, MEASURED ON SOFT'S OWN TOKENS, both
 * themes, over the house's own (`../tokenSuite.ts`: the family's cases as
 * Maker Shop, Print Shop and Bookings hold their skins to them, the kit's
 * pairs, the house's own and the contract button in the skin's accent).
 */
import { describeSkinTokens } from "../tokenSuite.ts";
import { SOFT_LOOK } from "./index.tsx";

describeSkinTokens({
  id: "soft",
  name: "Soft",
  look: SOFT_LOOK,
  faces: { display: /^"Pacifico", "Baloo Bhaijaan 2"/, heading: /^"Nunito", "Baloo Bhaijaan 2"/, text: /^"Nunito", "Baloo Bhaijaan 2"/ },
  generic: ["ui-rounded", "cursive", "sans-serif"],
  faceCount: 5,
  licences: ["OFL-Pacifico.txt", "OFL-Nunito.txt", "OFL-BalooBhaijaan2.txt"],
  arabic: "Baloo Bhaijaan 2",
});
