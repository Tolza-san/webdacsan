import { devices, expect, test } from "@playwright/test";
import { OTP_LOCAL } from "./ho-tro/admin";
import { datGio, NGUOI_NHAN, TINH, XA } from "./ho-tro/dat-don";
import { demDon, tonKho, trangThaiDon } from "./ho-tro/db";

// Giao diện điện thoại (Pixel 7): thanh toán từng bước và khu Tài khoản đi bằng thanh tab đáy.
// Chạy ở project desktop với viewport Pixel 7 (giống dien-thoai-thanh-tab-gio-hang.spec.ts).
const { defaultBrowserType: _bo, ...pixel7 } = devices["Pixel 7"];
test.use(pixel7);


const GIO = [{ dacSan: "me-xung-hue", quyCach: "hop-250g", soLuong: 2 }];

test("Điện thoại: thanh toán COD 3 bước, bước sai bị chặn, Quay lại giữ dữ liệu, focus vào tiêu đề mỗi bước", async ({ page }) => {
  const truoc = await tonKho();
  const donTruoc = await demDon();
  await datGio(page, GIO);
  await page.goto("/thanh-toan");

  const h1 = page.getByRole("heading", { level: 1 });
  await expect(page.getByText("Bước 1/3")).toBeVisible();
  await expect(h1).toHaveText("Ai nhận quà?");
  // Thanh tab đáy ẩn; chỉ còn nút Tiếp dính đáy.
  await expect(page.getByRole("navigation", { name: "Điều hướng" })).toHaveCount(0);

  // Bước 1 còn trống: bấm Tiếp báo lỗi ở ô đầu tiên, không sang bước 2.
  const tiep = page.getByRole("button", { name: "Tiếp: Giao hàng" });
  // Nút không bị khoá sẵn (bấm khi thiếu thì báo lỗi). Riêng lúc chờ tính phí ship nút aria-disabled,
  // Playwright coi là "không enabled" nên vẫn bấm bằng force.
  const bam = (nut: import("@playwright/test").Locator) => nut.click({ force: true });
  await expect(tiep).not.toHaveAttribute("aria-disabled", "true");
  await expect(async () => {
    await bam(tiep);
    await expect(page.getByLabel("Họ tên")).toHaveAttribute("aria-invalid", "true", { timeout: 1_500 });
  }).toPass();
  await expect(page.getByLabel("Họ tên")).toBeFocused();
  await expect(page.getByText("Bước 1/3")).toBeVisible();

  await page.getByLabel("Họ tên").fill(NGUOI_NHAN.hoTen);
  await page.getByLabel("Số điện thoại").fill("123"); // sai
  await page.getByLabel("Email (nhận xác nhận đơn)").fill(NGUOI_NHAN.email);
  await bam(tiep);
  await expect(page.getByLabel("Số điện thoại")).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByLabel("Số điện thoại")).toBeFocused();
  await page.getByLabel("Số điện thoại").fill(NGUOI_NHAN.sdt);
  await bam(tiep);

  // Bước 2: focus ở tiêu đề, tiêu đề tab đổi.
  await expect(page.getByText("Bước 2/3")).toBeVisible();
  await expect(h1).toHaveText("Giao tới đâu, trả thế nào?");
  await expect(h1).toBeFocused();
  await expect(page).toHaveTitle(/^Giao tới đâu, trả thế nào\? · /);
  // Chưa chọn tỉnh: bấm Tiếp báo lỗi, không qua bước.
  await bam(page.getByRole("button", { name: "Tiếp: Xem lại" }));
  await expect(page.getByText("Bước 2/3")).toBeVisible();

  // Quay lại bước 1: dữ liệu còn nguyên.
  await page.getByRole("button", { name: "Quay lại" }).click();
  await expect(h1).toHaveText("Ai nhận quà?");
  await expect(page.getByLabel("Họ tên")).toHaveValue(NGUOI_NHAN.hoTen);
  await expect(page.getByLabel("Số điện thoại")).toHaveValue(NGUOI_NHAN.sdt);
  await bam(tiep);

  await page.getByLabel("Tỉnh/Thành").selectOption({ label: TINH.ten });
  await expect(page.locator("datalist option").first()).toBeAttached();
  await page.getByLabel("Phường/Xã").fill(XA.ten);
  await page.getByLabel("Số nhà, tên đường").fill("12 Đường Kiểm Thử");
  await expect(page.getByText("Chọn tỉnh để tính").filter({ visible: true })).toHaveCount(0);
  // COD là mặc định; có đủ 2 phương thức trên cùng bước.
  await expect(page.getByRole("radio", { name: /Chuyển khoản VietQR/ })).toBeVisible();
  await page.getByRole("button", { name: "Tiếp: Xem lại" }).click();

  // Bước 3: xem lại, tóm tắt tiền hiện trong trang, tick 2 đồng ý rồi đặt.
  await expect(page.getByText("Bước 3/3")).toBeVisible();
  await expect(h1).toHaveText("Kiểm tra lần cuối");
  await expect(h1).toBeFocused();
  await expect(page.getByText(`${NGUOI_NHAN.hoTen} · ${NGUOI_NHAN.sdt}`)).toBeVisible();
  await expect(page.getByText("COD", { exact: true })).toBeVisible();
  await expect(page.getByText("Tiền hàng").filter({ visible: true }).first()).toBeVisible();
  const datHang = page.getByRole("button", { name: /^Đặt hàng/ });
  await expect(datHang).toBeVisible();
  // Chưa tick: bấm Đặt hàng báo lỗi, không tạo đơn.
  await bam(datHang);
  await expect(page.getByText("Vui lòng đồng ý Điều khoản giao dịch chung và Chính sách đổi trả.")).toBeVisible();
  expect(await demDon()).toBe(donTruoc);

  await page.getByRole("checkbox", { name: /Tôi đồng ý với\s+Điều khoản giao dịch chung/ }).check();
  await page.getByRole("checkbox", { name: /Tôi đồng ý cho Cửa hàng xử lý dữ liệu cá nhân/ }).check();
  await datHang.click();
  await page.waitForURL(/\/don-hang\/[^/]+$/);
  const maDon = (await h1.innerText()).trim();
  expect(await demDon()).toBe(donTruoc + 1);
  expect(await trangThaiDon(maDon)).toEqual({ trangThaiDon: "cho_xac_nhan", trangThaiThanhToan: "chua_thanh_toan" });
  expect(await tonKho()).toBe(truoc - 2);
  // Trang đơn hiện lại thanh tab đáy và giỏ đã được dọn.
  await expect(page.getByRole("navigation", { name: "Điều hướng" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Điều hướng" }).getByRole("link", { name: /Giỏ/ })).not.toContainText("2");
});

test("Điện thoại: vào Tài khoản bằng thanh tab, đi Đơn hàng, Sổ địa chỉ, Hồ sơ; thanh tab đáy đánh dấu đúng mục; đăng xuất", async ({ page }) => {
  const email = `dt.taikhoan.${Date.now().toString(36)}@example.com`;
  const tab = page.getByRole("navigation", { name: "Điều hướng" });
  await page.goto("/");
  await tab.getByRole("link", { name: "Tài khoản" }).click();
  await page.waitForURL(/\/tai-khoan\/dang-nhap/);
  await expect(tab.getByRole("link", { name: "Tài khoản" })).toHaveAttribute("aria-current", "page");

  // Đăng nhập bằng API OTP (cookie dùng chung với trình duyệt): giới hạn tần suất OTP đếm theo IP và chia sẻ với mọi spec đăng nhập,
  // nên chờ tới khi được nhận thay vì bấm form nhiều lần (form đăng nhập đã được luong-7 và zzz-gioi-han-dang-nhap kiểm).
  const goi = (duong: string, data: Record<string, string>) => page.request.post(duong, { data, headers: { origin: "http://localhost:3100" } });
  await expect.poll(async () => (await goi("/api/auth/email-otp/send-verification-otp", { email, type: "sign-in" })).status(), { timeout: 150_000, intervals: [3_000] }).toBe(200);
  await expect.poll(async () => (await goi("/api/auth/sign-in/email-otp", { email, otp: OTP_LOCAL })).status(), { timeout: 150_000, intervals: [3_000] }).toBe(200);
  await page.goto("/tai-khoan");
  await page.waitForURL(/\/tai-khoan\/dong-y/);
  await page.getByRole("checkbox", { name: /Tôi đồng ý với\s+Điều khoản giao dịch chung/ }).check();
  await page.getByRole("button", { name: "Tiếp tục" }).click();
  await page.waitForURL(/\/tai-khoan$/);
  await expect(page.getByRole("heading", { level: 1, name: "Đơn hàng" })).toBeVisible();
  await expect(page.getByText(/chưa có đơn|Bạn chưa/i).first()).toBeVisible();

  // Menu con của khu Tài khoản (điện thoại: hàng ngang).
  const menu = page.getByRole("navigation", { name: "Tài khoản" });
  await expect(menu.getByRole("link", { name: "Đơn hàng" })).toHaveAttribute("aria-current", "page");
  await menu.getByRole("link", { name: "Sổ địa chỉ" }).click();
  await page.waitForURL(/\/tai-khoan\/so-dia-chi$/);
  await expect(menu.getByRole("link", { name: "Sổ địa chỉ" })).toHaveAttribute("aria-current", "page");
  await menu.getByRole("link", { name: "Hồ sơ" }).click();
  await page.waitForURL(/\/tai-khoan\/ho-so$/);
  await expect(page.getByRole("heading", { level: 1, name: "Hồ sơ" })).toBeVisible();
  // Thanh tab đáy vẫn đánh dấu Tài khoản ở mọi trang con.
  await expect(tab.getByRole("link", { name: "Tài khoản" })).toHaveAttribute("aria-current", "page");

  // Ra Trang chủ / Hộp quà bằng thanh tab rồi quay lại: vẫn đăng nhập, không bị hỏi lại.
  await tab.getByRole("link", { name: "Trang chủ" }).click();
  await page.waitForURL(/\/$/);
  await expect(tab.getByRole("link", { name: "Tài khoản" })).not.toHaveAttribute("aria-current", "page");
  await tab.getByRole("link", { name: "Tài khoản" }).click();
  await page.waitForURL(/\/tai-khoan$/);
  await expect(page.getByRole("heading", { level: 1, name: "Đơn hàng" })).toBeVisible();

  // Đăng xuất: về trang chủ, vào lại Tài khoản thì bị đưa tới đăng nhập.
  await menu.getByRole("button", { name: "Đăng xuất" }).click();
  await page.waitForURL(/\/$/);
  await tab.getByRole("link", { name: "Tài khoản" }).click();
  await page.waitForURL(/\/tai-khoan\/dang-nhap/);
});
