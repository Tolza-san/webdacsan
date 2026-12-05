import { and, count, desc, eq, gte, isNull, lt, ne, or, sql } from "drizzle-orm";
import type { Db } from "@/db";
import {
  banGhiDongY,
  cauHinhCuaHang,
  dongDon,
  donHang,
  nhatKyDon,
  maGiamGia as maGiamGiaBang,
  phienBanChinhSach,
  quyCach,
} from "@/db/schema";
import { THONG_BAO_LOI_MA } from "@/lib/tien/ma-giam-gia";
import {
  dinhDangCho,
  LUAT,
  thuLuot,
  TOI_DA_DON_CHO_XAC_NHAN_MOI_SDT,
  TOI_DA_DON_VIETQR_CHUA_TRA_MOI_SDT,
} from "@/lib/gioi-han/tan-suat";
import { sdtDaDungMa, timMaGiamGia } from "./ma-giam-gia";
import type { TrangChinhSach } from "@/lib/chinh-sach";
import { taiDanhMucHang } from "@/lib/danh-muc-hang/tai";
import { timTinh, timXa } from "@/lib/dia-gioi";
import { taoMaDon, taoToken } from "@/lib/don-hang/ma-don";
import { quetDonQuaHan } from "@/lib/don-hang/thao-tac";
import { dinhDangTien } from "@/lib/dinh-dang";
import { datDonSchema, type DatDonInput } from "./dau-vao";
import { nhuCauCuaDong, THONG_BAO_LOI_DONG } from "./gio";
import { tinhXemLai, type XemLai } from "./xem-lai";

export type KetQuaDatDon =
  | { ok: true; donId: number; maDon: string; token: string }
  /** Dữ liệu không hợp lệ (lỗi theo trường). */
  | { ok: false; loi: "du_lieu"; truong: Record<string, string> }
  | { ok: false; loi: "tat_nhan_don"; thongBao: string }
  /** Chống đơn ảo (mục 5.2, 17.5): quá nhiều đơn đang chờ theo SĐT hoặc quá nhiều đơn theo IP. */
  | { ok: false; loi: "gioi_han"; thongBao: string }
  /** Có gì đó khác với lúc khách xem lại: đưa về bước Xem lại kèm thông báo cụ thể. */
  | { ok: false; loi: "can_xem_lai"; thongBao: string[]; xemLai: XemLai | null };

export type NguCanhDatDon = {
  db: Db;
  bayGio: Date;
  ip: string | null;
  userAgent: string | null;
  userId: string | null;
  /** Bật chống đơn ảo (production, hoặc GIOI_HAN_TAN_SUAT=bat). Mặc định tắt. */
  gioiHan?: boolean;
};

/** Chống đơn ảo theo SĐT (đơn đang chờ) và theo IP (số đơn mỗi giờ). Trả thông báo nếu bị chặn. */
async function kiemTraDonAo(db: Db, sdt: string, phuongThuc: "cod" | "vietqr", ip: string | null, bayGio: Date): Promise<string | null> {
  const dem = async (...dk: Parameters<typeof and>) =>
    (await db.select({ n: count() }).from(donHang).where(and(eq(donHang.sdt, sdt), ...dk)))[0].n;
  if ((await dem(eq(donHang.trangThaiDon, "cho_xac_nhan"))) >= TOI_DA_DON_CHO_XAC_NHAN_MOI_SDT) {
    return `Số điện thoại này đang có ${TOI_DA_DON_CHO_XAC_NHAN_MOI_SDT} đơn chờ cửa hàng xác nhận. Vui lòng chờ xác nhận hoặc liên hệ cửa hàng.`;
  }
  if (
    phuongThuc === "vietqr" &&
    (await dem(
      eq(donHang.phuongThuc, "vietqr"),
      eq(donHang.trangThaiThanhToan, "chua_thanh_toan"),
      ne(donHang.trangThaiDon, "da_huy"),
    )) >= TOI_DA_DON_VIETQR_CHUA_TRA_MOI_SDT
  ) {
    return `Số điện thoại này đang có ${TOI_DA_DON_VIETQR_CHUA_TRA_MOI_SDT} đơn chuyển khoản chưa thanh toán. Vui lòng thanh toán hoặc huỷ bớt đơn cũ, hoặc chọn COD.`;
  }
  if (ip) {
    const kq = await thuLuot(db, [{ khoa: `dat-don-ip:${ip}`, luat: LUAT.datDonIp }], bayGio);
    if (!kq.ok) return `Bạn đã đặt nhiều đơn trong thời gian ngắn. Vui lòng thử lại sau ${dinhDangCho(kq.thuLaiSauGiay)}.`;
  }
  return null;
}

class HetHangKhiGhi extends Error {}
class MaKhongConHopLe extends Error {}

/**
 * Đặt đơn COD (mục 5.2). Không phụ thuộc Next.js để test được bằng SQLite trong bộ nhớ;
 * server action bọc hàm này, rồi gọi notify trong after() và chuyển hướng.
 */
export async function datDon(input: DatDonInput, ngu: NguCanhDatDon): Promise<KetQuaDatDon> {
  const { db, bayGio } = ngu;

  const kt = datDonSchema.safeParse(input);
  if (!kt.success) {
    const truong: Record<string, string> = {};
    for (const issue of kt.error.issues) truong[issue.path.join(".")] ??= issue.message;
    return { ok: false, loi: "du_lieu", truong };
  }
  const d = kt.data;

  // Đã có đơn cho đúng yêu cầu này (bấm hai lần, mạng gửi lại): trả về đơn cũ, không tạo thêm.
  const daDat = async () =>
    (
      await db
        .select({ donId: donHang.id, maDon: donHang.maDon, token: donHang.token })
        .from(donHang)
        .where(eq(donHang.maYeuCau, d.maYeuCau))
    )[0];
  const cu = await daDat();
  if (cu) return { ok: true, ...cu };

  // 1. Nhận đơn
  const [cauHinh] = await db.select().from(cauHinhCuaHang).where(eq(cauHinhCuaHang.id, 1));
  if (!cauHinh) throw new Error("Chưa có Cấu hình cửa hàng");
  if (!cauHinh.nhanDon) return { ok: false, loi: "tat_nhan_don", thongBao: cauHinh.thongBaoTatNhanDon };

  // 2. Quét đơn quá hạn (mục 5.4): tồn kho của đơn quá hạn được trả lại trước khi tính.
  await quetDonQuaHan(db, bayGio);

  // VietQR cần tài khoản nhận tiền đã cấu hình; bản sao lưu trên đơn để đổi cấu hình không làm hỏng QR cũ.
  const coTaiKhoan = /^\d{6}$/.test(cauHinh.nganHangBin) && cauHinh.soTaiKhoan !== "";
  if (d.phuongThuc === "vietqr" && !coTaiKhoan) {
    return { ok: false, loi: "du_lieu", truong: { phuongThuc: "Cửa hàng chưa bật chuyển khoản VietQR. Vui lòng chọn COD." } };
  }

  // Địa chỉ phải đúng danh mục 2 cấp và Phường/Xã thuộc Tỉnh đã chọn.
  const tinh = timTinh(d.diaChi.tinhMa);
  const xa = timXa(d.diaChi.xaMa);
  if (!tinh) return { ok: false, loi: "du_lieu", truong: { "diaChi.tinhMa": "Tỉnh/Thành không hợp lệ." } };
  if (!xa || xa.tinhMa !== tinh.ma) {
    return { ok: false, loi: "du_lieu", truong: { "diaChi.xaMa": "Phường/Xã không thuộc Tỉnh/Thành đã chọn." } };
  }

  // 3. Tính lại toàn bộ từ DB mới nhất (không qua cache).
  const dm = await taiDanhMucHang(db);
  const ma = d.maGiamGia ? await timMaGiamGia(db, d.maGiamGia) : undefined;
  const maApDung = d.maGiamGia ? { ma, sdtDaDung: ma ? await sdtDaDungMa(db, d.nguoiNhan.sdt, ma.ma) : false } : null;
  const xemLai = tinhXemLai(dm, cauHinh, d.gio, tinh.ma, bayGio, maApDung);
  const thongBao = xemLai.loi.map((l) => THONG_BAO_LOI_DONG[l.loai](l));
  if (xemLai.tien && !xemLai.tien.ok && xemLai.tien.loi === "ma_giam_gia") {
    thongBao.push(THONG_BAO_LOI_MA[xemLai.tien.lyDo]);
  }
  if (xemLai.tien && !xemLai.tien.ok) {
    if (xemLai.tien.loi === "qua_can") {
      thongBao.push("Đơn vượt giới hạn cân nặng giao hàng. Vui lòng bớt hàng hoặc liên hệ cửa hàng.");
    }
  }
  for (const dong of xemLai.dong) {
    const cu = d.daThay.dong.find((x) => x.khoa === dong.khoa);
    if (cu && cu.donGia !== dong.donGia) {
      thongBao.push(`${dong.ten}: giá đã đổi từ ${dinhDangTien(cu.donGia)} thành ${dinhDangTien(dong.donGia)}.`);
    }
  }
  const tien = xemLai.tien;
  if (thongBao.length === 0 && tien?.ok && tien.tongTien !== d.daThay.tongTien) {
    thongBao.push(`Tổng đơn đã đổi thành ${dinhDangTien(tien.tongTien)}.`);
  }
  if (thongBao.length > 0 || !tien?.ok) return { ok: false, loi: "can_xem_lai", thongBao, xemLai };

  // 4. Đồng ý bắt buộc: đã bảo đảm bởi datDonSchema. Lấy phiên bản chính sách hiện hành.
  const phienBan = async (trang: TrangChinhSach) =>
    (
      await db
        .select({ id: phienBanChinhSach.id })
        .from(phienBanChinhSach)
        .where(eq(phienBanChinhSach.trang, trang))
        .orderBy(desc(phienBanChinhSach.soPhienBan))
        .limit(1)
    )[0]?.id ?? null;
  const [pbDieuKhoan, pbDoiTra, pbBaoMat] = await Promise.all([
    phienBan("dieu_khoan"),
    phienBan("doi_tra"),
    phienBan("bao_mat"),
  ]);

  // Chống đơn ảo: kiểm ở cuối, khi đơn đã hợp lệ, để chỉ tính những lần sắp tạo đơn thật.
  if (ngu.gioiHan) {
    const chan = await kiemTraDonAo(db, d.nguoiNhan.sdt, d.phuongThuc, ngu.ip, bayGio);
    if (chan) return { ok: false, loi: "gioi_han", thongBao: chan };
  }

  // 5. Một transaction. Mã đơn trùng (rất hiếm) thì thử lại với mã mới.
  for (let lan = 0; lan < 3; lan++) {
    const maDon = taoMaDon();
    const token = taoToken();
    try {
      const donId = await db.transaction(async (tx) => {
        const [don] = await tx
          .insert(donHang)
          .values({
            maDon,
            token,
            maYeuCau: d.maYeuCau,
            userId: ngu.userId,
            hoTen: d.nguoiNhan.hoTen,
            sdt: d.nguoiNhan.sdt,
            email: d.nguoiNhan.email,
            tinhMa: tinh.ma,
            tinhTen: tinh.ten,
            xaMa: xa.ma,
            xaTen: xa.ten,
            diaChiChiTiet: d.diaChi.diaChiChiTiet,
            ghiChu: d.diaChi.ghiChu || null,
            phuongThuc: d.phuongThuc,
            ...(d.phuongThuc === "vietqr"
              ? {
                  taiKhoanNhan: {
                    bin: cauHinh.nganHangBin,
                    tenNganHang: cauHinh.nganHangTen,
                    soTaiKhoan: cauHinh.soTaiKhoan,
                    tenChuTaiKhoan: cauHinh.tenChuTaiKhoan,
                  },
                  hanThanhToan: new Date(bayGio.getTime() + cauHinh.hanThanhToanGio * 3_600_000),
                }
              : {}),
            tienHang: tien.tienHang,
            maGiamGia: ma && maApDung ? { ma: ma.ma, loai: ma.loai, giaTri: ma.giaTri } : null,
            tienGiam: tien.tienGiam,
            phiShip: tien.phiShip,
            vungGiao: tien.vungGiao,
            canNangTinhPhiGram: tien.canNangTinhPhiGram,
            tongTien: tien.tongTien,
            taoLuc: bayGio,
            capNhatLuc: bayGio,
          })
          .returning({ id: donHang.id });

        await tx.insert(dongDon).values(
          xemLai.dong.map((dong) => ({
            donId: don.id,
            loai: dong.loai,
            quyCachId: dong.quyCachId,
            hopQuaId: dong.hopQuaId,
            ten: dong.ten,
            tenQuyCach: dong.tenQuyCach,
            donGia: dong.donGia,
            soLuong: dong.soLuong,
            canNangGram: dong.canNangGram,
            thanhPhan: dong.thanhPhan,
          })),
        );

        // Tăng lượt dùng mã có điều kiện (không vượt tổng lượt; mã vẫn Bật), kiểm lại "mỗi SĐT một lần".
        if (ma && maApDung) {
          if (ma.moiSdtMotLan && (await sdtDaDungMa(tx, d.nguoiNhan.sdt, ma.ma, don.id))) throw new MaKhongConHopLe();
          const luot = await tx
            .update(maGiamGiaBang)
            .set({ daDung: sql`${maGiamGiaBang.daDung} + 1` })
            .where(
              and(
                eq(maGiamGiaBang.id, ma.id),
                eq(maGiamGiaBang.trangThai, "bat"),
                or(isNull(maGiamGiaBang.tongLuotToiDa), lt(maGiamGiaBang.daDung, maGiamGiaBang.tongLuotToiDa)),
              ),
            );
          if (luot.rowsAffected !== 1) throw new MaKhongConHopLe();
        }

        // Trừ tồn kho có điều kiện: hai đơn đặt cùng lúc không thể bán vượt số còn.
        const can = new Map<number, number>();
        for (const [id, sl] of xemLai.dong.flatMap(nhuCauCuaDong)) can.set(id, (can.get(id) ?? 0) + sl);
        for (const [id, sl] of can) {
          const kq = await tx
            .update(quyCach)
            .set({ tonKho: sql`${quyCach.tonKho} - ${sl}` })
            .where(and(eq(quyCach.id, id), gte(quyCach.tonKho, sl)));
          if (kq.rowsAffected !== 1) throw new HetHangKhiGhi();
        }

        const chung = {
          dongY: true,
          donId: don.id,
          userId: ngu.userId,
          email: d.nguoiNhan.email,
          sdt: d.nguoiNhan.sdt,
          thoiDiem: bayGio,
          ip: ngu.ip,
          userAgent: ngu.userAgent,
        };
        await tx.insert(banGhiDongY).values([
          // Ô 1 gồm hai chính sách: mỗi chính sách một bản ghi, trỏ đúng phiên bản.
          { ...chung, loai: "dieu_khoan_doi_tra" as const, phienBanChinhSachId: pbDieuKhoan },
          { ...chung, loai: "dieu_khoan_doi_tra" as const, phienBanChinhSachId: pbDoiTra },
          { ...chung, loai: "du_lieu_ca_nhan" as const, phienBanChinhSachId: pbBaoMat },
          ...(d.dongY.khuyenMai ? [{ ...chung, loai: "khuyen_mai" as const, phienBanChinhSachId: pbBaoMat }] : []),
        ]);

        await tx.insert(nhatKyDon).values({
          donId: don.id,
          thoiDiem: bayGio,
          nguoiLam: "khach",
          loai: "tao_don",
          den: "cho_xac_nhan/chua_thanh_toan",
        });
        return don.id;
      });
      return { ok: true, donId, maDon, token };
    } catch (e) {
      if (e instanceof MaKhongConHopLe) {
        return { ok: false, loi: "can_xem_lai", thongBao: ["Mã giảm giá vừa hết lượt hoặc không còn dùng được. Vui lòng bỏ mã hoặc thử mã khác."], xemLai: null };
      }
      if (e instanceof HetHangKhiGhi) {
        return {
          ok: false,
          loi: "can_xem_lai",
          thongBao: ["Một số sản phẩm vừa hết hàng trong lúc bạn đặt. Vui lòng xem lại giỏ."],
          xemLai: null,
        };
      }
      if (String(e).includes("UNIQUE") && String(e).includes("ma_yeu_cau")) {
        const trung = await daDat(); // hai yêu cầu trùng chạy song song: yêu cầu sau nhận đơn của yêu cầu trước
        if (trung) return { ok: true, ...trung };
      }
      if (String(e).includes("UNIQUE") && String(e).includes("ma_don")) continue;
      throw e;
    }
  }
  throw new Error("Không tạo được Mã đơn duy nhất sau 3 lần thử");
}
