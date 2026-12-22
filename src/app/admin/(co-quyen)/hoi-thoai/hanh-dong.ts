"use server";

import { z } from "zod";
import { getDb } from "@/db";
import { danhDauDaXem, traLoi, type KetQuaTraLoi } from "@/lib/hoi-thoai/hoi-thoai";
import { yeuCauAdmin } from "@/lib/quyen";

const idSchema = z.number().int().positive();

/** Kiểm tra nội dung (1–1.000 ký tự) nằm trong `traLoi`. */
export async function traLoiHanhDong(id: number, noiDung: unknown): Promise<KetQuaTraLoi> {
  const admin = await yeuCauAdmin();
  if (!idSchema.safeParse(id).success) return { ok: false, loi: "Hội thoại không hợp lệ." };
  const kq = await traLoi(getDb(), id, noiDung, new Date());
  if (kq.ok) console.info(JSON.stringify({ su_kien: "tra_loi_hoi_thoai", id, admin: admin.id }));
  return kq;
}

export async function danhDauDaXemHanhDong(id: number, denId: number): Promise<void> {
  await yeuCauAdmin();
  if (!idSchema.safeParse(id).success || !idSchema.safeParse(denId).success) return;
  await danhDauDaXem(getDb(), id, denId);
}
