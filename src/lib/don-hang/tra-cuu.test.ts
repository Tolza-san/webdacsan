import { beforeEach, describe, expect, it } from "vitest";
import { createDb, type Db } from "@/db";
import { donHang } from "@/db/schema";
import { applyMigrations } from "@/db/tasks";
import { traCuu } from "./tra-cuu";

const bayGio = new Date("2026-12-05T03:00:00Z");
let db: Db;

beforeEach(async () => {
  db = createDb({ DATABASE_URL: ":memory:" });
  await applyMigrations(db);
  await db.insert(donHang).values({
    maDon: "DSABC123",
    token: "tok",
    hoTen: "An",
    sdt: "0912345678",
    email: "an@example.com",
    tinhMa: "01",
    tinhTen: "Hà Nội",
    xaMa: "00004",
    xaTen: "Ba Đình",
    diaChiChiTiet: "12",
    phuongThuc: "cod",
    tienHang: 1,
    phiShip: 0,
    vungGiao: "noi_tinh",
    canNangTinhPhiGram: 0,
    tongTien: 1,
  });
});

const ngu = (sua: Partial<{ ip: string | null; gioiHan: boolean; bayGio: Date }> = {}) => ({ bayGio, ip: "1.2.3.4", gioiHan: false, ...sua });

describe("traCuu", () => {
  it("khớp Mã đơn + SĐT (chuẩn hoá) thì trả token", async () => {
    expect(await traCuu(db, { maDon: " dsabc123 ", sdt: "+84 912 345 678" }, ngu())).toEqual({ ok: true, token: "tok" });
  });

  it("không khớp hoặc sai định dạng thì báo lỗi, không lộ đơn", async () => {
    expect(await traCuu(db, { maDon: "DSABC123", sdt: "0987654321" }, ngu())).toMatchObject({ ok: false });
    expect(await traCuu(db, { maDon: "ABC", sdt: "0912345678" }, ngu())).toMatchObject({ ok: false });
  });

  it("bật giới hạn: mỗi SĐT 5 lần/15 phút, kể cả khi đổi IP", async () => {
    for (let i = 0; i < 5; i++) await traCuu(db, { maDon: "DSZZZ00" + i, sdt: "0912345678" }, ngu({ gioiHan: true, ip: `9.9.9.${i}` }));
    const kq = await traCuu(db, { maDon: "DSABC123", sdt: "0912345678" }, ngu({ gioiHan: true, ip: "8.8.8.8" }));
    expect(kq).toMatchObject({ ok: false });
    if (!kq.ok) expect(kq.loi).toContain("tra cứu nhiều lần");
  });

  it("bật giới hạn: mỗi IP 10 lần/15 phút, kể cả khi đổi SĐT", async () => {
    for (let i = 0; i < 10; i++) await traCuu(db, { maDon: "DSABC123", sdt: `090000000${i}` }, ngu({ gioiHan: true }));
    expect(await traCuu(db, { maDon: "DSABC123", sdt: "0912345678" }, ngu({ gioiHan: true }))).toMatchObject({ ok: false });
  });

  it("tắt giới hạn thì không chặn", async () => {
    for (let i = 0; i < 12; i++) await traCuu(db, { maDon: "DSABC123", sdt: "0900000000" }, ngu());
    expect(await traCuu(db, { maDon: "DSABC123", sdt: "0912345678" }, ngu())).toEqual({ ok: true, token: "tok" });
  });
});
