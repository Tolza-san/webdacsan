import { and, asc, count, eq, gt, lt, lte } from "drizzle-orm";
import type { Db } from "@/db";
import { luotTanSuat } from "@/db/schema";
import type { Env } from "@/lib/env";

/**
 * Giới hạn tần suất (mục 17.5): cửa sổ trượt, đếm lượt trong bảng `luot_tan_suat`.
 * Hai yêu cầu đến cùng lúc có thể cùng lọt qua lượt cuối (không khoá); chấp nhận được với
 * mục đích chống lạm dụng, không phải đếm chính xác.
 */

export type Luat = { toiDa: number; cuaSoGiay: number };

export const LUAT = {
  /** Mỗi email 3 mã/15 phút (mục 8). */
  otpEmail: { toiDa: 3, cuaSoGiay: 15 * 60 },
  /** "Gửi lại mã" chờ 60 giây (mục 8). */
  otpEmailGuiLai: { toiDa: 1, cuaSoGiay: 60 },
  /** Mỗi IP 10 mã/giờ (mục 8). */
  otpIp: { toiDa: 10, cuaSoGiay: 60 * 60 },
  /** Mỗi IP khoảng 5 đơn/giờ (mục 5.2). */
  datDonIp: { toiDa: 5, cuaSoGiay: 60 * 60 },
  /** Tra cứu đơn theo IP và theo SĐT (mục 17.5). */
  traCuuIp: { toiDa: 10, cuaSoGiay: 15 * 60 },
  traCuuSdt: { toiDa: 5, cuaSoGiay: 15 * 60 },
  /** Hội thoại (ticket 20): mỗi trình duyệt 20 tin/10 phút; mỗi IP 5 Hội thoại mới/giờ. */
  tinKhach: { toiDa: 20, cuaSoGiay: 10 * 60 },
  hoiThoaiMoiIp: { toiDa: 5, cuaSoGiay: 60 * 60 },
} as const satisfies Record<string, Luat>;

/** Số email gửi thật tới một địa chỉ mỗi giờ (mục 17.5). Đếm từ log thông báo. */
export const EMAIL_MOI_DIA_CHI_MOI_GIO = 10;

/** Mỗi SĐT tối đa 2 đơn VietQR chưa thanh toán cùng lúc (mục 5.2). */
export const TOI_DA_DON_VIETQR_CHUA_TRA_MOI_SDT = 2;
/** Mỗi SĐT tối đa 3 đơn Chờ xác nhận cùng lúc, để không ai giữ hết tồn kho bằng đơn COD giả. */
export const TOI_DA_DON_CHO_XAC_NHAN_MOI_SDT = 3;

/**
 * Có bật giới hạn không: production luôn bật; local/preview bật khi GIOI_HAN_TAN_SUAT=bat
 * (để test tay). Tắt mặc định ngoài production vì cản trở việc test.
 */
export function gioiHanBat(env: Pick<Env, "APP_ENV" | "GIOI_HAN_TAN_SUAT">): boolean {
  return env.APP_ENV === "production" || env.GIOI_HAN_TAN_SUAT === "bat";
}

export type KetQuaLuot = { ok: true } | { ok: false; thuLaiSauGiay: number };

/**
 * Kiểm tra tất cả các luật; nếu không luật nào vượt thì ghi một lượt cho mỗi khoá.
 * Vượt thì không ghi gì (lượt bị chặn không tính), trả số giây phải chờ lâu nhất.
 */
export async function thuLuot(db: Db, cacLuot: { khoa: string; luat: Luat }[], bayGio: Date): Promise<KetQuaLuot> {
  let cho = 0;
  for (const { khoa, luat } of cacLuot) {
    const tu = new Date(bayGio.getTime() - luat.cuaSoGiay * 1000);
    // Dọn lượt cũ của khoá này luôn, để bảng không phình.
    await db.delete(luotTanSuat).where(and(eq(luotTanSuat.khoa, khoa), lte(luotTanSuat.luc, tu)));
    const [{ n }] = await db
      .select({ n: count() })
      .from(luotTanSuat)
      .where(and(eq(luotTanSuat.khoa, khoa), gt(luotTanSuat.luc, tu)));
    if (n >= luat.toiDa) {
      // Lượt cũ nhất trong cửa sổ hết hạn thì có chỗ cho lượt mới.
      const [cuNhat] = await db
        .select({ luc: luotTanSuat.luc })
        .from(luotTanSuat)
        .where(and(eq(luotTanSuat.khoa, khoa), gt(luotTanSuat.luc, tu)))
        .orderBy(asc(luotTanSuat.luc))
        .limit(1);
      const het = cuNhat.luc.getTime() + luat.cuaSoGiay * 1000;
      cho = Math.max(cho, Math.ceil((het - bayGio.getTime()) / 1000));
    }
  }
  if (cho > 0) return { ok: false, thuLaiSauGiay: cho };
  if (cacLuot.length > 0) await db.insert(luotTanSuat).values(cacLuot.map(({ khoa }) => ({ khoa, luc: bayGio })));
  return { ok: true };
}

/** Xoá lượt cũ hơn 1 ngày (cửa sổ dài nhất là 1 giờ). Gọi từ tác vụ định kỳ. */
export async function donLuotCu(db: Db, bayGio: Date): Promise<void> {
  await db.delete(luotTanSuat).where(lt(luotTanSuat.luc, new Date(bayGio.getTime() - 24 * 3_600_000)));
}

/** "3 phút" / "45 giây" cho thông báo chờ. */
export function dinhDangCho(giay: number): string {
  return giay >= 60 ? `${Math.ceil(giay / 60)} phút` : `${giay} giây`;
}
