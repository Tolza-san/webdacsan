import { expect, test, type APIRequestContext } from "@playwright/test";

// Giới hạn tần suất sẵn có của Better Auth (hoạt động cả khi GIOI_HAN_TAN_SUAT không bật): vượt giới hạn
// thì API trả 429 và form đăng nhập báo lỗi dễ hiểu, không treo ở "Đang gửi…"/"Đang kiểm tra…".
// Giới hạn đếm theo IP nên spec này đặt tên để chạy SAU CÙNG và chờ hết giới hạn trước khi kết thúc,
// để không làm 429 các spec đăng nhập khác. (Giới hạn của app: đơn ảo, OTP theo email... cần
// GIOI_HAN_TAN_SUAT=bat nên chỉ có unit test, xem README.)
const ORIGIN = { origin: "http://localhost:3100" };
const unique = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

const guiMa = (request: APIRequestContext) =>
  request.post("/api/auth/email-otp/send-verification-otp", { data: { email: `rl.${unique()}@example.com`, type: "sign-in" }, headers: ORIGIN });
const xacNhan = (request: APIRequestContext) =>
  request.post("/api/auth/sign-in/email-otp", { data: { email: `rl.${unique()}@example.com`, otp: "000000" }, headers: ORIGIN });

async function lamDayGioiHan(request: APIRequestContext, goi: typeof guiMa) {
  for (let i = 0; i < 12; i++) if ((await goi(request)).status() === 429) return;
  throw new Error("Không chạm được giới hạn tần suất sau 12 lần gọi");
}

async function choHetGioiHan(request: APIRequestContext, goi: typeof guiMa) {
  await expect.poll(async () => (await goi(request)).status(), { timeout: 120_000, intervals: [3_000] }).not.toBe(429);
}

test("Vượt giới hạn gửi mã và xác nhận mã: API 429 kèm x-retry-after, form báo lỗi và dùng lại được", async ({ page, request }) => {
  test.setTimeout(300_000);
  await choHetGioiHan(request, guiMa);
  await choHetGioiHan(request, xacNhan);
  try {
    // 429 có tiêu đề x-retry-after (giây).
    await lamDayGioiHan(request, guiMa);
    const bi = await guiMa(request);
    expect(bi.status()).toBe(429);
    expect(Number(bi.headers()["x-retry-after"])).toBeGreaterThan(0);

    // Form: gửi mã khi đang bị giới hạn → báo lỗi, vẫn ở bước nhập email, nút dùng lại được.
    await page.goto("/tai-khoan/dang-nhap");
    const oEmail = page.getByLabel("Email", { exact: true });
    const nutGui = page.getByRole("button", { name: "Gửi mã" });
    await expect(async () => {
      await oEmail.fill(`rl.form.${unique()}@example.com`);
      await nutGui.click();
      await expect(page.getByText("Bạn yêu cầu mã quá nhanh. Vui lòng chờ khoảng 1 phút rồi thử lại.")).toBeVisible({ timeout: 2_500 });
    }).toPass();
    await expect(oEmail).toBeVisible();
    await expect(nutGui).toBeEnabled();
    await expect(oEmail).toHaveAttribute("aria-invalid", "true");
    await expect(page.getByLabel("Mã đăng nhập")).toHaveCount(0);

    // Xác nhận mã khi đang bị giới hạn: cần đã gửi mã được trước → chờ hết giới hạn gửi rồi gửi 1 mã.
    await choHetGioiHan(request, guiMa);
    await oEmail.fill(`rl.verify.${unique()}@example.com`);
    await nutGui.click();
    const oMa = page.getByLabel("Mã đăng nhập");
    await expect(oMa).toBeVisible();
    await lamDayGioiHan(request, xacNhan);
    await oMa.fill("000000");
    await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
    await expect(page.getByText("Bạn thử quá nhanh. Vui lòng chờ khoảng 1 phút rồi thử lại.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Đăng nhập", exact: true })).toBeEnabled();
    await expect(page).toHaveURL(/\/tai-khoan\/dang-nhap/);
  } finally {
    await choHetGioiHan(request, guiMa);
    await choHetGioiHan(request, xacNhan);
  }
});
