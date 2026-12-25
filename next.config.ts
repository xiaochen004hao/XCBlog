import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // posts are read from disk at runtime (stats API, ISR), so ship them with the functions
  outputFileTracingIncludes: { "/**": ["./content/**/*"] },
};

export default nextConfig;
