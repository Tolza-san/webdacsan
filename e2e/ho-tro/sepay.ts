import { guiWebhookSePay, taoIdGiaLap, taoPayloadSePay } from "../../src/lib/dev/gia-lap-sepay";
import { taiKhoanNhan } from "./db";

export const URL_APP = "http://localhost:3100";
export const KHOA_SEPAY = process.env.SEPAY_WEBHOOK_KEY ?? "khoa-e2e";
export const CRON_SECRET = process.env.CRON_SECRET ?? "bi-mat-cron-e2e";

/** Gửi webhook SePay bằng chính hàm của app (mục 15.2: test Playwright dùng chung hàm này). */
export async function guiGiaoDich(maDon: string, soTien: number, id = taoIdGiaLap()) {
  const tk = await taiKhoanNhan();
  const payload = taoPayloadSePay({ id, maDon, soTien, soTaiKhoan: tk.soTaiKhoan, nganHang: tk.nganHang, bayGio: new Date() });
  const kq = await guiWebhookSePay({ appUrl: URL_APP, khoa: KHOA_SEPAY, payload });
  return { id, ...kq };
}


/** Giao dịch có nội dung không chứa Mã đơn nào (sẽ vào danh sách "Chưa khớp"). */
export async function guiGiaoDichKhongMa(soTien: number, id = taoIdGiaLap()) {
  const tk = await taiKhoanNhan();
  const payload = taoPayloadSePay({ id, maDon: null, soTien, soTaiKhoan: tk.soTaiKhoan, nganHang: tk.nganHang, bayGio: new Date() });
  const kq = await guiWebhookSePay({ appUrl: URL_APP, khoa: KHOA_SEPAY, payload });
  return { id, ...kq };
}
