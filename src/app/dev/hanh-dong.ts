"use server";

import { and, desc, eq, like } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { donHang, giaoDichChuyenKhoan } from "@/db/schema";
import { guiWebhookSePay, soTienGiaLap, taoIdGiaLap, taoPayloadSePay } from "@/lib/dev/gia-lap-sepay";
import { luiThoiDiemDat } from "@/lib/dev/lui-thoi-gian";
import { devToolsEnabled, getEnv } from "@/lib/env";
import { quetDonQuaHanVaThongBao } from "@/lib/quan-tri/quet-qua-han";
import { yeuCauAdmin } from "@/lib/quyen";

/**
 * Server action của công cụ dev (mục 15.2). Action gọi được trực tiếp (không qua layout /dev),
 * nên mỗi action tự kiểm tra lại: phải là admin và không phải production.
 */

export type KetQuaDev = { ok: true; thongBao: string } | { ok: false; loi: string };

async function yeuCauDev() {
  const admin = await yeuCauAdmin();
  const env = getEnv();
  if (!devToolsEnabled(env)) return { admin, env, loi: "Công cụ dev bị tắt ở production." };
  return { admin, env, loi: null };
}

const KHONG_CO_KHOA = "Chưa đặt SEPAY_WEBHOOK_KEY: thêm SEPAY_WEBHOOK_KEY=<chuỗi bất kỳ> vào .env.local rồi khởi động lại dev server.";

async function gui(env: ReturnType<typeof getEnv>, payload: unknown): Promise<KetQuaDev> {
  if (!env.SEPAY_WEBHOOK_KEY) return { ok: false, loi: KHONG_CO_KHOA };
  try {
    const kq = await guiWebhookSePay({ appUrl: env.APP_URL, khoa: env.SEPAY_WEBHOOK_KEY, payload });
    const tomTat = `Webhook trả HTTP ${kq.status} ${JSON.stringify(kq.body)}`;
    return kq.status === 200 ? { ok: true, thongBao: tomTat } : { ok: false, loi: tomTat };
  } catch (e) {
    return { ok: false, loi: `Không gọi được ${env.APP_URL}/api/webhook/sepay (APP_URL có đúng cổng dev server không?): ${String(e)}` };
  }
}

const maDonSchema = z.string().trim().toUpperCase().regex(/^DS[A-Z0-9]{6}$/, "Mã đơn có dạng DS + 6 ký tự.");
const giaLapSchema = z.object({ maDon: maDonSchema, loai: z.enum(["du", "thieu", "thua", "gui_lai"]) });

/** Giả lập SePay trong chi tiết đơn: nhận đủ / thiếu / thừa, hoặc gửi lại giao dịch SePay gần nhất của đơn. */
export async function giaLapSePay(dauVao: unknown): Promise<KetQuaDev> {
  const { env, loi } = await yeuCauDev();
  if (loi) return { ok: false, loi };
  const v = giaLapSchema.safeParse(dauVao);
  if (!v.success) return { ok: false, loi: "Dữ liệu không hợp lệ." };
  const db = getDb();
  const [don] = await db
    .select({ id: donHang.id, maDon: donHang.maDon, tongTien: donHang.tongTien, phuongThuc: donHang.phuongThuc, taiKhoanNhan: donHang.taiKhoanNhan })
    .from(donHang)
    .where(eq(donHang.maDon, v.data.maDon));
  if (!don) return { ok: false, loi: "Không tìm thấy đơn." };
  if (don.phuongThuc !== "vietqr") return { ok: false, loi: "Chỉ giả lập cho đơn VietQR." };

  if (v.data.loai === "gui_lai") {
    // Gửi lại đúng body đã gửi (SePay gửi lại cùng id khi không nhận được phản hồi thành công).
    const [cu] = await db
      .select({ duLieuTho: giaoDichChuyenKhoan.duLieuTho })
      .from(giaoDichChuyenKhoan)
      .where(and(eq(giaoDichChuyenKhoan.donId, don.id), like(giaoDichChuyenKhoan.idGiaoDich, "sepay:%")))
      .orderBy(desc(giaoDichChuyenKhoan.id))
      .limit(1);
    if (!cu) return { ok: false, loi: "Đơn chưa có giao dịch SePay nào để gửi lại." };
    return gui(env, cu.duLieuTho);
  }

  const payload = taoPayloadSePay({
    id: taoIdGiaLap(),
    maDon: don.maDon,
    soTien: soTienGiaLap(don.tongTien, v.data.loai),
    soTaiKhoan: don.taiKhoanNhan?.soTaiKhoan ?? "",
    nganHang: don.taiKhoanNhan?.tenNganHang ?? "",
    bayGio: new Date(),
  });
  return gui(env, payload);
}

const khongKhopSchema = z.object({ soTien: z.number().int().min(1_000).max(100_000_000) });

/** Trang /dev: giao dịch có nội dung không chứa Mã đơn nào (vào danh sách Giao dịch chưa khớp). */
export async function giaLapGiaoDichKhongKhop(dauVao: unknown): Promise<KetQuaDev> {
  const { env, loi } = await yeuCauDev();
  if (loi) return { ok: false, loi };
  const v = khongKhopSchema.safeParse(dauVao);
  if (!v.success) return { ok: false, loi: "Số tiền phải là số nguyên từ 1.000đ." };
  const payload = taoPayloadSePay({ id: taoIdGiaLap(), maDon: null, soTien: v.data.soTien, soTaiKhoan: "", nganHang: "", bayGio: new Date() });
  return gui(env, payload);
}

/** Trang /dev: "Chạy ngay" tác vụ huỷ đơn VietQR quá hạn (mục 5.4), kèm email "đã huỷ". */
export async function chayQuetQuaHan(): Promise<KetQuaDev> {
  const { loi } = await yeuCauDev();
  if (loi) return { ok: false, loi };
  const daHuy = await quetDonQuaHanVaThongBao();
  return { ok: true, thongBao: daHuy.length === 0 ? "Không có đơn nào quá hạn." : `Đã huỷ ${daHuy.length} đơn quá hạn.` };
}

const luiSchema = z.object({ maDon: maDonSchema });

/** Trang /dev: lùi thời điểm đặt (và Hạn thanh toán) của một đơn 25 giờ. */
export async function luiThoiDiemDat25Gio(dauVao: unknown): Promise<KetQuaDev> {
  const { admin, loi } = await yeuCauDev();
  if (loi) return { ok: false, loi };
  const v = luiSchema.safeParse(dauVao);
  if (!v.success) return { ok: false, loi: v.error.issues[0]?.message ?? "Mã đơn không hợp lệ." };
  const kq = await luiThoiDiemDat(getDb(), v.data.maDon, { gio: 25, adminId: admin.id, bayGio: new Date() });
  if (!kq.ok) return kq;
  console.info(JSON.stringify({ su_kien: "dev_lui_thoi_gian", maDon: v.data.maDon, admin: admin.id }));
  return { ok: true, thongBao: `Đã lùi ${v.data.maDon} 25 giờ. Bấm “Chạy ngay” (hoặc mở danh sách đơn) để huỷ nếu đã quá hạn.` };
}
