import type { MetadataRoute } from "next";
import { TRANG_CHINH_SACH } from "@/lib/chinh-sach";
import type { DanhMucHang } from "@/lib/danh-muc-hang/tai";
import { danhSachHopQua, slugDanhMucHien, slugDiaDanhHien, trangChu } from "@/lib/danh-muc-hang/xem";

/** Các URL của sitemap (mục 13): chỉ món đang bán, Danh mục/Địa danh đang hiện, trang chính sách, trang chủ. */
export function dungSitemap(dm: DanhMucHang, goc: string): MetadataRoute.Sitemap {
  const url = (p: string) => `${goc}${p}`;
  const capNhat = (slug: string, ds: { slug: string; capNhatLuc: Date }[]) => ds.find((x) => x.slug === slug)?.capNhatLuc;
  const dacSanHien = trangChu(dm).goiY.map((d) => d.slug);
  return [
    { url: url("/"), changeFrequency: "daily", priority: 1 },
    { url: url("/hop-qua"), changeFrequency: "weekly", priority: 0.8 },
    { url: url("/dia-danh"), changeFrequency: "weekly", priority: 0.6 },
    ...dacSanHien.map((s) => ({ url: url(`/dac-san/${s}`), lastModified: capNhat(s, dm.dacSan), priority: 0.8 })),
    ...danhSachHopQua(dm).map((h) => ({ url: url(`/hop-qua/${h.slug}`), lastModified: capNhat(h.slug, dm.hopQua), priority: 0.8 })),
    ...slugDanhMucHien(dm).map((s) => ({ url: url(`/danh-muc/${s}`), priority: 0.6 })),
    ...slugDiaDanhHien(dm).map((s) => ({ url: url(`/dia-danh/${s}`), priority: 0.6 })),
    ...TRANG_CHINH_SACH.map((t) => ({ url: url(t.duongDan), changeFrequency: "monthly" as const, priority: 0.3 })),
  ];
}
