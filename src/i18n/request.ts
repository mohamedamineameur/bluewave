import { getRequestConfig } from "next-intl/server";

const SUPPORTED_LOCALES = new Set(["fr", "en"]);

export default getRequestConfig(async ({ requestLocale }) => {
  const requestedLocale = await requestLocale;
  const normalizedLocale =
    requestedLocale && SUPPORTED_LOCALES.has(requestedLocale) ? requestedLocale : "fr";

  return {
    locale: normalizedLocale,
    messages: (await import(`../../messages/${normalizedLocale}.json`)).default,
  };
});

