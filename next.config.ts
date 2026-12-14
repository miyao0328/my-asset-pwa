import type { NextConfig } from "next";
const nextConfig: NextConfig = { output: "export", basePath: "/my-asset-pwa", images: { unoptimized: true } };
export default nextConfig;
