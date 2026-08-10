import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // No `images.remotePatterns` on purpose. Deal images are arbitrary
  // user-submitted URLs and are rendered with a plain <img> (see
  // components/deal-image.tsx), so the optimiser is left closed rather than
  // opened to every host — an open optimiser is an image proxy anyone can abuse.
  experimental: {
    // Server Actions receive deal descriptions + images metadata.
    serverActions: { bodySizeLimit: "2mb" },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
    ];
  },
};

export default nextConfig;
