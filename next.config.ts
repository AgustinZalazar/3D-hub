import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["mqtt"],
  output: "standalone",
};

export default nextConfig;
