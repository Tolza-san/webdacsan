import { describe, expect, it } from "vitest";
import { createDb } from "@/db";
import { luotTanSuat } from "@/db/schema";
import { applyMigrations } from "@/db/tasks";
import { dinhDangCho, donLuotCu, gioiHanBat, thuLuot } from "./tan-suat";

async function memoryDb() {
  const db = createDb({ DATABASE_URL: ":memory:" });
  await applyMigrations(db);
  return db;
}

const T0 = new Date("2026-12-05T03:00:00Z");
const sau = (giay: number) => new Date(T0.getTime() + giay * 1000);
const LUAT = { toiDa: 3, cuaSoGiay: 900 };

describe("gioiHanBat", () => {
  it("production luôn bật; nơi khác chỉ khi GIOI_HAN_TAN_SUAT=bat", () => {
    expect(gioiHanBat({ APP_ENV: "production" })).toBe(true);
    expect(gioiHanBat({ APP_ENV: "local" })).toBe(false);
    expect(gioiHanBat({ APP_ENV: "preview" })).toBe(false);
    expect(gioiHanBat({ APP_ENV: "preview", GIOI_HAN_TAN_SUAT: "bat" })).toBe(true);
  });
});

describe("thuLuot", () => {
  it("cho tối đa N lượt trong cửa sổ, lượt thứ N+1 bị chặn kèm số giây chờ", async () => {
    const db = await memoryDb();
    const l = [{ khoa: "otp-email:a@b.vn", luat: LUAT }];
    expect(await thuLuot(db, l, T0)).toEqual({ ok: true });
    expect(await thuLuot(db, l, sau(60))).toEqual({ ok: true });
    expect(await thuLuot(db, l, sau(120))).toEqual({ ok: true });
    // Lượt đầu (T0) hết hạn ở giây 900.
    expect(await thuLuot(db, l, sau(300))).toEqual({ ok: false, thuLaiSauGiay: 600 });
  });

  it("cửa sổ trượt: lượt cũ hết hạn thì có chỗ cho lượt mới", async () => {
    const db = await memoryDb();
    const l = [{ khoa: "k", luat: LUAT }];
    for (const g of [0, 60, 120]) await thuLuot(db, l, sau(g));
    expect(await thuLuot(db, l, sau(901))).toEqual({ ok: true });
    expect((await thuLuot(db, l, sau(902))).ok).toBe(false);
  });

  it("lượt bị chặn không được tính", async () => {
    const db = await memoryDb();
    const l = [{ khoa: "k", luat: { toiDa: 1, cuaSoGiay: 60 } }];
    await thuLuot(db, l, T0);
    await thuLuot(db, l, sau(30));
    await thuLuot(db, l, sau(50));
    expect(await thuLuot(db, l, sau(61))).toEqual({ ok: true });
  });

  it("nhiều luật: một luật vượt thì chặn và không ghi lượt cho luật khác", async () => {
    const db = await memoryDb();
    const email = { khoa: "otp-email:a@b.vn", luat: { toiDa: 1, cuaSoGiay: 60 } };
    const ip = { khoa: "otp-ip:1.2.3.4", luat: { toiDa: 10, cuaSoGiay: 3600 } };
    await thuLuot(db, [email, ip], T0);
    expect((await thuLuot(db, [email, ip], sau(10))).ok).toBe(false);
    const dong = await db.select().from(luotTanSuat);
    expect(dong.filter((d) => d.khoa === ip.khoa)).toHaveLength(1);
  });

  it("các khoá độc lập với nhau", async () => {
    const db = await memoryDb();
    const luat = { toiDa: 1, cuaSoGiay: 60 };
    await thuLuot(db, [{ khoa: "a", luat }], T0);
    expect(await thuLuot(db, [{ khoa: "b", luat }], T0)).toEqual({ ok: true });
  });
});

describe("donLuotCu", () => {
  it("xoá lượt cũ hơn 1 ngày, giữ lượt mới", async () => {
    const db = await memoryDb();
    await db.insert(luotTanSuat).values([
      { khoa: "a", luc: sau(-25 * 3600) },
      { khoa: "b", luc: sau(-3600) },
    ]);
    await donLuotCu(db, T0);
    expect((await db.select().from(luotTanSuat)).map((d) => d.khoa)).toEqual(["b"]);
  });
});

describe("dinhDangCho", () => {
  it("dưới 1 phút hiện giây, từ 1 phút làm tròn lên phút", () => {
    expect(dinhDangCho(45)).toBe("45 giây");
    expect(dinhDangCho(60)).toBe("1 phút");
    expect(dinhDangCho(601)).toBe("11 phút");
  });
});
