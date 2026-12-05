"use server";

import { revalidatePath, updateTag } from "next/cache";
import { getDb } from "@/db";
import { TAG } from "@/lib/doc-du-lieu";
import { yeuCauAdmin } from "@/lib/quyen";
import { dieuChinhTonKho, type DieuChinhDauVao } from "@/lib/ton-kho/ton-kho";

/** Điều chỉnh tồn kho (nhập hàng, kiểm kê, hỏng/mất); ghi Nhật ký tồn kho. */
export async function dieuChinh(dauVao: DieuChinhDauVao): Promise<{ ok: true; soMoi: number } | { ok: false; loi: string }> {
  const nd = await yeuCauAdmin();
  const kq = await dieuChinhTonKho(getDb(), dauVao, `admin:${nd.id}`, new Date());
  if (!kq.ok) return kq;
  // Tồn kho hiện trên trang bán hàng ("còn hàng / hết hàng") đọc từ cache danh mục hàng.
  updateTag(TAG.danhMucHang);
  revalidatePath("/admin/ton-kho");
  return { ok: true, soMoi: kq.soMoi };
}
