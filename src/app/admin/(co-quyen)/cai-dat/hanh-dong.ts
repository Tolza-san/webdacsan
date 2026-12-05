"use server";

import { revalidatePath, updateTag } from "next/cache";
import { getDb } from "@/db";
import { TAG } from "@/lib/doc-du-lieu";
import { getEnv } from "@/lib/env";
import { capNhatCauHinh, type KetQuaCapNhat, type NhapCuaHang, type NhapPhiShip, type NhapThanhToan } from "@/lib/quan-tri/cau-hinh";
import { goQuanTriVien, themQuanTriVien } from "@/lib/quan-tri/quan-tri-vien";
import { yeuCauAdmin } from "@/lib/quyen";

/** Lưu phần "Cửa hàng" của Cấu hình cửa hàng. */
export async function luuCuaHang(input: NhapCuaHang): Promise<KetQuaCapNhat> {
  await yeuCauAdmin();
  // Production: chỉ bật Nhận đơn khi website đã được xác nhận thông báo (mục 10.1).
  const kq = await capNhatCauHinh(getDb(), "cua_hang", input, { canThongBaoWebsite: getEnv().APP_ENV === "production" });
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

/** Lưu phần "Thanh toán": tài khoản nhận tiền VietQR và Hạn thanh toán. Đơn đang chờ giữ bản sao riêng. */
export async function luuThanhToan(input: NhapThanhToan): Promise<KetQuaCapNhat> {
  await yeuCauAdmin();
  const kq = await capNhatCauHinh(getDb(), "thanh_toan", input);
  if (kq.ok) updateTag(TAG.cauHinh);
  return kq;
}

/** Thêm quản trị viên theo email (mục 8). */
export async function themAdmin(email: string): Promise<{ ok: true } | { ok: false; loi: string }> {
  const nd = await yeuCauAdmin();
  const kq = await themQuanTriVien(getDb(), email, new Date());
  if (kq.ok) console.info(JSON.stringify({ su_kien: "them_admin", nguoiLam: nd.id }));
  revalidatePath("/admin/cai-dat");
  return kq;
}

/** Gỡ quyền quản trị viên: mất quyền ngay (xoá mọi phiên của người đó). */
export async function goAdmin(userId: string): Promise<{ ok: true } | { ok: false; loi: string }> {
  const nd = await yeuCauAdmin();
  const kq = await goQuanTriVien(getDb(), userId, nd.id, new Date());
  if (kq.ok) console.info(JSON.stringify({ su_kien: "go_admin", userId, nguoiLam: nd.id }));
  revalidatePath("/admin/cai-dat");
  return kq;
}
