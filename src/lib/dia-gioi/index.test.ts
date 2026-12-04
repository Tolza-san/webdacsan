import { describe, expect, it } from "vitest";
import {
  MIEN,
  MIEN_CUA_TINH,
  danhSachTinh,
  danhSachXa,
  mienCuaTinh,
  timTinh,
  timXa,
} from "./index";

// Số liệu NSO (danhmuchanhchinh.nso.gov.vn) lấy ngày 2026-12-04.
const SO_TINH = 34;
const SO_XA = 3321;

describe("dữ liệu địa giới", () => {
  it("có đúng 34 tỉnh", () => {
    expect(danhSachTinh()).toHaveLength(SO_TINH);
  });

  it("mỗi tỉnh có ít nhất một xã", () => {
    for (const tinh of danhSachTinh()) {
      expect(danhSachXa(tinh.ma).length, tinh.ten).toBeGreaterThan(0);
    }
  });

  it(`tổng số xã là ${SO_XA}`, () => {
    const tong = danhSachTinh().reduce((n, t) => n + danhSachXa(t.ma).length, 0);
    expect(tong).toBe(SO_XA);
  });

  it("mã tỉnh và mã xã đều duy nhất", () => {
    const maTinh = danhSachTinh().map((t) => t.ma);
    expect(new Set(maTinh).size).toBe(maTinh.length);
    const maXa = danhSachTinh().flatMap((t) => danhSachXa(t.ma).map((x) => x.ma));
    expect(new Set(maXa).size).toBe(maXa.length);
  });

  it("mã đúng định dạng và tên có tiền tố loại", () => {
    for (const tinh of danhSachTinh()) {
      expect(tinh.ma).toMatch(/^\d{2}$/);
      expect(tinh.ten).toMatch(/^(Thành phố|Tỉnh) \S/);
      for (const xa of danhSachXa(tinh.ma)) {
        expect(xa.ma).toMatch(/^\d{5}$/);
        expect(xa.ten).toMatch(/^(Phường|Xã|Đặc khu) \S/);
        expect(xa.ten).toBe(xa.ten.trim());
        expect(xa.tinhMa).toBe(tinh.ma);
      }
    }
  });

  it("tỉnh được sắp theo mã", () => {
    const ma = danhSachTinh().map((t) => t.ma);
    expect(ma).toEqual([...ma].sort());
  });
});

describe("tra cứu", () => {
  it("timTinh tìm theo mã", () => {
    expect(timTinh("01")).toEqual({ ma: "01", ten: "Thành phố Hà Nội" });
    expect(timTinh("79")?.ten).toBe("Thành phố Hồ Chí Minh");
    expect(timTinh("99")).toBeUndefined();
  });

  it("timXa trả về đúng tinhMa", () => {
    expect(timXa("00004")).toEqual({ ma: "00004", ten: "Phường Ba Đình", tinhMa: "01" });
    expect(timXa("99999")).toBeUndefined();
  });

  it("danhSachXa của tỉnh không tồn tại là mảng rỗng", () => {
    expect(danhSachXa("99")).toEqual([]);
  });
});

describe("Miền", () => {
  it("MIEN gồm bac, trung, nam", () => {
    expect([...MIEN]).toEqual(["bac", "trung", "nam"]);
  });

  it("MIEN_CUA_TINH phủ đúng 34 mã tỉnh trong dữ liệu", () => {
    const maDuLieu = danhSachTinh().map((t) => t.ma).sort();
    expect(Object.keys(MIEN_CUA_TINH).sort()).toEqual(maDuLieu);
  });

  it("chia 15 Bắc / 11 Trung / 8 Nam", () => {
    const dem = { bac: 0, trung: 0, nam: 0 };
    for (const mien of Object.values(MIEN_CUA_TINH)) dem[mien]++;
    expect(dem).toEqual({ bac: 15, trung: 11, nam: 8 });
  });

  it.each([
    ["01", "bac"], // Hà Nội
    ["48", "trung"], // Đà Nẵng
    ["79", "nam"], // TP.HCM
    ["46", "trung"], // Huế
    ["68", "trung"], // Lâm Đồng
  ] as const)("mienCuaTinh(%s) = %s", (ma, mien) => {
    expect(mienCuaTinh(ma)).toBe(mien);
  });

  it("mienCuaTinh ném lỗi với mã không tồn tại", () => {
    expect(() => mienCuaTinh("99")).toThrow();
  });
});
