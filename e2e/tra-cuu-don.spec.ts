import { expect, test } from "@playwright/test";
import { khachDatDon, NGUOI_NHAN } from "./ho-tro/dat-don";

// Tra cứu đơn (mục 5.5): Mã đơn + SĐT khớp thì vào trang đơn; sai SĐT hoặc sai Mã đơn cùng một thông báo.
test("Tra cứu đơn: khớp thì mở trang đơn, sai SĐT / sai Mã đơn / sai định dạng thì báo lỗi", async ({ page }) => {
  const { maDon, url } = await khachDatDon(page);

  const moForm = async () => {
    await page.goto("/tra-cuu-don");
    await expect(page.getByRole("heading", { level: 1, name: "Tra cứu đơn hàng" })).toBeVisible();
  };
  const tra = async (ma: string, sdt: string) => {
    await page.getByLabel("Mã đơn").fill(ma);
    await page.getByLabel("Số điện thoại đặt hàng").fill(sdt);
    await page.getByRole("button", { name: "Tra cứu" }).click();
  };
  const khongTim = "Không tìm thấy đơn khớp Mã đơn và số điện thoại này.";

  // Sai SĐT.
  await moForm();
  await tra(maDon, "0988000111");
  await expect(page.locator("p[role=alert]")).toHaveText(khongTim);
  await expect(page).toHaveURL(/\/tra-cuu-don$/);

  // Sai Mã đơn (đúng định dạng nhưng không tồn tại): cùng thông báo, không lộ đơn có tồn tại hay không.
  await moForm();
  await tra("DSZZZZZZ", NGUOI_NHAN.sdt);
  await expect(page.locator("p[role=alert]")).toHaveText(khongTim);

  // Sai định dạng Mã đơn.
  await moForm();
  await tra("ABC", NGUOI_NHAN.sdt);
  await expect(page.locator("p[role=alert]")).toContainText("Vui lòng nhập đúng Mã đơn");

  // Khớp: gõ chữ thường + SĐT có dấu cách vẫn tìm được, chuyển tới đúng trang đơn.
  await moForm();
  await tra(maDon.toLowerCase(), "0912 345 678");
  await page.waitForURL(url);
  await expect(page.getByRole("heading", { level: 1, name: maDon })).toBeVisible();

  // SĐT dạng +84 cũng khớp.
  await moForm();
  await tra(maDon, "+84912345678");
  await page.waitForURL(url);
});
