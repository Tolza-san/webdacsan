import { notFound } from "next/navigation";

/**
 * Mọi đường dẫn không có route trong khu cửa hàng: hiện trang "Không tìm thấy trang" của cửa hàng
 * (có header, footer) với mã 404 thật. Proxy cũng rewrite slug không tồn tại về đây.
 * notFound() chạy ngay, không đọc dữ liệu request, nên xảy ra lúc dựng khung trang và giữ được mã 404.
 */
export function generateStaticParams() {
  // Cache Components cần ít nhất 1 tham số.
  return [{ khongCo: ["khong-tim-thay"] }];
}

export default function KhongCoRoute(): never {
  notFound();
}
