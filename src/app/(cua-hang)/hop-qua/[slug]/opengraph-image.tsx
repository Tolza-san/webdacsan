import { chiTietHopQua, slugHopQua } from "@/lib/danh-muc-hang/xem";
import { dinhDangTien } from "@/lib/dinh-dang";
import { layCauHinh, layDanhMucHang } from "@/lib/doc-du-lieu";
import { KICH_THUOC_OG, veTheOg } from "@/lib/seo/anh-og";

/**
 * Thẻ OG của Hộp quà: "Hộp quà", tên, giá (và phần tiết kiệm). Như Đặc sản: bị ghi đè khi
 * ảnh chính là ảnh raster (xem generateMetadata của trang).
 */
export const alt = "Ảnh giới thiệu hộp quà";
export const size = KICH_THUOC_OG;
export const contentType = "image/png";

export async function generateStaticParams() {
  const slugs = slugHopQua(await layDanhMucHang());
  return slugs.length > 0 ? slugs.map((slug) => ({ slug })) : [{ slug: "__trong__" }];
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [dm, { tenCuaHang, khauHieu }] = await Promise.all([layDanhMucHang(), layCauHinh()]);
  const hop = chiTietHopQua(dm, slug);
  if (!hop) return veTheOg({ tenCuaHang, tieuDe: tenCuaHang, phuDe: khauHieu });

  const phuDe = !hop.dangBan
    ? "Tạm ngừng bán"
    : `${dinhDangTien(hop.gia)}${hop.tietKiem > 0 ? ` · tiết kiệm ${dinhDangTien(hop.tietKiem)}` : ""}`;
  return veTheOg({ tenCuaHang, nhan: "Hộp quà", tieuDe: hop.ten, phuDe });
}
