import { and, eq, lt, sql } from "drizzle-orm";
import type { Db, DbHoacTx } from "@/db";
import { cauHinhCuaHang, dongDon, donHang, maGiamGia, nhatKyDon, quyCach } from "@/db/schema";
import { timTinh, timXa } from "@/lib/dia-gioi";
import { dinhDangTien } from "@/lib/dinh-dang";
import { chuanHoaSdt } from "@/lib/sdt";
import { phiTheoBang, xacDinhVungGiao } from "@/lib/tien/phi-ship";
import { doiTonKho } from "@/lib/ton-kho/ton-kho";
import { apDungThaoTac, type SuKienSauThaoTac, type ThaoTac } from "./may-trang-thai";

export type NguoiLam = { nguoi: "admin"; adminId: string } | { nguoi: "khach" } | { nguoi: "he_thong" };
const nhanNguoiLam = (n: NguoiLam) => (n.nguoi === "admin" ? `admin:${n.adminId}` : n.nguoi);

class XungDot extends Error {}

/**
 * Thực hiện một thao tác trên đơn trong một transaction (mục 5.3). Cập nhật có điều kiện
 * theo trạng thái cũ: hai thao tác đồng thời thì chỉ một thao tác thành công.
 * Nơi gọi gửi thông báo theo `suKien` (trong after()).
 * Gọi bên trong transaction của nơi gọi thì chạy như savepoint: xung đột chỉ huỷ phần của thao tác này.
 */
export async function thucHienThaoTac(
  db: DbHoacTx,
  donId: number,
  thaoTac: ThaoTac,
  nguoiLam: NguoiLam,
  bayGio: Date,
): Promise<{ ok: true; suKien: SuKienSauThaoTac; canhBao: string | null } | { ok: false; loi: string }> {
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

      let canhBao: string | null = null;
      if (kq.congLaiTonKho || kq.truLaiTonKho) {
        const dong = await tx.select().from(dongDon).where(eq(dongDon.donId, donId));
        const soLuong = new Map<number, number>();
        for (const d of dong) {
          if (d.loai === "quy_cach" && d.quyCachId) soLuong.set(d.quyCachId, (soLuong.get(d.quyCachId) ?? 0) + d.soLuong);
          for (const tp of d.thanhPhan ?? []) soLuong.set(tp.quyCachId, (soLuong.get(tp.quyCachId) ?? 0) + tp.soLuong * d.soLuong);
        }
        let thieu = 0;
        const ghi = { nguoiLam: nhanNguoiLam(nguoiLam), bayGio, donId };
        for (const [id, sl] of soLuong) {
          if (kq.congLaiTonKho) {
            await doiTonKho(tx, id, sl, { ...ghi, lyDo: "huy_don" });
          } else {
            // Khôi phục (dòng 9): trừ lại, tối đa xuống 0; phần thiếu báo cho admin.
            const [q] = await tx.select({ tonKho: quyCach.tonKho }).from(quyCach).where(eq(quyCach.id, id));
            const tru = Math.min(sl, q?.tonKho ?? 0);
            thieu += sl - tru;
            if (tru > 0) await doiTonKho(tx, id, -tru, { ...ghi, lyDo: "don_hang", ghiChu: "Khôi phục đơn" });
          }
        }
        if (thieu > 0) canhBao = `Thiếu ${thieu} sản phẩm trong kho: hãy liên hệ khách để giao thiếu hoặc hoàn tiền.`;
      }
      // Hoàn lượt Mã giảm giá khi huỷ; khôi phục thì dùng lại lượt (mục 5.3 dòng 5, 6, 7, 9).
      if (don.maGiamGia) {
        const doi = kq.capNhat.trangThaiDon === "da_huy" ? -1 : kq.truLaiTonKho ? 1 : 0;
        if (doi !== 0) {
          await tx
            .update(maGiamGia)
            .set({ daDung: sql`max(0, ${maGiamGia.daDung} + ${doi})` })
            .where(eq(maGiamGia.ma, don.maGiamGia.ma));
        }
      }

      await tx.insert(nhatKyDon).values({
        donId,
        thoiDiem: bayGio,
        nguoiLam: nhanNguoiLam(nguoiLam),
        ...kq.nhatKy,
        lyDo: canhBao ? [kq.nhatKy.lyDo, canhBao].filter(Boolean).join(" · ") : kq.nhatKy.lyDo,
      });
      return { ok: true as const, suKien: kq.suKien, canhBao };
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

/**
 * Quét trước khi dùng (mục 5.4): huỷ mọi đơn VietQR chưa thanh toán đã quá hạn (dòng 6).
 * Idempotent và nhẹ: chỉ đọc các đơn thoả điều kiện. Trả về id các đơn vừa huỷ để gửi thông báo.
 */
export async function quetDonQuaHan(db: Db, bayGio: Date): Promise<number[]> {
  const quaHan = await db
    .select({ id: donHang.id })
    .from(donHang)
    .where(
      and(
        eq(donHang.phuongThuc, "vietqr"),
        eq(donHang.trangThaiDon, "cho_xac_nhan"),
        eq(donHang.trangThaiThanhToan, "chua_thanh_toan"),
        lt(donHang.hanThanhToan, bayGio),
      ),
    );
  const daHuy: number[] = [];
  for (const { id } of quaHan) {
    const kq = await thucHienThaoTac(db, id, { loai: "huy_qua_han" }, { nguoi: "he_thong" }, bayGio);
    if (kq.ok) daHuy.push(id);
  }
  if (daHuy.length > 0) console.info(JSON.stringify({ su_kien: "huy_qua_han", soDon: daHuy.length }));
  return daHuy;
}
