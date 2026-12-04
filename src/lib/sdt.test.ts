import { describe, expect, it } from "vitest";
import { chuanHoaSdt } from "./sdt";

describe("chuanHoaSdt", () => {
  it("đưa về dạng 0xxxxxxxxx", () => {
    expect(chuanHoaSdt("0912 345 678")).toBe("0912345678");
    expect(chuanHoaSdt("0912.345.678")).toBe("0912345678");
    expect(chuanHoaSdt("+84 912 345 678")).toBe("0912345678");
    expect(chuanHoaSdt("84912345678")).toBe("0912345678");
  });
  it("chỉ nhận số di động Việt Nam 10 số (đầu 03, 05, 07, 08, 09)", () => {
    expect(chuanHoaSdt("0212345678")).toBeNull();
    expect(chuanHoaSdt("091234567")).toBeNull();
    expect(chuanHoaSdt("09123456789")).toBeNull();
    expect(chuanHoaSdt("abc")).toBeNull();
  });
});
