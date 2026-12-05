import { describe, expect, it } from "vitest";
import type { MaGiamGia } from "./ma-giam-gia";
import { BANG_PHI_SHIP_MAC_DINH, type CauHinhPhiShip } from "./phi-ship";
import { tinhTienDon, type DongTinhTien } from "./tinh-tien-don";

const HA_NOI = "01";
const TP_HCM = "79";
const bayGio = new Date("2026-12-04T05:00:00Z");

const cauHinh: CauHinhPhiShip = {
  tinhGuiMa: TP_HCM,
  bangGia: BANG_PHI_SHIP_MAC_DINH,
  canNangDongGoiGram: 200,
  nguongMienPhi: 500_000,
  gioiHanCanNangGram: 20_000,
};

// 2 × 150.000đ (300g) + 1 × 250.000đ (520g) = 550.000đ, 1.320g sau đóng gói
const dong: DongTinhTien[] = [
  { donGia: 150_000, soLuong: 2, canNangGram: 300 },
  { donGia: 250_000, soLuong: 1, canNangGram: 520 },
];

const maGiam = (sua: Partial<MaGiamGia>): MaGiamGia => ({
  ma: "GIAM",
  loai: "so_tien",
  giaTri: 100_000,
  mucTran: null,
  donToiThieu: null,
  batDau: null,
  ketThuc: null,
  tongLuotToiDa: null,
  moiSdtMotLan: false,
  trangThai: "bat",
  daDung: 0,
  ...sua,
});

const tinh = (sua: Partial<Parameters<typeof tinhTienDon>[0]> = {}) =>
  tinhTienDon({ dong, tinhNhanMa: HA_NOI, maGiamGia: null, bayGio, cauHinh, ...sua });

describe("tinhTienDon", () => {
  it("không mã, đạt ngưỡng: miễn phí ship", () => {
    expect(tinh()).toEqual({
      ok: true,
      tienHang: 550_000,
      tienGiam: 0,
      phiShip: 0,
      vungGiao: "lien_mien",
      canNangTinhPhiGram: 1_320,
      tongTien: 550_000,
    });
  });

  it("áp mã làm tiền hàng sau giảm tụt dưới ngưỡng thì mất miễn phí ship", () => {
    const kq = tinh({ maGiamGia: { ma: maGiam({}), sdtDaDung: false } });
    // 550.000 − 100.000 = 450.000 < 500.000 → phí ship 40.000
    expect(kq).toMatchObject({ ok: true, tienGiam: 100_000, phiShip: 40_000, tongTien: 490_000 });
  });

  it("mã miễn ship", () => {
    const kq = tinh({
      dong: [{ donGia: 100_000, soLuong: 1, canNangGram: 500 }],
      maGiamGia: { ma: maGiam({ loai: "mien_ship", giaTri: 0 }), sdtDaDung: false },
    });
    expect(kq).toMatchObject({ ok: true, tienHang: 100_000, tienGiam: 0, phiShip: 0, tongTien: 100_000 });
  });

  it("mã không hợp lệ thì trả lỗi kèm lý do", () => {
    const kq = tinh({ maGiamGia: { ma: maGiam({ donToiThieu: 1_000_000 }), sdtDaDung: false } });
    expect(kq).toEqual({ ok: false, loi: "ma_giam_gia", lyDo: "chua_dat_don_toi_thieu" });
  });

  it("quá cân thì trả lỗi", () => {
    const kq = tinh({ dong: [{ donGia: 100_000, soLuong: 20, canNangGram: 1_000 }] });
    expect(kq).toEqual({ ok: false, loi: "qua_can", canNangGram: 20_200, gioiHanGram: 20_000 });
  });

  it("giỏ rỗng là lỗi lập trình", () => {
    expect(() => tinh({ dong: [] })).toThrow(RangeError);
  });

  it("số lượng phải từ 1 đến 20", () => {
    expect(() => tinh({ dong: [{ donGia: 1_000, soLuong: 0, canNangGram: 1 }] })).toThrow(RangeError);
    expect(() => tinh({ dong: [{ donGia: 1_000, soLuong: 21, canNangGram: 1 }] })).toThrow(RangeError);
  });

  it("tiền phải là số nguyên đồng", () => {
    expect(() => tinh({ dong: [{ donGia: 1_000.5, soLuong: 1, canNangGram: 1 }] })).toThrow(RangeError);
  });
});
