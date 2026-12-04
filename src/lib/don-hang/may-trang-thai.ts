import type { PhuongThuc, TrangThaiDon, TrangThaiThanhToan } from "@/db/schema";

/**
 * Máy trạng thái đơn (mục 5.3), hàm thuần. Bước 5 gồm các dòng 1, 3, 4, 5, 7, 8;
 * các dòng của VietQR (2 nhận tiền, 6 huỷ quá hạn, 9 khôi phục) thêm ở bước 6.
 */

export const HANG_VAN_CHUYEN = ["GHN", "GHTK", "Viettel Post", "J&T", "Khác"] as const;
export type HangVanChuyen = (typeof HANG_VAN_CHUYEN)[number];

/**
 * Link tra cứu theo hãng (mục 7). Mẫu URL theo trang tra cứu công khai của từng hãng;
 * [P2] kiểm chứng lại khi vận hành thật (mục 19).
 */
const MAU_LINK: Record<Exclude<HangVanChuyen, "Khác">, (ma: string) => string> = {
  GHN: (ma) => `https://donhang.ghn.vn/?order_code=${ma}`,
  GHTK: (ma) => `https://i.ghtk.vn/${ma}`,
  "Viettel Post": (ma) => `https://viettelpost.com.vn/tra-cuu-hanh-trinh-don/?code=${ma}`,
  "J&T": (ma) => `https://jtexpress.vn/vi/tracking?type=track&billcode=${ma}`,
};
export function linkTraCuu(hang: string, maVanDon: string): string | null {
  const mau = MAU_LINK[hang as keyof typeof MAU_LINK];
  return mau ? mau(encodeURIComponent(maVanDon)) : null;
}

export type DonTrangThai = {
  phuongThuc: PhuongThuc;
  trangThaiDon: TrangThaiDon;
  trangThaiThanhToan: TrangThaiThanhToan;
  tongTien?: number;
};

export type NguoiThaoTac = "admin" | "khach";

export type ThaoTac =
  | { loai: "xac_nhan" }
  | { loai: "giao_hang"; hangVanChuyen: HangVanChuyen; maVanDon: string }
  | { loai: "da_giao" }
  | { loai: "khach_huy" }
  | { loai: "admin_huy"; lyDo: string; congLaiTonKho: boolean }
  | { loai: "hoan_tien"; soTienHoan: number; ghiChu: string };
export type LoaiThaoTac = ThaoTac["loai"];

export const TEN_THAO_TAC: Record<LoaiThaoTac, string> = {
  xac_nhan: "Xác nhận đơn",
  giao_hang: "Giao cho hãng vận chuyển",
  da_giao: "Đã giao",
  khach_huy: "Huỷ đơn",
  admin_huy: "Huỷ đơn",
  hoan_tien: "Đã hoàn tiền",
};

export type SuKienSauThaoTac = "dang_giao" | "da_huy" | "khach_huy" | null;

export type KetQuaThaoTac =
  | {
      ok: true;
      capNhat: Partial<{
        trangThaiDon: TrangThaiDon;
        trangThaiThanhToan: TrangThaiThanhToan;
        hangVanChuyen: string;
        maVanDon: string;
        ngayThanhToan: Date;
        soTienHoan: number;
        ghiChuHoan: string | null;
      }>;
      nhatKy: { loai: LoaiThaoTac; tu: string; den: string; lyDo: string | null };
      congLaiTonKho: boolean;
      suKien: SuKienSauThaoTac;
    }
  | { ok: false; loi: string };

const TRUOC_KHI_GIAO: TrangThaiDon[] = ["cho_xac_nhan", "dang_chuan_bi", "dang_giao"];

/** Các thao tác hợp lệ với trạng thái hiện tại, theo thứ tự hiển thị. */
export function thaoTacHopLe(d: DonTrangThai, nguoi: NguoiThaoTac): LoaiThaoTac[] {
  const { trangThaiDon: don, trangThaiThanhToan: tt } = d;
  if (nguoi === "khach") return don === "cho_xac_nhan" && tt === "chua_thanh_toan" ? ["khach_huy"] : [];
  const kq: LoaiThaoTac[] = [];
  if (don === "cho_xac_nhan" && d.phuongThuc === "cod") kq.push("xac_nhan");
  if (don === "dang_chuan_bi") kq.push("giao_hang");
  if (don === "dang_giao") kq.push("da_giao");
  if (TRUOC_KHI_GIAO.includes(don)) kq.push("admin_huy");
  if (tt === "da_thanh_toan" && (don === "da_huy" || don === "da_giao")) kq.push("hoan_tien");
  return kq;
}

const loi = (thongBao: string) => ({ ok: false as const, loi: thongBao });

export function apDungThaoTac(d: DonTrangThai, t: ThaoTac, nguoi: NguoiThaoTac, bayGio: Date): KetQuaThaoTac {
  if (!thaoTacHopLe(d, nguoi).includes(t.loai)) return loi("Thao tác này không hợp lệ với trạng thái hiện tại của đơn.");
  const tu = d.trangThaiDon;
  const ketQua = (
    capNhat: Extract<KetQuaThaoTac, { ok: true }>["capNhat"],
    lyDo: string | null = null,
    congLaiTonKho = false,
    suKien: SuKienSauThaoTac = null,
  ): KetQuaThaoTac => ({
    ok: true,
    capNhat,
    nhatKy: {
      loai: t.loai,
      tu: t.loai === "hoan_tien" ? d.trangThaiThanhToan : tu,
      den: capNhat.trangThaiDon ?? capNhat.trangThaiThanhToan ?? tu,
      lyDo,
    },
    congLaiTonKho,
    suKien,
  });

  switch (t.loai) {
    case "xac_nhan":
      return ketQua({ trangThaiDon: "dang_chuan_bi" });
    case "giao_hang": {
      const ma = t.maVanDon.trim();
      if (!HANG_VAN_CHUYEN.includes(t.hangVanChuyen)) return loi("Vui lòng chọn hãng vận chuyển.");
      if (!ma || ma.length > 50) return loi("Vui lòng nhập Mã vận đơn.");
      return ketQua({ trangThaiDon: "dang_giao", hangVanChuyen: t.hangVanChuyen, maVanDon: ma }, null, false, "dang_giao");
    }
    case "da_giao":
      return ketQua(
        d.phuongThuc === "cod"
          ? { trangThaiDon: "da_giao", trangThaiThanhToan: "da_thanh_toan", ngayThanhToan: bayGio }
          : { trangThaiDon: "da_giao" },
      );
    case "khach_huy":
      return ketQua({ trangThaiDon: "da_huy" }, "Khách tự huỷ", true, "khach_huy");
    case "admin_huy": {
      const lyDo = t.lyDo.trim();
      if (!lyDo) return loi("Vui lòng nhập lý do huỷ.");
      return ketQua({ trangThaiDon: "da_huy" }, lyDo.slice(0, 300), t.congLaiTonKho, "da_huy");
    }
    case "hoan_tien": {
      if (!Number.isInteger(t.soTienHoan) || t.soTienHoan < 1 || (d.tongTien !== undefined && t.soTienHoan > d.tongTien)) {
        return loi("Số tiền hoàn phải từ 1đ tới tổng đơn.");
      }
      return ketQua({ trangThaiThanhToan: "da_hoan_tien", soTienHoan: t.soTienHoan, ghiChuHoan: t.ghiChu.trim() || null });
    }
  }
}
