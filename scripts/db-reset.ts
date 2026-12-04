import { applyMigrations, dropAllTables, seed } from "@/db/tasks";
import { prepare, run } from "./lib";

// Xoá sạch → migrate → seed. Chỉ dùng cho local và preview.
void run(async () => {
  const { db } = prepare({ devOnly: true });
  await dropAllTables(db);
  await applyMigrations(db);
  await seed(db);
  console.log("✓ Đã reset DB và thêm lại dữ liệu mẫu.");
});
