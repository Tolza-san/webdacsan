import { beforeEach, describe, expect, it } from "vitest";
import { createDb, type Db } from "@/db";
import { banGhiDongY, donHang, user, type TrangThaiThanhToan } from "@/db/schema";
import { applyMigrations } from "@/db/tasks";
import { danhSachKhachHang, SO_KHACH_MOI_TRANG } from "./khach-hang";

let db: Db;

beforeEach(async () => {
  db = createDb({ DATABASE_URL: ":memory:" });
  await applyMigrations(db);
});

const ngay = (s: string) => new Date(`${s}T10:00:00Z`);

async function themDon(o: {
  email: string;
  hoTen?: string;
  sdt?: string;
  tongTien?: number;
  taoLuc: Date;
  tt?: TrangThaiThanhToan;
}) {
  await db.insert(donHang).values({
    maDon: crypto.randomUUID().slice(0, 8),
    token: crypto.randomUUID(),
    hoTen: o.hoTen ?? "An",
    sdt: o.sdt ?? "0912345678",
    email: o.email,
    tinhMa: "01",
    tinhTen: "Hà Nội",
    xaMa: "00004",
    xaTen: "Ba Đình",
    diaChiChiTiet: "1",
    phuongThuc: "cod",
    tienHang: o.tongTien ?? 100_000,
    phiShip: 0,
    vungGiao: "lien_mien",
    canNangTinhPhiGram: 1,
    tongTien: o.tongTien ?? 100_000,
    trangThaiThanhToan: o.tt ?? "chua_thanh_toan",
    taoLuc: o.taoLuc,
  });
}

async function themUser(o: { id: string; email: string; hoTen?: string; sdt?: string; nhanKhuyenMai?: boolean; vaiTro?: "admin" | "khach"; taoLuc: Date }) {
  await db.insert(user).values({
    id: o.id,
    name: o.hoTen ?? "x",
    email: o.email,
    emailVerified: true,
    hoTen: o.hoTen ?? null,
    sdt: o.sdt ?? null,
    nhanKhuyenMai: o.nhanKhuyenMai ?? false,
    vaiTro: o.vaiTro ?? "khach",
    createdAt: o.taoLuc,
    updatedAt: o.taoLuc,
  });
}

describe("danhSachKhachHang", () => {
  it("gom đơn theo email (không phân biệt hoa thường), lấy tên và SĐT của đơn mới nhất", async () => {
    await themDon({ email: "an@x.com", hoTen: "An cũ", sdt: "0911111111", taoLuc: ngay("2026-01-01") });
    await themDon({ email: "AN@x.com", hoTen: "An mới", sdt: "0922222222", taoLuc: ngay("2026-02-01") });
    const kq = await danhSachKhachHang(db, {});
    expect(kq.tong).toBe(1);
    expect(kq.khach[0]).toMatchObject({ email: "an@x.com", hoTen: "An mới", sdt: "0922222222", soDon: 2, coTaiKhoan: false });
  });

  it("tổng chi tiêu chỉ tính đơn Đã thanh toán (đơn Đã hoàn tiền, Chưa thanh toán không tính)", async () => {
    await themDon({ email: "an@x.com", tongTien: 100_000, tt: "da_thanh_toan", taoLuc: ngay("2026-01-01") });
    await themDon({ email: "an@x.com", tongTien: 200_000, tt: "da_hoan_tien", taoLuc: ngay("2026-01-02") });
    await themDon({ email: "an@x.com", tongTien: 300_000, tt: "chua_thanh_toan", taoLuc: ngay("2026-01-03") });
    const [k] = (await danhSachKhachHang(db, {})).khach;
    expect(k).toMatchObject({ soDon: 3, tongChiTieu: 100_000 });
  });

  it("khách có tài khoản mà chưa có đơn vẫn hiện, tên/SĐT lấy từ tài khoản; bỏ qua admin", async () => {
    await themUser({ id: "u1", email: "binh@x.com", hoTen: "Bình", sdt: "0933333333", taoLuc: ngay("2026-03-01") });
    await themUser({ id: "u2", email: "admin@x.com", vaiTro: "admin", taoLuc: ngay("2026-03-01") });
    await themDon({ email: "admin@x.com", taoLuc: ngay("2026-03-02") });
    const kq = await danhSachKhachHang(db, {});
    expect(kq.tong).toBe(1);
    expect(kq.khach[0]).toMatchObject({ email: "binh@x.com", hoTen: "Bình", sdt: "0933333333", soDon: 0, tongChiTieu: 0, coTaiKhoan: true });
  });

  it("khách có tài khoản và có đơn: một dòng, coTaiKhoan, tên theo đơn mới nhất", async () => {
    await themUser({ id: "u1", email: "an@x.com", hoTen: "Tên tài khoản", taoLuc: ngay("2026-01-01") });
    await themDon({ email: "an@x.com", hoTen: "Tên trên đơn", taoLuc: ngay("2026-02-01") });
    const kq = await danhSachKhachHang(db, {});
    expect(kq.tong).toBe(1);
    expect(kq.khach[0]).toMatchObject({ hoTen: "Tên trên đơn", coTaiKhoan: true, soDon: 1 });
  });

  it("đồng ý khuyến mãi: bản ghi đồng ý mới nhất thắng, không có thì theo tài khoản, mặc định không", async () => {
    await themDon({ email: "a@x.com", taoLuc: ngay("2026-01-01") });
    await themDon({ email: "b@x.com", taoLuc: ngay("2026-01-02") });
    await themUser({ id: "u1", email: "c@x.com", nhanKhuyenMai: true, taoLuc: ngay("2026-01-03") });
    const ghi = (email: string, dongY: boolean, luc: string) =>
      db.insert(banGhiDongY).values({ loai: "khuyen_mai", dongY, email, sdt: "0912345678", thoiDiem: ngay(luc) });
    await ghi("a@x.com", true, "2026-01-01");
    await ghi("a@x.com", false, "2026-01-05"); // rút lại
    await ghi("b@x.com", true, "2026-01-02");
    await db.insert(banGhiDongY).values({ loai: "dieu_khoan_doi_tra", dongY: true, email: "d@x.com", sdt: "0912345678" });
    const theoEmail = Object.fromEntries((await danhSachKhachHang(db, {})).khach.map((k) => [k.email, k.nhanKhuyenMai]));
    expect(theoEmail).toEqual({ "a@x.com": false, "b@x.com": true, "c@x.com": true });
  });

  it("sắp xếp theo đơn gần nhất; khách chưa có đơn xếp theo ngày tạo tài khoản", async () => {
    await themDon({ email: "cu@x.com", taoLuc: ngay("2026-01-01") });
    await themDon({ email: "moi@x.com", taoLuc: ngay("2026-03-01") });
    await themUser({ id: "u1", email: "tk@x.com", taoLuc: ngay("2026-02-01") });
    const ds = (await danhSachKhachHang(db, {})).khach.map((k) => k.email);
    expect(ds).toEqual(["moi@x.com", "tk@x.com", "cu@x.com"]);
  });

  it("tìm theo email, tên, SĐT; ký tự % và _ được hiểu theo nghĩa đen", async () => {
    await themDon({ email: "an@x.com", hoTen: "Nguyễn An", sdt: "0911111111", taoLuc: ngay("2026-01-01") });
    await themDon({ email: "binh@y.com", hoTen: "Trần Bình", sdt: "0922222222", taoLuc: ngay("2026-01-02") });
    const tim = async (q: string) => (await danhSachKhachHang(db, { q })).khach.map((k) => k.email);
    expect(await tim("Y.COM")).toEqual(["binh@y.com"]);
    expect(await tim("An")).toEqual(["an@x.com"]);
    expect(await tim("+84 922 222 222")).toEqual(["binh@y.com"]);
    expect(await tim("1111")).toEqual(["an@x.com"]);
    expect(await tim("%")).toEqual([]);
  });

  it("phân trang", async () => {
    for (let i = 0; i < SO_KHACH_MOI_TRANG + 3; i++) {
      await themDon({ email: `k${i}@x.com`, taoLuc: new Date(Date.UTC(2026, 0, 1, 0, i)) });
    }
    const t2 = await danhSachKhachHang(db, { trang: 2 });
    expect(t2).toMatchObject({ tong: SO_KHACH_MOI_TRANG + 3, trang: 2 });
    expect(t2.khach.map((k) => k.email)).toEqual(["k2@x.com", "k1@x.com", "k0@x.com"]);
  });
});
