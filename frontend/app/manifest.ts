import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "کتابکده | فروشگاه کتاب",
    short_name: "کتابکده",
    description: "خرید کتاب چاپی و الکترونیکی با دریافت آنی پس از پرداخت.",
    start_url: "/",
    display: "standalone",
    dir: "rtl",
    lang: "fa",
    background_color: "#f6efe0",
    theme_color: "#b45309",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}