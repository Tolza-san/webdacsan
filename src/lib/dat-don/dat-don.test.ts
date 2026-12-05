import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { createDb, type Db } from "@/db";
import { banGhiDongY, cauHinhCuaHang, dongDon, donHang, nhatKyDon, quyCach } from "@/db/schema";
import { chenChinhSachV1, chenDanhMucHang } from "@/db/seed/chen";
import { applyMigrations } from "@/db/tasks";
import { DU_LIEU_TEST } from "@/lib/danh-muc-hang/fixture.test-data";
import { datDon } from "./dat-don";
import type { DatDonInput } from "./dau-vao";

const bayGio = new Date("2026-12-04T05:00:00Z");
let db: Db;

beforeEach(async () => {
  db = createDb({ DATABASE_URL: ":memory:" });
  await applyMigrations(db);
  await db.insert(cauHinhCuaHang).values({ id: 1, tenCuaHang: "Test", khauHieu: "Test" });
  await chenDanhMucHang(db, DU_LIEU_TEST);
  const md = "nội dung";
  await chenChinhSachV1(
    db,
    { gioi_thieu: md, dieu_khoan: md, bao_mat: md, van_chuyen: md, thanh_toan: md, doi_tra: md, khieu_nai: md },
    bayGio,
  );
});

const ngu = () => ({ db, bayGio, ip: "127.0.0.1", userAgent: "vitest", userId: null });

// 2 gói mè xửng (60.000) + 1 hộp Tết (220.000) = 340.000đ, gửi TP.HCM → Hà Nội (liên miền).
// Cân nặng: 2×280 + (2×280+250+200) + 200 đóng gói = 1.770g → 35.000 + 2×5.000 = 45.000đ.
const dauVao = (sua: Partial<DatDonInput> = {}): DatDonInput => ({
  maYeuCau: crypto.randomUUID(),
  gio: [
    { loai: "quy_cach", dacSan: "me-xung", quyCach: "goi-250", soLuong: 2 },
    { loai: "hop_qua", hopQua: "tet-ba-mien", soLuong: 1 },
  ],
  nguoiNhan: { hoTen: "Nguyễn An", sdt: "0912 345 678", email: "An@Example.com" },
  diaChi: { tinhMa: "01", xaMa: "00004", diaChiChiTiet: "12 Phố Mẫu" },
  phuongThuc: "cod",
  dongY: { dieuKhoan: true, duLieu: true, khuyenMai: false },
  daThay: {
    tongTien: 385_000,
    dong: [
      { khoa: "qc:me-xung/goi-250", donGia: 60_000, soLuong: 2 },
      { khoa: "hq:tet-ba-mien", donGia: 220_000, soLuong: 1 },
    ],
  },
  ...sua,
});

const tonKho = async (id: number) => (await db.select().from(quyCach).where(eq(quyCach.id, id)))[0].tonKho;

describe("datDon", () => {
  it("tạo đơn COD: đơn, dòng (bản sao), trừ tồn kho kể cả thành phần Hộp quà, đồng ý, nhật ký", async () => {
    const meXung = (await db.select().from(quyCach).where(eq(quyCach.slug, "goi-250")))[0];
    const tra = (await db.select().from(quyCach).where(eq(quyCach.slug, "goi-200")))[0];

    const kq = await datDon(dauVao(), ngu());
    expect(kq).toMatchObject({ ok: true });
    if (!kq.ok) return;
    expect(kq.maDon).toMatch(/^DS[A-Z2-9]{6}$/);

    const [don] = await db.select().from(donHang).where(eq(donHang.id, kq.donId));
    expect(don).toMatchObject({
      sdt: "0912345678",
      email: "an@example.com",
      tinhTen: "Thành phố Hà Nội",
      xaTen: "Phường Ba Đình",
      phuongThuc: "cod",
      trangThaiDon: "cho_xac_nhan",
      trangThaiThanhToan: "chua_thanh_toan",
      tienHang: 340_000,
      phiShip: 45_000,
      vungGiao: "lien_mien",
      canNangTinhPhiGram: 1_770,
      tongTien: 385_000,
    });

    const dong = await db.select().from(dongDon).where(eq(dongDon.donId, kq.donId));
    expect(dong.map((x) => [x.loai, x.ten, x.donGia, x.soLuong])).toEqual([
      ["quy_cach", "Mè xửng", 60_000, 2],
      ["hop_qua", "Hộp Tết ba miền", 220_000, 1],
    ]);
    expect(dong[1].thanhPhan).toHaveLength(2);

    expect(await tonKho(meXung.id)).toBe(9 - 2 - 2); // 2 lẻ + 2 trong hộp
    expect(await tonKho(tra.id)).toBe(3 - 1);

    const dongY = await db.select().from(banGhiDongY).where(eq(banGhiDongY.donId, kq.donId));
    expect(dongY.map((x) => x.loai).sort()).toEqual(["dieu_khoan_doi_tra", "dieu_khoan_doi_tra", "du_lieu_ca_nhan"]);
    expect(dongY.every((x) => x.phienBanChinhSachId !== null && x.ip === "127.0.0.1")).toBe(true);

    expect(await db.select().from(nhatKyDon).where(eq(nhatKyDon.donId, kq.donId))).toEqual([
      expect.objectContaining({ nguoiLam: "khach", loai: "tao_don" }),
    ]);
  });

  it("tick nhận khuyến mãi thì có thêm bản ghi đồng ý khuyến mãi", async () => {
    const kq = await datDon(dauVao({ dongY: { dieuKhoan: true, duLieu: true, khuyenMai: true } }), ngu());
    if (!kq.ok) throw new Error("phải thành công");
    const dongY = await db.select().from(banGhiDongY).where(eq(banGhiDongY.donId, kq.donId));
    expect(dongY.filter((x) => x.loai === "khuyen_mai")).toHaveLength(1);
  });

  it("thiếu ô đồng ý bắt buộc thì không tạo đơn", async () => {
    const kq = await datDon(
      dauVao({ dongY: { dieuKhoan: false as true, duLieu: true, khuyenMai: false } }),
      ngu(),
    );
    expect(kq).toMatchObject({ ok: false, loi: "du_lieu" });
    expect(await db.select().from(donHang)).toHaveLength(0);
  });

  it("Nhận đơn tắt thì chặn ở server", async () => {
    await db.update(cauHinhCuaHang).set({ nhanDon: false });
    expect(await datDon(dauVao(), ngu())).toMatchObject({ ok: false, loi: "tat_nhan_don" });
  });

  it("Phường/Xã không thuộc tỉnh đã chọn thì báo lỗi theo trường", async () => {
    const kq = await datDon(dauVao({ diaChi: { tinhMa: "79", xaMa: "00004", diaChiChiTiet: "12 Phố Mẫu" } }), ngu());
    expect(kq).toMatchObject({ ok: false, loi: "du_lieu", truong: { "diaChi.xaMa": expect.any(String) } });
  });

  it("giá đổi giữa chừng thì về bước Xem lại kèm thông báo cụ thể, không tạo đơn", async () => {
    await db.update(quyCach).set({ giaBan: 65_000 }).where(eq(quyCach.slug, "goi-250"));
    const kq = await datDon(dauVao(), ngu());
    expect(kq).toMatchObject({ ok: false, loi: "can_xem_lai" });
    if (kq.ok || kq.loi !== "can_xem_lai") return;
    expect(kq.thongBao[0]).toContain("giá đã đổi từ 60.000đ thành 65.000đ");
    expect(kq.xemLai?.tien).toMatchObject({ ok: true });
    expect(await db.select().from(donHang)).toHaveLength(0);
  });

  it("hết hàng sau khi khách xem lại thì không tạo đơn", async () => {
    await db.update(quyCach).set({ tonKho: 0 }).where(eq(quyCach.slug, "goi-200"));
    const kq = await datDon(dauVao(), ngu());
    expect(kq).toMatchObject({ ok: false, loi: "can_xem_lai" });
  });

  it("đặt liên tiếp tới khi hết hàng: đơn sau bị từ chối, tồn kho không âm", async () => {
    // trà còn 3, mỗi đơn lấy 1 → đơn thứ 4 bị từ chối
    const chiHop = () => dauVao({
      gio: [{ loai: "hop_qua", hopQua: "tet-ba-mien", soLuong: 1 }],
      daThay: { tongTien: 220_000 + 35_000 + 0, dong: [{ khoa: "hq:tet-ba-mien", donGia: 220_000, soLuong: 1 }] },
    });
    // cân nặng 1.010g + 200 = 1.210g → 35.000 + 5.000 = 40.000
    const moi = () => ({ ...chiHop(), daThay: { ...chiHop().daThay, tongTien: 260_000 } });
    for (let i = 0; i < 3; i++) expect(await datDon(moi(), ngu())).toMatchObject({ ok: true });
    expect(await datDon(moi(), ngu())).toMatchObject({ ok: false, loi: "can_xem_lai" });
    const tra = (await db.select().from(quyCach).where(eq(quyCach.slug, "goi-200")))[0];
    expect(tra.tonKho).toBe(0);
  });

  it("gửi lại cùng một yêu cầu (bấm hai lần) không tạo đơn thứ hai, không trừ tồn kho hai lần", async () => {
    const vao = dauVao();
    const a = await datDon(vao, ngu());
    const b = await datDon(vao, ngu());
    expect(a).toMatchObject({ ok: true });
    expect(b).toEqual(a);
    expect(await db.select().from(donHang)).toHaveLength(1);
    const tra = (await db.select().from(quyCach).where(eq(quyCach.slug, "goi-200")))[0];
    expect(tra.tonKho).toBe(2);
  });
});

describe("datDon: chống đơn ảo (gioiHan bật)", () => {
  beforeEach(async () => {
    // Đủ hàng để chỉ giới hạn mới là lý do bị chặn.
    await db.update(quyCach).set({ tonKho: 100 });
    await db.update(cauHinhCuaHang).set({ nganHangBin: "970436", nganHangTen: "VCB", soTaiKhoan: "0123456789", tenChuTaiKhoan: "TEST" });
  });
  const bat = () => ({ ...ngu(), gioiHan: true });
  const voiSdt = (sdt: string, phuongThuc: "cod" | "vietqr" = "cod") =>
    dauVao({ nguoiNhan: { hoTen: "Nguyễn An", sdt, email: "an@example.com" }, phuongThuc });

  it("mỗi SĐT tối đa 3 đơn Chờ xác nhận; đơn đã xác nhận không tính", async () => {
    for (let i = 0; i < 3; i++) expect(await datDon(voiSdt("0912345678"), bat())).toMatchObject({ ok: true });
    expect(await datDon(voiSdt("0912345678"), bat())).toMatchObject({ ok: false, loi: "gioi_han" });
    await db.update(donHang).set({ trangThaiDon: "dang_chuan_bi" }).where(eq(donHang.id, 1));
    expect(await datDon(voiSdt("0912345678"), bat())).toMatchObject({ ok: true });
  });

  it("mỗi SĐT tối đa 2 đơn VietQR chưa thanh toán; đơn đã huỷ không tính; COD vẫn đặt được", async () => {
    for (let i = 0; i < 2; i++) expect(await datDon(voiSdt("0912345678", "vietqr"), bat())).toMatchObject({ ok: true });
    expect(await datDon(voiSdt("0912345678", "vietqr"), bat())).toMatchObject({ ok: false, loi: "gioi_han" });
    expect(await datDon(voiSdt("0912345678", "cod"), bat())).toMatchObject({ ok: true });
    await db.update(donHang).set({ trangThaiDon: "da_huy" }).where(eq(donHang.id, 1));
    // Huỷ một đơn VietQR: còn 1 đơn chưa trả (và 2 đơn chờ xác nhận) nên đặt được.
    expect(await datDon(voiSdt("0912345678", "vietqr"), bat())).toMatchObject({ ok: true });
  });

  it("mỗi IP tối đa 5 đơn/giờ, kể cả khác SĐT", async () => {
    for (let i = 0; i < 5; i++) expect(await datDon(voiSdt(`091234567${i}`), bat())).toMatchObject({ ok: true });
    const kq = await datDon(voiSdt("0912345679"), bat());
    expect(kq).toMatchObject({ ok: false, loi: "gioi_han" });
    if (!kq.ok && kq.loi === "gioi_han") expect(kq.thongBao).toContain("60 phút");
  });

  it("tắt giới hạn (mặc định ngoài production) thì không chặn", async () => {
    for (let i = 0; i < 6; i++) expect(await datDon(voiSdt("0912345678"), ngu())).toMatchObject({ ok: true });
  });
});

describe("datDon: Nhật ký tồn kho", () => {
  it("mỗi Quy cách bị trừ có một dòng nhật ký don_hang gắn đơn", async () => {
    const { nhatKyTonKho } = await import("@/db/schema");
    const kq = await datDon(dauVao(), ngu());
    if (!kq.ok) throw new Error("không đặt được");
    const nk = await db.select().from(nhatKyTonKho);
    expect(nk.length).toBeGreaterThan(0);
    for (const d of nk) {
      expect(d).toMatchObject({ lyDo: "don_hang", nguoiLam: "khach", donId: kq.donId });
      expect(d.soCu - d.soMoi).toBeGreaterThan(0);
    }
  });
});
