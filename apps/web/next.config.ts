import "@niveshghar/env/web";
import { existsSync } from "node:fs";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  typedRoutes: true,
  // Local pilot only. Deployed builds require an explicit public storage URL.
  ...(process.env.NODE_ENV === "development" && !process.env.NEXT_PUBLIC_GUJARAT_MAP_URL &&
    existsSync("public/gujarat-map/gujarat.pmtiles")
    ? { env: { NEXT_PUBLIC_GUJARAT_MAP_URL: "/gujarat-map" } }
    : {}),
  reactCompiler: true,
  // The Vercel deployment runs web and server as two services (vercel.json), and there /_next/image answers
  // 404, so optimised images never load. Images are served as the files themselves: keep them small and in
  // WebP before adding them (the landing hero's are in src/assets/hero).
  images: { unoptimized: true },
  // Every corner covers something: bottom-left the sidebar's login button, top-right the map preview's close
  // button, top-left the landing page's logo, bottom-right the phone tab bar. Hidden instead; build and runtime
  // errors still open Next's error overlay. Dev only.
  devIndicators: false,
};

export default nextConfig;
