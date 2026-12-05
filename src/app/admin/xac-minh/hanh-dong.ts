"use server";

import QRCode from "qrcode";
import { getDb } from "@/db";
import { khoaBiMat } from "@/lib/auth";
import { layCauHinh } from "@/lib/doc-du-lieu";
import {
  batDauCaiDat,
  danhDauPhienDaXacMinh,
  tatHaiBuoc,
  xacMinhMa,
  xacNhanCaiDat,
} from "@/lib/hai-buoc/hai-buoc";
import { uriOtpauth } from "@/lib/hai-buoc/totp";
import { batBuocHaiBuoc, tinhTrangAdmin, yeuCauAdmin } from "@/lib/quyen";

/** Admin đã đăng nhập (bước 1), ở bất kỳ trạng thái 2FA nào; không thì báo lỗi. */
async function adminBuoc1() {
  const tt = await tinhTrangAdmin();
  if (tt.loai === "chua_dang_nhap" || tt.loai === "khong_co_quyen") throw new Error("Không có quyền.");
  return tt;
}

const log = (su_kien: string, userId: string) => console.info(JSON.stringify({ su_kien, userId }));

/** Nhập mã ở bước 2 khi đăng nhập. Đúng thì đánh dấu phiên đã xác minh. */
export async function xacMinhPhien(ma: string): Promise<{ ok: true; conMaDuPhong: number; dungMaDuPhong: boolean } | { ok: false; loi: string }> {
  const tt = await adminBuoc1();
  if (tt.loai !== "can_xac_minh") return { ok: true, conMaDuPhong: -1, dungMaDuPhong: false };
  const kq = await xacMinhMa(getDb(), tt.nd.id, ma, new Date(), khoaBiMat());
  if (!kq.ok) {
    log("hai_buoc_sai", tt.nd.id);
    return kq;
  }
  await danhDauPhienDaXacMinh(getDb(), tt.nd.phienId, new Date());
  log(kq.dungMaDuPhong ? "hai_buoc_ma_du_phong" : "hai_buoc_ok", tt.nd.id);
  return { ok: true, conMaDuPhong: kq.conMaDuPhong, dungMaDuPhong: kq.dungMaDuPhong };
}

/** Bắt đầu cài: khoá mới + mã QR để quét bằng app xác thực. */
export async function batDauCaiHaiBuoc(): Promise<{ ok: true; khoa: string; anhQr: string } | { ok: false; loi: string }> {
  const tt = await adminBuoc1();
  if (tt.loai === "can_xac_minh") return { ok: false, loi: "Vui lòng xác minh 2 bước trước." };
  const kq = await batDauCaiDat(getDb(), tt.nd.id, khoaBiMat());
  if (!kq.ok) return kq;
  const { tenCuaHang } = await layCauHinh();
  const anhQr = await QRCode.toDataURL(uriOtpauth(kq.khoa, tt.nd.email, `${tenCuaHang} (quản trị)`), { margin: 1, width: 220 });
  return { ok: true, khoa: kq.khoa, anhQr };
}

/** Nhập mã đầu tiên để bật; phiên hiện tại coi như đã xác minh. Trả 10 mã dự phòng. */
export async function xacNhanCaiHaiBuoc(ma: string): Promise<{ ok: true; maDuPhong: string[] } | { ok: false; loi: string }> {
  const tt = await adminBuoc1();
  if (tt.loai === "can_xac_minh") return { ok: false, loi: "Vui lòng xác minh 2 bước trước." };
  const kq = await xacNhanCaiDat(getDb(), tt.nd.id, ma, new Date(), khoaBiMat());
  if (!kq.ok) return kq;
  await danhDauPhienDaXacMinh(getDb(), tt.nd.phienId, new Date());
  log("hai_buoc_bat", tt.nd.id);
  return kq;
}

/** Tắt 2FA (chỉ ngoài production): phải nhập mã hiện tại. */
export async function tatHaiBuocCuaToi(ma: string): Promise<{ ok: true } | { ok: false; loi: string }> {
  const nd = await yeuCauAdmin();
  if (batBuocHaiBuoc()) return { ok: false, loi: "Production bắt buộc admin bật xác minh 2 bước." };
  const kq = await xacMinhMa(getDb(), nd.id, ma, new Date(), khoaBiMat());
  if (!kq.ok) return kq;
  await tatHaiBuoc(getDb(), nd.id);
  log("hai_buoc_tat", nd.id);
  return { ok: true };
}
