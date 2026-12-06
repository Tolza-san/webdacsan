import { expect, test } from "@playwright/test";
import { dangNhapAdmin } from "./ho-tro/admin";
import { datHangCod, dienThongTinToiXemLai } from "./ho-tro/dat-don";
import { idDon, nhatKyTonKhoCuaDon, tonKho } from "./ho-tro/db";

// Hộp quà (mục 3.2, 3.3): mua một hộp thì trừ tồn kho TỪNG Quy cách thành phần (theo số lượng trong hộp),
// ghi Nhật ký tồn kho; khách huỷ thì cộng lại đủ. Dùng "Hộp quà Vị Biển" (không chung thành phần với hàng
// mà các luồng khác đếm tồn kho: Mè xửng Huế · Hộp 250g).
const HOP = "hop-qua-vi-bien";
const THANH_PHAN: [string, string][] = [
  ["nuoc-mam-phu-quoc", "chai-500ml"],
  ["kho-muc-phu-quoc", "tui-250g"],
  ["tieu-den-phu-quoc", "goi-100g"],
  ["mam-ruoc-hue", "hu-400g"],
];

test("Mua Hộp quà: trừ tồn kho từng thành phần, ghi Nhật ký tồn kho; khách huỷ thì cộng lại", async ({ page }) => {
  const truoc = await Promise.all(THANH_PHAN.map(([d, q]) => tonKho(d, q)));

  // Thêm hộp vào giỏ từ trang chi tiết (bấm lại nếu trang chưa hydrate).
  await page.goto(`/hop-qua/${HOP}`);
  await expect(page.getByRole("heading", { level: 1, name: "Hộp quà Vị Biển" })).toBeVisible();
  const nut = page.getByRole("button", { name: /thêm vào giỏ/i }).first();
  await expect(nut).toBeEnabled();
  await expect(async () => {
    const co = await page.evaluate(() => (localStorage.getItem("gio-hang:v1") ?? "").includes("hop-qua-vi-bien"));
    if (!co) await nut.click();
    expect(await page.evaluate(() => localStorage.getItem("gio-hang:v1") ?? "")).toContain(HOP);
  }).toPass();

  await dienThongTinToiXemLai(page);
  await expect(page.getByText("Hộp quà Vị Biển").first()).toBeVisible();
  const { maDon, url } = await datHangCod(page);

  // Mỗi thành phần giảm đúng 1 (mỗi thành phần có số lượng 1 trong hộp).
  const sau = await Promise.all(THANH_PHAN.map(([d, q]) => tonKho(d, q)));
  expect(sau).toEqual(truoc.map((n) => n - 1));

  // Nhật ký tồn kho: 4 dòng "don_hang" cho đơn này, số cũ → mới khớp.
  const nhatKy = await nhatKyTonKhoCuaDon(maDon);
  expect(nhatKy).toHaveLength(4);
  THANH_PHAN.forEach(([d, q], i) => {
    expect(nhatKy).toContainEqual({ quyCach: `${d}/${q}`, soCu: truoc[i], soMoi: truoc[i] - 1, lyDo: "don_hang" });
  });

  // Trang đơn của khách ghi tên hộp; admin thấy các dòng nhật ký gắn với đơn.
  await expect(page.getByText("Hộp quà Vị Biển").first()).toBeVisible();
  await dangNhapAdmin(page);
  await page.goto("/admin/ton-kho");
  const id = await idDon(maDon);
  await expect(page.locator("#nhat-ky").getByRole("row").filter({ hasText: `Đơn #${id}` })).toHaveCount(4);

  // Khách huỷ đơn: cộng lại đủ cả 4 thành phần.
  await page.goto(url);
  await page.getByRole("button", { name: "Huỷ đơn" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Huỷ đơn" }).click();
  await expect(page.getByText("Đã huỷ", { exact: true })).toBeVisible();
  const lai = await Promise.all(THANH_PHAN.map(([d, q]) => tonKho(d, q)));
  expect(lai).toEqual(truoc);
  expect((await nhatKyTonKhoCuaDon(maDon)).filter((n) => n.lyDo === "huy_don")).toHaveLength(4);
});
