"use server";

import { updateTag } from "next/cache";
import { getDb } from "@/db";
import { TAG } from "@/lib/doc-du-lieu";
import { capNhatCauHinh, type KetQuaCapNhat, type NhapCuaHang, type NhapPhiShip } from "@/lib/quan-tri/cau-hinh";
import { yeuCauAdmin } from "@/lib/quyen";

/** Lưu phần "Cửa hàng" của Cấu hình cửa hàng. */
export async function luuCuaHang(input: NhapCuaHang): Promise<KetQuaCapNhat> {
  await yeuCauAdmin();
  const kq = await capNhatCauHinh(getDb(), "cua_hang", input);
  if (kq.ok) updateTag(TAG.cauHinh);
  return kq;
}

/** Lưu phần "Phí ship" của Cấu hình cửa hàng. */
export async function luuPhiShip(input: NhapPhiShip): Promise<KetQuaCapNhat> {
  await yeuCauAdmin();
  const kq = await capNhatCauHinh(getDb(), "phi_ship", input);
  if (kq.ok) updateTag(TAG.cauHinh);
  return kq;
}
