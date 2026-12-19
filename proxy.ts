import { NextResponse, type NextRequest } from "next/server";
import { defaultLocale, isLocale } from "@/lib/i18n-config";
import { servicesPath, servicesSegment } from "@/lib/routes";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const [, first, second] = pathname.split("/");

  if (first && isLocale(first)) {
    // The services page is one route (app/[lang]/palvelut) with a localized
    // address: /en/services is served from /en/palvelut.
    const isServices = second === "palvelut" || second === "services";
    if (!isServices) return;

    const wanted = servicesSegment[first];
    if (second !== wanted) {
      const url = request.nextUrl.clone();
      url.pathname = servicesPath(first);
      return NextResponse.redirect(url);
    }
    if (wanted !== "palvelut") {
      const url = request.nextUrl.clone();
      url.pathname = `/${first}/palvelut`;
      return NextResponse.rewrite(url);
    }
    return;
  }

  const url = request.nextUrl.clone();
  url.pathname = `/${defaultLocale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  // Skip Next internals, API routes and files with an extension (favicon, images…)
  matcher: ["/((?!_next|api|.*\\..*).*)"],
};
