
import type { NextConfig } from "next";

const MINIO_BUCKET =
  process.env.NEXT_PUBLIC_MINIO_BUCKET || "ketabkadeh";

const MINIO_PUBLIC_URL =
  process.env.NEXT_PUBLIC_MINIO_PUBLIC_URL ||
  "http://localhost:9000";

const MINIO_INTERNAL_URL = "http://minio:9000";

const API_INTERNAL_URL = (
  process.env.API_INTERNAL_URL ||
  "http://backend:8000/api/v1"
).replace(/\/+$/, "");

const publicUrl = new URL(MINIO_PUBLIC_URL);

if (
  publicUrl.protocol !== "http:" &&
  publicUrl.protocol !== "https:"
) {
  throw new Error("Invalid MinIO public URL protocol.");
}

if (!/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/.test(MINIO_BUCKET)) {
  throw new Error("Invalid MinIO bucket name.");
}

const nextConfig: NextConfig = {
  poweredByHeader: false,

  skipTrailingSlashRedirect: true,

  experimental: {
    turbopackFileSystemCacheForDev: false,
  },

  images: {
    remotePatterns: [
      {
        protocol:
          publicUrl.protocol === "https:" ? "https" : "http",
        hostname: publicUrl.hostname,
        port: publicUrl.port,
        pathname: `/${MINIO_BUCKET}/covers/**`,
      },
      {
        protocol: "http",
        hostname: "minio",
        port: "9000",
        pathname: `/${MINIO_BUCKET}/covers/**`,
      },
    ],

    dangerouslyAllowLocalIP: false,

    formats: ["image/avif", "image/webp"],
  },

  async rewrites() {
    return [
      {
        source: "/api/v1/:path*/",
        destination: `${API_INTERNAL_URL}/:path*/`,
      },
      {
        source: "/api/v1/:path*",
        destination: `${API_INTERNAL_URL}/:path*/`,
      },
      {
        source: "/media/covers/:path*",
        destination:
          `${MINIO_INTERNAL_URL}/${MINIO_BUCKET}/covers/:path*`,
      },
    ];
  },

  async headers() {
    const pwaHeaders = [
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
      {
        source: "/offline.html",
        headers: [{ key: "X-Robots-Tag", value: "noindex" }],
      },
    ];

    if (process.env.NODE_ENV !== "production") {
      return pwaHeaders;
    }

    return [
      ...pwaHeaders,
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
