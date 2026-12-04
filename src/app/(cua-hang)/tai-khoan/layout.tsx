import type { Metadata } from "next";

/** Mọi trang Tài khoản khách: không lập chỉ mục (mục 11.1). */
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function TaiKhoanLayout({ children }: LayoutProps<"/tai-khoan">) {
  return children;
}
