import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: { qualities: [75, 80, 90] },
  async redirects() {
    return [
      { source: "/en", destination: "/", permanent: true },
      { source: "/es", destination: "/", permanent: true },
      { source: "/:locale(en|es)/:path*", destination: "/", permanent: true },
      { source: "/writing", destination: "/", permanent: true },
      { source: "/writing/:path*", destination: "/", permanent: true },
    ];
  },
};

export default nextConfig;
