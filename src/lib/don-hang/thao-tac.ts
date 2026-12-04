import { and, eq, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { cauHinhCuaHang, dongDon, donHang, nhatKyDon, quyCach } from "@/db/schema";
import { timTinh, timXa } from "@/lib/dia-gioi";
import { dinhDangTien } from "@/lib/dinh-dang";
import { chuanHoaSdt } from "@/lib/sdt";
import { phiTheoBang, xacDinhVungGiao } from "@/lib/tien/phi-ship";
import { apDungThaoTac, type SuKienSauThaoTac, type ThaoTac } from "./may-trang-thai";

export type NguoiLam = { nguoi: "admin"; adminId: string } | { nguoi: "khach" };
const nhanNguoiLam = (n: NguoiLam) => (n.nguoi === "admin" ? `admin:${n.adminId}` : "khach");

class XungDot extends Error {}

/**
 * Thực hiện một thao tác trên đơn trong một transaction (mục 5.3). Cập nhật có điều kiện
 * theo trạng thái cũ: hai thao tác đồng thời thì chỉ một thao tác thành công.
 * Nơi gọi gửi thông báo theo `suKien` (trong after()).
 */
export async function thucHienThaoTac(
  db: Db,
  donId: number,
  thaoTac: ThaoTac,
  nguoiLam: NguoiLam,
  bayGio: Date,
): Promise<{ ok: true; suKien: SuKienSauThaoTac } | { ok: false; loi: string }> {
  try {
    return await db.transaction(async (tx) => {
      const [don] = await tx.select().from(donHang).where(eq(donHang.id, donId));
      if (!don) return { ok: false as const, loi: "Không tìm thấy đơn." };
      const kq = apDungThaoTac(don, thaoTac, nguoiLam.nguoi, bayGio);
      if (!kq.ok) return kq;

      const capNhat = await tx
        .update(donHang)
        .set({ ...kq.capNhat, capNhatLuc: bayGio })
        .where(
          and(
            eq(donHang.id, donId),
            eq(donHang.trangThaiDon, don.trangThaiDon),
            eq(donHang.trangThaiThanhToan, don.trangThaiThanhToan),
          ),
        );
      if (capNhat.rowsAffected !== 1) throw new XungDot();

      if (kq.congLaiTonKho) {
        const dong = await tx.select().from(dongDon).where(eq(dongDon.donId, donId));
        const cong = new Map<number, number>();
        for (const d of dong) {
          if (d.loai === "quy_cach" && d.quyCachId) cong.set(d.quyCachId, (cong.get(d.quyCachId) ?? 0) + d.soLuong);
          for (const tp of d.thanhPhan ?? []) cong.set(tp.quyCachId, (cong.get(tp.quyCachId) ?? 0) + tp.soLuong * d.soLuong);
        }
        for (const [id, sl] of cong) {
          await tx.update(quyCach).set({ tonKho: sql`${quyCach.tonKho} + ${sl}` }).where(eq(quyCach.id, id));
        }
      }
      // Hoàn lượt Mã giảm giá: bước 7.

      await tx.insert(nhatKyDon).values({ donId, thoiDiem: bayGio, nguoiLam: nhanNguoiLam(nguoiLam), ...kq.nhatKy });
      return { ok: true as const, suKien: kq.suKien };
    });
  } catch (e) {
    if (e instanceof XungDot) return { ok: false, loi: "Đơn vừa được cập nhật ở nơi khác. Vui lòng tải lại trang." };
    throw e;
  }
}

export type NguoiNhanMoi = {
  hoTen: string;
  sdt: string;
  tinhMa: string;
  xaMa: string;
  diaChiChiTiet: string;
  ghiChu: string;
};

/**
 * Sửa người nhận và ghi chú (chỉ trước `dang_giao`, mục 5.3). Không sửa hàng, giá hay phí ship.
 * Đổi sang tỉnh khác thì cảnh báo nếu phí theo bảng hiện tại khác phí đang lưu.
 */
export async function suaNguoiNhan(
  db: Db,
  donId: number,
  moi: NguoiNhanMoi,
  adminId: string,
  bayGio: Date,
): Promise<{ ok: true; canhBao: string | null } | { ok: false; loi: string }> {
  const [don] = await db.select().from(donHang).where(eq(donHang.id, donId));
  if (!don) return { ok: false, loi: "Không tìm thấy đơn." };
  if (!["cho_xac_nhan", "dang_chuan_bi"].includes(don.trangThaiDon)) {
    return { ok: false, loi: "Chỉ sửa được người nhận trước khi giao cho hãng vận chuyển." };
  }
  const sdt = chuanHoaSdt(moi.sdt);
  const tinh = timTinh(moi.tinhMa);
  const xa = timXa(moi.xaMa);
  const hoTen = moi.hoTen.trim();
  const diaChi = moi.diaChiChiTiet.trim();
  if (hoTen.length < 2 || hoTen.length > 100) return { ok: false, loi: "Họ tên không hợp lệ." };
  if (!sdt) return { ok: false, loi: "Số điện thoại không hợp lệ." };
  if (!tinh || !xa || xa.tinhMa !== tinh.ma) return { ok: false, loi: "Địa chỉ không hợp lệ." };
  if (diaChi.length < 5 || diaChi.length > 200) return { ok: false, loi: "Vui lòng nhập số nhà, tên đường." };

  let canhBao: string | null = null;
  if (tinh.ma !== don.tinhMa) {
    const [ch] = await db.select().from(cauHinhCuaHang).where(eq(cauHinhCuaHang.id, 1));
    const vung = xacDinhVungGiao(ch.tinhGuiMa, tinh.ma);
    const mienPhi = ch.nguongMienPhi !== null && don.tienHang - don.tienGiam >= ch.nguongMienPhi;
    const phiMoi = don.phiShip === 0 && (mienPhi || don.maGiamGia?.loai === "mien_ship") ? 0 : phiTheoBang(don.canNangTinhPhiGram, ch.bangPhiShip[vung]);
    if (phiMoi !== don.phiShip) {
      canhBao = `Phí theo bảng hiện tại là ${dinhDangTien(phiMoi)}, đơn đang lưu ${dinhDangTien(don.phiShip)}.`;
    }
  }

  await db.transaction(async (tx) => {
    await tx
      .update(donHang)
      .set({
        hoTen,
        sdt,
        tinhMa: tinh.ma,
        tinhTen: tinh.ten,
        xaMa: xa.ma,
        xaTen: xa.ten,
        diaChiChiTiet: diaChi,
        ghiChu: moi.ghiChu.trim().slice(0, 500) || null,
        capNhatLuc: bayGio,
      })
      .where(eq(donHang.id, donId));
    await tx.insert(nhatKyDon).values({
      donId,
      thoiDiem: bayGio,
      nguoiLam: `admin:${adminId}`,
      loai: "sua_nguoi_nhan",
      tu: `${don.hoTen} · ${don.sdt} · ${don.xaTen}, ${don.tinhTen}`,
      den: `${hoTen} · ${sdt} · ${xa.ten}, ${tinh.ten}`,
      lyDo: canhBao,
    });
  });
  return { ok: true, canhBao };
}
