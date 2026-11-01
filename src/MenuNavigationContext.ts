import { createContext } from "react";

// UI navigation only. Selecting or opening the editor never opens the runtime Menu.
export const MenuNavigationContext = createContext<(() => void) | null>(null);
