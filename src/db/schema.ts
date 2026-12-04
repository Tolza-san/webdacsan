import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import type { TrangChinhSach } from "@/lib/chinh-sach";
import type { Mien } from "@/lib/dia-gioi";
import { BANG_PHI_SHIP_MAC_DINH, type BangPhiShip } from "@/lib/tien/phi-ship";

/**
 * Schema DB theo mục 3 của đặc tả. Tiền là số nguyên VND, cân nặng là gram nguyên,
 * thời gian lưu UTC. Tên bảng/cột theo thuật ngữ trong GLOSSARY.md.
 */

const taoLuc = () =>
  integer("tao_luc", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`);
const capNhatLuc = () =>
  integer("cap_nhat_luc", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`)
    .$onUpdateFn(() => new Date());
const seo = {
  seoTitle: text("seo_title"),
  seoDesc: text("seo_desc"),
};

export type TrangThaiBan = "dang_ban" | "an";

// ---------------------------------------------------------------------------
// 3.1 Danh mục hàng
// ---------------------------------------------------------------------------

export const diaDanh = sqliteTable("dia_danh", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  slug: text("slug").notNull().unique(),
  ten: text("ten").notNull(),
  mien: text("mien").$type<Mien>().notNull(),
  moTaNgan: text("mo_ta_ngan").notNull(),
  /** Markdown cơ bản. */
  gioiThieu: text("gioi_thieu").notNull(),
  /** Ảnh bìa 16:9. */
  anhBia: text("anh_bia").notNull(),
  thuTu: integer("thu_tu").notNull().default(0),
  ...seo,
  taoLuc: taoLuc(),
  capNhatLuc: capNhatLuc(),
});

export const danhMuc = sqliteTable("danh_muc", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  slug: text("slug").notNull().unique(),
  ten: text("ten").notNull(),
  thuTu: integer("thu_tu").notNull().default(0),
  ...seo,
  taoLuc: taoLuc(),
  capNhatLuc: capNhatLuc(),
});

export const dacSan = sqliteTable(
  "dac_san",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    slug: text("slug").notNull().unique(),
    ten: text("ten").notNull(),
    diaDanhId: integer("dia_danh_id")
      .notNull()
      .references(() => diaDanh.id),
    danhMucId: integer("danh_muc_id")
      .notNull()
      .references(() => danhMuc.id),
    cauChuyen: text("cau_chuyen").notNull(),
    trangThai: text("trang_thai").$type<TrangThaiBan>().notNull().default("an"),
    /** Thứ tự trong Danh mục. */
    thuTu: integer("thu_tu").notNull().default(0),
    // Thông tin nhãn (NĐ 37/2026), dùng chung cho mọi Quy cách.
    nhanTenHangHoa: text("nhan_ten_hang_hoa").notNull(),
    nhanThanhPhan: text("nhan_thanh_phan").notNull(),
    nhanXuatXu: text("nhan_xuat_xu").notNull(),
    nhanDonViChiuTrachNhiem: text("nhan_don_vi_chiu_trach_nhiem").notNull(),
    nhanDiaChiDonVi: text("nhan_dia_chi_don_vi").notNull(),
    /** Dạng mô tả, ví dụ "12 tháng kể từ ngày sản xuất". */
    nhanHanSuDung: text("nhan_han_su_dung").notNull(),
    nhanHuongDanSuDung: text("nhan_huong_dan_su_dung").notNull(),
    nhanHuongDanBaoQuan: text("nhan_huong_dan_bao_quan").notNull(),
    nhanCanhBao: text("nhan_canh_bao"),
    nhanThongTinDinhDuong: text("nhan_thong_tin_dinh_duong"),
    nhanSoTuCongBo: text("nhan_so_tu_cong_bo"),
    ...seo,
    taoLuc: taoLuc(),
    capNhatLuc: capNhatLuc(),
  },
  (t) => [index("dac_san_danh_muc_idx").on(t.danhMucId), index("dac_san_dia_danh_idx").on(t.diaDanhId)],
);

/** Ảnh của Đặc sản; ảnh có thuTu nhỏ nhất là ảnh đại diện. */
export const anhDacSan = sqliteTable(
  "anh_dac_san",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    dacSanId: integer("dac_san_id")
      .notNull()
      .references(() => dacSan.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    alt: text("alt").notNull(),
    thuTu: integer("thu_tu").notNull().default(0),
  },
  (t) => [index("anh_dac_san_idx").on(t.dacSanId)],
);

export const quyCach = sqliteTable(
  "quy_cach",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    dacSanId: integer("dac_san_id")
      .notNull()
      .references(() => dacSan.id),
    ten: text("ten").notNull(),
    /** Dùng cho `?quy-cach=`; duy nhất trong một Đặc sản. */
    slug: text("slug").notNull(),
    khoiLuongTinh: text("khoi_luong_tinh").notNull(),
    giaBan: integer("gia_ban").notNull(),
    giaGoc: integer("gia_goc"),
    /** Cả bao bì. */
    canNangGram: integer("can_nang_gram").notNull(),
    tonKho: integer("ton_kho").notNull().default(0),
    anh: text("anh"),
    trangThai: text("trang_thai").$type<TrangThaiBan>().notNull().default("dang_ban"),
    thuTu: integer("thu_tu").notNull().default(0),
    taoLuc: taoLuc(),
    capNhatLuc: capNhatLuc(),
  },
  (t) => [uniqueIndex("quy_cach_slug_uq").on(t.dacSanId, t.slug)],
);

export const hopQua = sqliteTable("hop_qua", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  slug: text("slug").notNull().unique(),
  ten: text("ten").notNull(),
  moTa: text("mo_ta").notNull(),
  phanTramGiam: integer("phan_tram_giam").notNull().default(0),
  canNangVoGram: integer("can_nang_vo_gram").notNull().default(0),
  trangThai: text("trang_thai").$type<TrangThaiBan>().notNull().default("an"),
  /** Mỗi lúc chỉ một hộp Nổi bật; việc bỏ hộp cũ do code ghi đảm bảo. */
  noiBat: integer("noi_bat", { mode: "boolean" }).notNull().default(false),
  ...seo,
  taoLuc: taoLuc(),
  capNhatLuc: capNhatLuc(),
});

export const anhHopQua = sqliteTable(
  "anh_hop_qua",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    hopQuaId: integer("hop_qua_id")
      .notNull()
      .references(() => hopQua.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    alt: text("alt").notNull(),
    thuTu: integer("thu_tu").notNull().default(0),
  },
  (t) => [index("anh_hop_qua_idx").on(t.hopQuaId)],
);

export const thanhPhanHopQua = sqliteTable(
  "thanh_phan_hop_qua",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    hopQuaId: integer("hop_qua_id")
      .notNull()
      .references(() => hopQua.id, { onDelete: "cascade" }),
    quyCachId: integer("quy_cach_id")
      .notNull()
      .references(() => quyCach.id),
    soLuong: integer("so_luong").notNull(),
  },
  (t) => [uniqueIndex("thanh_phan_hop_qua_uq").on(t.hopQuaId, t.quyCachId)],
);

/** Slug cũ, để chuyển hướng 301 khi slug đổi (bước 9 dùng). */
export const slugCu = sqliteTable(
  "slug_cu",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    loai: text("loai").$type<"dac_san" | "hop_qua" | "danh_muc" | "dia_danh">().notNull(),
    slugCu: text("slug_cu").notNull(),
    doiTuongId: integer("doi_tuong_id").notNull(),
    taoLuc: taoLuc(),
  },
  (t) => [uniqueIndex("slug_cu_uq").on(t.loai, t.slugCu)],
);

// ---------------------------------------------------------------------------
// 3.3 Tuân thủ, cấu hình
// ---------------------------------------------------------------------------

/** Phiên bản chính sách: đã xuất bản thì không sửa được (mục 10.3). */
export const phienBanChinhSach = sqliteTable(
  "phien_ban_chinh_sach",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    trang: text("trang").$type<TrangChinhSach>().notNull(),
    soPhienBan: integer("so_phien_ban").notNull(),
    ngayHieuLuc: integer("ngay_hieu_luc", { mode: "timestamp" }).notNull(),
    /** Markdown. */
    noiDung: text("noi_dung").notNull(),
    taoLuc: taoLuc(),
  },
  (t) => [uniqueIndex("phien_ban_chinh_sach_uq").on(t.trang, t.soPhienBan)],
);

/** Cấu hình cửa hàng: luôn đúng một bản ghi, id = 1 (mục 3.3). */
export const cauHinhCuaHang = sqliteTable("cau_hinh_cua_hang", {
  id: integer("id").primaryKey(),
  // Thương hiệu
  tenCuaHang: text("ten_cua_hang").notNull(),
  khauHieu: text("khau_hieu").notNull(),
  // Pháp lý (footer, mục 10.6). Để trống được ở dev; [P2] bắt buộc trước khi bật Nhận đơn thật.
  phapLyTenChuThe: text("phap_ly_ten_chu_the").notNull().default(""),
  phapLyDiaChi: text("phap_ly_dia_chi").notNull().default(""),
  phapLyNguoiDaiDien: text("phap_ly_nguoi_dai_dien").notNull().default(""),
  phapLySoDkkd: text("phap_ly_so_dkkd").notNull().default(""),
  phapLyNgayCapDkkd: text("phap_ly_ngay_cap_dkkd").notNull().default(""),
  phapLyNoiCapDkkd: text("phap_ly_noi_cap_dkkd").notNull().default(""),
  phapLyMst: text("phap_ly_mst").notNull().default(""),
  phapLySdt: text("phap_ly_sdt").notNull().default(""),
  phapLyEmail: text("phap_ly_email").notNull().default(""),
  phapLyLinkThongBao: text("phap_ly_link_thong_bao"),
  phapLyAnhThongBao: text("phap_ly_anh_thong_bao"),
  // Nhận đơn (mục 10.1)
  nhanDon: integer("nhan_don", { mode: "boolean" }).notNull().default(true),
  thongBaoTatNhanDon: text("thong_bao_tat_nhan_don").notNull().default("Cửa hàng sắp mở bán"),
  // Phí ship (mục 4.2)
  tinhGuiMa: text("tinh_gui_ma").notNull().default("79"),
  bangPhiShip: text("bang_phi_ship", { mode: "json" })
    .$type<BangPhiShip>()
    .notNull()
    .default(BANG_PHI_SHIP_MAC_DINH),
  canNangDongGoiGram: integer("can_nang_dong_goi_gram").notNull().default(200),
  /** null = tắt miễn phí ship theo ngưỡng. */
  nguongMienPhi: integer("nguong_mien_phi").default(500_000),
  gioiHanCanNangGram: integer("gioi_han_can_nang_gram").notNull().default(20_000),
  // Tồn kho
  nguongSapHet: integer("nguong_sap_het").notNull().default(5),
  capNhatLuc: capNhatLuc(),
});
