import { applyMigrations, taoCauHinhBanDau } from "@/db/tasks";
import { prepareDb, run } from "./lib";

/**
 * Áp migration. Chạy trong bước build (`pnpm build`) ở local/CI/preview.
 * **Production** thì không migrate trong build Vercel: GitHub Actions migrate trước rồi mới gọi
 * deploy hook (.github/workflows/trien-khai-production.yml), để build lỗi không để lại DB đã đổi
 * một nửa và code cũ vẫn chạy được trong lúc chờ deploy. Đặt MIGRATE_TRONG_BUILD=1 để ép chạy.
 * Chỉ kiểm biến DB (workflow chỉ có biến DB).
 *
 * Production (DB không seed): sau migrate, tạo Cấu hình cửa hàng ban đầu nếu chưa có (Nhận đơn tắt),
 * vì build prerender mọi trang đều đọc cấu hình; thiếu thì build lỗi. Có rồi thì không đổi gì.
 */
void run(async () => {
  if (process.env.VERCEL_ENV === "production" && process.env.MIGRATE_TRONG_BUILD !== "1") {
    console.log("[production] Bỏ qua migrate trong build: GitHub Actions đã migrate trước khi gọi deploy hook.");
    return;
  }
  const { env, db } = prepareDb();
  await applyMigrations(db);
  console.log("✓ Đã áp migration.");
  if (env.APP_ENV === "production" && (await taoCauHinhBanDau(db))) {
    console.log("✓ Đã tạo Cấu hình cửa hàng ban đầu (Nhận đơn đang tắt).");
  }
});
