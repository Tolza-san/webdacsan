import { defineConfig, devices } from "@playwright/test";

/**
 * E2E (mục 15.3 của đặc tả). Chạy bản production build trên DB riêng `e2e.db`
 * (không đụng local.db). Một worker vì mọi test dùng chung một file SQLite.
 */
const PORT = 3100;
const URL_GOC = `http://localhost:${PORT}`;
// Khoá dùng chung cho server và test (worker nạp lại file này nên thấy cùng giá trị).
process.env.SEPAY_WEBHOOK_KEY ??= "khoa-e2e";
process.env.CRON_SECRET ??= "bi-mat-cron-e2e";

export default defineConfig({
  testDir: "e2e",
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  timeout: 60_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL: URL_GOC,
    locale: "vi-VN",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } },
    },
    {
      // Luồng 1 và 2 chạy thêm ở kích thước điện thoại.
      name: "mobile",
      use: { ...devices["Pixel 7"] },
      testMatch: /luong-[12]-.*\.spec\.ts/,
    },
  ],
  webServer: {
    // Reset DB e2e → build (migrate + prerender từ DB) → chạy server production.
    // Log của server (kèm log debug cache của Next, rất nhiều dòng) ghi vào e2e-logs/server.log thay vì console;
    // CI tải file này lên khi test lỗi. Dùng để tìm lỗi trang Đặc sản còn cache cũ sau khi chuyển Ẩn (gặp ngắt quãng).
    command: `pnpm db:reset && pnpm build && node -e "require('fs').mkdirSync('e2e-logs',{recursive:true})" && pnpm start -p ${PORT} > e2e-logs/server.log 2>&1`,
    url: URL_GOC,
    reuseExistingServer: !process.env.CI,
    timeout: 600_000,
    stdout: "pipe",
    stderr: "pipe",
    env: {
      APP_ENV: "local",
      // Trùng với URL_DB trong e2e/ho-tro/db.ts (helper đọc trực tiếp DB này).
      DATABASE_URL: "file:e2e.db",
      APP_URL: URL_GOC,
      SEPAY_WEBHOOK_KEY: process.env.SEPAY_WEBHOOK_KEY as string,
      CRON_SECRET: process.env.CRON_SECRET as string,
      NEXT_TELEMETRY_DISABLED: "1",
      NEXT_PRIVATE_DEBUG_CACHE: "1",
      FORCE_COLOR: "0", // log ghi ra file: bỏ mã màu ANSI
    },
  },
});
