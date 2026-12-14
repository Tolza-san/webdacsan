import { devices, expect, test } from "@playwright/test";
import { OTP_LOCAL } from "./ho-tro/admin";
import { datGio, dienThongTinToiXemLai, themVaoGio, TINH, XA } from "./ho-tro/dat-don";
import { docDb, ghiDb, SLUG_DAC_SAN, SLUG_QUY_CACH } from "./ho-tro/db";

// Soát a11y đợt 3 (mục 7–15 của đợt soát a11y mức trung bình/thấp).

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

test("thanh toán đã đăng nhập: địa chỉ chọn từ sổ bị lỗi thì hiện các ô địa chỉ và focus ô lỗi", async ({ page }) => {
  const email = `so.loi.${Date.now().toString(36)}@example.com`;
  // Đăng nhập bằng API OTP (giới hạn tần suất OTP đếm theo IP, dùng chung với các spec khác: chờ tới khi được nhận).
  const goi = (duong: string, data: Record<string, string>) => page.request.post(duong, { data, headers: { origin: "http://localhost:3100" } });
  await expect.poll(async () => (await goi("/api/auth/email-otp/send-verification-otp", { email, type: "sign-in" })).status(), { timeout: 150_000, intervals: [3_000] }).toBe(200);
  await expect.poll(async () => (await goi("/api/auth/sign-in/email-otp", { email, otp: OTP_LOCAL })).status(), { timeout: 150_000, intervals: [3_000] }).toBe(200);
  await page.goto("/tai-khoan");
  await page.waitForURL(/\/tai-khoan\/dong-y/);
  await page.getByRole("checkbox", { name: /Tôi đồng ý với\s+Điều khoản giao dịch chung/ }).check();
  await page.getByRole("button", { name: "Tiếp tục" }).click();
  await page.waitForURL(/\/tai-khoan$/);

  // Địa chỉ trong sổ có số nhà quá ngắn (không qua kiểm tra lúc đặt).
  const [{ id }] = (await docDb("select id from user where email = ?", [email])) as { id: string }[];
  await ghiDb(
    "insert into so_dia_chi (user_id, nguoi_nhan, sdt, tinh_ma, tinh_ten, xa_ma, xa_ten, dia_chi_chi_tiet, mac_dinh) values (?, ?, ?, ?, ?, ?, ?, ?, 1)",
    [id, "Người Sổ Lỗi", "0912345678", TINH.ma, TINH.ten, XA.ma, XA.ten, "12"],
  );

  await themVaoGio(page);
  await page.goto("/thanh-toan");
  await expect(page.getByLabel("Họ tên")).toHaveValue("Người Sổ Lỗi");
  await page.getByRole("button", { name: "Tiếp tục" }).click(); // 1 → 2
  const soNha = page.getByLabel("Số nhà, tên đường");
  await expect(page.getByRole("radio", { name: /Người Sổ Lỗi/ })).toBeChecked();
  await expect(soNha).toBeHidden();
  await page.getByRole("button", { name: "Tiếp tục" }).click(); // 2: lỗi số nhà
  await expect(soNha).toBeVisible();
  await expect(soNha).toBeFocused();
  await expect(soNha).toHaveAccessibleDescription("Vui lòng nhập số nhà, tên đường.");
});
