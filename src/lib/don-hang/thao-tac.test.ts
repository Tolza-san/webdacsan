import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { createDb, type Db } from "@/db";
import { cauHinhCuaHang, donHang, nhatKyDon, quyCach } from "@/db/schema";
import { chenChinhSachV1, chenDanhMucHang } from "@/db/seed/chen";
import { applyMigrations } from "@/db/tasks";
import { DU_LIEU_TEST } from "@/lib/danh-muc-hang/fixture.test-data";
import { datDon } from "@/lib/dat-don/dat-don";
import { suaNguoiNhan, thucHienThaoTac } from "./thao-tac";

const bayGio = new Date("2026-12-04T05:00:00Z");
let db: Db;
let donId: number;

const tonKho = async (slug: string) => (await db.select().from(quyCach).where(eq(quyCach.slug, slug)))[0].tonKho;
const layDon = async () => (await db.select().from(donHang).where(eq(donHang.id, donId)))[0];

beforeEach(async () => {
  db = createDb({ DATABASE_URL: ":memory:" });
  await applyMigrations(db);
  await db.insert(cauHinhCuaHang).values({ id: 1, tenCuaHang: "T", khauHieu: "k" });
  await chenDanhMucHang(db, DU_LIEU_TEST);
  const md = "x";
  await chenChinhSachV1(db, { gioi_thieu: md, dieu_khoan: md, bao_mat: md, van_chuyen: md, thanh_toan: md, doi_tra: md, khieu_nai: md }, bayGio);
  // 2 gói mè xửng + 1 hộp Tết (2 mè xửng + 1 trà), giao Hà Nội: tổng 385.000đ
  const kq = await datDon(
    {
      maYeuCau: crypto.randomUUID(),
      gio: [
        { loai: "quy_cach", dacSan: "me-xung", quyCach: "goi-250", soLuong: 2 },
        { loai: "hop_qua", hopQua: "tet-ba-mien", soLuong: 1 },
      ],
      nguoiNhan: { hoTen: "An", sdt: "0912345678", email: "an@example.com" },
      diaChi: { tinhMa: "01", xaMa: "00004", diaChiChiTiet: "12 Phố Mẫu" },
      phuongThuc: "cod",
      dongY: { dieuKhoan: true, duLieu: true, khuyenMai: false },
      daThay: { tongTien: 385_000, dong: [{ khoa: "qc:me-xung/goi-250", donGia: 60_000, soLuong: 2 }, { khoa: "hq:tet-ba-mien", donGia: 220_000, soLuong: 1 }] },
    },
    { db, bayGio, ip: null, userAgent: null, userId: null },
  );
  if (!kq.ok) throw new Error(JSON.stringify(kq));
  donId = kq.donId;
});

const admin = { nguoi: "admin" as const, adminId: "admin-1" };

describe("thucHienThaoTac", () => {
  it("luồng COD: xác nhận → giao (hãng + mã) → đã giao + đã thanh toán, nhật ký đủ", async () => {
    expect(await thucHienThaoTac(db, donId, { loai: "xac_nhan" }, admin, bayGio)).toMatchObject({ ok: true });
    expect(await thucHienThaoTac(db, donId, { loai: "giao_hang", hangVanChuyen: "GHTK", maVanDon: "S1" }, admin, bayGio)).toMatchObject({ ok: true, suKien: "dang_giao" });
    expect(await thucHienThaoTac(db, donId, { loai: "da_giao" }, admin, bayGio)).toMatchObject({ ok: true });
    expect(await layDon()).toMatchObject({ trangThaiDon: "da_giao", trangThaiThanhToan: "da_thanh_toan", hangVanChuyen: "GHTK", maVanDon: "S1", ngayThanhToan: bayGio });
    const nk = await db.select().from(nhatKyDon).where(eq(nhatKyDon.donId, donId));
    expect(nk.map((x) => [x.loai, x.nguoiLam])).toEqual([
      ["tao_don", "khach"],
      ["xac_nhan", "admin:admin-1"],
      ["giao_hang", "admin:admin-1"],
      ["da_giao", "admin:admin-1"],
    ]);
  });

  it("khách tự huỷ: cộng lại tồn kho cả Quy cách lẻ lẫn thành phần Hộp quà", async () => {
    expect(await tonKho("goi-250")).toBe(5);
    expect(await tonKho("goi-200")).toBe(2);
    expect(await thucHienThaoTac(db, donId, { loai: "khach_huy" }, { nguoi: "khach" }, bayGio)).toMatchObject({ ok: true, suKien: "khach_huy" });
    expect(await tonKho("goi-250")).toBe(9);
    expect(await tonKho("goi-200")).toBe(3);
    expect((await layDon()).trangThaiDon).toBe("da_huy");
  });

  it("admin huỷ không cộng lại tồn kho khi bỏ chọn (hàng hoàn về bị hỏng)", async () => {
    await thucHienThaoTac(db, donId, { loai: "admin_huy", lyDo: "Hàng hỏng", congLaiTonKho: false }, admin, bayGio);
    expect(await tonKho("goi-250")).toBe(5);
    const nk = await db.select().from(nhatKyDon).where(eq(nhatKyDon.donId, donId));
    expect(nk.at(-1)).toMatchObject({ loai: "admin_huy", lyDo: "Hàng hỏng" });
  });

  it("khách không huỷ được khi đơn đã được xác nhận", async () => {
    await thucHienThaoTac(db, donId, { loai: "xac_nhan" }, admin, bayGio);
    expect(await thucHienThaoTac(db, donId, { loai: "khach_huy" }, { nguoi: "khach" }, bayGio)).toMatchObject({ ok: false });
  });

  // SQLite trong bộ nhớ chỉ có một kết nối nên không chạy song song được; trên Turso, cập nhật
  // có điều kiện theo trạng thái cũ bảo đảm chỉ một trong hai thao tác đồng thời thành công.
  it("huỷ hai lần: lần sau bị từ chối, tồn kho không bị cộng hai lần", async () => {
    expect(await thucHienThaoTac(db, donId, { loai: "khach_huy" }, { nguoi: "khach" }, bayGio)).toMatchObject({ ok: true });
    expect(await thucHienThaoTac(db, donId, { loai: "admin_huy", lyDo: "x", congLaiTonKho: true }, admin, bayGio)).toMatchObject({ ok: false });
    expect(await tonKho("goi-250")).toBe(9);
  });

  it("đơn không tồn tại", async () => {
    expect(await thucHienThaoTac(db, 999, { loai: "xac_nhan" }, admin, bayGio)).toMatchObject({ ok: false });
  });
});

describe("suaNguoiNhan", () => {
  it("sửa người nhận trước khi giao, giữ nguyên phí ship; cảnh báo khi đổi Vùng giao", async () => {
    const kq = await suaNguoiNhan(
      db,
      donId,
      { hoTen: "Bình", sdt: "0987 654 321", tinhMa: "79", xaMa: "25747", diaChiChiTiet: "1 Đường Mới", ghiChu: "" },
      "admin-1",
      bayGio,
    );
    expect(kq).toMatchObject({ ok: true });
    if (!kq.ok) return;
    // TP.HCM là tỉnh gửi → nội tỉnh: 20.000 + ⌈770/500⌉×3.000 = 26.000; đơn vẫn lưu 45.000
    expect(kq.canhBao).toBe("Phí theo bảng hiện tại là 26.000đ, đơn đang lưu 45.000đ.");
    expect(await layDon()).toMatchObject({ hoTen: "Bình", sdt: "0987654321", tinhMa: "79", xaTen: "Phường Thủ Dầu Một", phiShip: 45_000, tongTien: 385_000 });
    const nk = await db.select().from(nhatKyDon).where(eq(nhatKyDon.donId, donId));
    expect(nk.at(-1)).toMatchObject({ loai: "sua_nguoi_nhan", nguoiLam: "admin:admin-1" });
  });

  it("không sửa được khi đơn đã giao cho hãng", async () => {
    await thucHienThaoTac(db, donId, { loai: "xac_nhan" }, admin, bayGio);
    await thucHienThaoTac(db, donId, { loai: "giao_hang", hangVanChuyen: "GHN", maVanDon: "A" }, admin, bayGio);
    expect(
      await suaNguoiNhan(db, donId, { hoTen: "B", sdt: "0987654321", tinhMa: "01", xaMa: "00004", diaChiChiTiet: "1 Phố", ghiChu: "" }, "admin-1", bayGio),
    ).toMatchObject({ ok: false });
  });
});
