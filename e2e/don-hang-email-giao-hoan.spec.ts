import { expect, test } from "@playwright/test";
import { dangNhapAdmin, moDonTrongAdmin } from "./ho-tro/admin";
import { khachDatDon } from "./ho-tro/dat-don";
import { thuMoiNhat, trangThaiDon } from "./ho-tro/db";

// Email "Đã giao" và "Đã hoàn tiền" (mục 9, mục 5.3): admin giao xong rồi hoàn một phần tiền.
// Dùng email riêng để thư mới nhất theo sự kiện chắc chắn là của đơn này.
test("Đã giao rồi Đã hoàn tiền một phần: hai email vào hộp thư dev, trang đơn của khách hiện Đã hoàn tiền", async ({ page }) => {
  const email = `khach.hoan.${Date.now()}@example.com`;
  const { maDon, url } = await khachDatDon(page, "cod", email);

  await dangNhapAdmin(page);
  await moDonTrongAdmin(page, maDon);
  await page.getByRole("button", { name: "Xác nhận đơn" }).click();
  await expect(page.getByText("Đang chuẩn bị", { exact: true }).first()).toBeVisible();
  await page.getByRole("button", { name: "Giao cho hãng vận chuyển" }).click();
  await page.getByLabel("Mã vận đơn").fill("GHN-E2E-001");
  await page.getByRole("button", { name: "Xác nhận đang giao" }).click();
  await expect(page.getByText("Đang giao", { exact: true }).first()).toBeVisible();
  await page.getByRole("button", { name: "Đã giao", exact: true }).click();
  await expect(page.getByText("Đã thanh toán", { exact: true }).first()).toBeVisible();

  // Email "Đã giao" có trong DB (gửi sau phản hồi nên chờ).
  await expect.poll(async () => (await thuMoiNhat(email, "da_giao"))?.tieuDe ?? "").toContain("Đơn hàng đã giao thành công");

  // Hoàn tiền một phần 30.000đ kèm ghi chú.
  await page.getByRole("button", { name: "Đã hoàn tiền", exact: true }).click();
  const hop = page.getByRole("dialog");
  await hop.getByLabel("Số tiền hoàn (đ)").fill("30000");
  await hop.getByLabel("Ghi chú").fill("Hàng vỡ một phần");
  await hop.getByRole("button", { name: "Lưu" }).click();
  await expect(page.getByText("Đã hoàn 30.000đ · Hàng vỡ một phần")).toBeVisible();
  expect(await trangThaiDon(maDon)).toEqual({ trangThaiDon: "da_giao", trangThaiThanhToan: "da_hoan_tien" });

  await expect.poll(async () => (await thuMoiNhat(email, "da_hoan_tien"))?.tieuDe ?? "").toBe(`[${maDon}] Đã hoàn tiền cho đơn hàng của bạn`);
  expect((await thuMoiNhat(email, "da_hoan_tien"))?.noiDungText).toContain("30.000");

  // Cả hai thư hiện ở trang Hộp thư dev.
  await page.goto("/dev/hop-thu");
  await expect(page.locator("summary").filter({ hasText: `[${maDon}] Đã hoàn tiền cho đơn hàng của bạn` }).first()).toBeVisible();
  await expect(page.locator("summary").filter({ hasText: `[${maDon}] Đơn hàng đã giao thành công` }).first()).toBeVisible();

  // Khách xem lại đơn: trạng thái thanh toán Đã hoàn tiền; admin không còn nút hoàn tiền lần hai.
  await page.goto(url);
  await expect(page.getByText("Đã hoàn tiền", { exact: true }).first()).toBeVisible();
  await moDonTrongAdmin(page, maDon);
  await expect(page.getByRole("button", { name: "Đã hoàn tiền", exact: true })).toHaveCount(0);
});
