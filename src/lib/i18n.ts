export const LANGS = ["en", "bn"] as const;
export type Lang = (typeof LANGS)[number];
export const DEFAULT_LANG: Lang = "en";
export const LANG_COOKIE = "ep_lang";

export function isLang(value: unknown): value is Lang {
  return value === "en" || value === "bn";
}

/** Normalise an arbitrary cookie/param value to a supported language. */
export function toLang(value: string | undefined | null): Lang {
  return isLang(value) ? value : DEFAULT_LANG;
}

export type QuestionTextLike = {
  lang: string;
  stem: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  explanation: string;
};

export type PickableQuestion = {
  texts: QuestionTextLike[];
};

/**
 * Return the text block for the requested language, falling back to English.
 * Falls back to any available text if English is somehow missing, so a
 * question never renders without a stem.
 */
export function pickText<T extends QuestionTextLike>(
  question: { texts: T[] },
  lang: Lang
): T | undefined {
  return (
    question.texts.find((t) => t.lang === lang) ??
    question.texts.find((t) => t.lang === DEFAULT_LANG) ??
    question.texts[0]
  );
}

/** CSS class + lang attribute helpers for Bengali rendering. */
export function textLangProps(lang: Lang) {
  return lang === "bn" ? ({ lang: "bn", className: "bn" } as const) : ({ lang: "en" } as const);
}
