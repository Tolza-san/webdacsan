import { and, count, eq, gt, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { logThongBao } from "@/db/schema";
import { EMAIL_MOI_DIA_CHI_MOI_GIO } from "./tan-suat";

/**
 * Đã gửi thật đủ EMAIL_MOI_DIA_CHI_MOI_GIO email tới địa chỉ này trong 1 giờ qua chưa (mục 17.5).
 * Đếm từ log thông báo (chỉ thư đã gửi thật), không cần bảng riêng.
 */
export async function vuotGioiHanEmail(db: Db, email: string, bayGio: Date): Promise<boolean> {
  const [{ n }] = await db
    .select({ n: count() })
    .from(logThongBao)
    .where(
      and(
        eq(logThongBao.kenh, "email"),
        eq(sql`lower(${logThongBao.nguoiNhan})`, email.trim().toLowerCase()),
        eq(logThongBao.trangThai, "da_gui"),
        gt(logThongBao.taoLuc, new Date(bayGio.getTime() - 3_600_000)),
      ),
    );
  return n >= EMAIL_MOI_DIA_CHI_MOI_GIO;
}
