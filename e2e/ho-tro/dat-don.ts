import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, type Page } from "@playwright/test";
import { SLUG_DAC_SAN, SLUG_QUY_CACH } from "./db";

type DiaGioi = { tinh: { ma: string; ten: string; xa: { ma: string; ten: string }[] }[] };
const diaGioi: DiaGioi = JSON.parse(readFileSync(path.join(process.cwd(), "src/data/dia-gioi.json"), "utf8"));
/** Tỉnh đầu tiên và một Phường/Xã của nó, lấy từ dữ liệu thật của app. */
export const TINH = diaGioi.tinh[0];
export const XA = TINH.xa[0];

export const NGUOI_NHAN = { hoTen: "Nguyễn Thị Kiểm Thử", sdt: "0912345678", email: "khach.e2e@example.com" };
const KHOA_GIO = "gio-hang:v1";

/** Thêm Quy cách còn hàng vào giỏ từ trang Đặc sản (bấm lại nếu trang chưa hydrate xong). */
export async function themVaoGio(page: Page) {
  await page.goto(`/dac-san/${SLUG_DAC_SAN}?quy-cach=${SLUG_QUY_CACH}`);
  const nut = page.getByRole("button", { name: /thêm vào giỏ/i });
  await expect(nut).toBeEnabled();
  await expect(async () => {
    const co = await page.evaluate((k) => (JSON.parse(localStorage.getItem(k) ?? "[]") as unknown[]).length > 0, KHOA_GIO);
    if (!co) await nut.click();
    expect(await page.evaluate((k) => localStorage.getItem(k), KHOA_GIO)).toContain(SLUG_QUY_CACH);
  }).toPass();
}

/** Điền Người nhận + Địa chỉ ở trang thanh toán rồi tới bước Xem lại (cả máy tính và điện thoại). */
export async function dienThongTinToiXemLai(page: Page, phuongThuc: "cod" | "vietqr" = "cod", email = NGUOI_NHAN.email) {
  const chonVietQr = () => page.getByRole("radio", { name: /Chuyển khoản VietQR/ }).check();
  await page.goto("/thanh-toan");
  const homay = page.getByLabel("Họ tên");
  await expect(homay).toBeVisible();
  // Điền lại nếu trang chưa hydrate xong (giá trị bị React xoá).
  await expect(async () => {
    await homay.fill(NGUOI_NHAN.hoTen);
    await page.getByLabel("Số điện thoại").fill(NGUOI_NHAN.sdt);
    await page.getByLabel("Email (nhận xác nhận đơn)").fill(email);
    await page.getByRole("button", { name: /^Tiếp(: Giao hàng| tục)$/ }).click();
    await expect(page.getByLabel("Tỉnh/Thành")).toBeVisible({ timeout: 2_000 });
  }).toPass();

  await page.getByLabel("Tỉnh/Thành").selectOption({ label: TINH.ten });
  const xa = page.getByLabel("Phường/Xã");
  // Datalist chỉ có option sau khi tải xong danh sách Phường/Xã của tỉnh.
  await expect(page.locator("datalist option").first()).toBeAttached();
  await xa.fill(XA.ten);
  await expect(page.getByText("Chọn một Phường/Xã trong danh sách gợi ý.")).toBeHidden();
  await page.getByLabel("Số nhà, tên đường").fill("12 Đường Kiểm Thử");
  // Phí ship được server tính sau khi chọn tỉnh; chỉ qua bước khi đã có tổng tiền.
  await expect(page.getByText("Chọn tỉnh để tính").filter({ visible: true })).toHaveCount(0);

  const desktop = await page.getByRole("button", { name: "Tiếp tục" }).isVisible();
  if (desktop) {
    await page.getByRole("button", { name: "Tiếp tục" }).click(); // 2 → 3
    if (phuongThuc === "vietqr") await chonVietQr();
    await page.getByRole("button", { name: "Xem lại đơn" }).click(); // 3 → 4
  } else {
    if (phuongThuc === "vietqr") await chonVietQr(); // điện thoại: cùng bước với địa chỉ
    await page.getByRole("button", { name: "Tiếp: Xem lại" }).click(); // 2 → Xem lại
  }
}

/** Ở bước Xem lại: tick 2 đồng ý bắt buộc, bấm Đặt hàng, trả về token và Mã đơn. */
export async function datHangCod(page: Page): Promise<{ maDon: string; url: string }> {
  await page.getByRole("checkbox", { name: /Tôi đồng ý với\s+Điều khoản giao dịch chung/ }).check();
  await page.getByRole("checkbox", { name: /Tôi đồng ý cho Cửa hàng xử lý dữ liệu cá nhân/ }).check();
  await page.getByRole("button", { name: /^Đặt hàng/ }).click();
  await page.waitForURL(/\/don-hang\/[^/]+$/);
  const maDon = (await page.getByRole("heading", { level: 1 }).innerText()).trim();
  return { maDon, url: page.url() };
}

/** Trọn luồng khách: giỏ → thanh toán → đơn COD. */
export async function khachDatDon(page: Page, phuongThuc: "cod" | "vietqr" = "cod", email?: string) {
  await themVaoGio(page);
  await dienThongTinToiXemLai(page, phuongThuc, email);
  return datHangCod(page);
}

/** Đặt giỏ thẳng vào localStorage (giỏ chỉ lưu slug + số lượng), nhanh hơn bấm từng nút. */
export async function datGio(page: Page, dong: { dacSan: string; quyCach: string; soLuong: number }[]) {
  await page.goto("/gio-hang");
  await page.evaluate(
    ([k, g]) => localStorage.setItem(k as string, JSON.stringify(g)),
    [KHOA_GIO, dong.map((d) => ({ loai: "quy_cach", ...d }))] as const,
  );
}

/** "123.000đ" → 123000 */
export const soTu = (chu: string) => Number(chu.replace(/\D/g, ""));
