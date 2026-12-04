import { describe, expect, it } from "vitest";
import { BANG_KY_TU_MA_DON, taoMaDon, taoToken } from "./ma-don";

describe("taoMaDon", () => {
  it("DS + 6 ký tự từ bảng đã bỏ 0/O, 1/I", () => {
    for (let i = 0; i < 200; i++) {
      expect(taoMaDon()).toMatch(/^DS[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/);
    }
    expect(BANG_KY_TU_MA_DON).not.toMatch(/[01OI]/);
  });

  it("dùng nguồn ngẫu nhiên truyền vào (để test được)", () => {
    expect(taoMaDon(() => new Uint8Array([0, 1, 2, 3, 4, 31]))).toBe("DSABCDE9");
  });

  it("không tuần tự: 1.000 mã khác nhau", () => {
    expect(new Set(Array.from({ length: 1_000 }, () => taoMaDon())).size).toBe(1_000);
  });
});

describe("taoToken", () => {
  it("chuỗi base64url dài, không đoán được", () => {
    const t = taoToken();
    expect(t).toMatch(/^[A-Za-z0-9_-]{32,}$/);
    expect(taoToken()).not.toBe(t);
  });
});
