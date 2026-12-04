/**
 * EVERY COLOUR PAIR A SKIN IS HELD TO, MEASURED ON EDITORIAL'S OWN TOKENS, both
 * themes, over the house's own (`../tokenSuite.ts`: the family's cases as
 * Maker Shop, Print Shop and Bookings hold their skins to them, the kit's
 * pairs, the house's own and the contract button in the skin's accent).
 */
import { describeSkinTokens } from "../tokenSuite.ts";
import { EDITORIAL_LOOK } from "./index.tsx";

describeSkinTokens({
  id: "editorial",
  name: "Editorial",
  look: EDITORIAL_LOOK,
  faces: { display: /^"Fraunces", "Markazi Text"/, heading: /^"Fraunces", "Markazi Text"/, text: /^"Libre Franklin", "Markazi Text"/ },
  generic: ["Georgia", "serif", "sans-serif", "system-ui"],
  faceCount: 7,
  licences: ["OFL-Fraunces.txt", "OFL-LibreFranklin.txt", "OFL-MarkaziText.txt"],
  arabic: "Markazi Text",
});
