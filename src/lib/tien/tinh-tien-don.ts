import {
  kiemTraMaGiamGia,
  tinhTienGiam,
  type LyDoMaKhongHopLe,
  type MaGiamGia,
} from "./ma-giam-gia";
import { tinhPhiShip, type CauHinhPhiShip, type VungGiao } from "./phi-ship";
import { soNguyenKhongAm } from "./so-nguyen";

export const SO_LUONG_TOI_DA = 20;

/** Một dòng giỏ đã tra giá ở server: Quy cách hoặc Hộp quà. */
export type DongTinhTien = { donGia: number; soLuong: number; canNangGram: number };

export type KetQuaTinhTienDon =
  | {
      ok: true;
      tienHang: number;
      tienGiam: number;
      phiShip: number;
      vungGiao: VungGiao;
      canNangTinhPhiGram: number;
      tongTien: number;
    }
  | { ok: false; loi: "ma_giam_gia"; lyDo: LyDoMaKhongHopLe }
  | { ok: false; loi: "qua_can"; canNangGram: number; gioiHanGram: number };

/**
 * Tính toàn bộ tiền của một đơn (mục 4): tiền hàng → tiền giảm → phí ship → tổng.
 * Tổng đơn = tiền hàng − tiền giảm + phí ship. Server gọi hàm này lúc xem lại và lúc đặt.
 */
export function tinhTienDon(dauVao: {
  dong: readonly DongTinhTien[];
  tinhNhanMa: string;
  maGiamGia: { ma: MaGiamGia | undefined; sdtDaDung: boolean } | null;
  bayGio: Date;
  cauHinh: CauHinhPhiShip;
}): KetQuaTinhTienDon {
  const { dong, maGiamGia } = dauVao;
  if (dong.length === 0) throw new RangeError("Đơn phải có ít nhất 1 dòng");
  for (const d of dong) {
    soNguyenKhongAm(d.donGia, "donGia");
    if (!Number.isInteger(d.soLuong) || d.soLuong < 1 || d.soLuong > SO_LUONG_TOI_DA) {
      throw new RangeError(`soLuong phải từ 1 đến ${SO_LUONG_TOI_DA}, nhận ${d.soLuong}`);
    }
  }

  const tienHang = dong.reduce((tong, d) => tong + d.donGia * d.soLuong, 0);

  let tienGiam = 0;
  let mienShip = false;
  if (maGiamGia) {
    const { ma } = maGiamGia;
    const kq = kiemTraMaGiamGia(ma, {
      tienHang,
      bayGio: dauVao.bayGio,
      sdtDaDung: maGiamGia.sdtDaDung,
    });
    if (!kq.ok || !ma) return { ok: false, loi: "ma_giam_gia", lyDo: kq.ok ? "khong_ton_tai" : kq.lyDo };
    tienGiam = tinhTienGiam(ma, tienHang);
    mienShip = ma.loai === "mien_ship";
  }

  const ship = tinhPhiShip({
    tinhNhanMa: dauVao.tinhNhanMa,
    dong,
    tienHangSauGiam: tienHang - tienGiam,
    mienShip,
    cauHinh: dauVao.cauHinh,
  });
  if (!ship.ok) return ship;

  return {
    ok: true,
    tienHang,
    tienGiam,
    phiShip: ship.phiShip,
    vungGiao: ship.vungGiao,
    canNangTinhPhiGram: ship.canNangTinhPhiGram,
    tongTien: tienHang - tienGiam + ship.phiShip,
  };
}
