import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Ảnh OG sinh lúc chạy (slug mới) đọc font qua process.cwd(): đóng gói kèm để không thiếu trên Vercel.
  outputFileTracingIncludes: {
    "/**": ["./src/assets/fonts/**/*"],
  },
  // Ảnh admin tải lên Vercel Blob (mục 13); khi không có token, ảnh nằm ở /uploads (cùng origin).
  images: {
    remotePatterns: [{ protocol: "https", hostname: "*.public.blob.vercel-storage.com" }],
  },
  // Header bảo mật: không gửi URL (có token đơn) cho trang khác, không cho nhúng web vào iframe.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      },
      { source: "/don-hang/:path*", headers: [{ key: "Referrer-Policy", value: "no-referrer" }] },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
