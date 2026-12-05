import { expect, test, type Page } from "@playwright/test";
import { base32Giai, buocTai, maTaiBuoc } from "../src/lib/hai-buoc/totp";
import { dangNhapAdmin, OTP_LOCAL } from "./ho-tro/admin";

/** Đăng nhập admin bằng OTP qua form (local: mã 000000). */
async function dangNhapForm(page: Page, email: string) {
  await page.goto("/admin/dang-nhap");
  await expect(async () => {
    await page.getByLabel("Email").fill(email);
    await page.getByRole("button", { name: "Gửi mã" }).click();
    await expect(page.getByLabel("Mã đăng nhập")).toBeVisible({ timeout: 3_000 });
  }).toPass();
  await page.getByLabel("Mã đăng nhập").fill(OTP_LOCAL);
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
}

test("thêm quản trị viên, bật xác minh 2 bước, đăng nhập lại bằng mã dự phòng, gỡ quyền", async ({ page, browser }, info) => {
  const email = `admin2-${info.project.name}@local.test`;

  // Admin chính thêm quản trị viên mới.
  await dangNhapAdmin(page);
  await page.goto("/admin/cai-dat");
  await page.getByRole("tab", { name: "Quản trị viên" }).click();
  await page.getByLabel("Thêm quản trị viên").fill(email);
  await page.getByRole("button", { name: "Thêm", exact: true }).click();
  await expect(page.getByRole("tabpanel").getByRole("listitem").filter({ hasText: email })).toBeVisible();

  // Quản trị viên mới đăng nhập và bật 2FA trong Cài đặt → Bảo mật.
  const ctx = await browser.newContext();
  const p2 = await ctx.newPage();
  await dangNhapForm(p2, email);
  await p2.waitForURL(/\/admin$/);
  await p2.goto("/admin/cai-dat");
  await p2.getByRole("tab", { name: "Bảo mật" }).click();
  await p2.getByRole("button", { name: "Bắt đầu cài đặt" }).click();
  await expect(p2.getByRole("img", { name: /Mã QR/ })).toBeVisible();
  const khoa = (await p2.locator("code").innerText()).trim();
  await p2.getByLabel(/Nhập mã 6 số/).fill(maTaiBuoc(base32Giai(khoa), buocTai(new Date())));
  await p2.getByRole("button", { name: "Xác nhận và bật" }).click();
  await expect(p2.getByText("Đã bật xác minh 2 bước")).toBeVisible();
  const maDuPhong = (await p2.locator("ul.font-mono li").first().innerText()).trim();
  expect(maDuPhong).toMatch(/^[a-z2-9]{4}-[a-z2-9]{4}$/);
  await p2.getByRole("button", { name: "Tôi đã lưu mã" }).click();

  // Đăng nhập lại: sau OTP phải qua bước 2. Dùng mã dự phòng (mã TOTP vừa dùng không nhận lại).
  await ctx.clearCookies();
  await dangNhapForm(p2, email);
  await p2.waitForURL(/\/admin\/xac-minh$/);
  await p2.goto("/admin/don-hang"); // chưa xác minh thì không vào được trang khác
  await p2.waitForURL(/\/admin\/xac-minh$/);
  await p2.getByLabel("Mã xác minh").fill("sai-sai");
  await p2.getByRole("button", { name: "Xác minh" }).click();
  await expect(p2.getByText("Mã không đúng.")).toBeVisible();
  await p2.getByLabel("Mã xác minh").fill(maDuPhong);
  await p2.getByRole("button", { name: "Xác minh" }).click();
  await p2.waitForURL(/\/admin$/);
  await expect(p2.getByText(email, { exact: true }).first()).toBeVisible();

  // Admin chính gỡ quyền: người kia bị đăng xuất ngay.
  await page.reload();
  await page.getByRole("tab", { name: "Quản trị viên" }).click();
  await expect(page.getByRole("tabpanel").getByRole("listitem").filter({ hasText: email }).getByText("Đã bật 2 bước")).toBeVisible();
  page.once("dialog", (d) => d.accept());
  await page.getByRole("tabpanel").getByRole("listitem").filter({ hasText: email }).getByRole("button", { name: "Gỡ quyền" }).click();
  await expect(page.getByText(`Đã gỡ quyền ${email}.`)).toBeVisible();
  await p2.goto("/admin");
  await p2.waitForURL(/\/admin\/dang-nhap/);
  await ctx.close();
});
