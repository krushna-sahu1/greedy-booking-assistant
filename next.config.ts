import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Media comes straight from Greedy Adventures' own hosts; nothing is re-hosted.
    remotePatterns: [
      new URL("https://v2studio.greedyadventures.com/api/public/media/**"),
      new URL("https://v2studio.greedyadventures.com/brand/**"),
      new URL("https://images.unsplash.com/**"),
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
