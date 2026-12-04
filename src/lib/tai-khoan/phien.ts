import "server-only";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { logThongBao } from "@/db/schema";
import { layCauHinh } from "@/lib/doc-du-lieu";
import { getEnv, guiThat } from "@/lib/env";
import { yeuCauKhach, type NguoiDungPhien } from "@/lib/quyen";
import { emailOtp } from "@/lib/thong-bao/email/otp";
import { guiEmailResend } from "@/lib/thong-bao/kenh";
import { daDongY } from "./tai-khoan";

/**
 * Trang trong khu Tài khoản khách: phải đăng nhập (về trang đăng nhập kèm đường quay lại)
 * và đã ghi Bản ghi đồng ý lần đầu (không thì về trang đồng ý). Đọc cookie: gọi trong <Suspense>.
 */
export async function yeuCauKhachDaDongY(duongDan: string): Promise<NguoiDungPhien> {
  const nd = await yeuCauKhach(duongDan);
  if (!(await daDongY(getDb(), nd.id))) redirect(`/tai-khoan/dong-y?tiep=${encodeURIComponent(duongDan)}`);
  return nd;
}

/**
 * Gửi mã xác nhận xoá tài khoản (mục 8, 9.2). Ghi vào hộp thư dev (log_thong_bao); chỉ lưu nội dung
 * (có mã) khi không gửi thật, giống mã đăng nhập. Gửi qua Resend khi guiThat và có đủ khoá.
 */
export async function guiEmailMaXoa(email: string, ma: string): Promise<void> {
  const env = getEnv();
  const db = getDb();
  const ch = await layCauHinh();
  const thu = await emailOtp(
    {
      ten: ch.tenCuaHang,
      khauHieu: ch.khauHieu,
      phapLy: { tenChuThe: ch.phapLyTenChuThe, diaChi: ch.phapLyDiaChi, mst: ch.phapLyMst, sdt: ch.phapLySdt, email: ch.phapLyEmail },
    },
    ma,
    "xoa_tai_khoan",
  );
  const that = guiThat(env) && Boolean(env.RESEND_API_KEY && env.EMAIL_FROM);
  const [log] = await db
    .insert(logThongBao)
    .values({
      suKien: "xoa_tai_khoan",
      kenh: "email",
      nguoiNhan: email,
      trangThai: "da_luu",
      tieuDe: that ? "Mã xác nhận xoá tài khoản" : thu.tieuDe,
      noiDung: that ? "(không lưu nội dung khi gửi thật)" : thu.html,
      noiDungText: that ? null : thu.text,
    })
    .returning({ id: logThongBao.id });
  if (!that) {
    if (env.APP_ENV === "local") console.info(`[hộp thư dev] Mã xoá tài khoản → ${email}: ${ma}`);
    return;
  }
  try {
    await guiEmailResend(env, { den: email, ...thu });
    await db.update(logThongBao).set({ trangThai: "da_gui" }).where(eq(logThongBao.id, log.id));
  } catch (e) {
    await db.update(logThongBao).set({ trangThai: "loi", loi: String(e).slice(0, 200) }).where(eq(logThongBao.id, log.id));
  }
}
