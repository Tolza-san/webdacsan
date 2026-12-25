import { expect, test, type Page } from "@playwright/test";
import { dangNhapAdmin } from "./ho-tro/admin";

// Zalo và Facebook của Cửa hàng: link thường ở footer và trong khung nhắn tin; Admin sửa trong Cài đặt.
// Dữ liệu mẫu có sẵn hai link giả.

const ZALO_MAU = "https://zalo.me/0900000000";
const FACEBOOK_MAU = "https://m.me/dacsanquenha.mau";
const footer = (page: Page) => page.getByRole("contentinfo");

test("footer và khung nhắn tin có nút Zalo, Facebook mở thẻ mới", async ({ page }) => {
  await page.goto("/");
  const zalo = footer(page).getByRole("link", { name: /^Zalo/ });
  await expect(zalo).toHaveAttribute("href", ZALO_MAU);
  await expect(zalo).toHaveAttribute("target", "_blank");
  await expect(zalo).toHaveAttribute("rel", /noopener/);
  await expect(zalo).toHaveAccessibleName("Zalo (mở thẻ mới)");
  await expect(footer(page).getByRole("link", { name: /^Facebook/ })).toHaveAttribute("href", FACEBOOK_MAU);

  await page.getByRole("button", { name: "Nhắn tin cho Cửa hàng" }).click();
  const khung = page.getByRole("dialog", { name: "Nhắn tin cho Cửa hàng" });
  await expect(khung.getByText("Hoặc nhắn qua:")).toBeVisible();
  await expect(khung.getByRole("link", { name: /^Zalo/ })).toHaveAttribute("href", ZALO_MAU);
  await expect(khung.getByRole("link", { name: /^Facebook/ })).toHaveAttribute("href", FACEBOOK_MAU);
});

test("Admin: link sai bị báo lỗi; SĐT Zalo được chuẩn hoá; để trống thì ẩn nút", async ({ page }) => {
  await dangNhapAdmin(page);
  const oZalo = page.getByLabel("Zalo", { exact: true });
  const oFacebook = page.getByLabel("Facebook", { exact: true });
  const luu = async (zalo: string, facebook: string) => {
    await page.goto("/admin/cai-dat");
    await expect(async () => {
      await oZalo.fill(zalo);
      await oFacebook.fill(facebook);
      await page.getByRole("button", { name: "Lưu cấu hình cửa hàng" }).click();
      await expect(page.getByText(/Đã lưu\.|Chưa lưu được/)).toBeVisible({ timeout: 3_000 });
    }).toPass();
  };

  try {
    await luu("https://evil.example/zalo.me", FACEBOOK_MAU);
    await expect(page.getByText("Nhập SĐT Zalo hoặc link zalo.me/…")).toBeVisible();
    await expect(oZalo).toHaveAttribute("aria-invalid", "true");

    await luu("0912 345 678", "");
    await expect(page.getByText("Đã lưu.")).toBeVisible();
    await page.goto("/");
    await expect(footer(page).getByRole("link", { name: /^Zalo/ })).toHaveAttribute("href", "https://zalo.me/0912345678");
    await expect(footer(page).getByRole("link", { name: /^Facebook/ })).toHaveCount(0);

    await luu("", "");
    await page.goto("/");
    await expect(footer(page)).toBeVisible();
    await expect(footer(page).getByText("Kết nối với Cửa hàng")).toHaveCount(0);
  } finally {
    // Trả lại dữ liệu mẫu cho các spec khác (lưu qua form để xoá cache cấu hình).
    await luu(ZALO_MAU, FACEBOOK_MAU);
  }
  await page.goto("/");
  await expect(footer(page).getByRole("link", { name: /^Facebook/ })).toHaveAttribute("href", FACEBOOK_MAU);
});
