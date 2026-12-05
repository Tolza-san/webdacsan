"use server";

import { eq } from "drizzle-orm";
import { after } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { giaoDichChuyenKhoan } from "@/db/schema";
import { getEnv } from "@/lib/env";
import { quetDonQuaHanVaThongBao } from "@/lib/quan-tri/quet-qua-han";
import { yeuCauAdmin } from "@/lib/quyen";
import { ganGiaoDich } from "@/lib/thanh-toan/xu-ly-giao-dich";
import { notify } from "@/lib/thong-bao/notify";

const ganSchema = z.object({
  giaoDichId: z.number().int().positive(),
  maDon: z.string().trim().toUpperCase().regex(/^DS[A-Z0-9]{6}$/, "Mã đơn có dạng DS + 6 ký tự (ví dụ DSAB12CD)."),
});

export type KetQuaGan = { ok: true; thongBao: string; maDon: string } | { ok: false; loi: string };

/**
 * Gán tay một Giao dịch chưa khớp vào đơn (mục 6.2, 12): đối soát lại như webhook. Đủ tiền cho đơn đang chờ
 * thì xác nhận luôn (email "đã nhận thanh toán"), còn lại bật cờ Cần kiểm tra (Telegram ⚠️).
 */
export async function ganGiaoDichVaoDon(dauVao: unknown): Promise<KetQuaGan> {
  const admin = await yeuCauAdmin();
  const v = ganSchema.safeParse(dauVao);
  if (!v.success) return { ok: false, loi: v.error.issues[0]?.message ?? "Dữ liệu không hợp lệ." };
  const db = getDb();
  const [gd] = await db.select({ soTien: giaoDichChuyenKhoan.soTien }).from(giaoDichChuyenKhoan).where(eq(giaoDichChuyenKhoan.id, v.data.giaoDichId));
  if (!gd) return { ok: false, loi: "Không tìm thấy giao dịch." };

  // Như webhook: quét đơn quá hạn trước, để đơn đã quá hạn được đối soát là "đã huỷ".
  await quetDonQuaHanVaThongBao();
  const kq = await ganGiaoDich(db, v.data.giaoDichId, v.data.maDon, admin.id, new Date());
  if (!kq.ok) return kq;
  console.info(JSON.stringify({ su_kien: "gan_giao_dich", giaoDichId: v.data.giaoDichId, maDon: v.data.maDon, ketQua: kq.ketQua, admin: admin.id }));

  const env = getEnv();
  const donId = kq.donId;
  const daXacNhan = kq.ketQua === "tu_xac_nhan";
  after(() => notify(daXacNhan ? "nhan_tien_tay" : "can_kiem_tra", donId, { db, env, soTienNhan: gd.soTien }));
  return {
    ok: true,
    maDon: v.data.maDon,
    thongBao: daXacNhan
      ? `Đã gán vào ${v.data.maDon} và xác nhận đã nhận tiền.`
      : `Đã gán vào ${v.data.maDon}; đơn được đánh dấu Cần kiểm tra.`,
  };
}
