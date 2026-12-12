import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  transpilePackages: ["@repduel/shared"],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
