import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ["@lab/sim-engine", "@lab/ui"],
};

export default nextConfig;
