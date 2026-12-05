import type { Metadata } from "next";
import { Be_Vietnam_Pro, Playfair_Display } from "next/font/google";
import { layCauHinh } from "@/lib/doc-du-lieu";
import { getEnv } from "@/lib/env";
import "./globals.css";

// Font nội dung: Be Vietnam Pro. Font tiêu đề: Playfair Display (mục 14 của đặc tả).
const beVietnamPro = Be_Vietnam_Pro({
  variable: "--font-be-vietnam-pro",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
});

const playfairDisplay = Playfair_Display({
  variable: "--font-playfair-display",
  subsets: ["latin", "vietnamese"],
  weight: ["600", "700"],
});

// Tên và khẩu hiệu đọc từ Cấu hình cửa hàng, không viết cứng (mục 14).
export async function generateMetadata(): Promise<Metadata> {
  const { tenCuaHang, khauHieu } = await layCauHinh();
  return {
    // URL gốc cho link tuyệt đối trong metadata (canonical, Open Graph).
    metadataBase: new URL(getEnv().APP_URL),
    title: { default: `${tenCuaHang} | ${khauHieu}`, template: `%s | ${tenCuaHang}` },
    description: khauHieu,
  };
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="vi"
      className={`${beVietnamPro.variable} ${playfairDisplay.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
