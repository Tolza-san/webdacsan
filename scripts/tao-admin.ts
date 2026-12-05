import { eq } from "drizzle-orm";
import { user, xacMinhHaiBuoc } from "../src/db/schema";
import { taoCauHinhBanDau } from "../src/db/tasks";
import { fail, prepareDb, run } from "./lib";

/**
 * Cấp quyền admin cho một email: `pnpm admin:tao <email>`. Chạy được ở mọi môi trường
 * (kể cả production, để tạo admin đầu tiên). Người đó đăng nhập bằng OTP như thường.
 * DB chưa có Cấu hình cửa hàng (production không seed) thì tạo luôn, với Nhận đơn tắt.
 * Cũng là cách khôi phục khi admin mất điện thoại và hết mã dự phòng: chạy lại lệnh để gỡ
 * xác minh 2 bước của email đó, lần đăng nhập sau sẽ cài lại.
 */
void run(async () => {
  const email = process.argv[2]?.trim().toLowerCase();
  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) fail("Cách dùng: pnpm admin:tao <email>");
  // Chỉ cần biến DB: chạy được từ máy với DB production mà không cần đủ biến Resend, Blob…
  const { db } = prepareDb();
  if (await taoCauHinhBanDau(db)) console.log("✓ Đã tạo Cấu hình cửa hàng ban đầu (Nhận đơn đang tắt).");
  const bayGio = new Date();
  const [cu] = await db.select().from(user).where(eq(user.email, email!));
  if (cu) {
    await db.update(user).set({ vaiTro: "admin", updatedAt: bayGio }).where(eq(user.id, cu.id));
    console.log(`✓ Đã cấp quyền admin cho ${email} (tài khoản có sẵn).`);
    const go = await db.delete(xacMinhHaiBuoc).where(eq(xacMinhHaiBuoc.userId, cu.id)).returning({ id: xacMinhHaiBuoc.userId });
    if (go.length > 0) console.log("✓ Đã gỡ xác minh 2 bước; lần đăng nhập sau phải cài lại.");
  } else {
    await db.insert(user).values({ id: crypto.randomUUID(), name: email!.split("@")[0], email: email!, emailVerified: true, vaiTro: "admin", createdAt: bayGio, updatedAt: bayGio });
    console.log(`✓ Đã tạo tài khoản admin ${email}.`);
  }
});
