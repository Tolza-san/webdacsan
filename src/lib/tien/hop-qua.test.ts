import { describe, expect, it } from "vitest";
import { canNangHop, giaHop, giaMuaLe, soHopConBan, type ThanhPhanHopQua } from "./hop-qua";

// Hộp quà mẫu: 2 hũ mè xửng 60.000đ + 1 gói trà 125.000đ.
const meXung: ThanhPhanHopQua = {
  giaBan: 60_000,
  soLuong: 2,
  tonKho: 9,
  canNangGram: 300,
  dangBan: true,
};
const tra: ThanhPhanHopQua = {
  giaBan: 125_000,
  soLuong: 1,
  tonKho: 3,
  canNangGram: 250,
  dangBan: true,
};

describe("giaMuaLe", () => {
  it("cộng giá bán × số lượng của từng thành phần", () => {
    expect(giaMuaLe([meXung, tra])).toBe(245_000);
  });
});

describe("giaHop", () => {
  it("giảm theo phần trăm rồi làm tròn xuống tới nghìn", () => {
    // 245.000 × 0,9 = 220.500 → 220.000
    expect(giaHop([meXung, tra], 10)).toBe(220_000);
  });

  it("giảm 0% thì bằng giá mua lẻ (đã chẵn nghìn)", () => {
    expect(giaHop([meXung, tra], 0)).toBe(245_000);
  });

  it("làm tròn xuống cả khi giá mua lẻ lẻ trăm đồng", () => {
    const le: ThanhPhanHopQua = { ...tra, giaBan: 99_500 };
    expect(giaHop([le], 0)).toBe(99_000);
  });

  it("từ chối phần trăm giảm ngoài khoảng 0–100", () => {
    expect(() => giaHop([meXung], -1)).toThrow(RangeError);
    expect(() => giaHop([meXung], 101)).toThrow(RangeError);
  });
});

describe("soHopConBan", () => {
  it("lấy min của ⌊tồn kho ÷ số lượng⌋", () => {
    // mè xửng: ⌊9/2⌋ = 4, trà: ⌊3/1⌋ = 3
    expect(soHopConBan([meXung, tra])).toBe(3);
  });

  it("thành phần đang Ẩn tính là tồn kho 0", () => {
    expect(soHopConBan([meXung, { ...tra, dangBan: false }])).toBe(0);
  });

  it("hộp không có thành phần thì không bán được", () => {
    expect(soHopConBan([])).toBe(0);
  });
});

describe("canNangHop", () => {
  it("cộng cân nặng thành phần × số lượng và vỏ hộp", () => {
    // 300×2 + 250 + 150 = 1.000g
    expect(canNangHop([meXung, tra], 150)).toBe(1_000);
  });
});
