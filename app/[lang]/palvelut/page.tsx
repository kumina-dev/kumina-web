import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Services } from "@/components/Services/Services";
import { SideRoad } from "@/components/SideRoad/SideRoad";
import { getContact } from "@/lib/content";
import { getDictionary, isLocale, locales } from "@/lib/i18n";
import { servicesPath } from "@/lib/routes";

// Served at /fi/palvelut, and at /en/services through a rewrite in proxy.ts.

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/palvelut">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const dict = await getDictionary(lang);

  return {
    title: dict.services.meta.title,
    description: dict.services.meta.description,
    alternates: {
      canonical: servicesPath(lang),
      languages: {
        fi: servicesPath("fi"),
        en: servicesPath("en"),
        "x-default": servicesPath("fi"),
      },
    },
    openGraph: {
      url: servicesPath(lang),
      title: dict.services.meta.title,
      description: dict.services.meta.description,
    },
  };
}

export default async function ServicesPage({
  params,
}: PageProps<"/[lang]/palvelut">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();

  const [dict, contact] = await Promise.all([
    getDictionary(lang),
    getContact(),
  ]);

  return (
    <main>
      <SideRoad />
      <Services
        dict={dict.services}
        email={contact.email}
        backHref={`/${lang}#risteys`}
      />
    </main>
  );
}
