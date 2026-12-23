import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { createDb, type Db } from "@/db";
import { banGhiDongY, cauHinhCuaHang, donHang, hoiThoai, soDiaChi, tinNhan, user } from "@/db/schema";
import { chenChinhSachV1 } from "@/db/seed/chen";
import { applyMigrations } from "@/db/tasks";
import {
  capNhatHoSo,
  daDongY,
  danhSachDiaChi,
  datMacDinh,
  ghiDongYLanDau,
  lichSuDon,
  luuDiaChi,
  taoMaXoaTaiKhoan,
  xacNhanXoaTaiKhoan,
  xoaDiaChi,
} from "./tai-khoan";

const bayGio = new Date("2026-12-04T05:00:00Z");
const ngu = { ip: "1.2.3.4", userAgent: "vitest", bayGio };
let db: Db;
const nd = { id: "u1", email: "an@example.com" };
const dc = (sua: Record<string, unknown> = {}) => ({ nguoiNhan: "An", sdt: "0912345678", tinhMa: "01", xaMa: "00004", diaChiChiTiet: "12 Phố Mẫu", ...sua });

beforeEach(async () => {
  db = createDb({ DATABASE_URL: ":memory:" });
  await applyMigrations(db);
  await db.insert(cauHinhCuaHang).values({ id: 1, tenCuaHang: "T", khauHieu: "k" });
  const md = "x";
  await chenChinhSachV1(db, { gioi_thieu: md, dieu_khoan: md, bao_mat: md, van_chuyen: md, thanh_toan: md, doi_tra: md, khieu_nai: md }, bayGio);
  await db.insert(user).values({ id: nd.id, name: "an", email: nd.email, emailVerified: true, createdAt: bayGio, updatedAt: bayGio });
});

describe("đồng ý ở lần đăng nhập đầu", () => {
  it("chưa đồng ý → ghi 2 bản ghi bắt buộc (+ khuyến mãi nếu tick) theo phiên bản hiện hành", async () => {
    expect(await daDongY(db, nd.id)).toBe(false);
    expect(await ghiDongYLanDau(db, nd, { dieuKhoan: false, khuyenMai: false }, ngu)).toMatchObject({ ok: false });
    expect(await ghiDongYLanDau(db, nd, { dieuKhoan: true, khuyenMai: true }, ngu)).toEqual({ ok: true });
    expect(await daDongY(db, nd.id)).toBe(true);
    const bg = await db.select().from(banGhiDongY).where(eq(banGhiDongY.userId, nd.id));
    expect(bg.map((b) => b.loai).sort()).toEqual(["dieu_khoan_doi_tra", "du_lieu_ca_nhan", "khuyen_mai"]);
    expect(bg.every((b) => b.phienBanChinhSachId !== null && b.ip === "1.2.3.4")).toBe(true);
    expect((await db.select().from(user).where(eq(user.id, nd.id)))[0].nhanKhuyenMai).toBe(true);
  });
});

describe("hồ sơ", () => {
  it("lưu họ tên và SĐT đã chuẩn hoá; SĐT sai thì báo lỗi", async () => {
    expect(await capNhatHoSo(db, nd.id, { hoTen: "Nguyễn An", sdt: "+84 912 345 678" }, bayGio)).toEqual({ ok: true });
    expect((await db.select().from(user))[0]).toMatchObject({ hoTen: "Nguyễn An", sdt: "0912345678" });
    expect(await capNhatHoSo(db, nd.id, { hoTen: "An", sdt: "123" }, bayGio)).toMatchObject({ ok: false });
  });
});

describe("Sổ địa chỉ", () => {
  it("địa chỉ đầu tự là mặc định; luôn đúng một mặc định", async () => {
    const a = await luuDiaChi(db, nd.id, dc(), bayGio);
    const b = await luuDiaChi(db, nd.id, dc({ nguoiNhan: "Bình" }), bayGio);
    if (!a.ok || !b.ok) throw new Error("x");
    let ds = await danhSachDiaChi(db, nd.id);
    expect(ds.filter((x) => x.macDinh).map((x) => x.id)).toEqual([a.id]);
    await datMacDinh(db, nd.id, b.id);
    ds = await danhSachDiaChi(db, nd.id);
    expect(ds.filter((x) => x.macDinh).map((x) => x.id)).toEqual([b.id]);
    expect(ds[0].id).toBe(b.id); // mặc định đứng đầu
  });

  it("xoá địa chỉ mặc định thì địa chỉ còn lại thành mặc định", async () => {
    const a = await luuDiaChi(db, nd.id, dc(), bayGio);
    const b = await luuDiaChi(db, nd.id, dc(), bayGio);
    if (!a.ok || !b.ok) throw new Error("x");
    await xoaDiaChi(db, nd.id, a.id);
    expect((await danhSachDiaChi(db, nd.id)).map((x) => [x.id, x.macDinh])).toEqual([[b.id, true]]);
  });

  it("từ chối địa chỉ sai (Phường/Xã không thuộc tỉnh) và không sửa được địa chỉ của người khác", async () => {
    expect(await luuDiaChi(db, nd.id, dc({ tinhMa: "79" }), bayGio)).toMatchObject({ ok: false });
    await db.insert(user).values({ id: "u2", name: "b", email: "b@x.com", emailVerified: true, createdAt: bayGio, updatedAt: bayGio });
    const cuaU2 = await luuDiaChi(db, "u2", dc(), bayGio);
    if (!cuaU2.ok) throw new Error("x");
    expect(await luuDiaChi(db, nd.id, dc(), bayGio, cuaU2.id)).toMatchObject({ ok: false });
    expect(await xoaDiaChi(db, nd.id, cuaU2.id)).toMatchObject({ ok: false });
  });
});

const donMau = (maDon: string, email: string, userId: string | null = null) => ({
  maDon, token: `t-${maDon}-xxxxxxxxxxxxxxxxxxxxxxxx`, userId, hoTen: "An", sdt: "0912345678", email,
  tinhMa: "01", tinhTen: "HN", xaMa: "00004", xaTen: "BĐ", diaChiChiTiet: "1", phuongThuc: "cod" as const,
  tienHang: 1, phiShip: 0, vungGiao: "noi_tinh" as const, canNangTinhPhiGram: 1, tongTien: 1, taoLuc: bayGio,
});

describe("lịch sử đơn", () => {
  it("mọi đơn có email trùng (kể cả đơn đặt trước khi có tài khoản), không gộp theo SĐT", async () => {
    await db.insert(donHang).values([donMau("DSAAAAAA", "an@example.com"), donMau("DSBBBBBB", "khac@example.com")]);
    expect((await lichSuDon(db, "AN@example.com")).map((d) => d.maDon)).toEqual(["DSAAAAAA"]);
  });
});

describe("xoá tài khoản", () => {
  it("đúng mã: xoá tài khoản + Sổ địa chỉ + Hội thoại, đơn cũ giữ lại nhưng tách khỏi tài khoản", async () => {
    await luuDiaChi(db, nd.id, dc(), bayGio);
    const [ht] = await db.insert(hoiThoai).values({ maBam: "x", userId: nd.id, tinCuoiLuc: bayGio }).returning();
    await db.insert(tinNhan).values({ hoiThoaiId: ht.id, tu: "khach", noiDung: "chào", luc: bayGio });
    await db.insert(donHang).values(donMau("DSAAAAAA", nd.email, nd.id));
    const ma = await taoMaXoaTaiKhoan(db, nd.id, bayGio);
    expect(await xacNhanXoaTaiKhoan(db, nd.id, "999999" === ma ? "000001" : "999999", bayGio)).toMatchObject({ ok: false, loi: "Mã không đúng." });
    expect(await xacNhanXoaTaiKhoan(db, nd.id, ma, bayGio)).toEqual({ ok: true });
    expect(await db.select().from(user)).toHaveLength(0);
    expect(await db.select().from(soDiaChi)).toHaveLength(0);
    expect((await db.select().from(donHang))[0]).toMatchObject({ maDon: "DSAAAAAA", userId: null });
    expect(await db.select().from(hoiThoai)).toHaveLength(0);
    expect(await db.select().from(tinNhan)).toHaveLength(0);
  });

  it("sai 5 lần thì mã bị huỷ; quá 10 phút thì hết hạn", async () => {
    await taoMaXoaTaiKhoan(db, nd.id, bayGio, "123456");
    for (let i = 0; i < 4; i++) await xacNhanXoaTaiKhoan(db, nd.id, "000000", bayGio);
    expect(await xacNhanXoaTaiKhoan(db, nd.id, "000000", bayGio)).toMatchObject({ loi: expect.stringContaining("quá 5 lần") });
    expect(await xacNhanXoaTaiKhoan(db, nd.id, "123456", bayGio)).toMatchObject({ ok: false });
    await taoMaXoaTaiKhoan(db, nd.id, bayGio, "123456");
    expect(await xacNhanXoaTaiKhoan(db, nd.id, "123456", new Date(bayGio.getTime() + 11 * 60_000))).toMatchObject({ ok: false, loi: expect.stringContaining("hết hạn") });
  });
});

describe("hỏi lại đồng ý khi chính sách đổi; bật/tắt khuyến mãi", () => {
  it("chua → ok; có phiên bản Điều khoản mới → can_hoi_lai; đồng ý lại → ok", async () => {
    const { trangThaiDongY, ghiDongYLanDau } = await import("./tai-khoan");
    const { phienBanChinhSach } = await import("@/db/schema");
    const ngu = { ip: null, userAgent: null, bayGio: new Date("2026-12-05T03:00:00Z") };
    expect(await trangThaiDongY(db, "u1")).toBe("chua");
    await ghiDongYLanDau(db, { id: "u1", email: "khach@x.vn" }, { dieuKhoan: true, khuyenMai: false }, ngu);
    expect(await trangThaiDongY(db, "u1")).toBe("ok");
    await db.insert(phienBanChinhSach).values({ trang: "dieu_khoan", soPhienBan: 99, ngayHieuLuc: ngu.bayGio, noiDung: "mới" });
    expect(await trangThaiDongY(db, "u1")).toBe("can_hoi_lai");
    await ghiDongYLanDau(db, { id: "u1", email: "khach@x.vn" }, { dieuKhoan: true, khuyenMai: false }, ngu);
    expect(await trangThaiDongY(db, "u1")).toBe("ok");
  });

  it("bật rồi tắt khuyến mãi: mỗi lần đổi một Bản ghi đồng ý; bấm lại giá trị cũ không ghi thêm", async () => {
    const { datNhanKhuyenMai } = await import("./tai-khoan");
    const { banGhiDongY, user } = await import("@/db/schema");
    const { eq } = await import("drizzle-orm");
    const ngu = { ip: null, userAgent: null, bayGio: new Date("2026-12-05T03:00:00Z") };
    const nd = { id: "u1", email: "khach@x.vn" };
    await datNhanKhuyenMai(db, nd, true, ngu);
    await datNhanKhuyenMai(db, nd, true, ngu);
    await datNhanKhuyenMai(db, nd, false, ngu);
    const ds = (await db.select().from(banGhiDongY)).filter((b) => b.loai === "khuyen_mai");
    expect(ds.map((b) => b.dongY)).toEqual([true, false]);
    expect((await db.select().from(user).where(eq(user.id, "u1")))[0].nhanKhuyenMai).toBe(false);
  });
});
