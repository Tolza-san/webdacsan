import { seed } from "@/db/tasks";
import { prepare, run } from "./lib";

void run(async () => {
  const { db } = prepare({ devOnly: true });
  await seed(db);
  console.log("✓ Đã thêm dữ liệu mẫu.");
});
