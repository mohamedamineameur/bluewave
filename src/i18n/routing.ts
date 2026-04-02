export const AppLocales = ["fr", "en"] as const;
export type AppLocale = (typeof AppLocales)[number];

export function isAppLocale(value: string): value is AppLocale {
  return (AppLocales as readonly string[]).includes(value);
}

