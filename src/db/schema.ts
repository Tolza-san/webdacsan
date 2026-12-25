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
  /** Hiện nút "Nhắn tin cho Cửa hàng" (Hội thoại). Mặc định tắt; dữ liệu mẫu bật để test. */
  batChat: integer("bat_chat", { mode: "boolean" }).notNull().default(false),
  /** Link Zalo và Facebook của Cửa hàng (đã chuẩn hoá thành https://…); rỗng thì không hiện. */
  lienHeZalo: text("lien_he_zalo").notNull().default(""),
  lienHeFacebook: text("lien_he_facebook").notNull().default(""),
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
  // Thanh toán VietQR (mục 6). Mã BIN theo danh sách ngân hàng của NAPAS/VietQR.
  nganHangBin: text("ngan_hang_bin").notNull().default(""),
  nganHangTen: text("ngan_hang_ten").notNull().default(""),
  soTaiKhoan: text("so_tai_khoan").notNull().default(""),
  tenChuTaiKhoan: text("ten_chu_tai_khoan").notNull().default(""),
  hanThanhToanGio: integer("han_thanh_toan_gio").notNull().default(24),
  capNhatLuc: capNhatLuc(),
});

// ---------------------------------------------------------------------------
// 3.2 Đơn hàng
// ---------------------------------------------------------------------------

export type TrangThaiDon = "cho_xac_nhan" | "dang_chuan_bi" | "dang_giao" | "da_giao" | "da_huy";
export type TrangThaiThanhToan = "chua_thanh_toan" | "da_thanh_toan" | "da_hoan_tien";
export type PhuongThuc = "cod" | "vietqr";
export type VungGiaoDb = "noi_tinh" | "noi_mien" | "lien_mien";

/** Bản sao Mã giảm giá tại lúc đặt (bước 7). */
export type BanSaoMaGiamGia = { ma: string; loai: "phan_tram" | "so_tien" | "mien_ship"; giaTri: number };
/** Bản sao tài khoản nhận tiền tại lúc đặt (VietQR, bước 6). */
export type BanSaoTaiKhoanNhan = { bin: string; tenNganHang: string; soTaiKhoan: string; tenChuTaiKhoan: string };

export const donHang = sqliteTable(
  "don_hang",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    maDon: text("ma_don").notNull().unique(),
    /** Bí mật: dùng cho link /don-hang/<token>. */
    token: text("token").notNull().unique(),
    /** Khoá chống đặt trùng do trình duyệt tạo (bấm hai lần, gửi lại yêu cầu). */
    maYeuCau: text("ma_yeu_cau").unique(),
    userId: text("user_id"),
    // Người đặt
    hoTen: text("ho_ten").notNull(),
    sdt: text("sdt").notNull(),
    email: text("email").notNull(),
    // Địa chỉ
    tinhMa: text("tinh_ma").notNull(),
    tinhTen: text("tinh_ten").notNull(),
    xaMa: text("xa_ma").notNull(),
    xaTen: text("xa_ten").notNull(),
    diaChiChiTiet: text("dia_chi_chi_tiet").notNull(),
    ghiChu: text("ghi_chu"),
    // Trạng thái
    phuongThuc: text("phuong_thuc").$type<PhuongThuc>().notNull(),
    trangThaiDon: text("trang_thai_don").$type<TrangThaiDon>().notNull().default("cho_xac_nhan"),
    trangThaiThanhToan: text("trang_thai_thanh_toan")
      .$type<TrangThaiThanhToan>()
      .notNull()
      .default("chua_thanh_toan"),
    canKiemTra: integer("can_kiem_tra", { mode: "boolean" }).notNull().default(false),
    // Ẩn danh hoá (mục 10.5): thông tin liên hệ đã thay bằng "Đã ẩn danh" lúc nào; `choAnDanh`:
    // khách đã yêu cầu xoá nhưng đơn chưa kết thúc, tác vụ hằng ngày sẽ ẩn danh khi đơn kết thúc.
    anDanhLuc: integer("an_danh_luc", { mode: "timestamp" }),
    choAnDanh: integer("cho_an_danh", { mode: "boolean" }).notNull().default(false),
    // Tiền (không bao giờ đổi sau khi đặt, mục 4.4)
    tienHang: integer("tien_hang").notNull(),
    maGiamGia: text("ma_giam_gia", { mode: "json" }).$type<BanSaoMaGiamGia>(),
    tienGiam: integer("tien_giam").notNull().default(0),
    phiShip: integer("phi_ship").notNull(),
    vungGiao: text("vung_giao").$type<VungGiaoDb>().notNull(),
    canNangTinhPhiGram: integer("can_nang_tinh_phi_gram").notNull(),
    tongTien: integer("tong_tien").notNull(),
    // Thanh toán
    taiKhoanNhan: text("tai_khoan_nhan", { mode: "json" }).$type<BanSaoTaiKhoanNhan>(),
    hanThanhToan: integer("han_thanh_toan", { mode: "timestamp" }),
    ngayThanhToan: integer("ngay_thanh_toan", { mode: "timestamp" }),
    // Giao hàng
    hangVanChuyen: text("hang_van_chuyen"),
    maVanDon: text("ma_van_don"),
    // Hoàn tiền
    soTienHoan: integer("so_tien_hoan"),
    ghiChuHoan: text("ghi_chu_hoan"),
    taoLuc: taoLuc(),
    capNhatLuc: capNhatLuc(),
  },
  (t) => [index("don_hang_sdt_idx").on(t.sdt), index("don_hang_email_idx").on(t.email)],
);

/** Thành phần của Hộp quà tại lúc đặt, để cộng lại tồn kho khi huỷ. */
export type ThanhPhanDong = { dacSan: string; quyCach: string; quyCachId: number; soLuong: number };

export const dongDon = sqliteTable(
  "dong_don",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    donId: integer("don_id")
      .notNull()
      .references(() => donHang.id, { onDelete: "cascade" }),
    loai: text("loai").$type<"quy_cach" | "hop_qua">().notNull(),
    quyCachId: integer("quy_cach_id").references(() => quyCach.id),
    hopQuaId: integer("hop_qua_id").references(() => hopQua.id),
    ten: text("ten").notNull(),
    tenQuyCach: text("ten_quy_cach"),
    donGia: integer("don_gia").notNull(),
    soLuong: integer("so_luong").notNull(),
    canNangGram: integer("can_nang_gram").notNull(),
    thanhPhan: text("thanh_phan", { mode: "json" }).$type<ThanhPhanDong[]>(),
  },
  (t) => [index("dong_don_idx").on(t.donId)],
);

export const nhatKyDon = sqliteTable(
  "nhat_ky_don",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    donId: integer("don_id")
      .notNull()
      .references(() => donHang.id, { onDelete: "cascade" }),
    thoiDiem: integer("thoi_diem", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
    /** `admin:<id>` | `khach` | `he_thong` */
    nguoiLam: text("nguoi_lam").notNull(),
    loai: text("loai").notNull(),
    tu: text("tu"),
    den: text("den"),
    lyDo: text("ly_do"),
  },
  (t) => [index("nhat_ky_don_idx").on(t.donId)],
);

// ---------------------------------------------------------------------------
// 3.3 Tuân thủ, thông báo
// ---------------------------------------------------------------------------

export type LoaiDongY = "dieu_khoan_doi_tra" | "du_lieu_ca_nhan" | "khuyen_mai";

export const banGhiDongY = sqliteTable("ban_ghi_dong_y", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  loai: text("loai").$type<LoaiDongY>().notNull(),
  /** Với dieu_khoan_doi_tra: phiên bản Điều khoản; trang đổi trả ghi ở bản ghi riêng nếu cần. */
  phienBanChinhSachId: integer("phien_ban_chinh_sach_id").references(() => phienBanChinhSach.id),
  dongY: integer("dong_y", { mode: "boolean" }).notNull(),
  donId: integer("don_id").references(() => donHang.id),
  userId: text("user_id"),
  email: text("email").notNull(),
  sdt: text("sdt").notNull(),
  thoiDiem: integer("thoi_diem", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
  ip: text("ip"),
  userAgent: text("user_agent"),
});

export type KenhThongBao = "email" | "telegram";
export type TrangThaiGui = "da_luu" | "da_gui" | "loi";

/** Log thông báo; ở dev đây chính là hộp thư dev (mục 15.2). */
export const logThongBao = sqliteTable(
  "log_thong_bao",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    suKien: text("su_kien").notNull(),
    kenh: text("kenh").$type<KenhThongBao>().notNull(),
    nguoiNhan: text("nguoi_nhan").notNull(),
    donId: integer("don_id").references(() => donHang.id),
    trangThai: text("trang_thai").$type<TrangThaiGui>().notNull(),
    tieuDe: text("tieu_de"),
    /** Email: HTML; Telegram: văn bản. */
    noiDung: text("noi_dung").notNull(),
    noiDungText: text("noi_dung_text"),
    loi: text("loi"),
    taoLuc: taoLuc(),
  },
  // Không gửi trùng: mỗi (sự kiện, kênh, đơn) chỉ một bản ghi.
  (t) => [uniqueIndex("log_thong_bao_uq").on(t.suKien, t.kenh, t.donId)],
);

// ---------------------------------------------------------------------------
// Người dùng (Better Auth, mục 3.3 và 8). Tên bảng/trường theo Better Auth 1.7;
// thêm `vaiTro` và các trường của Tài khoản khách.
// ---------------------------------------------------------------------------

export type VaiTro = "khach" | "admin";

export const user = sqliteTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: integer("email_verified", { mode: "boolean" }).notNull().default(false),
  image: text("image"),
  vaiTro: text("vai_tro").$type<VaiTro>().notNull().default("khach"),
  // Tài khoản khách (mục 3.3, 8)
  hoTen: text("ho_ten"),
  sdt: text("sdt"),
  nhanKhuyenMai: integer("nhan_khuyen_mai", { mode: "boolean" }).notNull().default(false),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
});

export const session = sqliteTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
    token: text("token").notNull().unique(),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    /** Admin đã nhập mã xác minh 2 bước cho phiên này lúc nào (null = chưa). */
    xacMinh2BuocLuc: integer("xac_minh_2_buoc_luc", { mode: "timestamp" }),
  },
  (t) => [index("session_user_idx").on(t.userId)],
);

export const account = sqliteTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: integer("access_token_expires_at", { mode: "timestamp" }),
    refreshTokenExpiresAt: integer("refresh_token_expires_at", { mode: "timestamp" }),
    scope: text("scope"),
    password: text("password"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (t) => [index("account_user_idx").on(t.userId)],
);

export const verification = sqliteTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (t) => [index("verification_identifier_idx").on(t.identifier)],
);

// ---------------------------------------------------------------------------
// Giao dịch chuyển khoản (mục 3.2, 6.2): mỗi giao dịch SePay báo về, kể cả không khớp đơn nào.
// ---------------------------------------------------------------------------

export type KetQuaDoiSoat = "tu_xac_nhan" | "can_kiem_tra" | "chua_khop" | "trung";

export const giaoDichChuyenKhoan = sqliteTable(
  "giao_dich_chuyen_khoan",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    /** id giao dịch của SePay: UNIQUE để webhook gửi lại không bị ghi trùng. */
    idGiaoDich: text("id_giao_dich").notNull().unique(),
    soTien: integer("so_tien").notNull(),
    noiDung: text("noi_dung").notNull(),
    thoiDiem: integer("thoi_diem", { mode: "timestamp" }).notNull(),
    duLieuTho: text("du_lieu_tho", { mode: "json" }).notNull(),
    donId: integer("don_id").references(() => donHang.id),
    ketQua: text("ket_qua").$type<KetQuaDoiSoat>().notNull(),
    /** Ghi chú đối soát (vd. "thiếu 20.000đ", "đơn đã huỷ"). */
    ghiChu: text("ghi_chu"),
    taoLuc: taoLuc(),
  },
  (t) => [index("giao_dich_don_idx").on(t.donId), index("giao_dich_ket_qua_idx").on(t.ketQua)],
);

// ---------------------------------------------------------------------------
// Mã giảm giá (mục 3.2, 4.3)
// ---------------------------------------------------------------------------

export const maGiamGia = sqliteTable("ma_giam_gia", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  /** Chữ in hoa + số; lưu dạng in hoa, so sánh không phân biệt hoa thường. */
  ma: text("ma").notNull().unique(),
  loai: text("loai").$type<"phan_tram" | "so_tien" | "mien_ship">().notNull(),
  /** phan_tram: số %; so_tien: số đồng; mien_ship: 0. */
  giaTri: integer("gia_tri").notNull().default(0),
  mucTran: integer("muc_tran"),
  donToiThieu: integer("don_toi_thieu"),
  batDau: integer("bat_dau", { mode: "timestamp" }),
  ketThuc: integer("ket_thuc", { mode: "timestamp" }),
  tongLuotToiDa: integer("tong_luot_toi_da"),
  moiSdtMotLan: integer("moi_sdt_mot_lan", { mode: "boolean" }).notNull().default(false),
  trangThai: text("trang_thai").$type<"bat" | "tat">().notNull().default("bat"),
  /** Số đơn chưa huỷ đang dùng mã. */
  daDung: integer("da_dung").notNull().default(0),
  taoLuc: taoLuc(),
  capNhatLuc: capNhatLuc(),
});

/** Sổ địa chỉ của Tài khoản khách (mục 3.3): nhiều địa chỉ, đúng một mặc định. */
export const soDiaChi = sqliteTable(
  "so_dia_chi",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    nguoiNhan: text("nguoi_nhan").notNull(),
    sdt: text("sdt").notNull(),
    tinhMa: text("tinh_ma").notNull(),
    tinhTen: text("tinh_ten").notNull(),
    xaMa: text("xa_ma").notNull(),
    xaTen: text("xa_ten").notNull(),
    diaChiChiTiet: text("dia_chi_chi_tiet").notNull(),
    macDinh: integer("mac_dinh", { mode: "boolean" }).notNull().default(false),
    taoLuc: taoLuc(),
    capNhatLuc: capNhatLuc(),
  },
  (t) => [index("so_dia_chi_user_idx").on(t.userId)],
);

/**
 * Lượt dùng cho giới hạn tần suất (mục 17.5): mỗi dòng là một lần dùng của một khoá
 * (vd. `otp-email:a@b.vn`, `dat-don-ip:1.2.3.4`). Lưu trong DB vì hàm serverless không giữ bộ nhớ.
 */
export const luotTanSuat = sqliteTable(
  "luot_tan_suat",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    khoa: text("khoa").notNull(),
    luc: integer("luc", { mode: "timestamp_ms" }).notNull(),
  },
  (t) => [index("luot_tan_suat_khoa_luc_idx").on(t.khoa, t.luc)],
);

/**
 * Xác minh 2 bước bằng app TOTP của admin (mục 8). `batLuc` null = đang cài (chưa nhập mã xác nhận).
 * Khoá TOTP được mã hoá (AES-256-GCM); mã dự phòng chỉ lưu bản băm SHA-256, dùng một lần.
 */
export const xacMinhHaiBuoc = sqliteTable("xac_minh_hai_buoc", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  khoaMaHoa: text("khoa_ma_hoa").notNull(),
  maDuPhong: text("ma_du_phong", { mode: "json" }).$type<string[]>().notNull().default([]),
  /** Bước TOTP đã dùng gần nhất: không nhận lại mã của bước này hay bước cũ hơn. */
  buocCuoi: integer("buoc_cuoi").notNull().default(-1),
  batLuc: integer("bat_luc", { mode: "timestamp" }),
  taoLuc: taoLuc(),
});

export type LyDoTonKho = "nhap_hang" | "kiem_ke" | "hong" | "don_hang" | "huy_don";

/**
 * Nhật ký tồn kho (mục 3.3): mỗi lần tồn kho của một Quy cách đổi. `don_hang`/`huy_don` do đặt
 * và huỷ đơn (có donId); `nhap_hang`/`kiem_ke`/`hong` do admin điều chỉnh ở trang Tồn kho.
 */
export const nhatKyTonKho = sqliteTable(
  "nhat_ky_ton_kho",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    quyCachId: integer("quy_cach_id")
      .notNull()
      .references(() => quyCach.id, { onDelete: "cascade" }),
    thoiDiem: integer("thoi_diem", { mode: "timestamp" }).notNull(),
    /** `admin:<id>` | `khach` | `he_thong` (giống nhật ký đơn). */
    nguoiLam: text("nguoi_lam").notNull(),
    soCu: integer("so_cu").notNull(),
    soMoi: integer("so_moi").notNull(),
    lyDo: text("ly_do").$type<LyDoTonKho>().notNull(),
    donId: integer("don_id").references(() => donHang.id, { onDelete: "set null" }),
    ghiChu: text("ghi_chu"),
  },
  (t) => [index("nhat_ky_ton_kho_qc_idx").on(t.quyCachId, t.thoiDiem)],
);

// ---------------------------------------------------------------------------
// Hội thoại (chat trên web, ticket 20)
// ---------------------------------------------------------------------------

/**
 * Hội thoại giữa một Khách hàng và Cửa hàng. Khách nhận diện bằng mã ngẫu nhiên trong cookie
 * (chỉ lưu bản băm SHA-256); khách đã đăng nhập thì gắn `userId` để xem lại ở thiết bị khác.
 */
export const hoiThoai = sqliteTable(
  "hoi_thoai",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    maBam: text("ma_bam").notNull().unique(),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    /** SĐT hoặc email khách để lại cho Cửa hàng liên hệ (tuỳ chọn). */
    lienHe: text("lien_he"),
    tinCuoiLuc: integer("tin_cuoi_luc", { mode: "timestamp" }).notNull(),
    /** Id tin của khách mới nhất mà Admin đã xem (0 = chưa xem tin nào). Khách thấy "Đã xem" theo mốc này. */
    adminDaXemDen: integer("admin_da_xem_den").notNull().default(0),
    taoLuc: taoLuc(),
  },
  (t) => [index("hoi_thoai_user_idx").on(t.userId), index("hoi_thoai_tin_cuoi_idx").on(t.tinCuoiLuc)],
);

export type NguoiGuiTin = "khach" | "cua_hang";

export const tinNhan = sqliteTable(
  "tin_nhan",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    hoiThoaiId: integer("hoi_thoai_id")
      .notNull()
      .references(() => hoiThoai.id, { onDelete: "cascade" }),
    tu: text("tu").$type<NguoiGuiTin>().notNull(),
    noiDung: text("noi_dung").notNull(),
    luc: integer("luc", { mode: "timestamp" }).notNull(),
  },
  (t) => [index("tin_nhan_hoi_thoai_idx").on(t.hoiThoaiId, t.id)],
);
