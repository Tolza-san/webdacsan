import { applyMigrations } from "@/db/tasks";
import { prepare, run } from "./lib";

// Chạy trong bước build (`pnpm build`) ở mọi môi trường, kể cả production.
void run(async () => {
  const { db } = prepare({ devOnly: false });
  await applyMigrations(db);
  console.log("✓ Đã áp migration.");
});
