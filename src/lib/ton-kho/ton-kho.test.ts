import { eq, gt } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { createDb, type Db } from "@/db";
import { nhatKyTonKho, quyCach } from "@/db/schema";
import { chenDanhMucHang } from "@/db/seed/chen";
import { applyMigrations } from "@/db/tasks";
import { DU_LIEU_TEST } from "@/lib/danh-muc-hang/fixture.test-data";
import { danhSachTonKho, dieuChinhTonKho, doiTonKho, lichSuTonKho } from "./ton-kho";

const T = new Date("2026-12-05T03:00:00Z");
let db: Db;
let qcId: number;
let ton: number;

beforeEach(async () => {
  db = createDb({ DATABASE_URL: ":memory:" });
  await applyMigrations(db);
  await chenDanhMucHang(db, DU_LIEU_TEST);
  const [q] = await db.select().from(quyCach).where(gt(quyCach.tonKho, 2)).limit(1);
  qcId = q.id;
  ton = q.tonKho;
});

const tonHienTai = async () => (await db.select().from(quyCach).where(eq(quyCach.id, qcId)))[0].tonKho;

describe("doiTonKho", () => {
  it("trừ có điều kiện và ghi nhật ký số cũ → mới", async () => {
    expect(await doiTonKho(db, qcId, -1, { lyDo: "don_hang", nguoiLam: "khach", bayGio: T, donId: null })).toEqual({ soCu: ton, soMoi: ton - 1 });
    const [nk] = await db.select().from(nhatKyTonKho);
    expect(nk).toMatchObject({ quyCachId: qcId, soCu: ton, soMoi: ton - 1, lyDo: "don_hang", nguoiLam: "khach" });
  });

  it("không đủ hàng thì không trừ, không ghi nhật ký", async () => {
    expect(await doiTonKho(db, qcId, -(ton + 1), { lyDo: "don_hang", nguoiLam: "khach", bayGio: T })).toBeNull();
    expect(await tonHienTai()).toBe(ton);
    expect(await db.select().from(nhatKyTonKho)).toHaveLength(0);
  });
});

describe("dieuChinhTonKho", () => {
  it("nhập hàng cộng thêm, hỏng trừ đi, kiểm kê đặt đúng số", async () => {
    expect(await dieuChinhTonKho(db, { quyCachId: qcId, lyDo: "nhap_hang", soLuong: 10, ghiChu: "Lô 1" }, "admin:a", T)).toMatchObject({ ok: true, soMoi: ton + 10 });
    expect(await dieuChinhTonKho(db, { quyCachId: qcId, lyDo: "hong", soLuong: 2 }, "admin:a", T)).toMatchObject({ ok: true, soMoi: ton + 8 });
    expect(await dieuChinhTonKho(db, { quyCachId: qcId, lyDo: "kiem_ke", soLuong: 7 }, "admin:a", T)).toMatchObject({ ok: true, soMoi: 7 });
    const ds = await lichSuTonKho(db, { quyCachId: qcId });
    expect(ds.map((n) => n.lyDo).sort()).toEqual(["hong", "kiem_ke", "nhap_hang"]);
    expect(ds.find((n) => n.lyDo === "nhap_hang")).toMatchObject({ ghiChu: "Lô 1", nguoiLam: "admin:a" });
  });

  it("từ chối: trừ quá tồn kho, số âm, kiểm kê bằng số hiện tại, nhập 0", async () => {
    expect(await dieuChinhTonKho(db, { quyCachId: qcId, lyDo: "hong", soLuong: ton + 1 }, "admin:a", T)).toMatchObject({ ok: false });
    expect(await dieuChinhTonKho(db, { quyCachId: qcId, lyDo: "nhap_hang", soLuong: -1 }, "admin:a", T)).toMatchObject({ ok: false });
    expect(await dieuChinhTonKho(db, { quyCachId: qcId, lyDo: "kiem_ke", soLuong: ton }, "admin:a", T)).toMatchObject({ ok: false });
    expect(await dieuChinhTonKho(db, { quyCachId: qcId, lyDo: "nhap_hang", soLuong: 0 }, "admin:a", T)).toMatchObject({ ok: false });
    expect(await dieuChinhTonKho(db, { quyCachId: qcId, lyDo: "don_hang", soLuong: 1 }, "admin:a", T)).toMatchObject({ ok: false });
    expect(await tonHienTai()).toBe(ton);
  });
});

describe("danhSachTonKho", () => {
  it("liệt kê mọi Quy cách kèm tên Đặc sản", async () => {
    const ds = await danhSachTonKho(db);
    expect(ds.find((d) => d.quyCachId === qcId)).toMatchObject({ tonKho: ton, dacSan: expect.any(String), quyCach: expect.any(String) });
  });
});
