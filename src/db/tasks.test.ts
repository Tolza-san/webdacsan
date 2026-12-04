import { describe, expect, it } from "vitest";
import { createDb } from "./index";
import { cauHinhCuaHang } from "./schema";
import { applyMigrations, dropAllTables, seed } from "./tasks";

function memoryDb() {
  return createDb({ DATABASE_URL: ":memory:" });
}

describe("migrate + seed", () => {
  it("tạo bảng và đúng một bản ghi Cấu hình cửa hàng với tên tạm, Nhận đơn bật", async () => {
    const db = memoryDb();
    await applyMigrations(db);
    await seed(db);

    const rows = await db.select().from(cauHinhCuaHang);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      id: 1,
      tenCuaHang: "Đặc Sản Quê Nhà",
      khauHieu: "Quà quê ba miền, gói trọn trong từng hộp quà",
      nhanDon: true,
    });
  });

  it("chạy seed hai lần vẫn chỉ có một bản ghi", async () => {
    const db = memoryDb();
    await applyMigrations(db);
    await seed(db);
    await seed(db);
    expect(await db.select().from(cauHinhCuaHang)).toHaveLength(1);
  });

  it("dropAllTables xoá sạch để migrate lại từ đầu", async () => {
    const db = memoryDb();
    await applyMigrations(db);
    await seed(db);
    await dropAllTables(db);
    await applyMigrations(db);
    expect(await db.select().from(cauHinhCuaHang)).toHaveLength(0);
  });
});

describe("seed dữ liệu mẫu", () => {
  it("chèn danh mục hàng và chính sách v1 một lần, chạy lại không trùng", async () => {
    const { dacSan, hopQua, phienBanChinhSach } = await import("./schema");
    const db = memoryDb();
    await applyMigrations(db);
    await seed(db);
    const soDacSan = (await db.select().from(dacSan)).length;
    expect(soDacSan).toBeGreaterThan(0);
    expect((await db.select().from(hopQua)).length).toBeGreaterThan(0);
    expect(await db.select().from(phienBanChinhSach)).toHaveLength(7);

    await seed(db);
    expect(await db.select().from(dacSan)).toHaveLength(soDacSan);
    expect(await db.select().from(phienBanChinhSach)).toHaveLength(7);
  });
});

describe("seed Mã giảm giá", () => {
  it("tạo đúng 4 mã mẫu (mục 15.2), chạy lại không trùng", async () => {
    const { maGiamGia } = await import("./schema");
    const db = memoryDb();
    await applyMigrations(db);
    await seed(db);
    await seed(db);
    const ds = await db.select().from(maGiamGia).orderBy(maGiamGia.ma);
    expect(ds.map((m) => m.ma)).toEqual(["FREESHIP", "GIAM30K", "HETHAN", "TET10"]);
    const theoMa = Object.fromEntries(ds.map((m) => [m.ma, m]));
    expect(theoMa.TET10).toMatchObject({ loai: "phan_tram", giaTri: 10, mucTran: 50_000, trangThai: "bat", daDung: 0 });
    expect(theoMa.GIAM30K).toMatchObject({ loai: "so_tien", giaTri: 30_000, mucTran: null, donToiThieu: 300_000 });
    expect(theoMa.FREESHIP).toMatchObject({ loai: "mien_ship", giaTri: 0, mucTran: null });
    expect(theoMa.HETHAN).toMatchObject({ loai: "phan_tram", giaTri: 15, trangThai: "bat" });
    expect(theoMa.HETHAN.ketThuc!.getTime()).toBeLessThan(Date.now());
  });
});
