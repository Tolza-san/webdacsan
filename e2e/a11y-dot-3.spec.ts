import { devices, expect, test } from "@playwright/test";
import { datGio, dienThongTinToiXemLai, themVaoGio } from "./ho-tro/dat-don";
import { SLUG_DAC_SAN, SLUG_QUY_CACH } from "./ho-tro/db";

// Soát a11y đợt 3 (mục 7–15 của đợt soát a11y mức trung bình/thấp). Mục 10 (sổ địa chỉ lỗi) nằm trong
// luong-7-tai-khoan.spec.ts để dùng lại phiên đăng nhập ở đó (gửi thêm OTP sẽ chạm giới hạn tần suất).

test("thanh toán máy tính: lỗi ô không dùng role=alert (đọc qua ô được focus); bước chưa tới vẫn nhận focus", async ({ page }) => {
  await themVaoGio(page);
  await page.goto("/thanh-toan");
  const hoTen = page.getByLabel("Họ tên");
  await expect(hoTen).toBeVisible();

  // Mục 14: tiêu đề bước chưa tới (bước 3 cần xong bước 2) khoá bằng aria-disabled, vẫn focus được để biết các bước phía sau.
  const buoc3 = page.getByRole("button", { name: "3. Thanh toán" });
  await expect(buoc3).toHaveAttribute("aria-disabled", "true");
  await buoc3.focus();
  await expect(buoc3).toBeFocused();
  // Enter trên nút đang khoá (aria-disabled) không mở bước.
  await page.keyboard.press("Enter");
  await expect(buoc3).toHaveAttribute("aria-expanded", "false");
  // Bước 4 Xem lại cũng khoá khi chưa xong các bước trước (trước đây mở ngay từ đầu).
  const buoc4 = page.getByRole("button", { name: "4. Xem lại & đặt hàng" });
  await expect(buoc4).toHaveAttribute("aria-disabled", "true");

  // Mục 9: bấm Tiếp tục khi trống: focus về ô lỗi đầu, lỗi gắn vào ô, không có role=alert (đọc hai lần).
  await expect(async () => {
    await page.getByRole("button", { name: "Tiếp tục" }).click();
    await expect(hoTen).toBeFocused({ timeout: 1_000 });
  }).toPass();
  await expect(hoTen).toHaveAccessibleDescription(/./);
  // Trong nội dung trang (ngoài main có bộ báo chuyển trang của Next.js, cũng là role=alert).
  await expect(page.getByRole("main").getByRole("alert")).toHaveCount(0);
});

test("thanh toán máy tính: nút Đặt hàng nói lý do đang khoá; link chính sách báo mở thẻ mới", async ({ page }) => {
  await themVaoGio(page);
  await dienThongTinToiXemLai(page);
  const nut = page.getByRole("button", { name: /^Đặt hàng · / });
  await expect(nut).toHaveAttribute("aria-disabled", "true");
  await expect(nut).toHaveAccessibleDescription("Cần tick hai ô đồng ý bắt buộc ở trên trước khi đặt hàng.");

  for (const ten of ["Điều khoản giao dịch chung", "Chính sách đổi trả", "Chính sách bảo mật"]) {
    await expect(page.getByRole("link", { name: `${ten} (mở thẻ mới)` })).toHaveAttribute("target", "_blank");
  }

  await page.getByRole("checkbox", { name: /Tôi đồng ý với/ }).check();
  await page.getByRole("checkbox", { name: /xử lý dữ liệu cá nhân/ }).check();
  await expect(nut).toHaveAttribute("aria-disabled", "false");
  await expect(nut).toHaveAccessibleDescription("");
  // Vùng báo "Đang đặt hàng…" có sẵn (rỗng) để được đọc khi bấm.
  await expect(page.getByRole("status").filter({ hasText: /^$/ }).first()).toBeAttached();
});

test("ô tìm kiếm header: rê chuột không đổi mục đang chọn; báo số gợi ý sau khi ngừng gõ; vòng focus không dùng outline-none", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  const header = page.getByRole("banner");
  const o = header.getByRole("combobox", { name: "Từ khoá" });
  // Mục 11: ở chế độ tương phản cao, outline-hidden vẫn để lại viền (hệ thống tô màu), outline-none thì bỏ hẳn.
  await page.emulateMedia({ forcedColors: "active" });
  expect(await o.evaluate((e) => getComputedStyle(e).outlineStyle)).not.toBe("none");
  await page.emulateMedia({ forcedColors: "none" });

  await o.fill("tra");
  const ds = header.getByRole("listbox", { name: "Gợi ý" });
  await expect(ds.getByRole("option").first()).toBeVisible();
  // Mục 15: báo số gợi ý một lần sau khi ngừng gõ.
  await expect(header.locator("p[aria-live]")).toHaveText(/^\d+ gợi ý, dùng phím mũi tên để chọn$/);
  await ds.getByRole("option").first().hover();
  await expect(o).not.toHaveAttribute("aria-activedescendant", /./);
  // Bàn phím vẫn chọn được.
  await o.press("ArrowDown");
  await expect(o).toHaveAttribute("aria-activedescendant", /./);
});

test("đăng nhập: gửi lại mã thành công được báo lên (câu ở vùng status đổi)", async ({ page }) => {
  // Giả lập API gửi mã: không đụng giới hạn gửi OTP thật (dùng chung với các spec đăng nhập khác).
  await page.route("**/api/auth/email-otp/send-verification-otp", (route) => route.fulfill({ json: { success: true } }));
  await page.clock.install();
  await page.goto("/tai-khoan/dang-nhap");
  await expect(async () => {
    await page.getByLabel("Email").fill("gui.lai.ma@example.com");
    await page.getByRole("button", { name: "Gửi mã" }).click();
    await expect(page.getByLabel("Mã đăng nhập")).toBeVisible({ timeout: 2_000 });
  }).toPass();
  const vung = page.getByRole("status");
  await expect(vung).toContainText("Chúng tôi đã gửi mã 6 số tới gui.lai.ma@example.com");

  await page.clock.fastForward(61_000);
  await page.getByRole("button", { name: "Gửi lại mã" }).click();
  await expect(vung).toContainText("Đã gửi mã mới (lần 2) tới gui.lai.ma@example.com");
});

test.describe("điện thoại", () => {
  const { defaultBrowserType: _bo, ...pixel7 } = devices["Pixel 7"];
  test.use(pixel7);

  test("tab Giỏ đọc tên trước rồi mới tới số món", async ({ page }) => {
    await page.goto("/");
    await datGio(page, [{ dacSan: SLUG_DAC_SAN, quyCach: SLUG_QUY_CACH, soLuong: 2 }]);
    await page.reload();
    const tab = page.getByRole("navigation", { name: "Điều hướng" });
    await expect(tab.getByRole("link", { name: /Giỏ/ })).toHaveAccessibleName(/^Giỏ\s?, 2 sản phẩm$/);
  });

  test("thanh toán: nút ‹ Quay lại và Bỏ mã cao ít nhất 44px", async ({ page }) => {
    await themVaoGio(page);
    await dienThongTinToiXemLai(page);
    const quayLai = page.getByRole("button", { name: "‹ Quay lại" });
    await expect(quayLai).toBeVisible();
    expect((await quayLai.boundingBox())!.height).toBeGreaterThanOrEqual(44);

    // Mã sai vẫn hiện khung mã kèm nút Bỏ mã.
    const oMa = page.getByLabel("Mã giảm giá").filter({ visible: true });
    await oMa.fill("KHONGCOMA");
    await page.getByRole("button", { name: "Áp dụng" }).filter({ visible: true }).click();
    const boMa = page.getByRole("button", { name: "Bỏ mã" }).filter({ visible: true });
    await expect(boMa).toBeVisible();
    expect((await boMa.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  });

  test("ảnh Đặc sản: bộ ảnh là vùng có tên, mỗi ảnh nói vị trí", async ({ page }) => {
    await page.goto("/dac-san/tra-tan-cuong-thai-nguyen");
    const boAnh = page.getByRole("region", { name: "Ảnh sản phẩm" });
    await expect(boAnh).toHaveAttribute("aria-roledescription", "bộ ảnh");
    await expect(boAnh.getByRole("button").first()).toHaveAccessibleName(/^Ảnh 1\/\d, xem cả ảnh: /);
  });
});

test("thanh toán máy tính: xong Người nhận mà chưa có địa chỉ thì bước Xem lại vẫn khoá", async ({ page }) => {
  await themVaoGio(page);
  await page.goto("/thanh-toan");
  const buoc4 = page.getByRole("button", { name: "4. Xem lại & đặt hàng" });
  await expect(async () => {
    await page.getByLabel("Họ tên").fill("Người Thử Khoá");
    await page.getByLabel("Số điện thoại").fill("0912345678");
    await page.getByLabel("Email (nhận xác nhận đơn)").fill("khoa.xem.lai@example.com");
    await page.getByRole("button", { name: "Tiếp tục" }).click();
    await expect(page.getByLabel("Tỉnh/Thành")).toBeVisible({ timeout: 2_000 });
  }).toPass();
  await expect(page.getByRole("button", { name: "2. Địa chỉ giao" })).not.toHaveAttribute("aria-disabled");
  await expect(buoc4).toHaveAttribute("aria-disabled", "true");
  await buoc4.focus();
  await page.keyboard.press("Enter");
  await expect(buoc4).toHaveAttribute("aria-expanded", "false");
  await expect(page.getByRole("button", { name: /^Đặt hàng · / })).toBeHidden();
});
