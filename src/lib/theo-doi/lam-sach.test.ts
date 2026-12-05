import { describe, expect, it } from "vitest";
import { anToken, lamSachSuKien } from "./lam-sach";

describe("làm sạch sự kiện Sentry", () => {
  it("thay token trong URL trang đơn và ảnh QR", () => {
    expect(anToken("https://x.vn/don-hang/AbC123xyz?a=1")).toBe("https://x.vn/don-hang/[token]?a=1");
    expect(anToken("/api/qr/AbC123xyz.png")).toBe("/api/qr/[token]");
    expect(anToken("/admin/don-hang/DS123456")).toBe("/admin/don-hang/[token]");
    expect(anToken("/dac-san/me-xung")).toBe("/dac-san/me-xung");
  });

  it("bỏ header, cookie, query, body; làm sạch message, exception, breadcrumb", () => {
    const e = lamSachSuKien({
      request: { url: "https://x.vn/don-hang/tok1", headers: { cookie: "s" }, cookies: { s: "1" }, query_string: "a", data: "{}" },
      transaction: "GET /don-hang/tok1",
      message: "lỗi ở /don-hang/tok1",
      exception: { values: [{ value: "fetch /api/qr/tok1.png failed" }] },
      breadcrumbs: [{ message: "nav /don-hang/tok1", data: { url: "/don-hang/tok1", to: "/don-hang/tok2" } }],
    });
    expect(JSON.stringify(e)).not.toMatch(/tok1|tok2|cookie/);
    expect(e.request).toEqual({ url: "https://x.vn/don-hang/[token]" });
  });
});
