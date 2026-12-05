import { asc } from "drizzle-orm";
import type { Db } from "@/db";
import {
  anhDacSan,
  anhHopQua,
  dacSan,
  danhMuc,
  diaDanh,
  hopQua,
  quyCach,
  thanhPhanHopQua,
} from "@/db/schema";

/**
 * Toàn bộ danh mục hàng (dưới 100 Đặc sản) tải trong một lần, kể cả bản ghi Ẩn.
 * Các trang dựng dữ liệu từ bản này bằng hàm thuần trong `xem.ts`.
 * Phải tuần tự hoá được (đi qua `use cache`): chỉ object thường, mảng, Date.
 */
export type DanhMucHang = Awaited<ReturnType<typeof taiDanhMucHang>>;
export type DacSanDay = DanhMucHang["dacSan"][number];
export type HopQuaDay = DanhMucHang["hopQua"][number];
export type QuyCachDay = DacSanDay["quyCach"][number];

function nhomTheo<T, K>(ds: T[], khoa: (x: T) => K): Map<K, T[]> {
  const m = new Map<K, T[]>();
  for (const x of ds) {
    const k = khoa(x);
    const nhom = m.get(k);
    if (nhom) nhom.push(x);
    else m.set(k, [x]);
  }
  return m;
}

export async function taiDanhMucHang(db: Db) {
  const [dms, dds, dss, anhDs, qcs, hqs, anhHq, tps] = await Promise.all([
    db.select().from(danhMuc).orderBy(asc(danhMuc.thuTu), asc(danhMuc.id)),
    db.select().from(diaDanh).orderBy(asc(diaDanh.thuTu), asc(diaDanh.id)),
    db.select().from(dacSan).orderBy(asc(dacSan.id)),
    db.select().from(anhDacSan).orderBy(asc(anhDacSan.thuTu), asc(anhDacSan.id)),
    db.select().from(quyCach).orderBy(asc(quyCach.thuTu), asc(quyCach.id)),
    db.select().from(hopQua).orderBy(asc(hopQua.id)),
    db.select().from(anhHopQua).orderBy(asc(anhHopQua.thuTu), asc(anhHopQua.id)),
    db.select().from(thanhPhanHopQua).orderBy(asc(thanhPhanHopQua.id)),
  ]);

  const anhTheoDs = nhomTheo(anhDs, (a) => a.dacSanId);
  const qcTheoDs = nhomTheo(qcs, (q) => q.dacSanId);
  const anhTheoHq = nhomTheo(anhHq, (a) => a.hopQuaId);
  const tpTheoHq = nhomTheo(tps, (t) => t.hopQuaId);

  return {
    danhMuc: dms,
    diaDanh: dds,
    dacSan: dss.map((d) => ({
      ...d,
      anh: anhTheoDs.get(d.id) ?? [],
      quyCach: qcTheoDs.get(d.id) ?? [],
    })),
    hopQua: hqs.map((h) => ({
      ...h,
      anh: anhTheoHq.get(h.id) ?? [],
      thanhPhan: (tpTheoHq.get(h.id) ?? []).map(({ quyCachId, soLuong }) => ({ quyCachId, soLuong })),
    })),
  };
}
