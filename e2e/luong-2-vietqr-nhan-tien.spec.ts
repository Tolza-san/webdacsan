import { expect, test, type Page } from "@playwright/test";
import { dangNhapAdmin, moDonTrongAdmin } from "./ho-tro/admin";
import { khachDatDon } from "./ho-tro/dat-don";
import { giaoDichCuaDon, demGiaoDich, tongTienDon } from "./ho-tro/db";
import { guiGiaoDich } from "./ho-tro/sepay";

// Luồng 2 (mục 15.3): VietQR → giả lập nhận đủ tiền → đơn tự sang Đang chuẩn bị. Chạy desktop và mobile.
// Desktop: bấm nút "Nhận đủ" trong admin. Mobile: gọi thẳng hàm giả lập webhook (cùng hàm app dùng).
const dinhDang = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");

async function kiemTraKhoiQr(page: Page, maDon: string, token: string, tong: number) {
  const khoi = page.getByRole("region", { name: "Chuyển khoản để hoàn tất đơn" });
  await expect(khoi).toBeVisible();
  await expect(khoi).toContainText("Vui lòng chuyển trước");
  await expect(khoi).toContainText(maDon);
  await expect(khoi).toContainText(dinhDang(tong));
  const anh = khoi.getByRole("img", { name: new RegExp(maDon) });
  await expect(anh).toBeVisible();
  await expect.poll(() => anh.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
  const res = await page.request.get(`/api/qr/${token}.png`);
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toContain("image/png");
}

test("VietQR: có mã QR, nhận đủ tiền thì Đang chuẩn bị và Đã thanh toán", async ({ page }, info) => {
  const { maDon, url } = await khachDatDon(page, "vietqr");
  const token = new URL(url).pathname.split("/").pop()!;
  const tong = await tongTienDon(maDon);

  await expect(page.getByText("Chờ xác nhận", { exact: true })).toBeVisible();
  await expect(page.getByText("Chưa thanh toán", { exact: true })).toBeVisible();
  await kiemTraKhoiQr(page, maDon, token, tong);

  await dangNhapAdmin(page);
  if (info.project.name === "desktop") {
    await moDonTrongAdmin(page, maDon);
    await page.getByRole("button", { name: /^Nhận đủ/ }).click();
    await expect(page.getByText("Đã thanh toán", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Đang chuẩn bị", { exact: true }).first()).toBeVisible();
  } else {
    const kq = await guiGiaoDich(maDon, tong);
    expect(kq.status).toBe(200);
    expect(kq.body).toMatchObject({ success: true });
  }

  const [idGd] = await giaoDichCuaDon(maDon);
  expect(idGd).toMatch(/^sepay:\d+$/);

  // Khách tải lại trang đơn.
  await page.goto(url);
  await expect(page.getByText("Đang chuẩn bị", { exact: true })).toBeVisible();
  await expect(page.getByText("Đã thanh toán", { exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "Chuyển khoản để hoàn tất đơn" })).toHaveCount(0);

  // Gửi lại cùng giao dịch: vẫn success, không ghi thêm, đơn không đổi.
  const lai = await guiGiaoDich(maDon, tong, Number(idGd.replace("sepay:", "")));
  expect(lai.status).toBe(200);
  expect(lai.body).toMatchObject({ success: true });
  expect(await demGiaoDich(idGd)).toBe(1);
  expect(await giaoDichCuaDon(maDon)).toHaveLength(1);
  await page.reload();
  await expect(page.getByText("Đang chuẩn bị", { exact: true })).toBeVisible();

  // Email "Đã nhận thanh toán" trong hộp thư dev (email gửi sau phản hồi nên chờ có thể cần tải lại).
  await expect(async () => {
    await page.goto("/dev/hop-thu");
    const thu = page.locator("summary").filter({ hasText: `[${maDon}] Đã nhận thanh toán` });
    await expect(thu.first()).toBeVisible({ timeout: 1_500 });
  }).toPass();
});
