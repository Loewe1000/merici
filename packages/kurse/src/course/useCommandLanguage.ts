import { useSyncExternalStore } from "react";
import {
  getCommandLanguage,
  subscribeCommandLanguage,
  type CommandLanguage,
} from "./commandNames";

/** Die Befehlssprache der Anzeige; Komponenten rendern neu, wenn das Kind sie wechselt. */
export const useCommandLanguage = (): CommandLanguage =>
  useSyncExternalStore(subscribeCommandLanguage, getCommandLanguage);
