"use server";

import { z } from "zod";
import { getDb } from "@/db";
import {
  doiTrangThaiMa,
  luuMaGiamGia,
  xoaMaGiamGia,
  type KetQuaLuuMa,
  type KetQuaThaoTacMa,
} from "@/lib/quan-tri/ma-giam-gia";
import { yeuCauAdmin } from "@/lib/quyen";

const idSchema = z.number().int().positive();
const trangThaiSchema = z.enum(["bat", "tat"]);

/** Kiểm tra đầu vào bằng Zod nằm trong `luuMaGiamGia` (schemaMaGiamGia). */
export async function luuMaGiamGiaHanhDong(id: number | null, dauVao: unknown): Promise<KetQuaLuuMa> {
  const admin = await yeuCauAdmin();
  if (id !== null && !idSchema.safeParse(id).success) return { ok: false, loi: { _: "Mã giảm giá không hợp lệ." } };
  const kq = await luuMaGiamGia(getDb(), id, dauVao);
  if (kq.ok) console.info(JSON.stringify({ su_kien: "luu_ma_giam_gia", id: kq.id, admin: admin.id }));
  return kq;
}

export async function xoaMaGiamGiaHanhDong(id: number): Promise<KetQuaThaoTacMa> {
  const admin = await yeuCauAdmin();
  if (!idSchema.safeParse(id).success) return { ok: false, loi: "Mã giảm giá không hợp lệ." };
  const kq = await xoaMaGiamGia(getDb(), id);
  if (kq.ok) console.info(JSON.stringify({ su_kien: "xoa_ma_giam_gia", id, admin: admin.id }));
  return kq;
}

export async function doiTrangThaiMaHanhDong(id: number, trangThai: unknown): Promise<KetQuaThaoTacMa> {
  const admin = await yeuCauAdmin();
  const tt = trangThaiSchema.safeParse(trangThai);
  if (!idSchema.safeParse(id).success || !tt.success) return { ok: false, loi: "Dữ liệu không hợp lệ." };
  const kq = await doiTrangThaiMa(getDb(), id, tt.data);
  if (kq.ok) console.info(JSON.stringify({ su_kien: "doi_trang_thai_ma_giam_gia", id, trangThai: tt.data, admin: admin.id }));
  return kq;
}
