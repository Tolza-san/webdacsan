import { and, count, eq, gte, lt, sum } from "drizzle-orm";
import type { Db } from "@/db";
import { cauHinhCuaHang, donHang, logThongBao, user } from "@/db/schema";
import { guiThat } from "@/lib/env";
import { vuotGioiHanEmail } from "@/lib/gioi-han/email";
import { gioiHanBat } from "@/lib/gioi-han/tan-suat";
import { dauNgayVN, sapHetHang, viecCanXuLy } from "@/lib/quan-tri/tong-quan";
import { emailTongKetNgay } from "./email";
import { guiEmailResend } from "./kenh";
import type { EnvThongBao } from "./notify";

const LECH_VN = 7 * 3_600_000;

/** Khoảng [tu, den) của ngày Việt Nam liền trước `bayGio`, kèm khoá "YYYY-MM-DD" và nhãn "dd/mm/yyyy". */
export function ngayHomQuaVN(bayGio: Date) {
  const tu = dauNgayVN(bayGio, 1);
  const den = dauNgayVN(bayGio);
  const khoa = new Date(tu.getTime() + LECH_VN).toISOString().slice(0, 10);
  const [y, m, d] = khoa.split("-");
  return { tu, den, khoa, nhan: `${d}/${m}/${y}` };
}

/** Khoá chống gửi trùng trong log_thong_bao: một bản tổng kết cho mỗi ngày Việt Nam. */
export const suKienTongKet = (khoa: string) => `tong_ket_ngay:${khoa}`;

/**
 * Gửi email tổng kết ngày hôm qua (giờ Việt Nam) cho mọi admin ([P2] mục 9.1).
 * Gọi từ cron hằng ngày trong after(). Không ném lỗi ra ngoài.
 * Chống gửi trùng: unique index của log_thong_bao có donId NULL nên không tự chặn trùng,
 * vì vậy kiểm tra trước theo (suKien, người nhận); mỗi admin nhận tối đa một bản cho mỗi ngày.
 * Trả về số thư đã ghi log (để test và log cron).
 */
export async function guiTongKetNgay(db: Db, env: EnvThongBao, bayGio: Date): Promise<number> {
  try {
    const admins = await db.select({ email: user.email }).from(user).where(eq(user.vaiTro, "admin"));
    if (admins.length === 0) return 0;

    const ngay = ngayHomQuaVN(bayGio);
    const suKien = suKienTongKet(ngay.khoa);
    const daGui = new Set(
      (await db.select({ nguoiNhan: logThongBao.nguoiNhan }).from(logThongBao).where(eq(logThongBao.suKien, suKien))).map((r) => r.nguoiNhan),
    );
    const canGui = admins.filter((a) => !daGui.has(a.email));
    if (canGui.length === 0) return 0;

    const [cauHinh] = await db.select().from(cauHinhCuaHang).where(eq(cauHinhCuaHang.id, 1));
    const trongNgay = (cot: typeof donHang.taoLuc | typeof donHang.ngayThanhToan) => and(gte(cot, ngay.tu), lt(cot, ngay.den));
    const [[{ soDonMoi }], [dt], viec, hang] = await Promise.all([
      db.select({ soDonMoi: count() }).from(donHang).where(trongNgay(donHang.taoLuc)),
      // Cùng định nghĩa Doanh thu với màn Tổng quan (tinhDoanhThu), nhưng chỉ trong ngày hôm qua.
      db
        .select({ tien: sum(donHang.tongTien), soDon: count() })
        .from(donHang)
        .where(and(eq(donHang.trangThaiThanhToan, "da_thanh_toan"), trongNgay(donHang.ngayThanhToan))),
      viecCanXuLy(db),
      sapHetHang(db, cauHinh.nguongSapHet),
    ]);

    const email = await emailTongKetNgay({
      cuaHang: {
        ten: cauHinh.tenCuaHang,
        khauHieu: cauHinh.khauHieu,
        phapLy: {
          tenChuThe: cauHinh.phapLyTenChuThe,
          diaChi: cauHinh.phapLyDiaChi,
          mst: cauHinh.phapLyMst,
          sdt: cauHinh.phapLySdt,
          email: cauHinh.phapLyEmail,
        },
      },
      ngay: ngay.nhan,
      soDonMoi,
      doanhThu: { tien: Number(dt?.tien ?? 0), soDon: dt?.soDon ?? 0 },
      viecCanXuLy: viec,
      nguongSapHet: cauHinh.nguongSapHet,
      sapHetHang: hang,
      linkAdmin: `${env.APP_URL}/admin`,
    });

    const coTheGui = guiThat(env) && Boolean(env.RESEND_API_KEY && env.EMAIL_FROM);
    let soThu = 0;
    for (const { email: den } of canGui) {
      const [log] = await db
        .insert(logThongBao)
        .values({
          suKien,
          kenh: "email",
          nguoiNhan: den,
          donId: null,
          trangThai: "da_luu",
          tieuDe: email.tieuDe,
          // Không có dữ liệu cá nhân của khách nên giữ được nội dung, nhưng làm giống notify cho nhất quán.
          noiDung: coTheGui ? "(không lưu nội dung khi gửi thật)" : email.html,
          noiDungText: coTheGui ? null : email.text,
        })
        .returning({ id: logThongBao.id });
      soThu++;

      // Ngoài production chỉ nằm trong hộp thư dev (log), không gửi thật.
      if (!coTheGui) {
        if (env.APP_ENV === "local") console.info(`[hộp thư dev] email → ${den}: ${email.tieuDe}`);
        continue;
      }
      if (gioiHanBat(env) && (await vuotGioiHanEmail(db, den, bayGio))) {
        await db.update(logThongBao).set({ trangThai: "loi", loi: "Vượt giới hạn email mỗi giờ" }).where(eq(logThongBao.id, log.id));
        continue;
      }
      try {
        await guiEmailResend(env, { den, ...email });
        await db.update(logThongBao).set({ trangThai: "da_gui" }).where(eq(logThongBao.id, log.id));
      } catch (e) {
        await db.update(logThongBao).set({ trangThai: "loi", loi: String(e).slice(0, 500) }).where(eq(logThongBao.id, log.id));
        console.error(JSON.stringify({ su_kien: "tong_ket_ngay_loi", loi: String(e) }));
      }
    }
    return soThu;
  } catch (e) {
    console.error(JSON.stringify({ su_kien: "tong_ket_ngay_loi", loi: String(e) }));
    return 0;
  }
}
