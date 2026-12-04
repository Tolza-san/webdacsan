import type { Metadata } from "next";
import { NoiDungChinhSach } from "@/components/cua-hang/trang-chinh-sach";

export const metadata: Metadata = { title: "Giới thiệu & liên hệ" };

export default function TrangGioiThieu() {
  return <NoiDungChinhSach trang="gioi_thieu" />;
}
