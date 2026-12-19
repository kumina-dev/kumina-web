import type { Locale } from "@/lib/i18n-config";

/** The services side road lives at /fi/palvelut and /en/services. */
export const servicesSegment: Record<Locale, string> = {
  fi: "palvelut",
  en: "services",
};

export function servicesPath(locale: Locale) {
  return `/${locale}/${servicesSegment[locale]}`;
}

export function isServicesPath(pathname: string) {
  return /\/(palvelut|services)\/?$/.test(pathname);
}

/** Where the language switcher should take you from the current page. */
export function localizedPath(pathname: string, to: Locale) {
  return isServicesPath(pathname) ? servicesPath(to) : `/${to}`;
}
