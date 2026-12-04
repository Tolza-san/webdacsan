import { describe, expect, it } from "vitest";
import { dinhDangCanNang, dinhDangGio, dinhDangNgay, dinhDangTien } from "./dinh-dang";

describe("dinhDangTien", () => {
  it("dùng dấu chấm phân cách nghìn và hậu tố đ", () => {
    expect(dinhDangTien(220_000)).toBe("220.000đ");
    expect(dinhDangTien(1_250_000)).toBe("1.250.000đ");
    expect(dinhDangTien(0)).toBe("0đ");
  });
});

describe("dinhDangCanNang", () => {
  it("dưới 1kg hiện gram, từ 1kg hiện kg với dấu phẩy thập phân", () => {
    expect(dinhDangCanNang(850)).toBe("850g");
    expect(dinhDangCanNang(1_000)).toBe("1kg");
    expect(dinhDangCanNang(1_320)).toBe("1,32kg");
  });
});

describe("dinhDangNgay", () => {
  it("đổi từ UTC sang giờ Việt Nam", () => {
    // 2026-12-03 18:30 UTC là 01:30 sáng 04/12 ở Việt Nam
    expect(dinhDangNgay(new Date("2026-12-03T18:30:00Z"))).toBe("04/12/2026");
  });
});

describe("dinhDangGio", () => {
  it("đổi từ UTC sang giờ Việt Nam, dạng HH:mm 24 giờ", () => {
    expect(dinhDangGio(new Date("2026-12-03T18:30:00Z"))).toBe("01:30");
    expect(dinhDangGio(new Date("2026-12-04T09:05:00Z"))).toBe("16:05");
    expect(dinhDangGio(new Date("2026-12-04T17:00:00Z"))).toBe("00:00");
  });
});
