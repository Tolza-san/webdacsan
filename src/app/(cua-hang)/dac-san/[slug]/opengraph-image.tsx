import { chiTietDacSan, slugDacSan, TEN_MIEN } from "@/lib/danh-muc-hang/xem";
import { dinhDangTien } from "@/lib/dinh-dang";
import { layCauHinh, layDanhMucHang } from "@/lib/doc-du-lieu";
import { KICH_THUOC_OG, veTheOg } from "@/lib/seo/anh-og";

/**
 * Thẻ OG của Đặc sản: tên, Địa danh · Miền, giá. Chỉ dùng khi ảnh chính không phải ảnh raster
 * (ảnh mẫu là SVG, mạng xã hội không đọc được); có ảnh JPG/PNG/WebP thì generateMetadata của
 * trang đặt `openGraph.images` là ảnh đó và ảnh này bị ghi đè.
 * Sinh lúc build cho mọi slug (cùng danh sách với trang); slug mới sinh khi có request đầu tiên.
 */
export const alt = "Ảnh giới thiệu đặc sản";
export const size = KICH_THUOC_OG;
export const contentType = "image/png";

export async function generateStaticParams() {
  const slugs = slugDacSan(await layDanhMucHang());
  return slugs.length > 0 ? slugs.map((slug) => ({ slug })) : [{ slug: "__trong__" }];
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [dm, { tenCuaHang, khauHieu }] = await Promise.all([layDanhMucHang(), layCauHinh()]);
  const ct = chiTietDacSan(dm, slug);
  if (!ct) return veTheOg({ tenCuaHang, tieuDe: tenCuaHang, phuDe: khauHieu });

  const gia = ct.quyCach.map((q) => q.giaBan);
  const phuDe = !ct.dangBan
    ? "Tạm ngừng bán"
    : `${gia.length > 1 ? "Từ " : ""}${dinhDangTien(Math.min(...gia))}`;
  return veTheOg({
    tenCuaHang,
    nhan: `${ct.diaDanh.ten} · ${TEN_MIEN[ct.diaDanh.mien]}`,
    tieuDe: ct.ten,
    phuDe,
  });
}
