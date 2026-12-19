import type { MetadataRoute } from "next";
import { locales } from "@/lib/i18n-config";
import { servicesPath } from "@/lib/routes";
import { siteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const home = Object.fromEntries(
    locales.map((locale) => [locale, `${siteUrl}/${locale}`]),
  );
  const services = Object.fromEntries(
    locales.map((locale) => [locale, `${siteUrl}${servicesPath(locale)}`]),
  );

  return locales.flatMap((locale) => [
    {
      url: home[locale],
      lastModified: new Date(),
      alternates: { languages: home },
    },
    {
      url: services[locale],
      lastModified: new Date(),
      alternates: { languages: services },
    },
  ]);
}
