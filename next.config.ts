import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export", // build ke folder out/, bisa di-host di server statis mana pun
  images: { unoptimized: true }, // optimasi gambar Next tidak jalan di static export
  trailingSlash: true, // /peta/ → out/peta/index.html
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
