import { eq } from "drizzle-orm";
import { user } from "../src/db/schema";
import { fail, prepare, run } from "./lib";

/**
 * Cấp quyền admin cho một email: `pnpm admin:tao <email>`. Chạy được ở mọi môi trường
 * (kể cả production, để tạo admin đầu tiên). Người đó đăng nhập bằng OTP như thường.
 */
void run(async () => {
  const email = process.argv[2]?.trim().toLowerCase();
  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) fail("Cách dùng: pnpm admin:tao <email>");
  const { db } = await prepare({ devOnly: false });
  const bayGio = new Date();
  const [cu] = await db.select().from(user).where(eq(user.email, email!));
  if (cu) {
    await db.update(user).set({ vaiTro: "admin", updatedAt: bayGio }).where(eq(user.id, cu.id));
    console.log(`✓ Đã cấp quyền admin cho ${email} (tài khoản có sẵn).`);
  } else {
    await db.insert(user).values({ id: crypto.randomUUID(), name: email!.split("@")[0], email: email!, emailVerified: true, vaiTro: "admin", createdAt: bayGio, updatedAt: bayGio });
    console.log(`✓ Đã tạo tài khoản admin ${email}.`);
  }
});
