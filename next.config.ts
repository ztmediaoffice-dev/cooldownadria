import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  images: {
    formats: ["image/avif", "image/webp"],
  },
  // Prodajni panel: bez indeksiranja, ugradnje u tuđe stranice i keširanja.
  async headers() {
    return [
      {
        source: "/admin/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Cache-Control", value: "private, no-store" },
        ],
      },
      // Slika ima verziju u adresi (?v=), pa se smije čuvati u pregledniku prijavljene osobe.
      {
        source: "/admin/slika/:path*",
        headers: [{ key: "Cache-Control", value: "private, max-age=604800" }],
      },
    ];
  },
};

export default nextConfig;
