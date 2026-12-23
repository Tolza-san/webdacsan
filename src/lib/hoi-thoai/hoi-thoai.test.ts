import { beforeEach, describe, expect, it } from "vitest";
import { createDb, type Db } from "@/db";
import { hoiThoai, tinNhan, user } from "@/db/schema";
import { applyMigrations } from "@/db/tasks";
import {
  bamMa,
  chiTietHoiThoai,
  danhDauDaXem,
  danhSachHoiThoai,
  docTin,
  guiTinKhach,
  luuLienHe,
  soHoiThoaiChuaXem,
  traLoi,
  xoaHoiThoaiCu,
  xoaHoiThoaiCuaKhach,
  type NguCanhKhach,
} from "./hoi-thoai";

const bayGio = new Date("2026-12-22T03:00:00Z");
let db: Db;

beforeEach(async () => {
  db = createDb({ DATABASE_URL: ":memory:" });
  await applyMigrations(db);
  for (const id of ["u1", "u2"]) {
    await db.insert(user).values({ id, name: id, email: `${id}@example.com`, emailVerified: true, createdAt: bayGio, updatedAt: bayGio });
  }
});

const ngu = (sua: Partial<NguCanhKhach> = {}): NguCanhKhach => ({ bayGio, ip: "1.2.3.4", gioiHan: false, userId: null, ...sua });

/** Khách nhắn tin đầu tiên (chưa có cookie); trả mã cookie được cấp. */
async function nhanLanDau(noiDung = "Còn mắm ruốc không ạ?", n = ngu()): Promise<string> {
  const kq = await guiTinKhach(db, { ma: null, noiDung }, n);
  if (!kq.ok || !kq.maMoi) throw new Error("không cấp mã");
  return kq.maMoi;
}

describe("guiTinKhach", () => {
  it("lần đầu tạo Hội thoại, cấp mã cookie và chỉ lưu bản băm", async () => {
    const ma = await nhanLanDau();
    const [ht] = await db.select().from(hoiThoai);
    expect(ht.maBam).toBe(bamMa(ma));
    expect(ht.maBam).not.toBe(ma);
    expect((await docTin(db, ma, null)).tin.map((t) => [t.tu, t.noiDung])).toEqual([["khach", "Còn mắm ruốc không ạ?"]]);
  });

  it("có cookie thì nhắn tiếp vào cùng Hội thoại, không cấp mã mới", async () => {
    const ma = await nhanLanDau();
    const kq = await guiTinKhach(db, { ma, noiDung: "  Hũ 500g ạ  " }, ngu());
    expect(kq).toMatchObject({ ok: true, tin: { noiDung: "Hũ 500g ạ" } });
    expect(kq.ok && kq.maMoi).toBeFalsy();
    expect(await db.select().from(hoiThoai)).toHaveLength(1);
  });

  it("từ chối tin trống hoặc dài quá 1.000 ký tự", async () => {
    expect(await guiTinKhach(db, { ma: null, noiDung: "   " }, ngu())).toEqual({ ok: false, loi: "Tin nhắn trống." });
    expect(await guiTinKhach(db, { ma: null, noiDung: "a".repeat(1001) }, ngu())).toMatchObject({ ok: false });
    expect(await guiTinKhach(db, { ma: null, noiDung: "a".repeat(1000) }, ngu())).toMatchObject({ ok: true });
    expect(await guiTinKhach(db, { ma: null, noiDung: 42 }, ngu())).toMatchObject({ ok: false });
  });

  it("cookie lạ (không có trong DB) thì tạo Hội thoại theo mã đó", async () => {
    const kq = await guiTinKhach(db, { ma: "ma-tu-dat", noiDung: "chào" }, ngu());
    expect(kq.ok && kq.maMoi).toBeFalsy();
    expect((await docTin(db, "ma-tu-dat", null)).tin).toHaveLength(1);
  });
});

describe("Tài khoản khách", () => {
  it("đăng nhập thì gắn Hội thoại vào tài khoản và đọc được ở thiết bị khác", async () => {
    const ma = await nhanLanDau("tin 1", ngu({ userId: "u1" }));
    expect((await docTin(db, null, "u1")).tin.map((t) => t.noiDung)).toEqual(["tin 1"]);
    // Thiết bị khác (cookie khác) nhắn tiếp vẫn vào cùng Hội thoại.
    await guiTinKhach(db, { ma: "may-khac", noiDung: "tin 2" }, ngu({ userId: "u1" }));
    expect((await docTin(db, ma, "u1")).tin.map((t) => t.noiDung)).toEqual(["tin 1", "tin 2"]);
  });

  it("nhắn khi chưa đăng nhập rồi đăng nhập: Hội thoại được gắn vào tài khoản", async () => {
    const ma = await nhanLanDau("chưa đăng nhập");
    await guiTinKhach(db, { ma, noiDung: "đã đăng nhập" }, ngu({ userId: "u1" }));
    const [ht] = await db.select().from(hoiThoai);
    expect(ht.userId).toBe("u1");
  });

  it("Hội thoại của tài khoản không hiện cho người chưa đăng nhập hay tài khoản khác cùng máy", async () => {
    const ma = await nhanLanDau("bí mật", ngu({ userId: "u1" }));
    expect((await docTin(db, ma, null)).tin).toEqual([]);
    expect((await docTin(db, ma, "u2")).tin).toEqual([]);
    // Người sau nhắn trên cùng máy: cấp mã mới, Hội thoại mới, không chạm Hội thoại của u1.
    const kq = await guiTinKhach(db, { ma, noiDung: "người sau" }, ngu());
    expect(kq.ok && kq.maMoi).toBeTruthy();
    expect(kq.ok && kq.maMoi).not.toBe(ma);
    expect((await docTin(db, null, "u1")).tin.map((t) => t.noiDung)).toEqual(["bí mật"]);
  });
});

describe("giới hạn tần suất", () => {
  it("mỗi trình duyệt tối đa 20 tin trong 10 phút", async () => {
    const ma = await nhanLanDau("1", ngu({ gioiHan: true }));
    for (let i = 2; i <= 20; i++) expect(await guiTinKhach(db, { ma, noiDung: `${i}` }, ngu({ gioiHan: true }))).toMatchObject({ ok: true });
    const kq = await guiTinKhach(db, { ma, noiDung: "21" }, ngu({ gioiHan: true }));
    expect(kq).toMatchObject({ ok: false, loi: expect.stringContaining("thử lại sau 10 phút") });
    const sau10Phut = new Date(bayGio.getTime() + 10 * 60_000 + 1_000);
    expect(await guiTinKhach(db, { ma, noiDung: "21" }, ngu({ gioiHan: true, bayGio: sau10Phut }))).toMatchObject({ ok: true });
  });

  it("mỗi IP tối đa 5 Hội thoại mới mỗi giờ; tắt giới hạn thì không chặn", async () => {
    for (let i = 0; i < 5; i++) await nhanLanDau("x", ngu({ gioiHan: true }));
    expect(await guiTinKhach(db, { ma: null, noiDung: "x" }, ngu({ gioiHan: true }))).toMatchObject({ ok: false });
    expect(await guiTinKhach(db, { ma: null, noiDung: "x" }, ngu({ gioiHan: true, ip: "5.6.7.8" }))).toMatchObject({ ok: true });
    expect(await guiTinKhach(db, { ma: null, noiDung: "x" }, ngu())).toMatchObject({ ok: true });
  });
});

describe("luuLienHe", () => {
  it("nhận SĐT (chuẩn hoá) hoặc email; rỗng là xoá; cần đã nhắn trước", async () => {
    expect(await luuLienHe(db, { ma: null, lienHe: "0912345678" }, null)).toEqual({ ok: false, loi: "Hãy gửi một tin nhắn trước." });
    const ma = await nhanLanDau();
    expect(await luuLienHe(db, { ma, lienHe: "+84 912 345 678" }, null)).toEqual({ ok: true, lienHe: "0912345678" });
    expect(await luuLienHe(db, { ma, lienHe: "An@Example.com" }, null)).toEqual({ ok: true, lienHe: "an@example.com" });
    expect(await luuLienHe(db, { ma, lienHe: "abc" }, null)).toMatchObject({ ok: false });
    expect(await luuLienHe(db, { ma, lienHe: " " }, null)).toEqual({ ok: true, lienHe: null });
  });
});

describe("Admin", () => {
  it("trả lời: khách đọc được, mốc Đã xem tới tin khách cuối", async () => {
    const ma = await nhanLanDau("hỏi 1");
    await guiTinKhach(db, { ma, noiDung: "hỏi 2" }, ngu());
    const [ht] = await db.select().from(hoiThoai);
    expect(await traLoi(db, ht.id, "", bayGio)).toEqual({ ok: false, loi: "Tin nhắn trống." });
    expect(await traLoi(db, 999, "chào", bayGio)).toEqual({ ok: false, loi: "Không tìm thấy Hội thoại." });
    await traLoi(db, ht.id, "Dạ còn ạ", bayGio);
    const doc = await docTin(db, ma, null);
    expect(doc.tin.map((t) => [t.tu, t.noiDung])).toEqual([
      ["khach", "hỏi 1"],
      ["khach", "hỏi 2"],
      ["cua_hang", "Dạ còn ạ"],
    ]);
    expect(doc.daXemDen).toBe(doc.tin[1].id);
    // Chỉ lấy tin mới sau một id (hỏi định kỳ).
    expect((await docTin(db, ma, null, doc.tin[1].id)).tin.map((t) => t.noiDung)).toEqual(["Dạ còn ạ"]);
  });

  it("danh sách: Hội thoại có tin chưa xem lên đầu; đánh dấu đã xem chỉ tăng, không vượt tin khách cuối", async () => {
    const maCu = await nhanLanDau("cũ", ngu({ bayGio: new Date("2026-12-20T00:00:00Z") }));
    await nhanLanDau("mới", ngu({ bayGio: new Date("2026-12-21T00:00:00Z") }));
    const [cu] = (await danhSachHoiThoai(db)).filter((h) => h.tinCuoi?.noiDung === "cũ");
    const [moi] = (await danhSachHoiThoai(db)).filter((h) => h.tinCuoi?.noiDung === "mới");
    expect((await danhSachHoiThoai(db)).map((h) => h.id)).toEqual([moi.id, cu.id]);
    expect(await soHoiThoaiChuaXem(db)).toBe(2);

    await danhDauDaXem(db, moi.id, 9_999);
    const ds = await danhSachHoiThoai(db);
    expect(ds.map((h) => [h.id, h.chuaXem])).toEqual([
      [cu.id, 1],
      [moi.id, 0],
    ]);
    expect(await soHoiThoaiChuaXem(db)).toBe(1);
    const [htMoi] = (await db.select().from(hoiThoai)).filter((h) => h.id === moi.id);
    expect(htMoi.adminDaXemDen).toBeLessThan(9_999);
    await danhDauDaXem(db, moi.id, 0);
    expect((await chiTietHoiThoai(db, moi.id))?.tin).toHaveLength(1);
    expect((await db.select().from(hoiThoai)).find((h) => h.id === moi.id)?.adminDaXemDen).toBe(htMoi.adminDaXemDen);

    await guiTinKhach(db, { ma: maCu, noiDung: "cũ 2" }, ngu());
    expect((await danhSachHoiThoai(db))[0]).toMatchObject({ id: cu.id, chuaXem: 2, tinCuoi: { tu: "khach", noiDung: "cũ 2" } });
  });

  it("chi tiết kèm email tài khoản nếu khách đã đăng nhập", async () => {
    await nhanLanDau("x", ngu({ userId: "u2" }));
    const [ht] = await db.select().from(hoiThoai);
    expect(await chiTietHoiThoai(db, ht.id)).toMatchObject({ email: "u2@example.com", tin: [{ noiDung: "x" }] });
    expect(await chiTietHoiThoai(db, 999)).toBeNull();
  });
});

const sauPhut = (phut: number) => new Date(bayGio.getTime() + phut * 60_000);

describe("báo Telegram sau quãng im lặng", () => {
  it("tin đầu tiên cần báo; tin tiếp trong 10 phút thì không; sau 10 phút im lặng thì báo lại", async () => {
    const dau = await guiTinKhach(db, { ma: null, noiDung: "Chào shop" }, ngu());
    expect(dau).toMatchObject({ ok: true, canBao: true });
    const ma = dau.ok ? dau.maMoi! : "";
    expect(await guiTinKhach(db, { ma, noiDung: "Còn hàng không" }, ngu({ bayGio: sauPhut(9) }))).toMatchObject({ canBao: false });
    // Mốc im lặng tính từ tin cuối (phút 9), nên phút 18 vẫn chưa đủ 10 phút.
    expect(await guiTinKhach(db, { ma, noiDung: "?" }, ngu({ bayGio: sauPhut(18) }))).toMatchObject({ canBao: false });
    expect(await guiTinKhach(db, { ma, noiDung: "Shop ơi" }, ngu({ bayGio: sauPhut(28) }))).toMatchObject({ canBao: true });
  });

  it("Cửa hàng vừa trả lời thì tin khách ngay sau đó không báo", async () => {
    const ma = await nhanLanDau();
    const [ht] = await db.select().from(hoiThoai);
    await traLoi(db, ht.id, "Còn ạ", sauPhut(30));
    expect(await guiTinKhach(db, { ma, noiDung: "Cảm ơn" }, ngu({ bayGio: sauPhut(32) }))).toMatchObject({ canBao: false });
  });
});

describe("xoá Hội thoại", () => {
  it("tự xoá Hội thoại có tin cuối quá 12 tháng, kèm tin nhắn", async () => {
    await nhanLanDau("cũ", ngu({ bayGio: new Date("2025-12-01T00:00:00Z") }));
    await nhanLanDau("mới", ngu({ bayGio: new Date("2026-06-01T00:00:00Z") }));
    expect(await xoaHoiThoaiCu(db, bayGio)).toBe(1);
    expect((await db.select().from(tinNhan)).map((t) => t.noiDung)).toEqual(["mới"]);
  });

  it("xoá theo tài khoản, email hoặc SĐT để lại; không đụng Hội thoại khác", async () => {
    await nhanLanDau("của u1", ngu({ userId: "u1" }));
    const maEmail = await nhanLanDau("để lại email");
    await luuLienHe(db, { ma: maEmail, lienHe: "An@Example.com" }, null);
    const maSdt = await nhanLanDau("để lại sđt");
    await luuLienHe(db, { ma: maSdt, lienHe: "0912 345 678" }, null);
    await nhanLanDau("người khác");

    const soXoa = await xoaHoiThoaiCuaKhach(db, { userId: "u1", email: " an@example.com", sdt: ["+84912345678"] });
    expect(soXoa).toBe(3);
    expect((await db.select().from(tinNhan)).map((t) => t.noiDung)).toEqual(["người khác"]);
    expect(await xoaHoiThoaiCuaKhach(db, {})).toBe(0);
  });
});
