import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { createDb, type Db } from "@/db";
import { donHang, nhatKyDon } from "@/db/schema";
import { applyMigrations } from "@/db/tasks";
import { luiThoiDiemDat } from "./lui-thoi-gian";

let db: Db;
const taoLuc = new Date("2026-12-04T05:00:00Z");
const han = new Date("2026-12-05T05:00:00Z");
const GIO = 3_600_000;

const donMau = {
  token: "t".repeat(32),
  hoTen: "An",
  sdt: "0912345678",
  email: "an@example.com",
  tinhMa: "01",
  tinhTen: "Hà Nội",
  xaMa: "00004",
  xaTen: "X",
  diaChiChiTiet: "1",
  tienHang: 100_000,
  phiShip: 30_000,
  vungGiao: "lien_mien" as const,
  canNangTinhPhiGram: 500,
  tongTien: 130_000,
};

beforeEach(async () => {
  db = createDb({ DATABASE_URL: ":memory:" });
  await applyMigrations(db);
  await db.insert(donHang).values([
    { ...donMau, maDon: "DSQR0001", phuongThuc: "vietqr", taoLuc, hanThanhToan: han },
    { ...donMau, maDon: "DSCOD001", token: "c".repeat(32), phuongThuc: "cod", taoLuc },
  ]);
});

const lay = async (maDon: string) => (await db.select().from(donHang).where(eq(donHang.maDon, maDon)))[0];

describe("luiThoiDiemDat", () => {
  it("lùi tạo lúc và hạn thanh toán 25 giờ, ghi nhật ký 'dev: lùi thời gian'", async () => {
    expect(await luiThoiDiemDat(db, "dsqr0001", { gio: 25, adminId: "a1", bayGio: taoLuc })).toEqual({ ok: true, donId: 1 });
    const d = await lay("DSQR0001");
    expect(d.taoLuc.getTime()).toBe(taoLuc.getTime() - 25 * GIO);
    expect(d.hanThanhToan?.getTime()).toBe(han.getTime() - 25 * GIO);
    const nk = await db.select().from(nhatKyDon).where(eq(nhatKyDon.donId, d.id));
    expect(nk).toHaveLength(1);
    expect(nk[0]).toMatchObject({ nguoiLam: "admin:a1", loai: "dev_lui_thoi_gian" });
    expect(nk[0].lyDo).toContain("dev: lùi thời gian");
  });

  it("đơn COD không có hạn thanh toán: chỉ lùi tạo lúc", async () => {
    expect(await luiThoiDiemDat(db, "DSCOD001", { gio: 25, adminId: "a1", bayGio: taoLuc })).toMatchObject({ ok: true });
    const d = await lay("DSCOD001");
    expect(d.taoLuc.getTime()).toBe(taoLuc.getTime() - 25 * GIO);
    expect(d.hanThanhToan).toBeNull();
  });

  it("không tìm thấy đơn thì báo lỗi", async () => {
    expect(await luiThoiDiemDat(db, "DSKHONG1", { gio: 25, adminId: "a1", bayGio: taoLuc })).toEqual({ ok: false, loi: "Không tìm thấy đơn DSKHONG1." });
  });
});
