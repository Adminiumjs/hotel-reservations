/** The built-in skin the guest site wears, for the slots' drawings and Postcard's postmark (`./index.ts` sets it). */
import { createContext, useContext } from "react";

import type { SkinId } from "./looks.ts";

export const WornSkin = createContext<SkinId>("house");

export const useWorn = (): SkinId => useContext(WornSkin);
