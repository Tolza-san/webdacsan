import { mienCuaTinh } from "@/lib/dia-gioi";
import { soNguyenKhongAm } from "./so-nguyen";

export const VUNG_GIAO = ["noi_tinh", "noi_mien", "lien_mien"] as const;
export type VungGiao = (typeof VUNG_GIAO)[number];

/** Một hàng của bảng phí: giá nền cho ≤ 1kg và giá cho mỗi 0,5kg thêm. */
export type MucPhi = { giaNen: number; giaMoi500g: number };
/** Cấu trúc bảng 3×2 cố định trong code; các mức giá do admin sửa (Cấu hình cửa hàng). */
export type BangPhiShip = Record<VungGiao, MucPhi>;

/** Mức khởi tạo (mục 4.2 của đặc tả). */
export const BANG_PHI_SHIP_MAC_DINH: BangPhiShip = {
  noi_tinh: { giaNen: 20_000, giaMoi500g: 3_000 },
  noi_mien: { giaNen: 30_000, giaMoi500g: 4_000 },
  lien_mien: { giaNen: 35_000, giaMoi500g: 5_000 },
};

export type CauHinhPhiShip = {
  tinhGuiMa: string;
  bangGia: BangPhiShip;
  canNangDongGoiGram: number;
  /** null = tắt miễn phí ship theo ngưỡng. */
  nguongMienPhi: number | null;
  gioiHanCanNangGram: number;
};

export type DongCanNang = { canNangGram: number; soLuong: number };

export function xacDinhVungGiao(tinhGuiMa: string, tinhNhanMa: string): VungGiao {
  if (tinhGuiMa === tinhNhanMa) return "noi_tinh";
  return mienCuaTinh(tinhGuiMa) === mienCuaTinh(tinhNhanMa) ? "noi_mien" : "lien_mien";
}

/** Cân nặng đơn = Σ(cân nặng dòng × số lượng) + cân nặng đóng gói. */
export function canNangDon(dong: readonly DongCanNang[], canNangDongGoiGram: number): number {
  return dong.reduce(
    (tong, d) => tong + soNguyenKhongAm(d.canNangGram, "canNangGram") * soNguyenKhongAm(d.soLuong, "soLuong"),
    soNguyenKhongAm(canNangDongGoiGram, "canNangDongGoiGram"),
  );
}

/** Phí = giá nền + ⌈(cân nặng − 1kg) / 0,5kg⌉ × giá mỗi 0,5kg (phần thêm = 0 nếu ≤ 1kg). */
export function phiTheoBang(canNangGram: number, muc: MucPhi): number {
  const phanThem = Math.max(0, soNguyenKhongAm(canNangGram, "canNangGram") - 1_000);
  return muc.giaNen + Math.ceil(phanThem / 500) * muc.giaMoi500g;
}

export type KetQuaPhiShip =
  | { ok: true; vungGiao: VungGiao; canNangTinhPhiGram: number; phiShip: number }
  | { ok: false; loi: "qua_can"; canNangGram: number; gioiHanGram: number };

export function tinhPhiShip(dauVao: {
  tinhNhanMa: string;
  dong: readonly DongCanNang[];
  /** Tiền hàng − tiền giảm. */
  tienHangSauGiam: number;
  /** Đơn dùng Mã giảm giá loại miễn ship. */
  mienShip: boolean;
  cauHinh: CauHinhPhiShip;
}): KetQuaPhiShip {
  const { cauHinh } = dauVao;
  const canNang = canNangDon(dauVao.dong, cauHinh.canNangDongGoiGram);
  if (canNang > cauHinh.gioiHanCanNangGram) {
    return { ok: false, loi: "qua_can", canNangGram: canNang, gioiHanGram: cauHinh.gioiHanCanNangGram };
  }

  const vungGiao = xacDinhVungGiao(cauHinh.tinhGuiMa, dauVao.tinhNhanMa);
  const datNguong =
    cauHinh.nguongMienPhi !== null &&
    soNguyenKhongAm(dauVao.tienHangSauGiam, "tienHangSauGiam") >= cauHinh.nguongMienPhi;
  const phiShip =
    dauVao.mienShip || datNguong ? 0 : phiTheoBang(canNang, cauHinh.bangGia[vungGiao]);

  return { ok: true, vungGiao, canNangTinhPhiGram: canNang, phiShip };
}
