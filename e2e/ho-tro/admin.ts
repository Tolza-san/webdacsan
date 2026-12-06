import fs from "node:fs";
import path from "node:path";
import { expect, type BrowserContext, type Page } from "@playwright/test";

export const EMAIL_ADMIN = "admin@local.test";
/** APP_ENV=local: mã OTP luôn là 000000 (mục 15.2). */
export const OTP_LOCAL = "000000";

type Cookie = Parameters<BrowserContext["addCookies"]>[0][number];
// Better Auth giới hạn tần suất gửi OTP (khoảng 3 lần/phút), nên chỉ đăng nhập bằng form một lần
// cho cả lần chạy rồi dùng lại cookie phiên (module-level + file, vì worker có thể khởi động lại sau lỗi).
const FILE_PHIEN = path.join(process.cwd(), "test-results", ".phien-admin.json");
let cookiePhien: Cookie[] | null = null;

function docPhien(): Cookie[] | null {
  if (cookiePhien) return cookiePhien;
  try {
    return (cookiePhien = JSON.parse(fs.readFileSync(FILE_PHIEN, "utf8")) as Cookie[]);
  } catch {
    return null;
  }
}

async function dangNhapBangForm(page: Page) {
  await page.goto("/admin/dang-nhap");
  // Gửi lại nếu form chưa hydrate (submit gốc làm tải lại trang).
  await expect(async () => {
    await page.getByLabel("Email").fill(EMAIL_ADMIN);
    await page.getByRole("button", { name: "Gửi mã" }).click();
    await expect(page.getByLabel("Mã đăng nhập")).toBeVisible({ timeout: 3_000 });
  }).toPass();
  await page.getByLabel("Mã đăng nhập").fill(OTP_LOCAL);
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await page.waitForURL(/\/admin$/);
  await expect(page.getByText(EMAIL_ADMIN, { exact: true })).toBeVisible();
  cookiePhien = (await page.context().cookies()).filter((c) => c.name.includes("session"));
  fs.mkdirSync(path.dirname(FILE_PHIEN), { recursive: true });
  fs.writeFileSync(FILE_PHIEN, JSON.stringify(cookiePhien));
}

/** Đăng nhập admin: dùng lại phiên đã có nếu còn hiệu lực, không thì đăng nhập bằng OTP qua form. */
export async function dangNhapAdmin(page: Page) {
  const cu = docPhien();
  if (cu && cu.length > 0) {
    await page.context().addCookies(cu);
    await page.goto("/admin");
    const daDangNhap = page.getByText(EMAIL_ADMIN, { exact: true });
    // Hoặc thấy email admin (phiên còn hiệu lực), hoặc bị chuyển về form đăng nhập (phiên hết hạn / DB đã reset).
    await expect(daDangNhap.or(page.getByLabel("Email"))).toBeVisible();
    if (await daDangNhap.isVisible()) return;
    await page.context().clearCookies();
  }
  await dangNhapBangForm(page);
}

/** Mở chi tiết đơn từ danh sách (tìm theo Mã đơn). */
export async function moDonTrongAdmin(page: Page, maDon: string) {
  await page.goto(`/admin/don-hang?tab=tat_ca&q=${encodeURIComponent(maDon)}`);
  await page.getByRole("link", { name: maDon, exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: maDon })).toBeVisible();
}

/**
 * Chờ tới khi giới hạn tần suất của Better Auth (gửi mã OTP và xác nhận mã, đếm theo IP) hết 429.
 * Dùng trước khi đăng nhập OTP bằng form ở spec đứng sau nhiều spec khác cũng đăng nhập.
 */
export async function choHetGioiHanDangNhap(request: import("@playwright/test").APIRequestContext, toiDaMs = 120_000) {
  const goi = (duong: string, data: Record<string, string>) =>
    request.post(duong, { data, headers: { origin: "http://localhost:3100" } }).then((r) => r.status());
  const ten = () => `cho.${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}@example.com`;
  await expect
    .poll(() => goi("/api/auth/sign-in/email-otp", { email: ten(), otp: "000000" }), { timeout: toiDaMs, intervals: [3_000] })
    .not.toBe(429);
  await expect
    .poll(() => goi("/api/auth/email-otp/send-verification-otp", { email: ten(), type: "sign-in" }), { timeout: toiDaMs, intervals: [3_000] })
    .not.toBe(429);
}
