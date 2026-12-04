import { describe, expect, it } from "vitest";
import {
  BANG_PHI_SHIP_MAC_DINH,
  canNangDon,
  phiTheoBang,
  tinhPhiShip,
  xacDinhVungGiao,
  type CauHinhPhiShip,
} from "./phi-ship";

const HA_NOI = "01";
const DA_NANG = "48";
const TP_HCM = "79";
const CAN_THO = "92";

const cauHinh: CauHinhPhiShip = {
  tinhGuiMa: TP_HCM,
  bangGia: BANG_PHI_SHIP_MAC_DINH,
  canNangDongGoiGram: 200,
  nguongMienPhi: 500_000,
  gioiHanCanNangGram: 20_000,
};

describe("xacDinhVungGiao", () => {
  it("cùng tỉnh là nội tỉnh", () => {
    expect(xacDinhVungGiao(TP_HCM, TP_HCM)).toBe("noi_tinh");
  });
  it("khác tỉnh cùng Miền là nội miền", () => {
    expect(xacDinhVungGiao(TP_HCM, CAN_THO)).toBe("noi_mien");
  });
  it("khác Miền là liên miền", () => {
    expect(xacDinhVungGiao(TP_HCM, HA_NOI)).toBe("lien_mien");
    expect(xacDinhVungGiao(HA_NOI, DA_NANG)).toBe("lien_mien");
  });
});

describe("canNangDon", () => {
  it("cộng cân nặng dòng × số lượng và cân nặng đóng gói", () => {
    const dong = [
      { canNangGram: 300, soLuong: 2 },
      { canNangGram: 520, soLuong: 1 },
    ];
    expect(canNangDon(dong, 200)).toBe(1_320);
  });
});

describe("phiTheoBang", () => {
  const lienMien = BANG_PHI_SHIP_MAC_DINH.lien_mien;

  it("≤ 1kg chỉ tính giá nền", () => {
    expect(phiTheoBang(1, lienMien)).toBe(35_000);
    expect(phiTheoBang(1_000, lienMien)).toBe(35_000);
  });
  it("mỗi 0,5kg thêm (làm tròn lên) cộng một bậc", () => {
    expect(phiTheoBang(1_001, lienMien)).toBe(40_000);
    expect(phiTheoBang(1_500, lienMien)).toBe(40_000);
    expect(phiTheoBang(1_501, lienMien)).toBe(45_000);
  });
});

describe("tinhPhiShip", () => {
  const dong = [
    { canNangGram: 300, soLuong: 2 },
    { canNangGram: 520, soLuong: 1 },
  ];

  it("ví dụ trong đặc tả: TP.HCM → Hà Nội, 1,32kg, 300.000đ → 40.000đ", () => {
    expect(
      tinhPhiShip({ tinhNhanMa: HA_NOI, dong, tienHangSauGiam: 300_000, mienShip: false, cauHinh }),
    ).toEqual({ ok: true, vungGiao: "lien_mien", canNangTinhPhiGram: 1_320, phiShip: 40_000 });
  });

  it("miễn phí khi tiền hàng sau giảm đạt ngưỡng", () => {
    const kq = tinhPhiShip({
      tinhNhanMa: HA_NOI,
      dong,
      tienHangSauGiam: 500_000,
      mienShip: false,
      cauHinh,
    });
    expect(kq).toMatchObject({ ok: true, phiShip: 0 });
  });

  it("ngay dưới ngưỡng thì vẫn tính phí", () => {
    const kq = tinhPhiShip({
      tinhNhanMa: HA_NOI,
      dong,
      tienHangSauGiam: 499_000,
      mienShip: false,
      cauHinh,
    });
    expect(kq).toMatchObject({ ok: true, phiShip: 40_000 });
  });

  it("ngưỡng miễn phí tắt (null) thì luôn tính phí", () => {
    const kq = tinhPhiShip({
      tinhNhanMa: HA_NOI,
      dong,
      tienHangSauGiam: 5_000_000,
      mienShip: false,
      cauHinh: { ...cauHinh, nguongMienPhi: null },
    });
    expect(kq).toMatchObject({ ok: true, phiShip: 40_000 });
  });

  it("mã miễn ship thì phí bằng 0 nhưng vẫn ghi vùng và cân nặng", () => {
    const kq = tinhPhiShip({
      tinhNhanMa: HA_NOI,
      dong,
      tienHangSauGiam: 100_000,
      mienShip: true,
      cauHinh,
    });
    expect(kq).toEqual({
      ok: true,
      vungGiao: "lien_mien",
      canNangTinhPhiGram: 1_320,
      phiShip: 0,
    });
  });

  it("vượt giới hạn cân nặng thì không cho đặt", () => {
    const kq = tinhPhiShip({
      tinhNhanMa: HA_NOI,
      dong: [{ canNangGram: 10_000, soLuong: 2 }],
      tienHangSauGiam: 100_000,
      mienShip: false,
      cauHinh,
    });
    expect(kq).toEqual({ ok: false, loi: "qua_can", canNangGram: 20_200, gioiHanGram: 20_000 });
  });

  it("đúng bằng giới hạn thì vẫn cho đặt", () => {
    const kq = tinhPhiShip({
      tinhNhanMa: TP_HCM,
      dong: [{ canNangGram: 19_800, soLuong: 1 }],
      tienHangSauGiam: 100_000,
      mienShip: false,
      cauHinh,
    });
    // nội tỉnh: 20.000 + ⌈19.000/500⌉ × 3.000 = 134.000
    expect(kq).toEqual({
      ok: true,
      vungGiao: "noi_tinh",
      canNangTinhPhiGram: 20_000,
      phiShip: 134_000,
    });
  });
});
