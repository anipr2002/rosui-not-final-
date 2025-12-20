import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Enable Turbopack (required for Next.js 16)
  // Workers are automatically supported in Turbopack
  turbopack: {},
};

export default nextConfig;
