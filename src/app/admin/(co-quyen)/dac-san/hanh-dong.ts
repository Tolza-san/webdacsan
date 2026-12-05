"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { getDb } from "@/db";
import { TAG } from "@/lib/doc-du-lieu";
import { dacSanSchema, loiZod, type KetQuaGhi, type KetQuaXoa } from "@/lib/quan-tri/dau-vao";
import { luuDacSan, xoaDacSan } from "@/lib/quan-tri/dac-san";
import { bocLoiGhi } from "@/lib/quan-tri/loi-ghi";
import { yeuCauAdmin } from "@/lib/quyen";

const idSchema = z.number().int().positive();

/** Lưu Form Đặc sản (tạo mới khi id = null). */
export async function luuDacSanHanhDong(id: number | null, dauVao: unknown): Promise<KetQuaGhi> {
  const admin = await yeuCauAdmin();
  if (id !== null && !idSchema.safeParse(id).success) return { ok: false, loi: "Mã Đặc sản không hợp lệ." };
  const dv = dacSanSchema.safeParse(dauVao);
  if (!dv.success) return { ok: false, loi: loiZod(dv.error) };
  const kq = await bocLoiGhi(() => luuDacSan(getDb(), id, dv.data, `admin:${admin.id}`));
  if (kq.ok) {
    updateTag(TAG.danhMucHang);
    console.info(JSON.stringify({ su_kien: "luu_dac_san", id: kq.id, admin: admin.id }));
  }
  return kq;
}

export async function xoaDacSanHanhDong(id: number): Promise<KetQuaXoa> {
  const admin = await yeuCauAdmin();
  if (!idSchema.safeParse(id).success) return { ok: false, loi: "Mã Đặc sản không hợp lệ." };
  const kq = await bocLoiGhi(() => xoaDacSan(getDb(), id));
  if (kq.ok) {
    updateTag(TAG.danhMucHang);
    console.info(JSON.stringify({ su_kien: "xoa_dac_san", id, admin: admin.id }));
  }
  return kq;
}
