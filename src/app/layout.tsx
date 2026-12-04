import type { Metadata } from "next";
import { Be_Vietnam_Pro, Playfair_Display } from "next/font/google";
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

// Tạm thời viết cứng; bước 3 sẽ đọc tên và khẩu hiệu từ Cấu hình cửa hàng.
export const metadata: Metadata = {
  title: "Đặc Sản Quê Nhà",
  description: "Quà quê ba miền, gói trọn trong từng hộp quà",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="vi"
      className={`${beVietnamPro.variable} ${playfairDisplay.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
