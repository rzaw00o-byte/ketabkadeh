
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,

  skipTrailingSlashRedirect: true,

  experimental: {
    turbopackFileSystemCacheForDev: false,
  },

  images: {
    remotePatterns: [
      {
        protocol: "http",
        hostname: "localhost",
        port: "9000",
        pathname: "/ketabkadeh/**",
      },
      {
        protocol: "http",
        hostname: "minio",
        port: "9000",
        pathname: "/ketabkadeh/**",
      },
    ],

    dangerouslyAllowLocalIP: false,

    formats: ["image/avif", "image/webp"],
  },

  async rewrites() {
    return [
      {
        source: "/api/v1/:path*/",
        destination:
          "http://backend:8000/api/v1/:path*/",
      },
      {
        source: "/api/v1/:path*",
        destination:
          "http://backend:8000/api/v1/:path*/",
      },
      {
        source: "/media/covers/:path*",
        destination:
          "http://minio:9000/ketabkadeh/covers/:path*",
      },
    ];
  },

  async headers() {
    if (process.env.NODE_ENV !== "production") {
      return [];
    }

    return [
      {
        source: "/fonts/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
