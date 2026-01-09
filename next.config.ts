import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.supabase.co",
        port: "",
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },
  // Increase the maximum header size to prevent 431 error
  experimental: {
    serverActions: {
      bodySizeLimit: "2mb",
    },
  },
  // Optimize webpack for @react-pdf/renderer
  webpack: (config, { isServer }) => {
    // Fixes npm packages that depend on `canvas` module
    if (isServer) {
      config.resolve.alias.canvas = false;
    }
    config.resolve.alias = {
      ...config.resolve.alias,
      canvas: false,
      encoding: false,
    };
    return config;
  },
};

export default nextConfig;
