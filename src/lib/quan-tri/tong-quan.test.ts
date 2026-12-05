import { beforeEach, describe, expect, it } from "vitest";
import { createDb, type Db } from "@/db";
import { donHang, giaoDichChuyenKhoan } from "@/db/schema";
import { chenDanhMucHang } from "@/db/seed/chen";
import { applyMigrations } from "@/db/tasks";
import { DU_LIEU_TEST } from "@/lib/danh-muc-hang/fixture.test-data";
import { dauNgayVN, khoangDoanhThu, sapHetHang, tinhDoanhThu, viecCanXuLy } from "./tong-quan";

let db: Db;

beforeEach(async () => {
  db = createDb({ DATABASE_URL: ":memory:" });
  await applyMigrations(db);
  await chenDanhMucHang(db, DU_LIEU_TEST);
});

let soDon = 0;
async function chenDon(gt: Partial<typeof donHang.$inferInsert> = {}) {
  soDon++;
  const [d] = await db
    .insert(donHang)
    .values({
      maDon: `MA${soDon}`,
      token: `tk-${soDon}`,
      hoTen: "An",
      sdt: "0912345678",
      email: "an@example.com",
      tinhMa: "01",
      tinhTen: "Hà Nội",
      xaMa: "00004",
      xaTen: "Ba Đình",
      diaChiChiTiet: "1",
      phuongThuc: "cod",
      tienHang: 100_000,
      phiShip: 0,
      vungGiao: "lien_mien",
      canNangTinhPhiGram: 1,
      tongTien: 100_000,
      ...gt,
    })
    .returning({ id: donHang.id });
  return d.id;
}

describe("dauNgayVN", () => {
  it("lấy 00:00 giờ Việt Nam (UTC+7) của ngày chứa thời điểm, lùi thêm số ngày", () => {
    // 2026-12-05 01:30 giờ VN = 2026-12-04 18:30 UTC
    const bayGio = new Date("2026-12-04T18:30:00Z");
    expect(dauNgayVN(bayGio).toISOString()).toBe("2026-12-04T17:00:00.000Z");
    expect(dauNgayVN(bayGio, 6).toISOString()).toBe("2026-11-28T17:00:00.000Z");
  });

  it("khoảng hôm nay / 7 ngày / 30 ngày đều tính cả hôm nay", () => {
    const k = khoangDoanhThu(new Date("2026-12-05T10:00:00Z"));
    expect(k.homNay.toISOString()).toBe("2026-12-04T17:00:00.000Z");
    expect(k.bayNgay.toISOString()).toBe("2026-11-28T17:00:00.000Z");
    expect(k.baMuoiNgay.toISOString()).toBe("2026-11-05T17:00:00.000Z");
  });
});

describe("tinhDoanhThu", () => {
  const bayGio = new Date("2026-12-05T10:00:00Z"); // 17:00 giờ VN

  it("chỉ tính đơn Đã thanh toán, theo ngày thanh toán (không theo ngày đặt)", async () => {
    // hôm nay (giờ VN)
    await chenDon({ trangThaiThanhToan: "da_thanh_toan", tongTien: 100_000, ngayThanhToan: new Date("2026-12-05T01:00:00Z"), taoLuc: new Date("2026-10-01T00:00:00Z") });
    // 00:30 ngày 05/12 giờ VN = 17:30 UTC ngày 04/12: vẫn là hôm nay
    await chenDon({ trangThaiThanhToan: "da_thanh_toan", tongTien: 50_000, ngayThanhToan: new Date("2026-12-04T17:30:00Z") });
    // 23:30 ngày 04/12 giờ VN: hôm qua, thuộc 7 ngày
    await chenDon({ trangThaiThanhToan: "da_thanh_toan", tongTien: 20_000, ngayThanhToan: new Date("2026-12-04T16:30:00Z") });
    // 10 ngày trước: thuộc 30 ngày
    await chenDon({ trangThaiThanhToan: "da_thanh_toan", tongTien: 7_000, ngayThanhToan: new Date("2026-11-25T03:00:00Z") });
    // 40 ngày trước: ngoài cả 30 ngày
    await chenDon({ trangThaiThanhToan: "da_thanh_toan", tongTien: 1_000_000, ngayThanhToan: new Date("2026-10-26T03:00:00Z") });
    // không tính: đã hoàn tiền, chưa thanh toán
    await chenDon({ trangThaiThanhToan: "da_hoan_tien", tongTien: 900_000, ngayThanhToan: new Date("2026-12-05T02:00:00Z") });
    await chenDon({ trangThaiThanhToan: "chua_thanh_toan", tongTien: 800_000 });

    expect(await tinhDoanhThu(db, bayGio)).toEqual({
      homNay: { tien: 150_000, soDon: 2 },
      bayNgay: { tien: 170_000, soDon: 3 },
      baMuoiNgay: { tien: 177_000, soDon: 4 },
    });
  });

  it("chưa có đơn thì bằng 0", async () => {
    expect(await tinhDoanhThu(db, bayGio)).toEqual({
      homNay: { tien: 0, soDon: 0 },
      bayNgay: { tien: 0, soDon: 0 },
      baMuoiNgay: { tien: 0, soDon: 0 },
    });
  });
});

describe("viecCanXuLy", () => {
  it("đếm đúng từng loại việc, giống các tab của danh sách đơn", async () => {
    await chenDon({ phuongThuc: "cod", trangThaiDon: "cho_xac_nhan" });
    await chenDon({ phuongThuc: "cod", trangThaiDon: "cho_xac_nhan" });
    // VietQR chờ thanh toán không cần admin xác nhận
    await chenDon({ phuongThuc: "vietqr", trangThaiDon: "cho_xac_nhan" });
    await chenDon({ trangThaiDon: "dang_chuan_bi" });
    await chenDon({ trangThaiDon: "dang_chuan_bi", canKiemTra: true });
    await chenDon({ trangThaiDon: "da_huy", trangThaiThanhToan: "da_thanh_toan" });
    await chenDon({ trangThaiDon: "da_huy", trangThaiThanhToan: "da_hoan_tien" });
    const giaoDich = (id: string, ketQua: "chua_khop" | "tu_xac_nhan") => ({
      idGiaoDich: id,
      soTien: 1,
      noiDung: "x",
      thoiDiem: new Date(),
      duLieuTho: {},
      ketQua,
    });
    await db.insert(giaoDichChuyenKhoan).values([giaoDich("1", "chua_khop"), giaoDich("2", "chua_khop"), giaoDich("3", "tu_xac_nhan")]);

    expect(await viecCanXuLy(db)).toEqual({
      choXacNhan: 2,
      dangChuanBi: 2,
      canKiemTra: 1,
      giaoDichChuaKhop: 2,
      choHoanTien: 1,
    });
  });
});

describe("sapHetHang", () => {
  it("chỉ Quy cách đang bán của Đặc sản đang bán có tồn kho ≤ ngưỡng, ít nhất xếp trước", async () => {
    const ds = await sapHetHang(db, 5);
    expect(ds.map((q) => [q.dacSanTen, q.quyCachTen, q.tonKho])).toEqual([
      ["Bánh pía", "Hộp 4 cái", 0],
      ["Trà Thái Nguyên", "Gói 200g", 3],
    ]);
    expect(ds[0].dacSanId).toBeTypeOf("number");
  });

  it("ngưỡng cao hơn thì thêm món; Quy cách Ẩn và Đặc sản Ẩn không hiện", async () => {
    const ds = await sapHetHang(db, 10);
    expect(ds.map((q) => q.quyCachTen)).toEqual(["Hộp 4 cái", "Gói 200g", "Gói 250g"]);
  });
});
