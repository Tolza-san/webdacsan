import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { createDb, type Db } from "@/db";
import { session, user, xacMinhHaiBuoc } from "@/db/schema";
import { applyMigrations } from "@/db/tasks";
import { danhSachQuanTriVien, goQuanTriVien, themQuanTriVien } from "./quan-tri-vien";

const T = new Date("2026-12-05T03:00:00Z");
let db: Db;

beforeEach(async () => {
  db = createDb({ DATABASE_URL: ":memory:" });
  await applyMigrations(db);
  await db.insert(user).values([
    { id: "a1", name: "A", email: "a@x.vn", emailVerified: true, vaiTro: "admin", createdAt: T, updatedAt: T },
    { id: "k1", name: "K", email: "k@x.vn", emailVerified: true, vaiTro: "khach", createdAt: T, updatedAt: T },
  ]);
});

describe("quản trị viên", () => {
  it("thêm email mới tạo tài khoản admin; email khách có sẵn thì đổi vai trò", async () => {
    expect(await themQuanTriVien(db, " Moi@X.vn ", T)).toEqual({ ok: true });
    expect(await themQuanTriVien(db, "k@x.vn", T)).toEqual({ ok: true });
    expect((await danhSachQuanTriVien(db)).map((q) => q.email)).toEqual(["a@x.vn", "k@x.vn", "moi@x.vn"]);
  });

  it("từ chối email sai hoặc đã là admin", async () => {
    expect(await themQuanTriVien(db, "khong-phai-email", T)).toMatchObject({ ok: false });
    expect(await themQuanTriVien(db, "a@x.vn", T)).toMatchObject({ ok: false });
  });

  it("gỡ: thành khách, xoá 2FA và mọi phiên", async () => {
    await themQuanTriVien(db, "k@x.vn", T);
    await db.insert(xacMinhHaiBuoc).values({ userId: "k1", khoaMaHoa: "x", batLuc: T });
    await db.insert(session).values({ id: "s", token: "t", userId: "k1", expiresAt: T, createdAt: T, updatedAt: T });
    expect(await goQuanTriVien(db, "k1", "a1", T)).toEqual({ ok: true });
    expect((await db.select().from(user).where(eq(user.id, "k1")))[0].vaiTro).toBe("khach");
    expect(await db.select().from(xacMinhHaiBuoc)).toHaveLength(0);
    expect(await db.select().from(session)).toHaveLength(0);
  });

  it("không tự gỡ mình, không gỡ admin cuối cùng", async () => {
    expect(await goQuanTriVien(db, "a1", "a1", T)).toMatchObject({ ok: false });
    expect(await goQuanTriVien(db, "a1", "nguoi-khac", T)).toMatchObject({ ok: false, loi: expect.stringContaining("ít nhất") });
  });

  it("danh sách cho biết ai đã bật xác minh 2 bước", async () => {
    await db.insert(xacMinhHaiBuoc).values({ userId: "a1", khoaMaHoa: "x", batLuc: T });
    expect(await danhSachQuanTriVien(db)).toEqual([{ id: "a1", email: "a@x.vn", haiBuoc: true }]);
  });
});
