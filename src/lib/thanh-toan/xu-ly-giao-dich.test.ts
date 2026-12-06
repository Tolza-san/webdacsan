import { eq, sql } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { createDb, type Db } from "@/db";
import { cauHinhCuaHang, donHang, giaoDichChuyenKhoan, quyCach } from "@/db/schema";
import { chenChinhSachV1, chenDanhMucHang } from "@/db/seed/chen";
import { applyMigrations } from "@/db/tasks";
import { DU_LIEU_TEST } from "@/lib/danh-muc-hang/fixture.test-data";
import { datDon } from "@/lib/dat-don/dat-don";
import { quetDonQuaHan, thucHienThaoTac } from "@/lib/don-hang/thao-tac";
import type { GiaoDichChuanHoa } from "./provider";
import { ganGiaoDich, xuLyGiaoDich } from "./xu-ly-giao-dich";

const bayGio = new Date("2026-12-04T05:00:00Z");
let db: Db;
let don: { donId: number; maDon: string };

const layDon = async () => (await db.select().from(donHang).where(eq(donHang.id, don.donId)))[0];
const tonKhoPia = async () => (await db.select().from(quyCach).where(eq(quyCach.slug, "hop-8")))[0].tonKho;
const gd = (sua: Partial<GiaoDichChuanHoa> = {}): GiaoDichChuanHoa => ({
  id: `sepay:${Math.random()}`,
  laTienVao: true,
  soTien: 173_000,
  noiDung: `${don.maDon} chuyen tien`,
  maThanhToan: null,
  thoiDiem: bayGio,
  duLieuTho: {},
  ...sua,
});

async function datDonQr(phuongThuc: "vietqr" | "cod" = "vietqr") {
  // 1 hộp pía 150.000đ giao TP.HCM (nội tỉnh): 150.000 + 23.000 = 173.000đ
  const kq = await datDon(
    {
      maYeuCau: crypto.randomUUID(),
      gio: [{ loai: "quy_cach", dacSan: "pia", quyCach: "hop-8", soLuong: 1 }],
      nguoiNhan: { hoTen: "An", sdt: "0912345678", email: "an@example.com" },
      diaChi: { tinhMa: "79", xaMa: "25747", diaChiChiTiet: "1 Đường Mẫu" },
      phuongThuc,
      dongY: { dieuKhoan: true, duLieu: true, khuyenMai: false },
      daThay: { tongTien: 173_000, dong: [{ khoa: "qc:pia/hop-8", donGia: 150_000, soLuong: 1 }] },
    },
    { db, bayGio, ip: null, userAgent: null, userId: null },
  );
  if (!kq.ok) throw new Error(JSON.stringify(kq));
  return kq;
}

beforeEach(async () => {
  db = createDb({ DATABASE_URL: ":memory:" });
  await applyMigrations(db);
  await db.insert(cauHinhCuaHang).values({
    id: 1, tenCuaHang: "T", khauHieu: "k",
    nganHangBin: "970436", nganHangTen: "Vietcombank", soTaiKhoan: "0123456789", tenChuTaiKhoan: "NGUYEN VAN MAU",
  });
  await chenDanhMucHang(db, DU_LIEU_TEST);
  const md = "x";
  await chenChinhSachV1(db, { gioi_thieu: md, dieu_khoan: md, bao_mat: md, van_chuyen: md, thanh_toan: md, doi_tra: md, khieu_nai: md }, bayGio);
  don = await datDonQr();
});

describe("đặt đơn VietQR", () => {
  it("lưu bản sao tài khoản nhận tiền và Hạn thanh toán = đặt + 24 giờ", async () => {
    const d = await layDon();
    expect(d.taiKhoanNhan).toEqual({ bin: "970436", tenNganHang: "Vietcombank", soTaiKhoan: "0123456789", tenChuTaiKhoan: "NGUYEN VAN MAU" });
    expect(d.hanThanhToan?.getTime()).toBe(bayGio.getTime() + 24 * 3_600_000);
  });

  it("chưa cấu hình tài khoản nhận tiền thì không đặt được VietQR", async () => {
    await db.update(cauHinhCuaHang).set({ nganHangBin: "" });
    await expect(datDonQr()).rejects.toThrow(/phuongThuc/);
  });
});

describe("xuLyGiaoDich", () => {
  it("đủ tiền → tự xác nhận: Đang chuẩn bị + Đã thanh toán", async () => {
    const kq = await xuLyGiaoDich(db, gd(), bayGio);
    expect(kq).toMatchObject({ ketQua: "tu_xac_nhan", donId: don.donId });
    expect(await layDon()).toMatchObject({ trangThaiDon: "dang_chuan_bi", trangThaiThanhToan: "da_thanh_toan", ngayThanhToan: bayGio });
  });

  it("gửi lại cùng giao dịch → trùng, không xử lý lại", async () => {
    const g = gd();
    await xuLyGiaoDich(db, g, bayGio);
    expect(await xuLyGiaoDich(db, g, bayGio)).toMatchObject({ ketQua: "trung" });
    expect(await db.select().from(giaoDichChuyenKhoan)).toHaveLength(1);
  });

  it("thiếu tiền → Cần kiểm tra, đơn vẫn chờ thanh toán", async () => {
    expect(await xuLyGiaoDich(db, gd({ soTien: 150_000 }), bayGio)).toMatchObject({ ketQua: "can_kiem_tra" });
    expect(await layDon()).toMatchObject({ canKiemTra: true, trangThaiThanhToan: "chua_thanh_toan" });
  });

  it("nội dung không có Mã đơn → chưa khớp; admin gán tay thì đối soát lại", async () => {
    const kq = await xuLyGiaoDich(db, gd({ noiDung: "chuyen tien hang" }), bayGio);
    expect(kq.ketQua).toBe("chua_khop");
    expect(await ganGiaoDich(db, kq.giaoDichId!, don.maDon, "admin-1", bayGio)).toMatchObject({ ok: true, ketQua: "tu_xac_nhan" });
    expect((await layDon()).trangThaiThanhToan).toBe("da_thanh_toan");
    expect(await ganGiaoDich(db, kq.giaoDichId!, don.maDon, "admin-1", bayGio)).toMatchObject({ ok: false });
  });

  it("tiền về sau khi quá hạn bị huỷ → Cần kiểm tra; admin khôi phục: trừ lại tồn kho, gỡ cờ", async () => {
    const sau25Gio = new Date(bayGio.getTime() + 25 * 3_600_000);
    const truoc = await tonKhoPia();
    expect(await quetDonQuaHan(db, sau25Gio)).toEqual([don.donId]);
    expect(await tonKhoPia()).toBe(truoc + 1);
    expect((await layDon()).trangThaiDon).toBe("da_huy");

    expect(await xuLyGiaoDich(db, gd(), sau25Gio)).toMatchObject({ ketQua: "can_kiem_tra" });
    expect((await layDon()).canKiemTra).toBe(true);

    const kp = await thucHienThaoTac(db, don.donId, { loai: "khoi_phuc" }, { nguoi: "admin", adminId: "a" }, sau25Gio);
    expect(kp).toMatchObject({ ok: true, canhBao: null });
    expect(await layDon()).toMatchObject({ trangThaiDon: "dang_chuan_bi", trangThaiThanhToan: "da_thanh_toan", canKiemTra: false });
    expect(await tonKhoPia()).toBe(truoc);
  });

  it("khôi phục khi kho không đủ: trừ tối đa xuống 0 và cảnh báo thiếu", async () => {
    const sau25Gio = new Date(bayGio.getTime() + 25 * 3_600_000);
    await quetDonQuaHan(db, sau25Gio);
    await xuLyGiaoDich(db, gd(), sau25Gio);
    await db.update(quyCach).set({ tonKho: 0 }).where(eq(quyCach.slug, "hop-8"));
    const kp = await thucHienThaoTac(db, don.donId, { loai: "khoi_phuc" }, { nguoi: "admin", adminId: "a" }, sau25Gio);
    expect(kp).toMatchObject({ ok: true, canhBao: expect.stringContaining("Thiếu 1 sản phẩm") });
    expect(await tonKhoPia()).toBe(0);
  });

  it("đơn COD nhận chuyển khoản → Cần kiểm tra", async () => {
    const cod = await datDonQr("cod");
    expect(await xuLyGiaoDich(db, gd({ noiDung: cod.maDon }), bayGio)).toMatchObject({ ketQua: "can_kiem_tra", donId: cod.donId });
  });

  it("quét quá hạn là idempotent và không đụng đơn chưa tới hạn", async () => {
    expect(await quetDonQuaHan(db, bayGio)).toEqual([]);
    const sau = new Date(bayGio.getTime() + 25 * 3_600_000);
    expect(await quetDonQuaHan(db, sau)).toHaveLength(1);
    expect(await quetDonQuaHan(db, sau)).toEqual([]);
  });
});

describe("lỗi giữa chừng (DB/mạng chập chờn): không để giao dịch đã ghi mà đơn chưa xử lý", () => {
  // Giả lập lỗi ở bước cuối: mọi lệnh ghi Nhật ký đơn đều hỏng cho tới khi gỡ trigger.
  const batLoi = () => db.run(sql`CREATE TRIGGER loi_gia BEFORE INSERT ON nhat_ky_don BEGIN SELECT RAISE(ABORT, 'lỗi giả'); END`);
  const tatLoi = () => db.run(sql`DROP TRIGGER loi_gia`);

  it("đủ tiền: lần đầu lỗi thì không ghi giao dịch; SePay gửi lại thì tự xác nhận bình thường", async () => {
    const g = gd();
    await batLoi();
    await expect(xuLyGiaoDich(db, g, bayGio)).rejects.toThrow();
    expect(await db.select().from(giaoDichChuyenKhoan)).toHaveLength(0);
    expect((await layDon()).trangThaiThanhToan).toBe("chua_thanh_toan");
    await tatLoi();
    expect(await xuLyGiaoDich(db, g, bayGio)).toMatchObject({ ketQua: "tu_xac_nhan" });
    expect(await layDon()).toMatchObject({ trangThaiDon: "dang_chuan_bi", trangThaiThanhToan: "da_thanh_toan" });
  });

  it("thiếu tiền: lần đầu lỗi thì không ghi giao dịch; gửi lại thì gắn Cần kiểm tra", async () => {
    const g = gd({ soTien: 150_000 });
    await batLoi();
    await expect(xuLyGiaoDich(db, g, bayGio)).rejects.toThrow();
    expect(await db.select().from(giaoDichChuyenKhoan)).toHaveLength(0);
    await tatLoi();
    expect(await xuLyGiaoDich(db, g, bayGio)).toMatchObject({ ketQua: "can_kiem_tra" });
    expect((await layDon()).canKiemTra).toBe(true);
  });

  it("admin gán tay: lỗi thì giao dịch vẫn Chưa khớp để gán lại được", async () => {
    const kq = await xuLyGiaoDich(db, gd({ noiDung: "chuyen tien hang" }), bayGio);
    await batLoi();
    await expect(ganGiaoDich(db, kq.giaoDichId!, don.maDon, "admin-1", bayGio)).rejects.toThrow();
    expect((await db.select().from(giaoDichChuyenKhoan))[0]).toMatchObject({ ketQua: "chua_khop", donId: null });
    await tatLoi();
    expect(await ganGiaoDich(db, kq.giaoDichId!, don.maDon, "admin-1", bayGio)).toMatchObject({ ok: true, ketQua: "tu_xac_nhan" });
    expect((await layDon()).trangThaiThanhToan).toBe("da_thanh_toan");
  });
});

describe("hai admin gán tay cùng một giao dịch cùng lúc", () => {
  // Không chạy song song thật được trong một tiến trình (driver SQLite local chờ khoá đồng bộ, chặn event loop).
  // Dựng đúng khe hở: admin 2 đã qua bước kiểm tra "chưa khớp", rồi admin 1 gán xong trước khi transaction
  // của admin 2 bắt đầu.
  it("chỉ một người thành công; đơn chỉ nhận tiền một lần", async () => {
    const kq = await xuLyGiaoDich(db, gd({ noiDung: "chuyen tien hang" }), bayGio);
    let a: Awaited<ReturnType<typeof ganGiaoDich>> | undefined;
    const dbAdmin2 = new Proxy(db, {
      get(dich, ten) {
        if (ten === "transaction") {
          return async (...thamSo: Parameters<Db["transaction"]>) => {
            a = await ganGiaoDich(db, kq.giaoDichId!, don.maDon, "admin-1", bayGio);
            return dich.transaction(...thamSo);
          };
        }
        const v = Reflect.get(dich, ten);
        return typeof v === "function" ? v.bind(dich) : v;
      },
    });
    const b = await ganGiaoDich(dbAdmin2, kq.giaoDichId!, don.maDon, "admin-2", bayGio);
    expect(a).toMatchObject({ ok: true, ketQua: "tu_xac_nhan" });
    expect(b).toMatchObject({ ok: false });
    expect(await layDon()).toMatchObject({ trangThaiDon: "dang_chuan_bi", trangThaiThanhToan: "da_thanh_toan", canKiemTra: false });
    const nhatKy = await db.run(sql`SELECT COUNT(*) AS n FROM nhat_ky_don WHERE don_id = ${don.donId} AND loai = 'nhan_tien'`);
    expect(Number(nhatKy.rows[0].n)).toBe(1);
  });
});
