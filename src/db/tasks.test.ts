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

describe("seed khách mẫu (mục 15.2)", () => {
  it("khach@local.test có đơn ở mọi trạng thái, một đơn Cần kiểm tra, một Giao dịch chưa khớp; chạy lại không trùng", async () => {
    const { donHang, dongDon, giaoDichChuyenKhoan, nhatKyDon, quyCach, user } = await import("./schema");
    const { eq } = await import("drizzle-orm");
    const db = memoryDb();
    await applyMigrations(db);
    await seed(db);
    const tonTruoc = await db.select({ id: quyCach.id, tonKho: quyCach.tonKho }).from(quyCach);

    const [khach] = await db.select().from(user).where(eq(user.email, "khach@local.test"));
    expect(khach).toMatchObject({ vaiTro: "khach", emailVerified: true });

    const don = await db.select().from(donHang).where(eq(donHang.email, "khach@local.test"));
    const cap = new Set(don.map((d) => `${d.phuongThuc}:${d.trangThaiDon}/${d.trangThaiThanhToan}`));
    for (const c of [
      "cod:cho_xac_nhan/chua_thanh_toan",
      "vietqr:cho_xac_nhan/chua_thanh_toan",
      "cod:dang_chuan_bi/chua_thanh_toan",
      "cod:dang_giao/chua_thanh_toan",
      "vietqr:da_giao/da_thanh_toan",
      "cod:da_huy/chua_thanh_toan",
      "vietqr:da_huy/da_thanh_toan",
      "vietqr:da_huy/da_hoan_tien",
    ]) {
      expect(cap, c).toContain(c);
    }
    expect(don.filter((d) => d.canKiemTra)).toHaveLength(1);
    for (const d of don) {
      const dong = await db.select().from(dongDon).where(eq(dongDon.donId, d.id));
      expect(dong.length).toBeGreaterThan(0);
      expect(d.tienHang).toBe(dong.reduce((t, x) => t + x.donGia * x.soLuong, 0));
      expect(d.tongTien).toBe(d.tienHang - d.tienGiam + d.phiShip);
      expect(d.maDon).toMatch(/^DS[A-Z2-9]{6}$/);
      expect((await db.select().from(nhatKyDon).where(eq(nhatKyDon.donId, d.id))).length).toBeGreaterThan(0);
      if (d.trangThaiDon === "dang_giao") expect(d.maVanDon).toBeTruthy();
      if (d.phuongThuc === "vietqr") expect(d.taiKhoanNhan?.soTaiKhoan).toBe("1234567890");
    }
    const gd = await db.select().from(giaoDichChuyenKhoan);
    expect(gd.filter((g) => g.ketQua === "chua_khop" && g.donId === null)).toHaveLength(1);
    expect(gd.filter((g) => g.ketQua === "can_kiem_tra" && g.donId !== null)).toHaveLength(1);

    // Không trừ tồn kho; chạy lại không tạo thêm.
    expect(await db.select({ id: quyCach.id, tonKho: quyCach.tonKho }).from(quyCach)).toEqual(tonTruoc);
    await seed(db);
    expect(await db.select().from(donHang)).toHaveLength(don.length);
    expect(await db.select().from(giaoDichChuyenKhoan)).toHaveLength(gd.length);
  });
});

describe("taoCauHinhBanDau (DB production không seed)", () => {
  it("tạo Cấu hình với Nhận đơn tắt, pháp lý trống; chạy lại không đổi gì", async () => {
    const { taoCauHinhBanDau } = await import("./tasks");
    const db = memoryDb();
    await applyMigrations(db);
    expect(await taoCauHinhBanDau(db)).toBe(true);
    const [ch] = await db.select().from(cauHinhCuaHang);
    expect(ch).toMatchObject({ nhanDon: false, phapLyMst: "", soTaiKhoan: "" });
    expect(await taoCauHinhBanDau(db)).toBe(false);
  });
});
