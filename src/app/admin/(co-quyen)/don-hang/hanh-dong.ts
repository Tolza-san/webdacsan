"use server";

import { eq } from "drizzle-orm";
import { updateTag } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { donHang } from "@/db/schema";
import { HANG_VAN_CHUYEN, type ThaoTac } from "@/lib/don-hang/may-trang-thai";
import { suaNguoiNhan, thucHienThaoTac } from "@/lib/don-hang/thao-tac";
import { TAG } from "@/lib/doc-du-lieu";
import { getEnv } from "@/lib/env";
import { yeuCauAdmin } from "@/lib/quyen";
import { notify } from "@/lib/thong-bao/notify";

const thaoTacSchema: z.ZodType<ThaoTac> = z.discriminatedUnion("loai", [
  z.object({ loai: z.literal("xac_nhan") }),
  z.object({ loai: z.literal("giao_hang"), hangVanChuyen: z.enum(HANG_VAN_CHUYEN), maVanDon: z.string().max(50) }),
  z.object({ loai: z.literal("da_giao") }),
  z.object({ loai: z.literal("admin_huy"), lyDo: z.string().max(300), congLaiTonKho: z.boolean() }),
  z.object({ loai: z.literal("hoan_tien"), soTienHoan: z.number().int(), ghiChu: z.string().max(300) }),
  z.object({ loai: z.literal("nhan_tien") }),
  z.object({ loai: z.literal("khoi_phuc") }),
  z.object({ loai: z.literal("go_co") }),
]);

async function timDonId(maDon: string) {
  const [d] = await getDb().select({ id: donHang.id }).from(donHang).where(eq(donHang.maDon, maDon));
  return d?.id ?? null;
}

/**
 * Admin thực hiện một thao tác hợp lệ trên đơn (mục 5.3). `canhBao`: ví dụ khôi phục khi tồn kho
 * không đủ ("Thiếu N sản phẩm…"), giao diện hiện thành toast cảnh báo.
 */
export async function thaoTacDon(
  maDon: string,
  dauVao: unknown,
): Promise<{ ok: true; canhBao: string | null } | { ok: false; loi: string }> {
  const admin = await yeuCauAdmin();
  const tt = thaoTacSchema.safeParse(dauVao);
  if (!tt.success) return { ok: false, loi: "Dữ liệu không hợp lệ." };
  const donId = await timDonId(maDon);
  if (!donId) return { ok: false, loi: "Không tìm thấy đơn." };
  const db = getDb();
  const kq = await thucHienThaoTac(db, donId, tt.data, { nguoi: "admin", adminId: admin.id }, new Date());
  if (!kq.ok) return kq;
  console.info(JSON.stringify({ su_kien: "thao_tac_don", maDon, loai: tt.data.loai, admin: admin.id }));
  // Huỷ có thể cộng lại tồn kho; khôi phục trừ lại tồn kho.
  if (tt.data.loai === "admin_huy" || tt.data.loai === "khoi_phuc") updateTag(TAG.danhMucHang);
  // nhan_tien của admin trả suKien "nhan_tien_tay" (email "đã nhận thanh toán", không Telegram).
  const suKien = kq.suKien;
  if (suKien) after(() => notify(suKien, donId, { db, env: getEnv() }));
  return { ok: true, canhBao: kq.canhBao };
}

const nguoiNhanSchema = z.object({
  hoTen: z.string().max(100),
  sdt: z.string().max(20),
  tinhMa: z.string().max(5),
  xaMa: z.string().max(10),
  diaChiChiTiet: z.string().max(200),
  ghiChu: z.string().max(500),
});

export async function suaNguoiNhanDon(maDon: string, dauVao: unknown) {
  const admin = await yeuCauAdmin();
  const nn = nguoiNhanSchema.safeParse(dauVao);
  if (!nn.success) return { ok: false as const, loi: "Dữ liệu không hợp lệ." };
  const donId = await timDonId(maDon);
  if (!donId) return { ok: false as const, loi: "Không tìm thấy đơn." };
  return suaNguoiNhan(getDb(), donId, nn.data, admin.id, new Date());
}
