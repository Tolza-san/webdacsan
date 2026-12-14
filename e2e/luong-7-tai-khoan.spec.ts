import { expect, test } from "@playwright/test";
import { OTP_LOCAL } from "./ho-tro/admin";
import { khachDatDon, themVaoGio, TINH, XA } from "./ho-tro/dat-don";
import { demDongYTaiKhoan, ghiDb, thuMoiNhat, trangThaiDon } from "./ho-tro/db";

// Luồng 7 (mục 15.3): khách đặt đơn không cần tài khoản → đăng nhập bằng OTP → đồng ý lần đầu
// → thấy đơn cũ trong lịch sử → thêm địa chỉ vào Sổ địa chỉ (thành mặc định).
// Chỉ gửi OTP một lần (Better Auth giới hạn khoảng 3 lần/phút).
test("Tài khoản khách: đăng nhập OTP, đồng ý, thấy đơn cũ, thêm địa chỉ mặc định", async ({ page }, testInfo) => {
  // Mỗi lần chạy (kể cả lần chạy lại của CI) một email mới: email của lần trước đã đồng ý điều khoản
  // nên lần chạy lại dùng cùng email sẽ không qua trang đồng ý và chắc chắn hỏng.
  const EMAIL = `khach7.lan${testInfo.retry}@example.com`;
  const { maDon } = await khachDatDon(page, "cod", EMAIL);

  // Chưa đăng nhập: /tai-khoan chuyển về trang đăng nhập, giữ đường quay lại.
  await page.goto("/tai-khoan");
  await page.waitForURL(/\/tai-khoan\/dang-nhap\?tiep=%2Ftai-khoan$/);
  await expect(page.getByRole("heading", { level: 1, name: "Đăng nhập" })).toBeVisible();
  await expect(page.getByText("Đăng nhập cũng là đăng ký.")).toBeVisible();
  // Không có GOOGLE_CLIENT_ID trong e2e: không hiện nút Google.
  await expect(page.getByRole("button", { name: "Tiếp tục với Google" })).toHaveCount(0);

  const oEmail = page.getByLabel("Email", { exact: true });
  const oMa = page.getByLabel("Mã đăng nhập");
  // Bấm lại nếu form chưa hydrate (submit gốc chỉ tải lại trang, không gửi mã).
  await expect(async () => {
    if (await oMa.isVisible()) return;
    await oEmail.fill(EMAIL);
    await page.getByRole("button", { name: "Gửi mã" }).click();
    await expect(oMa).toBeVisible({ timeout: 3_000 });
  }).toPass();
  // Đổi bước: focus chuyển tới ô mã.
  await expect(oMa).toBeFocused();

  // Hộp thư dev (log_thong_bao) có thư OTP, mã ở local là 000000, không có link.
  await expect.poll(async () => (await thuMoiNhat(EMAIL, "otp"))?.noiDungText ?? "").toContain(OTP_LOCAL);
  const thu = await thuMoiNhat(EMAIL, "otp");
  expect(thu?.tieuDe).toContain(`: ${OTP_LOCAL}`);
  expect(thu?.noiDungText).toContain("Không chia sẻ mã này cho ai");
  expect(thu?.noiDungText).not.toMatch(/https?:\/\//);

  await oMa.fill(OTP_LOCAL);
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();

  // Lần đầu: trang đồng ý, 2 ô không tick sẵn.
  await page.waitForURL(/\/tai-khoan\/dong-y\?tiep=%2Ftai-khoan$/);
  const batBuoc = page.getByRole("checkbox", { name: /Tôi đồng ý với\s+Điều khoản giao dịch chung.*\s+và\s+Chính sách bảo mật/ });
  const khuyenMai = page.getByRole("checkbox", { name: /nhận email khuyến mãi/ });
  await expect(batBuoc).not.toBeChecked();
  await expect(khuyenMai).not.toBeChecked();
  await batBuoc.check();
  await page.getByRole("button", { name: "Tiếp tục" }).click();

  // Về /tai-khoan: thấy đơn đã đặt trước khi có tài khoản.
  await page.waitForURL(/\/tai-khoan$/);
  await expect(page.getByRole("heading", { level: 1, name: "Đơn hàng" })).toBeVisible();
  await expect(page.getByRole("link", { name: maDon, exact: true })).toBeVisible();
  await expect(page.getByText("Chờ xác nhận").first()).toBeVisible();
  // Đồng ý bắt buộc ghi 2 Bản ghi đồng ý (điều khoản + dữ liệu cá nhân), không có khuyến mãi.
  expect(await demDongYTaiKhoan(EMAIL)).toBe(2);
  // Header (máy tính) đổi thành "Tài khoản".
  await expect(page.getByRole("banner").getByRole("link", { name: "Tài khoản", exact: true })).toBeVisible();

  // Sổ địa chỉ: thêm địa chỉ đầu tiên → tự thành mặc định.
  await page.getByRole("navigation", { name: "Tài khoản" }).getByRole("link", { name: "Sổ địa chỉ" }).click();
  await page.waitForURL(/\/tai-khoan\/so-dia-chi$/);
  await expect(page.getByText("Bạn chưa lưu địa chỉ nào.")).toBeVisible();
  await expect(async () => {
    await page.getByRole("button", { name: "Thêm địa chỉ" }).click();
    await expect(page.getByLabel("Người nhận")).toBeVisible({ timeout: 2_000 });
  }).toPass();
  await page.getByLabel("Người nhận").fill("Trần Văn Bảy");
  await page.getByLabel("Số điện thoại").fill("0987654321");
  await page.getByLabel("Tỉnh/Thành").selectOption({ label: TINH.ten });
  await expect(page.locator("datalist option").first()).toBeAttached();
  await page.getByLabel("Phường/Xã").fill(XA.ten);
  await expect(page.getByText("Chọn một Phường/Xã trong danh sách gợi ý.")).toBeHidden();
  await page.getByLabel("Số nhà, tên đường").fill("7 Đường Tài Khoản");
  await page.getByRole("button", { name: "Lưu địa chỉ" }).click();

  const the = page.getByRole("article", { name: "Địa chỉ của Trần Văn Bảy" });
  await expect(the).toBeVisible();
  await expect(the.getByText("Mặc định", { exact: true })).toBeVisible();
  await expect(the).toContainText(`7 Đường Tài Khoản, ${XA.ten}, ${TINH.ten}`);

  // Thanh toán (a11y): địa chỉ chọn từ sổ mà lỗi (số nhà quá ngắn) thì hiện các ô địa chỉ và focus ô lỗi,
  // không để lỗi nằm trong phần bị ẩn. Dùng lại phiên đăng nhập này (không gửi thêm OTP).
  await ghiDb("update so_dia_chi set dia_chi_chi_tiet = ? where nguoi_nhan = ?", ["12", "Trần Văn Bảy"]);
  await themVaoGio(page);
  await page.goto("/thanh-toan");
  await expect(page.getByLabel("Họ tên")).toHaveValue("Trần Văn Bảy");
  await page.getByRole("button", { name: "Tiếp tục" }).click(); // 1 → 2
  await expect(page.getByRole("radio", { name: /Trần Văn Bảy/ })).toBeChecked();
  const soNha = page.getByLabel("Số nhà, tên đường");
  await expect(soNha).toBeHidden();
  await page.getByRole("button", { name: "Tiếp tục" }).click(); // 2: lỗi số nhà
  await expect(soNha).toBeVisible();
  await expect(soNha).toBeFocused();
  await expect(soNha).toHaveAccessibleDescription("Vui lòng nhập số nhà, tên đường.");
  await page.goto("/tai-khoan/so-dia-chi");

  // Xoá tài khoản: mã qua email (local: 000000) → xoá → cookie phiên không còn đăng nhập được.
  await page.getByRole("navigation", { name: "Tài khoản" }).getByRole("link", { name: "Xoá tài khoản" }).click();
  await page.waitForURL(/\/tai-khoan\/xoa$/);
  const oMaXoa = page.getByLabel("Mã xác nhận");
  await expect(async () => {
    if (await oMaXoa.isVisible()) return;
    await page.getByRole("button", { name: "Gửi mã xác nhận" }).click();
    await expect(oMaXoa).toBeVisible({ timeout: 3_000 });
  }).toPass();
  await expect.poll(async () => (await thuMoiNhat(EMAIL, "xoa_tai_khoan"))?.noiDungText ?? "").toContain(OTP_LOCAL);
  await oMaXoa.fill(OTP_LOCAL);
  await page.getByRole("button", { name: "Xoá vĩnh viễn tài khoản" }).click();
  await page.waitForURL(/\/tai-khoan\/da-xoa$/);
  await expect(page.getByRole("heading", { level: 1, name: "Tài khoản của bạn đã được xoá" })).toBeVisible();
  // signOut trong server action đã xoá cookie phiên trên trình duyệt.
  expect((await page.context().cookies()).filter((c) => c.name.includes("session_token"))).toHaveLength(0);

  await page.goto("/tai-khoan");
  await page.waitForURL(/\/tai-khoan\/dang-nhap/);
  // Đơn cũ vẫn còn (tách khỏi tài khoản), không còn Bản ghi đồng ý gắn với tài khoản đã xoá.
  expect(await demDongYTaiKhoan(EMAIL)).toBe(0);
  expect(await trangThaiDon(maDon)).toMatchObject({ trangThaiDon: "cho_xac_nhan" });
});
