import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { createDb, type Db } from "@/db";
import { session, user, xacMinhHaiBuoc } from "@/db/schema";
import { applyMigrations } from "@/db/tasks";
import {
  batDauCaiDat,
  danhDauPhienDaXacMinh,
  giaiMa,
  maHoa,
  tatHaiBuoc,
  trangThaiHaiBuoc,
  xacMinhMa,
  xacNhanCaiDat,
} from "./hai-buoc";
import { base32Giai, buocTai, maTaiBuoc } from "./totp";

const BI_MAT = "khoa-test-khoa-test-khoa-test-123";
const T0 = new Date("2026-12-05T03:00:00Z");
const sau = (giay: number) => new Date(T0.getTime() + giay * 1000);
const maCua = (khoa: string, t: Date) => maTaiBuoc(base32Giai(khoa), buocTai(t));
let db: Db;

beforeEach(async () => {
  db = createDb({ DATABASE_URL: ":memory:" });
  await applyMigrations(db);
  await db.insert(user).values({ id: "u1", name: "A", email: "a@b.vn", emailVerified: true, vaiTro: "admin", createdAt: T0, updatedAt: T0 });
});

async function batSan() {
  const bd = await batDauCaiDat(db, "u1", BI_MAT);
  if (!bd.ok) throw new Error(bd.loi);
  const xn = await xacNhanCaiDat(db, "u1", maCua(bd.khoa, T0), T0, BI_MAT);
  if (!xn.ok) throw new Error(xn.loi);
  return { khoa: bd.khoa, maDuPhong: xn.maDuPhong };
}

describe("mã hoá khoá TOTP", () => {
  it("giải mã ra đúng; khoá bí mật khác thì không giải được", () => {
    const c = maHoa("ABCDEF", BI_MAT);
    expect(c).not.toContain("ABCDEF");
    expect(giaiMa(c, BI_MAT)).toBe("ABCDEF");
    expect(() => giaiMa(c, "khoa-khac")).toThrow();
  });
});

describe("cài đặt", () => {
  it("tat → dang_cai → bat; trả 10 mã dự phòng, DB chỉ lưu bản băm và khoá đã mã hoá", async () => {
    expect(await trangThaiHaiBuoc(db, "u1")).toBe("tat");
    const bd = await batDauCaiDat(db, "u1", BI_MAT);
    expect(await trangThaiHaiBuoc(db, "u1")).toBe("dang_cai");
    if (!bd.ok) throw new Error();
    const xn = await xacNhanCaiDat(db, "u1", maCua(bd.khoa, T0), T0, BI_MAT);
    expect(xn).toMatchObject({ ok: true });
    if (!xn.ok) throw new Error();
    expect(xn.maDuPhong).toHaveLength(10);
    expect(xn.maDuPhong[0]).toMatch(/^[a-z2-9]{4}-[a-z2-9]{4}$/);
    expect(await trangThaiHaiBuoc(db, "u1")).toBe("bat");
    const [r] = await db.select().from(xacMinhHaiBuoc);
    expect(r.khoaMaHoa).not.toContain(bd.khoa);
    expect(r.maDuPhong).not.toContain(xn.maDuPhong[0]);
  });

  it("mã xác nhận sai thì chưa bật", async () => {
    await batDauCaiDat(db, "u1", BI_MAT);
    expect(await xacNhanCaiDat(db, "u1", "000000", T0, BI_MAT)).toMatchObject({ ok: false });
    expect(await trangThaiHaiBuoc(db, "u1")).toBe("dang_cai");
  });

  it("đang bật thì không bắt đầu cài lại được", async () => {
    await batSan();
    expect(await batDauCaiDat(db, "u1", BI_MAT)).toMatchObject({ ok: false });
  });
});

describe("xác minh khi đăng nhập", () => {
  it("nhận mã đúng; không nhận lại cùng mã đó (chống dùng lại)", async () => {
    const { khoa } = await batSan();
    const t = sau(90);
    expect(await xacMinhMa(db, "u1", maCua(khoa, t), t, BI_MAT)).toMatchObject({ ok: true, dungMaDuPhong: false });
    expect(await xacMinhMa(db, "u1", maCua(khoa, t), t, BI_MAT)).toMatchObject({ ok: false });
  });

  it("mã dự phòng dùng được một lần, không phân biệt hoa thường và dấu gạch", async () => {
    const { maDuPhong } = await batSan();
    const ma = maDuPhong[3].toUpperCase().replace("-", " ");
    expect(await xacMinhMa(db, "u1", ma, sau(60), BI_MAT)).toEqual({ ok: true, dungMaDuPhong: true, conMaDuPhong: 9 });
    expect(await xacMinhMa(db, "u1", maDuPhong[3], sau(61), BI_MAT)).toMatchObject({ ok: false });
  });

  it("nhập sai 5 lần trong 15 phút thì chặn, kể cả mã đúng", async () => {
    const { khoa } = await batSan(); // lần nhập thứ 1 (xác nhận cài đặt)
    for (let i = 0; i < 4; i++) await xacMinhMa(db, "u1", "000000", sau(60 + i), BI_MAT);
    const t = sau(120);
    const kq = await xacMinhMa(db, "u1", maCua(khoa, t), t, BI_MAT);
    expect(kq).toMatchObject({ ok: false });
    if (!kq.ok) expect(kq.loi).toContain("nhiều lần");
  });

  it("chưa bật thì không xác minh được", async () => {
    expect(await xacMinhMa(db, "u1", "123456", T0, BI_MAT)).toMatchObject({ ok: false });
  });
});

describe("tắt và đánh dấu phiên", () => {
  it("tắt xoá khoá; đánh dấu phiên ghi thời điểm", async () => {
    await batSan();
    await tatHaiBuoc(db, "u1");
    expect(await trangThaiHaiBuoc(db, "u1")).toBe("tat");

    await db.insert(session).values({ id: "s1", token: "t", userId: "u1", expiresAt: sau(3600), createdAt: T0, updatedAt: T0 });
    await danhDauPhienDaXacMinh(db, "s1", T0);
    const [s] = await db.select().from(session).where(eq(session.id, "s1"));
    expect(s.xacMinh2BuocLuc).toEqual(T0);
  });
});
