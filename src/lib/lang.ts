import { cookies } from "next/headers";
import { LANG_COOKIE, toLang, type Lang } from "./i18n";

/** Read the current language from the `ep_lang` cookie (server components/actions). */
export async function getLang(): Promise<Lang> {
  const jar = await cookies();
  return toLang(jar.get(LANG_COOKIE)?.value);
}
