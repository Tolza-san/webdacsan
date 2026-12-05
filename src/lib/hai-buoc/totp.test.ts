import { describe, expect, it } from "vitest";
import { base32Giai, base32Ma, buocTai, kiemTraTotp, maTaiBuoc, taoKhoaTotp, uriOtpauth } from "./totp";

// RFC 6238, phụ lục B: khoá ASCII "12345678901234567890", SHA1, 8 chữ số.
const KHOA_RFC = Buffer.from("12345678901234567890");

describe("TOTP theo vector RFC 6238", () => {
  it.each([
    [59, "94287082"],
    [1111111109, "07081804"],
    [1111111111, "14050471"],
    [1234567890, "89005924"],
    [2000000000, "69279037"],
    [20000000000, "65353130"],
  ])("t=%i → %s", (giay, ma) => {
    expect(maTaiBuoc(KHOA_RFC, buocTai(new Date(giay * 1000)), 8)).toBe(ma);
  });
});

describe("base32", () => {
  it("mã rồi giải lại ra đúng dữ liệu; khớp vector RFC 4648", () => {
    expect(base32Ma(Buffer.from("foobar"))).toBe("MZXW6YTBOI");
    expect(base32Giai("MZXW6YTBOI").toString()).toBe("foobar");
    expect(base32Giai("mzxw 6ytb oi==").toString()).toBe("foobar");
  });

  it("khoá mới dài 32 ký tự base32 (20 byte)", () => {
    expect(taoKhoaTotp()).toMatch(/^[A-Z2-7]{32}$/);
  });
});

describe("kiemTraTotp", () => {
  const khoa = base32Ma(KHOA_RFC);
  const t = new Date(1_111_111_111_000);
  const ma = (dich: number) => maTaiBuoc(KHOA_RFC, buocTai(t) + dich);

  it("nhận mã bước hiện tại và lệch ±1 bước, trả về bước khớp", () => {
    expect(kiemTraTotp(khoa, ma(0), t)).toBe(buocTai(t));
    expect(kiemTraTotp(khoa, ma(-1), t)).toBe(buocTai(t) - 1);
    expect(kiemTraTotp(khoa, ma(1), t)).toBe(buocTai(t) + 1);
  });

  it("từ chối mã lệch 2 bước, mã sai định dạng", () => {
    expect(kiemTraTotp(khoa, ma(2), t)).toBeNull();
    expect(kiemTraTotp(khoa, "12345", t)).toBeNull();
    expect(kiemTraTotp(khoa, "abcdef", t)).toBeNull();
  });

  it("không nhận lại bước đã dùng (chống dùng lại mã)", () => {
    expect(kiemTraTotp(khoa, ma(0), t, buocTai(t))).toBeNull();
  });
});

describe("uriOtpauth", () => {
  it("có nhãn, khoá và nhà phát hành", () => {
    const u = uriOtpauth("ABC", "a@b.vn", "Đặc Sản");
    expect(u.startsWith("otpauth://totp/")).toBe(true);
    expect(u).toContain("secret=ABC");
    expect(decodeURIComponent(u)).toContain("Đặc Sản:a@b.vn");
  });
});
