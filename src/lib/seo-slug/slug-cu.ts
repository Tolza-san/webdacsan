import type { Db } from "@/db";
import { dacSan, danhMuc, diaDanh, hopQua, slugCu } from "@/db/schema";

/**
 * Chuyển hướng 301 từ slug cũ sang slug mới (mục 11.1). Proxy tra bảng này trước khi render,
 * để trả đúng mã 301 (chuyển hướng gọi trong <Suspense> chỉ là chuyển trang phía trình duyệt).
 */

export type LoaiSlug = "dac_san" | "hop_qua" | "danh_muc" | "dia_danh";
export const TIEN_TO: Record<LoaiSlug, string> = {
  dac_san: "/dac-san/",
  hop_qua: "/hop-qua/",
  danh_muc: "/danh-muc/",
  dia_danh: "/dia-danh/",
};

/** Map "<đường dẫn cũ>" → "<đường dẫn mới>". Bỏ slug cũ trùng slug hiện hành (không tự chuyển vòng). */
export function dungBangChuyenHuong(
  cu: { loai: LoaiSlug; slugCu: string; doiTuongId: number }[],
  hienHanh: Record<LoaiSlug, Map<number, string>>,
): Map<string, string> {
  const bang = new Map<string, string>();
  const dangDung = new Set(Object.entries(hienHanh).flatMap(([loai, m]) => [...m.values()].map((s) => TIEN_TO[loai as LoaiSlug] + s)));
  for (const r of cu) {
    const moi = hienHanh[r.loai]?.get(r.doiTuongId);
    const duongCu = TIEN_TO[r.loai] + r.slugCu;
    if (!moi || dangDung.has(duongCu)) continue;
    const duongMoi = TIEN_TO[r.loai] + moi;
    if (duongMoi !== duongCu) bang.set(duongCu, duongMoi);
  }
  return bang;
}

/** Tìm đích chuyển hướng cho một đường dẫn (giữ query, ví dụ ?quy-cach=). */
export function timChuyenHuong(bang: Map<string, string>, duongDan: string): string | null {
  const sach = duongDan.replace(/\/+$/, "");
  return bang.get(sach) ?? null;
}

export async function taiBangChuyenHuong(db: Db): Promise<Map<string, string>> {
  const [cu, ds, hq, dm, dd] = await Promise.all([
    db.select({ loai: slugCu.loai, slugCu: slugCu.slugCu, doiTuongId: slugCu.doiTuongId }).from(slugCu),
    db.select({ id: dacSan.id, slug: dacSan.slug }).from(dacSan),
    db.select({ id: hopQua.id, slug: hopQua.slug }).from(hopQua),
    db.select({ id: danhMuc.id, slug: danhMuc.slug }).from(danhMuc),
    db.select({ id: diaDanh.id, slug: diaDanh.slug }).from(diaDanh),
  ]);
  const map = (rs: { id: number; slug: string }[]) => new Map(rs.map((r) => [r.id, r.slug]));
  return dungBangChuyenHuong(cu, { dac_san: map(ds), hop_qua: map(hq), danh_muc: map(dm), dia_danh: map(dd) });
}
