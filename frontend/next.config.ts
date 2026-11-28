import type { NextConfig } from "next";

const backendUrl = process.env.BACKEND_URL || "http://localhost:8080";

const nextConfig: NextConfig = {
  reactStrictMode: false, // <-- отключаем StrictMode
  // Браузер ходит только на свой origin: никаких захардкоженных localhost:8080.
  // В проде достаточно задать BACKEND_URL, frontend и backend можно разнести.
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${backendUrl}/api/:path*`,
      },
      {
        source: "/videos/:path*",
        destination: `${backendUrl}/videos/:path*`,
      },
      {
        source: "/thumbnails/:path*",
        destination: `${backendUrl}/thumbnails/:path*`,
      },
    ];
  },
};

export default nextConfig;
