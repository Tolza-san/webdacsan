import { expect, test } from "@playwright/test";
import { khachDatDon } from "./ho-tro/dat-don";
import { tonKho, trangThaiDon } from "./ho-tro/db";

// Luồng 5 (mục 15.3): khách tự huỷ, tồn kho được cộng lại.
test("Khách tự huỷ đơn: Đã huỷ, hoàn tồn kho, hết nút Huỷ đơn", async ({ page }) => {
  const truoc = await tonKho();
  const { maDon } = await khachDatDon(page);
  expect(await tonKho()).toBe(truoc - 1);

  await page.getByRole("button", { name: "Huỷ đơn" }).click();
  const hoi = page.getByRole("alertdialog");
  await expect(hoi).toContainText("Bạn chắc chắn muốn huỷ đơn này?");
  await hoi.getByRole("button", { name: "Huỷ đơn" }).click();

  await expect(page.getByText("Đã huỷ", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Huỷ đơn" })).toHaveCount(0);
  await expect(page.getByRole("alertdialog")).toHaveCount(0);

  expect(await tonKho()).toBe(truoc);
  expect(await trangThaiDon(maDon)).toMatchObject({ trangThaiDon: "da_huy" });
});
