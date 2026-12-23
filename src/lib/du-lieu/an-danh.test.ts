import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { createDb, type Db } from "@/db";
import { banGhiDongY, donHang, hoiThoai, logThongBao, session, soDiaChi, user, type TrangThaiDon, type TrangThaiThanhToan } from "@/db/schema";
import { applyMigrations } from "@/db/tasks";
import { AN_DANH, anDanhKhach, quetAnDanh } from "./an-danh";

const T = new Date("2026-12-05T03:00:00Z");
const ngayTruoc = (n: number) => new Date(T.getTime() - n * 86_400_000);
let db: Db;
let soDon = 0;

beforeEach(async () => {
  db = createDb({ DATABASE_URL: ":memory:" });
  await applyMigrations(db);
  soDon = 0;
});

async function taoDon(email: string, trangThaiDon: TrangThaiDon, tt: TrangThaiThanhToan = "chua_thanh_toan", capNhat = T) {
  soDon++;
  const [d] = await db
    .insert(donHang)
    .values({
      maDon: `DSTEST${String(soDon).padStart(2, "0")}`,
      token: `tok${soDon}`,
      hoTen: "Nguyễn An",
      sdt: "0912345678",
      email,
      tinhMa: "01",
      tinhTen: "Hà Nội",
      xaMa: "00004",
      xaTen: "Ba Đình",
      diaChiChiTiet: "12 Phố Mẫu",
      ghiChu: "Gọi trước",
      phuongThuc: "cod",
      trangThaiDon,
      trangThaiThanhToan: tt,
      tienHang: 100_000,
      phiShip: 0,
      vungGiao: "noi_tinh",
      canNangTinhPhiGram: 0,
      tongTien: 100_000,
    })
    .returning({ id: donHang.id });
  // capNhatLuc tự đặt khi update, nên đặt riêng bằng SQL thô sau khi chèn.
  await db.run(`update don_hang set cap_nhat_luc = ${Math.floor(capNhat.getTime() / 1000)} where id = ${d.id}`);
  await db.insert(banGhiDongY).values({ loai: "du_lieu_ca_nhan", dongY: true, donId: d.id, email, sdt: "0912345678", ip: "1.2.3.4", userAgent: "ua" });
  await db.insert(logThongBao).values({ suKien: "don_moi", kenh: "email", nguoiNhan: email, donId: d.id, trangThai: "da_luu", noiDung: "<p>Nguyễn An, 12 Phố Mẫu</p>" });
  return d.id;
}

const don = async (id: number) => (await db.select().from(donHang).where(eq(donHang.id, id)))[0];

describe("anDanhKhach", () => {
  it("phải gõ lại đúng email; không có khách thì báo lỗi", async () => {
    await taoDon("an@x.vn", "da_giao");
    expect(await anDanhKhach(db, "an@x.vn", "khac@x.vn", T)).toMatchObject({ ok: false });
    expect(await anDanhKhach(db, "khong@x.vn", "khong@x.vn", T)).toMatchObject({ ok: false });
  });

  it("đơn đã kết thúc: ẩn danh ngay, giữ Mã đơn/tiền/tỉnh; đồng ý và log cũng ẩn danh", async () => {
    const id = await taoDon("An@X.vn", "da_giao", "da_thanh_toan");
    expect(await anDanhKhach(db, "an@x.vn", "AN@x.vn ", T)).toEqual({ ok: true, daAnDanh: 1, choKetThuc: 0, daXoaTaiKhoan: false, hoiThoaiDaXoa: 0 });
    expect(await don(id)).toMatchObject({
      hoTen: AN_DANH, sdt: AN_DANH, email: AN_DANH, diaChiChiTiet: AN_DANH, ghiChu: null,
      maDon: "DSTEST01", tongTien: 100_000, tinhTen: "Hà Nội", anDanhLuc: T,
    });
    const [dy] = await db.select().from(banGhiDongY);
    expect(dy).toMatchObject({ email: AN_DANH, sdt: AN_DANH, ip: null, userAgent: null, dongY: true });
    const [lg] = await db.select().from(logThongBao);
    expect(lg).toMatchObject({ nguoiNhan: AN_DANH, noiDung: "(đã ẩn danh)" });
  });

  it("đơn chưa kết thúc (và đơn huỷ còn phải hoàn tiền) thì chờ, không ẩn danh ngay", async () => {
    const dangGiao = await taoDon("an@x.vn", "dang_giao");
    const huyChuaHoan = await taoDon("an@x.vn", "da_huy", "da_thanh_toan");
    const huyDaHoan = await taoDon("an@x.vn", "da_huy", "da_hoan_tien");
    expect(await anDanhKhach(db, "an@x.vn", "an@x.vn", T)).toMatchObject({ ok: true, daAnDanh: 1, choKetThuc: 2 });
    expect(await don(dangGiao)).toMatchObject({ hoTen: "Nguyễn An", choAnDanh: true, anDanhLuc: null });
    expect(await don(huyChuaHoan)).toMatchObject({ choAnDanh: true });
    expect((await don(huyDaHoan)).email).toBe(AN_DANH);
  });

  it("có tài khoản: xoá tài khoản, Sổ địa chỉ, phiên; tách đơn khỏi tài khoản", async () => {
    await db.insert(user).values({ id: "u1", name: "An", email: "an@x.vn", emailVerified: true, createdAt: T, updatedAt: T });
    await db.insert(soDiaChi).values({ userId: "u1", nguoiNhan: "An", sdt: "0912345678", tinhMa: "01", tinhTen: "HN", xaMa: "00004", xaTen: "BĐ", diaChiChiTiet: "12" });
    await db.insert(session).values({ id: "s1", token: "t", userId: "u1", expiresAt: T, createdAt: T, updatedAt: T });
    await db.insert(banGhiDongY).values({ loai: "dieu_khoan_doi_tra", dongY: true, userId: "u1", email: "an@x.vn", sdt: "" });
    const id = await taoDon("an@x.vn", "cho_xac_nhan");
    await db.update(donHang).set({ userId: "u1" }).where(eq(donHang.id, id));

    expect(await anDanhKhach(db, "an@x.vn", "an@x.vn", T)).toMatchObject({ ok: true, daXoaTaiKhoan: true, choKetThuc: 1 });
    expect(await db.select().from(user)).toHaveLength(0);
    expect(await db.select().from(soDiaChi)).toHaveLength(0);
    expect(await db.select().from(session)).toHaveLength(0);
    expect((await don(id)).userId).toBeNull();
    const dyTk = (await db.select().from(banGhiDongY)).find((d) => d.loai === "dieu_khoan_doi_tra");
    expect(dyTk).toMatchObject({ email: AN_DANH, userId: null });
  });

  it("xoá Hội thoại của tài khoản và Hội thoại để lại email/SĐT của khách; giữ Hội thoại người khác", async () => {
    await db.insert(user).values({ id: "u1", name: "An", email: "an@x.vn", emailVerified: true, createdAt: T, updatedAt: T });
    await db.insert(soDiaChi).values({ userId: "u1", nguoiNhan: "An", sdt: "0988 777 666", tinhMa: "01", tinhTen: "HN", xaMa: "00004", xaTen: "BĐ", diaChiChiTiet: "12" });
    await taoDon("an@x.vn", "da_giao"); // SĐT trên đơn: 0912345678
    const ht = (maBam: string, sua: Partial<typeof hoiThoai.$inferInsert>) => db.insert(hoiThoai).values({ maBam, tinCuoiLuc: T, ...sua });
    await ht("a", { userId: "u1" });
    await ht("b", { lienHe: "an@x.vn" });
    await ht("c", { lienHe: "0912345678" });
    await ht("d", { lienHe: "0988777666" });
    await ht("e", { lienHe: "khac@x.vn" });

    expect(await anDanhKhach(db, "an@x.vn", "an@x.vn", T)).toMatchObject({ ok: true, hoiThoaiDaXoa: 4 });
    expect((await db.select().from(hoiThoai)).map((h) => h.maBam)).toEqual(["e"]);
  });

  it("khách chỉ nhắn tin (không đơn, không tài khoản) vẫn xoá được theo email để lại", async () => {
    await db.insert(hoiThoai).values({ maBam: "a", lienHe: "chi-nhan@x.vn", tinCuoiLuc: T });
    expect(await anDanhKhach(db, "chi-nhan@x.vn", "chi-nhan@x.vn", T)).toMatchObject({ ok: true, hoiThoaiDaXoa: 1, daAnDanh: 0 });
    expect(await db.select().from(hoiThoai)).toHaveLength(0);
  });

  it("không ẩn danh tài khoản quản trị", async () => {
    await db.insert(user).values({ id: "a", name: "A", email: "ad@x.vn", emailVerified: true, vaiTro: "admin", createdAt: T, updatedAt: T });
    expect(await anDanhKhach(db, "ad@x.vn", "ad@x.vn", T)).toMatchObject({ ok: false });
  });
});

describe("quetAnDanh (hằng ngày)", () => {
  it("ẩn danh đơn đang chờ khi đã kết thúc; đơn chờ chưa kết thúc thì để nguyên", async () => {
    const a = await taoDon("an@x.vn", "dang_giao");
    const b = await taoDon("an@x.vn", "cho_xac_nhan");
    await anDanhKhach(db, "an@x.vn", "an@x.vn", T);
    await db.update(donHang).set({ trangThaiDon: "da_giao" }).where(eq(donHang.id, a));
    expect(await quetAnDanh(db, T)).toEqual({ choKetThuc: 1, quaHan: 0 });
    expect((await don(a)).email).toBe(AN_DANH);
    expect((await don(b)).email).toBe("an@x.vn");
  });

  it("đơn kết thúc quá 2 năm thì tự ẩn danh; chưa đủ 2 năm hoặc chưa kết thúc thì không", async () => {
    const cu = await taoDon("a@x.vn", "da_giao", "da_thanh_toan", ngayTruoc(731));
    const moi = await taoDon("b@x.vn", "da_giao", "da_thanh_toan", ngayTruoc(700));
    const chuaXong = await taoDon("c@x.vn", "dang_giao", "chua_thanh_toan", ngayTruoc(800));
    expect(await quetAnDanh(db, T)).toEqual({ choKetThuc: 0, quaHan: 1 });
    expect((await don(cu)).hoTen).toBe(AN_DANH);
    expect((await don(moi)).hoTen).toBe("Nguyễn An");
    expect((await don(chuaXong)).hoTen).toBe("Nguyễn An");
    expect(await quetAnDanh(db, T)).toEqual({ choKetThuc: 0, quaHan: 0 }); // chạy lại không làm gì
  });
});
