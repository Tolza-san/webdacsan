import { describe, expect, it } from "vitest";
import { duongQuayLaiAnToan, ipTinCay, MAC_DINH_QUAY_LAI } from "./duong-dan";

describe("duongQuayLaiAnToan", () => {
  it.each([
    ["/tai-khoan", "/tai-khoan"],
    ["/tai-khoan/so-dia-chi", "/tai-khoan/so-dia-chi"],
    ["/thanh-toan?buoc=2", "/thanh-toan?buoc=2"],
  ])("giữ đường dẫn tương đối hợp lệ %s", (vao, ra) => {
    expect(duongQuayLaiAnToan(vao)).toBe(ra);
  });

  it.each([
    ["//evil.com"],
    ["https://x"],
    ["http://evil.com/tai-khoan"],
    ["/\\evil.com"],
    ["\\\\evil.com"],
    ["/x\\y"],
    ["javascript:alert(1)"],
    ["tai-khoan"],
    [""],
    [undefined],
    [null],
    ["/a\nb"],
    ["/ evil"],
  ])("bỏ đường dẫn không an toàn %j", (vao) => {
    expect(duongQuayLaiAnToan(vao)).toBe(MAC_DINH_QUAY_LAI);
  });

  it("nhận mảng (searchParams lặp) thì lấy phần tử đầu", () => {
    expect(duongQuayLaiAnToan(["/tai-khoan/ho-so", "//x"])).toBe("/tai-khoan/ho-so");
  });

  it("đường dẫn quá dài thì về mặc định", () => {
    expect(duongQuayLaiAnToan("/" + "a".repeat(600))).toBe(MAC_DINH_QUAY_LAI);
  });
});

describe("ipTinCay", () => {
  const h = (o: Record<string, string>) => new Headers(o);

  it("ưu tiên x-vercel-forwarded-for", () => {
    expect(ipTinCay(h({ "x-vercel-forwarded-for": "9.9.9.9", "x-real-ip": "8.8.8.8", "x-forwarded-for": "1.1.1.1, 2.2.2.2" }))).toBe("9.9.9.9");
  });

  it("rồi x-real-ip", () => {
    expect(ipTinCay(h({ "x-real-ip": "8.8.8.8", "x-forwarded-for": "1.1.1.1" }))).toBe("8.8.8.8");
  });

  it("rồi phần tử CUỐI của x-forwarded-for (phần đầu khách tự đặt được)", () => {
    expect(ipTinCay(h({ "x-forwarded-for": "6.6.6.6, 2.2.2.2" }))).toBe("2.2.2.2");
  });

  it("không có header thì null; cắt còn 45 ký tự", () => {
    expect(ipTinCay(h({}))).toBeNull();
    expect(ipTinCay(h({ "x-real-ip": "a".repeat(100) }))).toHaveLength(45);
  });
});
