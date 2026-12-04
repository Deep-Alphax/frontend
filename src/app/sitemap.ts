import type { MetadataRoute } from "next";

// Mesma variável do `metadataBase` do layout.
const SITE_URL = process.env.NEXT_PUBLIC_APP_URL;

/**
 * Sitemap só com a Home (a landing pública). /plans é noindex e não entra.
 * Sem a URL do site no build, sai vazio em vez de apontar para localhost.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return SITE_URL ? [{ url: new URL("/", SITE_URL).toString() }] : [];
}
