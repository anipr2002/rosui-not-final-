import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Use Turbopack for faster development (pure JS LZ4 decompression)
  turbopack: {},
};

export default nextConfig;
