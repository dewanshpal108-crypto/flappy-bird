import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  basePath: "/flappy-bird",
  assetPrefix: "/flappy-bird/",
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
