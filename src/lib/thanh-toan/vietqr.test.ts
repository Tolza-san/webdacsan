import { describe, expect, it } from "vitest";
import { crc16Ccitt, docTlv, taoChuoiVietQr } from "./vietqr";

describe("crc16Ccitt", () => {
  it("đúng vector chuẩn CRC-16/CCITT-FALSE", () => {
    expect(crc16Ccitt("123456789")).toBe("29B1");
  });
});

describe("taoChuoiVietQr", () => {
  const chuoi = taoChuoiVietQr({ bin: "970436", soTaiKhoan: "0123456789", soTien: 570_000, noiDung: "DSABCDEF" });

  it("đúng cấu trúc EMVCo của NAPAS: QR động, tài khoản đích, VND, VN, nội dung", () => {
    const tlv = docTlv(chuoi);
    expect(tlv["00"]).toBe("01");
    expect(tlv["01"]).toBe("12");
    const tk = docTlv(tlv["38"]);
    expect(tk["00"]).toBe("A000000727");
    expect(docTlv(tk["01"])).toEqual({ "00": "970436", "01": "0123456789" });
    expect(tk["02"]).toBe("QRIBFTTA");
    expect(tlv["53"]).toBe("704");
    expect(tlv["54"]).toBe("570000");
    expect(tlv["58"]).toBe("VN");
    expect(docTlv(tlv["62"])["08"]).toBe("DSABCDEF");
  });

  it("kết thúc bằng CRC tính trên toàn bộ chuỗi kể cả '6304'", () => {
    expect(chuoi.slice(-8, -4)).toBe("6304");
    expect(chuoi.slice(-4)).toBe(crc16Ccitt(chuoi.slice(0, -4)));
  });

  it("từ chối dữ liệu sai (số tiền không nguyên dương, BIN không phải 6 số, nội dung có dấu)", () => {
    expect(() => taoChuoiVietQr({ bin: "970436", soTaiKhoan: "1", soTien: 0, noiDung: "DS1" })).toThrow();
    expect(() => taoChuoiVietQr({ bin: "97043", soTaiKhoan: "1", soTien: 1, noiDung: "DS1" })).toThrow();
    expect(() => taoChuoiVietQr({ bin: "970436", soTaiKhoan: "1", soTien: 1, noiDung: "Đơn" })).toThrow();
  });
});
