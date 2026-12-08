
import { NextResponse, type NextRequest } from "next/server";

const API =
  process.env.API_INTERNAL_URL ??
  "http://backend:8000/api/v1";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ??
  "http://localhost";

const catalogPath =
  /^\/(?:book|author)\/[^/]+$|^\/category\/[^/]+(?:\/[^/]+)*$/;

export async function proxy(request: NextRequest) {
  // فقط درخواست‌های مشاهده صفحه
  if (
    request.method !== "GET" &&
    request.method !== "HEAD"
  ) {
    return NextResponse.next();
  }

  const path = request.nextUrl.pathname;

  try {
    const query = new URLSearchParams({ path });

    // دریافت آدرس جدید از جنگو
    const response = await fetch(
      `${API}/seo/redirect/?${query.toString()}`,
      {
        cache: "no-store",
        signal: AbortSignal.timeout(2000),
        headers: {
          Accept: "application/json",
        },
      }
    );

    if (!response.ok) {
      return NextResponse.next();
    }

    const { new_path: target } =
      (await response.json()) as {
        new_path?: unknown;
      };

    // اعتبارسنجی مسیر مقصد
    if (
      typeof target !== "string" ||
      !catalogPath.test(target) ||
      /[\\?#\s]/.test(target) ||
      target.split("/").some(
        (part) => part === "." || part === ".."
      )
    ) {
      return NextResponse.next();
    }

    // پشتیبانی از اسلاگ فارسی
    const encoded = target
      .split("/")
      .map(encodeURIComponent)
      .join("/");

    // ساخت آدرس مطلق
    const destination = new URL(encoded, SITE_URL);

    // جلوگیری از هدایت به همان مسیر
    if (destination.pathname === path) {
      return NextResponse.next();
    }

    // حفظ پارامترهای آدرس
    destination.search = request.nextUrl.search;

    // هدایت دائمی با کد HTTP 301
    return NextResponse.redirect(destination, 301);

  } catch (error) {
    console.error("[SEO Redirect]", error);

    return NextResponse.next();
  }
}

export const config = {
  matcher: [
    "/book/:path*",
    "/author/:path*",
    "/category/:path*",
  ],
};
