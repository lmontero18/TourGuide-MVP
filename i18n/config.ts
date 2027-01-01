export const LOCALES = ["en", "es"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE = "NEXT_LOCALE";

// Lo pone proxy.ts en /web-chat: idioma del visitante, no del panel.
export const WEB_CHAT_LANG_HEADER = "x-web-chat-lang";
