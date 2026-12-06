import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Load the Kubernetes client from node_modules instead of bundling it.
  serverExternalPackages: ["@kubernetes/client-node"],
};

export default nextConfig;
