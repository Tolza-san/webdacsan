import type { Metadata } from "next";
import { Be_Vietnam_Pro, Playfair_Display } from "next/font/google";
import { layCauHinh } from "@/lib/doc-du-lieu";
import { getEnv } from "@/lib/env";
import "./globals.css";

// Font nội dung: Be Vietnam Pro. Font tiêu đề: Playfair Display (mục 14 của đặc tả).
// Chỉ nạp độ đậm thực sự dùng: mỗi độ đậm × 2 bộ ký tự là 2 tệp font tải trước, nặng cho lần tải đầu
// trên điện thoại. Không dùng 700: <strong>/<b> đặt về 600 trong globals.css.
const beVietnamPro = Be_Vietnam_Pro({
  variable: "--font-be-vietnam-pro",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600"],
});

const playfairDisplay = Playfair_Display({
  variable: "--font-playfair-display",
  subsets: ["latin", "vietnamese"],
  // Tiêu đề hiển thị ở 600 (Tailwind đặt h1–h6 về độ đậm thường, trình duyệt lấy bản gần nhất là 600).
  weight: ["600"],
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
