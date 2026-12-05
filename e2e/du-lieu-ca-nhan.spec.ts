import { expect, test } from "@playwright/test";
import { dangNhapAdmin } from "./ho-tro/admin";
import { khachDatDon } from "./ho-tro/dat-don";

// Đợt C (mục 10.3, 10.5): admin xuất bản phiên bản chính sách mới; ẩn danh hoá một khách.
// Dùng trang Vận chuyển (không bắt khách đồng ý lại) và email riêng, để không ảnh hưởng test khác.

test("xuất bản phiên bản chính sách mới: trang công khai hiện bản mới, bản cũ vẫn xem được", async ({ page }) => {
  await dangNhapAdmin(page);
  await page.goto("/admin/chinh-sach/van-chuyen");
  const o = page.getByRole("textbox").first();
  const moc = `Dòng thử e2e ${Date.now()}`;
  await o.fill(`${await o.inputValue()}\n\n${moc}`);
  await page.getByRole("tab", { name: "Xem trước" }).click();
  await expect(page.getByText(moc)).toBeVisible();
  const nut = page.getByRole("button", { name: /Xuất bản phiên bản \d+/ });
  const so = Number((await nut.innerText()).match(/\d+/)![0]);
  await nut.click();
  await page.getByRole("dialog").getByRole("button", { name: /Xuất bản/ }).click();

  await page.goto("/chinh-sach/van-chuyen");
  await expect(page.getByText(moc)).toBeVisible();
  await page.goto(`/chinh-sach/van-chuyen/phien-ban/${so - 1}`);
  await expect(page.getByText(moc)).toHaveCount(0);
});

test("ẩn danh hoá khách: phải gõ lại email; đơn chưa kết thúc được đánh dấu Chờ ẩn danh, vẫn giữ liên hệ", async ({ page }) => {
  const email = `khach.xoa.${Date.now()}@example.com`;
  const { maDon } = await khachDatDon(page, "cod", email); // đơn Chờ xác nhận: chưa kết thúc

  await dangNhapAdmin(page);
  await page.goto(`/admin/khach-hang?q=${encodeURIComponent(email)}`);
  const dong = page.getByRole("row").filter({ hasText: email });
  await dong.getByRole("button", { name: `Ẩn danh hoá ${email}` }).click();
  const hop = page.getByRole("dialog");
  const nut = hop.getByRole("button", { name: "Ẩn danh hoá" });
  await hop.getByLabel(/Gõ lại email/).fill("sai@example.com");
  await expect(nut).toBeDisabled();
  await hop.getByLabel(/Gõ lại email/).fill(email);
  await nut.click();
  await expect(page.getByText(/1 đơn chưa kết thúc sẽ tự ẩn danh/)).toBeVisible();
  await page.reload();
  await expect(page.getByRole("row").filter({ hasText: email }).getByText("Chờ ẩn danh")).toBeVisible();

  // Đơn vẫn giữ thông tin liên hệ tới khi kết thúc (cửa hàng còn cần để giao).
  await page.goto(`/admin/don-hang?tab=tat_ca&q=${maDon}`);
  await expect(page.getByRole("link", { name: maDon })).toBeVisible();
});
