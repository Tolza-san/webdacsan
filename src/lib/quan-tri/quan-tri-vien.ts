import { and, asc, count, eq } from "drizzle-orm";
import type { Db } from "@/db";
import { session, user, xacMinhHaiBuoc } from "@/db/schema";

/** Thêm hoặc gỡ admin trong Cài đặt (mục 8). Một vai trò duy nhất, có thể nhiều admin. */

export type QuanTriVien = { id: string; email: string; haiBuoc: boolean };

export async function danhSachQuanTriVien(db: Db): Promise<QuanTriVien[]> {
  const ds = await db
    .select({ id: user.id, email: user.email, batLuc: xacMinhHaiBuoc.batLuc })
    .from(user)
    .leftJoin(xacMinhHaiBuoc, eq(xacMinhHaiBuoc.userId, user.id))
    .where(eq(user.vaiTro, "admin"))
    .orderBy(asc(user.email));
  return ds.map((r) => ({ id: r.id, email: r.email, haiBuoc: Boolean(r.batLuc) }));
}

/** Cấp quyền admin cho một email: có tài khoản thì đổi vai trò, chưa có thì tạo (đăng nhập bằng OTP). */
export async function themQuanTriVien(db: Db, emailNhap: string, bayGio: Date): Promise<{ ok: true } | { ok: false; loi: string }> {
  const email = emailNhap.trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 200) return { ok: false, loi: "Email không hợp lệ." };
  const [cu] = await db.select().from(user).where(eq(user.email, email));
  if (cu?.vaiTro === "admin") return { ok: false, loi: "Email này đã là quản trị viên." };
  if (cu) await db.update(user).set({ vaiTro: "admin", updatedAt: bayGio }).where(eq(user.id, cu.id));
  else {
    await db
      .insert(user)
      .values({ id: crypto.randomUUID(), name: email.split("@")[0], email, emailVerified: true, vaiTro: "admin", createdAt: bayGio, updatedAt: bayGio });
  }
  return { ok: true };
}

/**
 * Gỡ quyền admin: tài khoản thành khách, xoá xác minh 2 bước và mọi phiên đăng nhập
 * (mất quyền ngay). Không tự gỡ mình, không gỡ admin cuối cùng.
 */
export async function goQuanTriVien(db: Db, userId: string, nguoiLamId: string, bayGio: Date): Promise<{ ok: true } | { ok: false; loi: string }> {
  if (userId === nguoiLamId) return { ok: false, loi: "Không thể tự gỡ quyền của chính mình." };
  const [{ n }] = await db.select({ n: count() }).from(user).where(eq(user.vaiTro, "admin"));
  if (n <= 1) return { ok: false, loi: "Phải còn ít nhất một quản trị viên." };
  const kq = await db
    .update(user)
    .set({ vaiTro: "khach", updatedAt: bayGio })
    .where(and(eq(user.id, userId), eq(user.vaiTro, "admin")))
    .returning({ id: user.id });
  if (kq.length === 0) return { ok: false, loi: "Không tìm thấy quản trị viên này." };
  await db.delete(xacMinhHaiBuoc).where(eq(xacMinhHaiBuoc.userId, userId));
  await db.delete(session).where(eq(session.userId, userId));
  return { ok: true };
}
