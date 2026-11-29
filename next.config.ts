import type { NextConfig } from "next";

/**
 * L'app és 100% privada i dinàmica (tot depèn de la sessió), així que no fem
 * servir Cache Components: cada pàgina es renderitza a cada petició.
 */
const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    remotePatterns: [{ protocol: "https", hostname: "*.supabase.co" }],
  },
};

export default nextConfig;
