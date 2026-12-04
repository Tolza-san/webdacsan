import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { createDb, type Db } from "@/db";
import { donHang } from "@/db/schema";
import { applyMigrations } from "@/db/tasks";
import { locDon, TAB_DON } from "./danh-sach";

let db: Db;
const don = (maDon: string, sua: Partial<typeof donHang.$inferInsert> = {}): typeof donHang.$inferInsert => ({
  maDon,
  token: `token-${maDon}-xxxxxxxxxxxxxxxxxxxx`,
  hoTen: "Nguyễn An",
  sdt: "0912345678",
  email: "an@example.com",
  tinhMa: "01",
  tinhTen: "Thành phố Hà Nội",
  xaMa: "00004",
  xaTen: "Phường Ba Đình",
  diaChiChiTiet: "1 Phố",
  phuongThuc: "cod",
  tienHang: 100_000,
  phiShip: 30_000,
  vungGiao: "lien_mien",
  canNangTinhPhiGram: 500,
  tongTien: 130_000,
  taoLuc: new Date("2026-12-03T03:00:00Z"),
  ...sua,
});

beforeEach(async () => {
  db = createDb({ DATABASE_URL: ":memory:" });
  await applyMigrations(db);
  await db.insert(donHang).values([
    don("DSAAAAAA"),
    don("DSBBBBBB", { trangThaiDon: "dang_chuan_bi", hoTen: "Trần Bình", sdt: "0987654321", email: "binh@example.com", taoLuc: new Date("2026-12-04T03:00:00Z") }),
    don("DSCCCCCC", { trangThaiDon: "dang_giao" }),
    don("DSDDDDDD", { trangThaiDon: "da_huy", trangThaiThanhToan: "da_thanh_toan" }),
    don("DSEEEEEE", { canKiemTra: true, phuongThuc: "vietqr" }),
    don("DSFFFFFF", { trangThaiDon: "da_huy" }),
  ]);
});

const ma = (r: { maDon: string }[]) => r.map((x) => x.maDon).sort();

describe("locDon", () => {
  it("tab Chờ xác nhận chỉ gồm đơn COD chờ xác nhận (VietQR chờ thanh toán ở bước 6)", async () => {
    expect(ma((await locDon(db, { tab: "cho_xac_nhan" })).don)).toEqual(["DSAAAAAA"]);
  });
  it("tab Cần kiểm tra theo cờ; Chờ hoàn tiền = đã huỷ nhưng đã thanh toán", async () => {
    expect(ma((await locDon(db, { tab: "can_kiem_tra" })).don)).toEqual(["DSEEEEEE"]);
    expect(ma((await locDon(db, { tab: "cho_hoan_tien" })).don)).toEqual(["DSDDDDDD"]);
  });
  it("tab Tất cả, mới nhất trước, kèm số đơn mỗi tab", async () => {
    const kq = await locDon(db, { tab: "tat_ca" });
    expect(kq.don[0].maDon).toBe("DSBBBBBB");
    expect(kq.tong).toBe(6);
    expect(kq.soTheoTab).toMatchObject({ cho_xac_nhan: 1, dang_chuan_bi: 1, dang_giao: 1, can_kiem_tra: 1, cho_hoan_tien: 1, tat_ca: 6 });
    expect(TAB_DON.map((t) => t.ma)).toContain("tat_ca");
  });
  it("tìm theo Mã đơn (không phân biệt hoa thường), SĐT (chuẩn hoá), tên, email", async () => {
    expect(ma((await locDon(db, { tab: "tat_ca", q: "dsbbb" })).don)).toEqual(["DSBBBBBB"]);
    expect(ma((await locDon(db, { tab: "tat_ca", q: "0987 654 321" })).don)).toEqual(["DSBBBBBB"]);
    expect(ma((await locDon(db, { tab: "tat_ca", q: "Bình" })).don)).toEqual(["DSBBBBBB"]);
    expect(ma((await locDon(db, { tab: "tat_ca", q: "binh@" })).don)).toEqual(["DSBBBBBB"]);
  });
  it("lọc theo khoảng ngày (theo giờ Việt Nam, bao gồm cả hai đầu)", async () => {
    expect(ma((await locDon(db, { tab: "tat_ca", tu: "2026-12-04", den: "2026-12-04" })).don)).toEqual(["DSBBBBBB"]);
  });
  it("tìm kiếm có ký tự đặc biệt của LIKE không làm lỗi", async () => {
    await db.update(donHang).set({ hoTen: "100% thật" }).where(eq(donHang.maDon, "DSAAAAAA"));
    expect(ma((await locDon(db, { tab: "tat_ca", q: "100%" })).don)).toEqual(["DSAAAAAA"]);
  });
});
