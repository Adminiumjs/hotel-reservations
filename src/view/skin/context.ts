/**
 * The screens' values bag (`v`, `../../app/vals/*.ts`) for the parts drawn
 * below a slot: the house's own drawings and the page's own controls (the
 * hosts) read their behaviour and their layout from it, never a skin.
 */
import { createContext, useContext } from "react";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Values = any;

export const ValuesContext = createContext<Values>({});

export function useValues(): Values {
  return useContext(ValuesContext);
}

/** Follow a route id (`routes.ts`) with the page's own navigation. */
export function useFollow(): (to: string) => void {
  const v = useValues();
  return (to: string) => (v.goRoute as ((to: string) => void) | undefined)?.(to);
}
