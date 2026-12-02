import type { NextConfig } from "next";
const nextConfig: NextConfig = {
  // Journal pages read Markdown from /content at runtime (hourly revalidation).
  outputFileTracingIncludes: { "/journal": ["./content/journal/**"], "/journal/[slug]": ["./content/journal/**"], "/sitemap.xml": ["./content/journal/**"] },
};
export default nextConfig;
