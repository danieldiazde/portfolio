import type { NextConfig } from "next";
import { resumes } from "./src/content/resumes";

const nextConfig: NextConfig = {
  // dev only: the badge's default corner, bottom-left, is the phone menu button's
  devIndicators: { position: "top-left" },
  images: { qualities: [75, 80, 90] },
  async redirects() {
    return [
      { source: "/en", destination: "/", permanent: true },
      { source: "/es", destination: "/", permanent: true },
      { source: "/:locale(en|es)/:path*", destination: "/", permanent: true },
      { source: "/writing", destination: "/", permanent: true },
      { source: "/writing/:path*", destination: "/", permanent: true },
      // the CV used to be served from here; links to it go to the current one
      {
        source: "/resumes/:path*",
        destination: resumes[0].href,
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
