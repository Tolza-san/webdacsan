"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { getDb } from "@/db";
import { TAG } from "@/lib/doc-du-lieu";
import { diaDanhSchema, huongSchema, loiZod, type KetQuaGhi, type KetQuaXoa } from "@/lib/quan-tri/dau-vao";
import { doiThuTuDiaDanh, luuDiaDanh, xoaDiaDanh } from "@/lib/quan-tri/dia-danh";
import { bocLoiGhi } from "@/lib/quan-tri/loi-ghi";
import { yeuCauAdmin } from "@/lib/quyen";

const idSchema = z.number().int().positive();

export async function luuDiaDanhHanhDong(id: number | null, dauVao: unknown): Promise<KetQuaGhi> {
  const admin = await yeuCauAdmin();
  if (id !== null && !idSchema.safeParse(id).success) return { ok: false, loi: "Mã Địa danh không hợp lệ." };
  const dv = diaDanhSchema.safeParse(dauVao);
  if (!dv.success) return { ok: false, loi: loiZod(dv.error) };
  const kq = await bocLoiGhi(() => luuDiaDanh(getDb(), id, dv.data));
  if (kq.ok) {
    updateTag(TAG.danhMucHang);
    console.info(JSON.stringify({ su_kien: "luu_dia_danh", id: kq.id, admin: admin.id }));
  }
  return kq;
}

export async function xoaDiaDanhHanhDong(id: number): Promise<KetQuaXoa> {
  const admin = await yeuCauAdmin();
  if (!idSchema.safeParse(id).success) return { ok: false, loi: "Mã Địa danh không hợp lệ." };
  const kq = await bocLoiGhi(() => xoaDiaDanh(getDb(), id));
  if (kq.ok) {
    updateTag(TAG.danhMucHang);
    console.info(JSON.stringify({ su_kien: "xoa_dia_danh", id, admin: admin.id }));
  }
  return kq;
}

export async function doiThuTuDiaDanhHanhDong(id: number, huong: unknown): Promise<KetQuaXoa> {
  await yeuCauAdmin();
  const h = huongSchema.safeParse(huong);
  if (!idSchema.safeParse(id).success || !h.success) return { ok: false, loi: "Dữ liệu không hợp lệ." };
  if (await doiThuTuDiaDanh(getDb(), id, h.data)) updateTag(TAG.danhMucHang);
  return { ok: true };
}
