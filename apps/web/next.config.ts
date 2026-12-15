import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ["@lab/sim-engine", "@lab/ui", "@lab/content"],
};

export default nextConfig;
