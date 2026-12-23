import { and, eq, inArray, isNull, lt, ne, or, sql, type AnyColumn, type SQL } from "drizzle-orm";
import type { Db } from "@/db";
import { banGhiDongY, donHang, hoiThoai, logThongBao, session, soDiaChi, user } from "@/db/schema";
import { xoaHoiThoaiCuaKhach } from "@/lib/hoi-thoai/hoi-thoai";

/**
 * Ẩn danh hoá dữ liệu cá nhân (mục 10.5). Giữ Mã đơn, hàng, tiền, ngày, tỉnh nhận, nhật ký;
 * thay tên, SĐT, email, địa chỉ chi tiết bằng "Đã ẩn danh". Không đảo ngược được.
 */

export const AN_DANH = "Đã ẩn danh";
/** Thông tin liên hệ trên đơn tự ẩn danh sau 2 năm kể từ khi đơn kết thúc. */
export const NGAY_TU_AN_DANH = 730;

type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
type DbHoacTx = Db | Tx;

/**
 * Đơn đã kết thúc: Đã giao, hoặc Đã huỷ mà không còn tiền phải hoàn (chưa trả, hoặc đã hoàn).
 * Đơn huỷ đã thanh toán nhưng chưa hoàn tiền thì cửa hàng còn cần liên hệ khách.
 */
const daKetThuc: SQL = or(
  eq(donHang.trangThaiDon, "da_giao"),
  and(eq(donHang.trangThaiDon, "da_huy"), ne(donHang.trangThaiThanhToan, "da_thanh_toan")),
)!;

const theoEmail = (cot: AnyColumn, email: string) => eq(sql`lower(${cot})`, email);

/** Ẩn danh các đơn (và Bản ghi đồng ý, log thông báo của chúng). */
async function anDanhCacDon(tx: DbHoacTx, donIds: number[], bayGio: Date): Promise<void> {
  if (donIds.length === 0) return;
  await tx
    .update(donHang)
    .set({ hoTen: AN_DANH, sdt: AN_DANH, email: AN_DANH, diaChiChiTiet: AN_DANH, ghiChu: null, anDanhLuc: bayGio, choAnDanh: false })
    .where(inArray(donHang.id, donIds));
  await tx.update(banGhiDongY).set({ email: AN_DANH, sdt: AN_DANH, ip: null, userAgent: null }).where(inArray(banGhiDongY.donId, donIds));
  // Hộp thư dev / log: bản sao email có tên, địa chỉ. Tin Telegram chỉ có tên người đặt.
  await tx
    .update(logThongBao)
    .set({ nguoiNhan: sql`CASE WHEN ${logThongBao.kenh} = 'email' THEN ${AN_DANH} ELSE ${logThongBao.nguoiNhan} END`, noiDung: "(đã ẩn danh)", noiDungText: null })
    .where(inArray(logThongBao.donId, donIds));
}

export type KetQuaAnDanh =
  | { ok: true; daAnDanh: number; choKetThuc: number; daXoaTaiKhoan: boolean; hoiThoaiDaXoa: number }
  | { ok: false; loi: string };

/**
 * Khách yêu cầu xoá dữ liệu (qua email); admin làm trong màn Khách hàng, xác nhận bằng cách gõ lại email.
 * Xoá hẳn tài khoản và Sổ địa chỉ; ẩn danh ngay các đơn đã kết thúc; đơn chưa kết thúc được đánh dấu
 * chờ, tác vụ hằng ngày ẩn danh khi đơn kết thúc. Email/SĐT trong Bản ghi đồng ý cũng được ẩn danh.
 * Hội thoại của tài khoản, hoặc có liên hệ để lại trùng email hay SĐT (trên đơn, Sổ địa chỉ) bị xoá hẳn.
 */
export async function anDanhKhach(db: Db, emailNhap: string, xacNhan: string, bayGio: Date): Promise<KetQuaAnDanh> {
  const email = emailNhap.trim().toLowerCase();
  if (!email || email === AN_DANH.toLowerCase()) return { ok: false, loi: "Email không hợp lệ." };
  if (xacNhan.trim().toLowerCase() !== email) return { ok: false, loi: "Email gõ lại không khớp." };

  const [tk] = await db.select({ id: user.id, vaiTro: user.vaiTro }).from(user).where(theoEmail(user.email, email));
  if (tk?.vaiTro === "admin") return { ok: false, loi: "Đây là tài khoản quản trị: gỡ quyền quản trị trước." };
  const don = await db
    .select({ id: donHang.id, sdt: donHang.sdt, ketThuc: sql<number>`${daKetThuc}` })
    .from(donHang)
    .where(and(theoEmail(donHang.email, email), isNull(donHang.anDanhLuc)));
  const [coHoiThoai] = await db.select({ id: hoiThoai.id }).from(hoiThoai).where(eq(hoiThoai.lienHe, email)).limit(1);
  if (!tk && don.length === 0 && !coHoiThoai) return { ok: false, loi: "Không tìm thấy khách với email này." };
  // SĐT của khách (để tìm Hội thoại khách để lại SĐT): trên đơn theo email, đơn và Sổ địa chỉ của tài khoản.
  const sdt = don.map((d) => d.sdt);
  if (tk) {
    sdt.push(...(await db.select({ sdt: donHang.sdt }).from(donHang).where(and(eq(donHang.userId, tk.id), isNull(donHang.anDanhLuc)))).map((d) => d.sdt));
    sdt.push(...(await db.select({ sdt: soDiaChi.sdt }).from(soDiaChi).where(eq(soDiaChi.userId, tk.id))).map((d) => d.sdt));
  }

  const ketThuc = don.filter((d) => Number(d.ketThuc) === 1).map((d) => d.id);
  const choKetThuc = don.filter((d) => Number(d.ketThuc) !== 1).map((d) => d.id);

  const hoiThoaiDaXoa = await db.transaction(async (tx) => {
    const soHoiThoai = await xoaHoiThoaiCuaKhach(tx, { userId: tk?.id, email, sdt });
    if (tk) {
      await tx.update(donHang).set({ userId: null }).where(eq(donHang.userId, tk.id));
      // Bản ghi đồng ý của tài khoản (không gắn đơn): ẩn danh và tách khỏi tài khoản.
      await tx.update(banGhiDongY).set({ email: AN_DANH, sdt: AN_DANH, ip: null, userAgent: null, userId: null }).where(eq(banGhiDongY.userId, tk.id));
      await tx.delete(soDiaChi).where(eq(soDiaChi.userId, tk.id));
      await tx.delete(session).where(eq(session.userId, tk.id));
      await tx.delete(user).where(eq(user.id, tk.id)); // xác minh 2 bước xoá theo (cascade)
    }
    await tx
      .update(banGhiDongY)
      .set({ email: AN_DANH, sdt: AN_DANH, ip: null, userAgent: null })
      .where(and(theoEmail(banGhiDongY.email, email), isNull(banGhiDongY.donId)));
    await anDanhCacDon(tx, ketThuc, bayGio);
    if (choKetThuc.length > 0) await tx.update(donHang).set({ choAnDanh: true }).where(inArray(donHang.id, choKetThuc));
    // Log OTP và thư không gắn đơn gửi tới địa chỉ này.
    await tx
      .update(logThongBao)
      .set({ nguoiNhan: AN_DANH, noiDung: "(đã ẩn danh)", noiDungText: null })
      .where(and(eq(logThongBao.kenh, "email"), theoEmail(logThongBao.nguoiNhan, email), isNull(logThongBao.donId)));
    return soHoiThoai;
  });
  return { ok: true, daAnDanh: ketThuc.length, choKetThuc: choKetThuc.length, daXoaTaiKhoan: Boolean(tk), hoiThoaiDaXoa };
}

/**
 * Tác vụ hằng ngày (`/api/cron/an-danh-hoa`): ẩn danh (1) đơn đang chờ ẩn danh vừa kết thúc,
 * (2) đơn kết thúc đã quá 2 năm. Thời điểm kết thúc lấy theo lần cập nhật cuối của đơn
 * (sửa đơn sau khi kết thúc chỉ làm lùi ngày ẩn danh, không làm sớm hơn).
 */
export async function quetAnDanh(db: Db, bayGio: Date): Promise<{ choKetThuc: number; quaHan: number }> {
  const han = new Date(bayGio.getTime() - NGAY_TU_AN_DANH * 86_400_000);
  const cho = await db
    .select({ id: donHang.id })
    .from(donHang)
    .where(and(isNull(donHang.anDanhLuc), eq(donHang.choAnDanh, true), daKetThuc));
  const quaHan = await db
    .select({ id: donHang.id })
    .from(donHang)
    .where(and(isNull(donHang.anDanhLuc), eq(donHang.choAnDanh, false), daKetThuc, lt(donHang.capNhatLuc, han)));
  await db.transaction(async (tx) => anDanhCacDon(tx, [...cho, ...quaHan].map((d) => d.id), bayGio));
  return { choKetThuc: cho.length, quaHan: quaHan.length };
}
