import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

const nextConfig: NextConfig = {
  // Files named *.dev.tsx (the /dev/cards preview) are routes only in development; production
  // builds do not see them at all.
  pageExtensions: isDev ? ["dev.tsx", "tsx", "ts"] : ["tsx", "ts"],
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // On the dev machine's network (NAT64 DNS) these hosts resolve to 64:ff9b:: addresses, which
    // the optimizer's SSRF guard treats as private and refuses. Rather than turning that guard
    // off, dev loads images straight from their hosts; production (Vercel) optimizes as normal.
    unoptimized: isDev,
    // Media comes straight from Greedy Adventures' own hosts; nothing is re-hosted.
    remotePatterns: [
      { protocol: "https", hostname: "v2studio.greedyadventures.com", pathname: "/api/public/media/**", search: "" },
      { protocol: "https", hostname: "v2studio.greedyadventures.com", pathname: "/brand/**", search: "" },
      // The site's Unsplash URLs carry crop parameters (?auto=format&fit=crop...), so allow any query.
      { protocol: "https", hostname: "images.unsplash.com", pathname: "/**" },
      new URL("https://cdn.jsdelivr.net/npm/flag-icons@7.2.3/flags/**"),
      new URL("https://greedyadventures.com/_next/static/**"),
      new URL("https://greedyadventures.com/media/**"),
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
