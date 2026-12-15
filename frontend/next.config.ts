import type { NextConfig } from "next";

// Static export: the page is plain files that CloudFront caches and the API container serves.
const nextConfig: NextConfig = { output: "export" };

export default nextConfig;
