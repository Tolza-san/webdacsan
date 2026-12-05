import { expect, test } from "@playwright/test";
import { dienThongTinToiXemLai, themVaoGio } from "./ho-tro/dat-don";
import { datNhanDon, demDon, docNhanDon } from "./ho-tro/db";

// Luồng 6 (mục 15.3): Nhận đơn tắt thì không đặt được.
//
// Cấu hình cửa hàng được đọc qua `layCauHinh()` ("use cache", cacheLife max, tag cau-hinh),
// nên trang /thanh-toan và trang Đặc sản đã prerender lúc build vẫn có thể hiện trạng thái cũ
// (nhan_don = 1) sau khi test đổi thẳng DB. Còn server action `datDonCod` đọc thẳng DB
// (src/lib/dat-don/dat-don.ts, bước 1 "Nhận đơn") nên luôn chặn. Test chấp nhận cả hai:
//  - trang đã tươi: thấy thông báo chặn ở /thanh-toan;
//  - trang còn cache: đặt hàng phải bị từ chối bằng thông báo đóng cửa, và không tạo đơn.
test("Nhận đơn tắt: không đặt được", async ({ page }) => {
  await themVaoGio(page); // nút Thêm vào giỏ còn bật nếu trang đang cache
  const soDon = await demDon();
  try {
    await datNhanDon(false);
    expect(await docNhanDon()).toBe(false);

    await page.goto("/thanh-toan");
    const chan = page.getByRole("heading", { name: "Cửa hàng sắp mở bán" });
    const form = page.getByLabel("Họ tên");
    await expect(chan.or(form)).toBeVisible();

    if (await chan.isVisible()) {
      test.info().annotations.push({ type: "nhanh", description: "trang thanh toán đã tươi, hiện thông báo chặn" });
      await expect(page.getByText("Cửa hàng tạm thời chưa nhận đơn")).toBeVisible();
      await expect(form).toHaveCount(0);
    } else {
      test.info().annotations.push({ type: "nhanh", description: "trang cache còn form, server chặn lúc đặt" });
      await dienThongTinToiXemLai(page);
      await page.getByRole("checkbox", { name: /Tôi đồng ý với\s+Điều khoản giao dịch chung/ }).check();
      await page.getByRole("checkbox", { name: /Tôi đồng ý cho Cửa hàng xử lý dữ liệu cá nhân/ }).check();
      await page.getByRole("button", { name: /^Đặt hàng/ }).click();
      const canh = page.getByRole("alert").filter({ hasText: "Cửa hàng tạm thời chưa nhận đơn" });
      await expect(canh).toContainText("Cửa hàng sắp mở bán");
      await expect(page).toHaveURL(/\/thanh-toan$/);
    }
    expect(await demDon()).toBe(soDon);
  } finally {
    await datNhanDon(true);
  }
  expect(await docNhanDon()).toBe(true);
});
