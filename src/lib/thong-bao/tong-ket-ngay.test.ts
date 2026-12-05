import { eq, like } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createDb, type Db } from "@/db";
import { cauHinhCuaHang, dacSan, logThongBao, quyCach, user } from "@/db/schema";
import { chenChinhSachV1, chenDanhMucHang } from "@/db/seed/chen";
import { applyMigrations } from "@/db/tasks";
import { DU_LIEU_TEST } from "@/lib/danh-muc-hang/fixture.test-data";
import { datDon } from "@/lib/dat-don/dat-don";
import { thucHienThaoTac } from "@/lib/don-hang/thao-tac";
import { guiTongKetNgay, ngayHomQuaVN, suKienTongKet } from "./tong-ket-ngay";

// Đơn đặt và giao trong ngày 04/12 (giờ VN); cron chạy 03:00 sáng 05/12 giờ VN (20:00 UTC).
const luocDat = new Date("2026-12-04T05:00:00Z");
const cronChay = new Date("2026-12-04T20:00:00Z");
const env = { APP_ENV: "local" as const, APP_URL: "http://localhost:3000" };
let db: Db;

const themUser = (email: string, vaiTro: "admin" | "khach") =>
  db.insert(user).values({ id: email, name: email, email, vaiTro, createdAt: luocDat, updatedAt: luocDat });

beforeEach(async () => {
  db = createDb({ DATABASE_URL: ":memory:" });
  await applyMigrations(db);
  await db.insert(cauHinhCuaHang).values({ id: 1, tenCuaHang: "Shop Test", khauHieu: "k", phapLyMst: "0101" });
  await chenDanhMucHang(db, DU_LIEU_TEST);
  const md = "x";
  await chenChinhSachV1(db, { gioi_thieu: md, dieu_khoan: md, bao_mat: md, van_chuyen: md, thanh_toan: md, doi_tra: md, khieu_nai: md }, luocDat);
  const kq = await datDon(
    {
      maYeuCau: crypto.randomUUID(),
      gio: [{ loai: "quy_cach", dacSan: "pia", quyCach: "hop-8", soLuong: 1 }],
      nguoiNhan: { hoTen: "Nguyễn An", sdt: "0912345678", email: "an@example.com" },
      diaChi: { tinhMa: "79", xaMa: "25747", diaChiChiTiet: "1 Đường Mẫu" },
      phuongThuc: "cod",
      dongY: { dieuKhoan: true, duLieu: true, khuyenMai: false },
      daThay: { tongTien: 173_000, dong: [{ khoa: "qc:pia/hop-8", donGia: 150_000, soLuong: 1 }] },
    },
    { db, bayGio: luocDat, ip: null, userAgent: null, userId: null },
  );
  if (!kq.ok) throw new Error(`đặt đơn thất bại: ${JSON.stringify(kq)}`);
  // COD đã giao trong ngày → Đã thanh toán, tính vào Doanh thu ngày đó.
  const admin = { nguoi: "admin" as const, adminId: "a" };
  await thucHienThaoTac(db, kq.donId, { loai: "xac_nhan" }, admin, luocDat);
  await thucHienThaoTac(db, kq.donId, { loai: "giao_hang", hangVanChuyen: "GHN", maVanDon: "G1" }, admin, luocDat);
  await thucHienThaoTac(db, kq.donId, { loai: "da_giao" }, admin, luocDat);
  vi.spyOn(console, "info").mockImplementation(() => {});
});

afterEach(() => vi.restoreAllMocks());

describe("ngayHomQuaVN", () => {
  it("lấy ngày Việt Nam liền trước, kể cả khi UTC vẫn đang là cùng ngày", () => {
    const n = ngayHomQuaVN(cronChay);
    expect(n).toMatchObject({ khoa: "2026-12-04", nhan: "04/12/2026" });
    expect(n.tu.toISOString()).toBe("2026-12-03T17:00:00.000Z");
    expect(n.den.toISOString()).toBe("2026-12-04T17:00:00.000Z");
  });
});

describe("guiTongKetNgay", () => {
  it("không có admin thì không gửi gì", async () => {
    await themUser("khach@x.vn", "khach");
    expect(await guiTongKetNgay(db, env, cronChay)).toBe(0);
    expect(await db.select().from(logThongBao).where(like(logThongBao.suKien, "tong_ket_ngay:%"))).toHaveLength(0);
  });

  it("ở local: mỗi admin một thư trong hộp thư dev, không gửi thật; khách không nhận", async () => {
    const fetchGia = vi.spyOn(globalThis, "fetch");
    await themUser("a1@x.vn", "admin");
    await themUser("a2@x.vn", "admin");
    await themUser("khach@x.vn", "khach");
    const [qc] = await db.select({ id: quyCach.id, ten: quyCach.ten, dacSan: dacSan.ten }).from(quyCach).innerJoin(dacSan, eq(dacSan.id, quyCach.dacSanId)).limit(1);
    await db.update(quyCach).set({ tonKho: 0 }).where(eq(quyCach.id, qc.id));

    expect(await guiTongKetNgay(db, env, cronChay)).toBe(2);
    expect(fetchGia).not.toHaveBeenCalled();
    const log = await db.select().from(logThongBao).where(eq(logThongBao.suKien, suKienTongKet("2026-12-04")));
    expect(log.map((l) => l.nguoiNhan).sort()).toEqual(["a1@x.vn", "a2@x.vn"]);
    expect(log[0]).toMatchObject({ kenh: "email", donId: null, trangThai: "da_luu", tieuDe: "[Tổng kết 04/12/2026] 1 đơn mới · 173.000đ" });
    expect(log[0].noiDungText).toContain("Doanh thu: 173.000đ (1 đơn đã thanh toán trong ngày)");
    expect(log[0].noiDungText).toContain(`${qc.dacSan} – ${qc.ten}: hết hàng`);
    expect(log[0].noiDungText).not.toContain("an@example.com"); // không có dữ liệu cá nhân của khách
  });

  it("chống gửi trùng: chạy lại cùng ngày không gửi nữa; admin mới vẫn nhận; ngày sau gửi bản mới", async () => {
    await themUser("a1@x.vn", "admin");
    expect(await guiTongKetNgay(db, env, cronChay)).toBe(1);
    expect(await guiTongKetNgay(db, env, new Date(cronChay.getTime() + 3_600_000))).toBe(0);
    await themUser("a2@x.vn", "admin");
    expect(await guiTongKetNgay(db, env, cronChay)).toBe(1);
    expect(await db.select().from(logThongBao).where(eq(logThongBao.suKien, suKienTongKet("2026-12-04")))).toHaveLength(2);

    // Ngày 05/12 không có đơn mới.
    expect(await guiTongKetNgay(db, env, new Date(cronChay.getTime() + 86_400_000))).toBe(2);
    const [moi] = await db.select().from(logThongBao).where(eq(logThongBao.suKien, suKienTongKet("2026-12-05")));
    expect(moi.tieuDe).toBe("[Tổng kết 05/12/2026] 0 đơn mới · 0đ");
  });

  it("ở production: gửi thật qua Resend, không lưu nội dung", async () => {
    await themUser("a1@x.vn", "admin");
    const fetchGia = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("{}", { status: 200 }));
    const envThat = { ...env, APP_ENV: "production" as const, RESEND_API_KEY: "re_x", EMAIL_FROM: "Shop <a@b.vn>" };
    expect(await guiTongKetNgay(db, envThat, cronChay)).toBe(1);
    expect(fetchGia).toHaveBeenCalledTimes(1);
    const [log] = await db.select().from(logThongBao).where(eq(logThongBao.suKien, suKienTongKet("2026-12-04")));
    expect(log).toMatchObject({ trangThai: "da_gui", noiDungText: null });
  });
});
