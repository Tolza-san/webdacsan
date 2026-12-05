import { eq } from "drizzle-orm";
import type { Db } from "@/db";
import { donHang, nhatKyDon } from "@/db/schema";

const MOT_GIO = 3_600_000;

/**
 * Công cụ dev "Lùi thời điểm đặt" (mục 15.2): dời `taoLuc` và `hanThanhToan` của một đơn về trước
 * `gio` giờ để thử tự huỷ quá hạn mà không phải chờ. Ghi nhật ký đơn "dev: lùi thời gian".
 */
export async function luiThoiDiemDat(
  db: Db,
  maDon: string,
  v: { gio: number; adminId: string; bayGio: Date },
): Promise<{ ok: true; donId: number } | { ok: false; loi: string }> {
  const ma = maDon.trim().toUpperCase();
  const lui = v.gio * MOT_GIO;
  return db.transaction(async (tx) => {
    const [don] = await tx
      .select({ id: donHang.id, taoLuc: donHang.taoLuc, hanThanhToan: donHang.hanThanhToan })
      .from(donHang)
      .where(eq(donHang.maDon, ma));
    if (!don) return { ok: false as const, loi: `Không tìm thấy đơn ${ma}.` };
    await tx
      .update(donHang)
      .set({
        taoLuc: new Date(don.taoLuc.getTime() - lui),
        hanThanhToan: don.hanThanhToan ? new Date(don.hanThanhToan.getTime() - lui) : null,
      })
      .where(eq(donHang.id, don.id));
    await tx.insert(nhatKyDon).values({
      donId: don.id,
      thoiDiem: v.bayGio,
      nguoiLam: `admin:${v.adminId}`,
      loai: "dev_lui_thoi_gian",
      lyDo: `dev: lùi thời gian ${v.gio} giờ`,
    });
    return { ok: true as const, donId: don.id };
  });
}
