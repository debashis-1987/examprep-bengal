import { cookies } from "next/headers";
import { LANG_COOKIE, toLang, type Lang } from "./i18n";

/** Read the current language from the `ep_lang` cookie (server components/actions). */
export function getLang(): Lang {
  return toLang(cookies().get(LANG_COOKIE)?.value);
}
