import { expect, test } from "@playwright/test";
import { dangNhapAdmin } from "./ho-tro/admin";
import { khachDatDon } from "./ho-tro/dat-don";
import { tonKho, trangThaiDon } from "./ho-tro/db";
import { CRON_SECRET } from "./ho-tro/sepay";

// Luồng 3 (mục 15.3): VietQR quá hạn → quét → Đã huỷ, tồn kho được cộng lại, email "đã huỷ".
test("VietQR quá hạn: Đã huỷ, hoàn tồn kho, email có nút Đặt lại", async ({ page }) => {
  const truoc = await tonKho();
  const { maDon, url } = await khachDatDon(page, "vietqr");
  expect(await tonKho()).toBe(truoc - 1);

  await dangNhapAdmin(page);
  await page.goto("/dev");
  const form = page.locator("form").filter({ has: page.getByRole("button", { name: "Lùi thời điểm đặt 25 giờ" }) });
  await expect(async () => {
    await form.getByLabel("Mã đơn").fill(maDon);
    await form.getByRole("button", { name: "Lùi thời điểm đặt 25 giờ" }).click();
    await expect(form.getByRole("status")).toContainText(`Đã lùi ${maDon}`, { timeout: 3_000 });
  }).toPass();

  // Mở trang đơn của khách: quét quá hạn chạy trước khi hiển thị.
  await page.goto(url);
  await expect(page.getByText("Đã huỷ", { exact: true })).toBeVisible();
  expect(await trangThaiDon(maDon)).toMatchObject({ trangThaiDon: "da_huy" });
  expect(await tonKho()).toBe(truoc);
  await expect(page.getByRole("region", { name: "Chuyển khoản để hoàn tất đơn" })).toHaveCount(0);

  // Email "Đơn hàng đã bị huỷ" kèm nút Đặt lại.
  await expect(async () => {
    await page.goto("/dev/hop-thu");
    await expect(page.locator("summary").filter({ hasText: `[${maDon}] Đơn hàng đã bị huỷ` }).first()).toBeVisible({ timeout: 1_500 });
  }).toPass();
  const thu = page.locator("li").filter({ has: page.locator("summary", { hasText: `[${maDon}] Đơn hàng đã bị huỷ` }) }).first();
  await thu.locator("summary").click();
  await expect(thu.frameLocator("iframe").getByText("Đặt lại").first()).toBeVisible();
});

test("Cron huỷ quá hạn: không có khoá thì 401, có khoá thì 200", async ({ request }) => {
  const khong = await request.get("/api/cron/huy-qua-han");
  expect(khong.status()).toBe(401);
  const sai = await request.get("/api/cron/huy-qua-han", { headers: { authorization: "Bearer sai" } });
  expect(sai.status()).toBe(401);
  const co = await request.get("/api/cron/huy-qua-han", { headers: { authorization: `Bearer ${CRON_SECRET}` } });
  expect(co.status()).toBe(200);
  expect(await co.json()).toMatchObject({ ok: true });
});
