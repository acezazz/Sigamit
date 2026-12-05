import type { MetadataRoute } from "next";

const PUBLIC_PATHS = ["/", "/features", "/how-it-works", "/about", "/faq", "/contact", "/privacy", "/register", "/login"];

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  return PUBLIC_PATHS.map((path) => ({
    url: `${origin}${path === "/" ? "" : path}`,
    changeFrequency: path === "/" ? "weekly" : "monthly",
    priority: path === "/" ? 1 : 0.6,
  }));
}
