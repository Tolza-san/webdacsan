import { describe, expect, it, vi } from "vitest";
import { tachMaDon } from "@/lib/thanh-toan/doi-soat";
import { taoSePay } from "@/lib/thanh-toan/sepay";
import { gioVietNam, guiWebhookSePay, soTienGiaLap, taoPayloadSePay } from "./gia-lap-sepay";

const bayGio = new Date("2026-12-04T17:05:09Z"); // 00:05:09 ngày 05/12 giờ VN

describe("gioVietNam", () => {
  it("định dạng YYYY-MM-DD HH:mm:ss theo giờ Việt Nam (UTC+7), qua ngày", () => {
    expect(gioVietNam(bayGio)).toBe("2026-12-05 00:05:09");
  });
});

describe("soTienGiaLap", () => {
  it("đủ = tổng, thiếu = tổng − 20.000 (không âm), thừa = tổng + 20.000", () => {
    expect(soTienGiaLap(385_000, "du")).toBe(385_000);
    expect(soTienGiaLap(385_000, "thieu")).toBe(365_000);
    expect(soTienGiaLap(385_000, "thua")).toBe(405_000);
    expect(soTienGiaLap(10_000, "thieu")).toBe(0);
  });
});

describe("taoPayloadSePay", () => {
  it("đúng dạng SePay: nội dung '<maDon> chuyen tien', tiền vào, được bộ chuẩn hoá của webhook chấp nhận", () => {
    const p = taoPayloadSePay({ id: 123456, maDon: "DSAB12CD", soTien: 385_000, soTaiKhoan: "0123456789", nganHang: "Vietcombank", bayGio });
    expect(p).toMatchObject({
      id: 123456,
      gateway: "Vietcombank",
      transactionDate: "2026-12-05 00:05:09",
      accountNumber: "0123456789",
      code: null,
      content: "DSAB12CD chuyen tien",
      transferType: "in",
      transferAmount: 385_000,
      accumulated: 0,
      subAccount: "",
    });
    expect(p.referenceCode).toMatch(/^\S+$/);
    expect(p.description).toContain("DSAB12CD chuyen tien");

    const gd = taoSePay("k").chuanHoa(p);
    expect(gd).toMatchObject({ id: "sepay:123456", laTienVao: true, soTien: 385_000, noiDung: "DSAB12CD chuyen tien" });
    expect(gd?.thoiDiem.getTime()).toBe(bayGio.getTime());
    expect(tachMaDon(gd!.noiDung, gd!.maThanhToan)).toBe("DSAB12CD");
  });

  it("không có Mã đơn thì nội dung không chứa mã nào (để thành giao dịch chưa khớp)", () => {
    const p = taoPayloadSePay({ id: 1, maDon: null, soTien: 270_000, soTaiKhoan: "", nganHang: "", bayGio });
    expect(tachMaDon(p.content, p.code)).toBeNull();
    expect(taoSePay("k").chuanHoa(p)).not.toBeNull();
  });
});

describe("guiWebhookSePay", () => {
  it("POST JSON tới /api/webhook/sepay với header Apikey, trả status + body", async () => {
    const fetchGia = vi.fn(async () => new Response(JSON.stringify({ success: true }), { status: 200 }));
    const p = taoPayloadSePay({ id: 7, maDon: "DSAB12CD", soTien: 1, soTaiKhoan: "1", nganHang: "X", bayGio });
    const kq = await guiWebhookSePay({ appUrl: "http://localhost:3000/", khoa: "bi-mat", payload: p, fetch: fetchGia });
    expect(kq).toEqual({ status: 200, body: { success: true } });
    const [url, init] = fetchGia.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("http://localhost:3000/api/webhook/sepay");
    expect(init.method).toBe("POST");
    expect(new Headers(init.headers).get("authorization")).toBe("Apikey bi-mat");
    expect(new Headers(init.headers).get("content-type")).toBe("application/json");
    expect(JSON.parse(String(init.body))).toEqual(p);
  });

  it("body không phải JSON thì trả body null", async () => {
    const fetchGia = vi.fn(async () => new Response("oops", { status: 500 }));
    const p = taoPayloadSePay({ id: 7, maDon: null, soTien: 1, soTaiKhoan: "", nganHang: "", bayGio });
    expect(await guiWebhookSePay({ appUrl: "http://x", khoa: "k", payload: p, fetch: fetchGia })).toEqual({ status: 500, body: null });
  });
});
