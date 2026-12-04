import { expect, type Page } from "@playwright/test";

export const EMAIL_ADMIN = "admin@local.test";
/** APP_ENV=local: mã OTP luôn là 000000 (mục 15.2). */
export const OTP_LOCAL = "000000";

export async function dangNhapAdmin(page: Page) {
  await page.goto("/admin/dang-nhap");
  // Gửi lại nếu form chưa hydrate (submit gốc làm tải lại trang).
  await expect(async () => {
    await page.getByLabel("Email").fill(EMAIL_ADMIN);
    await page.getByRole("button", { name: "Gửi mã" }).click();
    await expect(page.getByLabel("Mã đăng nhập")).toBeVisible({ timeout: 3_000 });
  }).toPass();
  await page.getByLabel("Mã đăng nhập").fill(OTP_LOCAL);
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await page.waitForURL(/\/admin$/);
  await expect(page.getByText(EMAIL_ADMIN, { exact: true })).toBeVisible();
}

/** Mở chi tiết đơn từ danh sách (tìm theo Mã đơn). */
export async function moDonTrongAdmin(page: Page, maDon: string) {
  await page.goto(`/admin/don-hang?q=${encodeURIComponent(maDon)}`);
  await page.getByRole("link", { name: maDon, exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: maDon })).toBeVisible();
}
