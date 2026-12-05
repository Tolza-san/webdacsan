/**
 * Dữ liệu đầu vào của các mẫu email (mục 9.2). Đã định dạng sẵn những gì phụ thuộc
 * cấu hình (link tuyệt đối, tên Vùng giao); tiền vẫn là số nguyên VND, thời gian là Date (UTC).
 */

export type ThongTinCuaHang = {
  ten: string;
  khauHieu: string;
  phapLy: { tenChuThe: string; diaChi: string; mst: string; sdt: string; email: string };
};

export type DongEmail = {
  ten: string;
  tenQuyCach: string | null;
  donGia: number;
  soLuong: number;
  thanhTien: number;
  /** Với Hộp quà: các thành phần. */
  thanhPhan: { ten: string; quyCach: string; soLuong: number }[] | null;
};

export type DuLieuEmailDon = {
  cuaHang: ThongTinCuaHang;
  don: {
    maDon: string;
    /** Link tuyệt đối tới /don-hang/<token>. */
    linkDon: string;
    phuongThuc: "cod" | "vietqr";
    taoLuc: Date;
    dong: DongEmail[];
    tienHang: number;
    maGiamGia: string | null;
    tienGiam: number;
    phiShip: number;
    /** "Nội tỉnh" | "Nội miền" | "Liên miền" */
    vungGiaoTen: string;
    /** Ví dụ "1,32kg". */
    canNangTinhPhi: string;
    tongTien: number;
    nguoiNhan: { hoTen: string; sdt: string; email: string; diaChi: string; ghiChu: string | null };
    /** Chỉ với VietQR chưa trả (bước 6). */
    vietqr: {
      anhQrUrl: string;
      soTien: number;
      noiDung: string;
      soTaiKhoan: string;
      tenNganHang: string;
      chuTaiKhoan: string;
      hanThanhToan: Date;
    } | null;
  };
  /** Đúng các Phiên bản chính sách khách đã đồng ý, link tuyệt đối tới bản đó. */
  chinhSach: { tieuDe: string; soPhienBan: number; url: string }[];
  /** Link tuyệt đối tới trang Giải quyết khiếu nại. */
  linkKhieuNai: string;
};

export type EmailDaDung = { tieuDe: string; html: string; text: string };

export type DuLieuEmailDangGiao = {
  cuaHang: ThongTinCuaHang;
  maDon: string;
  /** Link tuyệt đối tới /don-hang/<token>. */
  linkDon: string;
  hangVanChuyen: string;
  maVanDon: string;
  /** Link tra cứu của hãng; null khi hãng "Khác" hoặc không có link. */
  linkTraCuu: string | null;
};

export type DuLieuEmailDaHuy = {
  cuaHang: ThongTinCuaHang;
  maDon: string;
  /** Link tuyệt đối tới /don-hang/<token>. */
  linkDon: string;
  lyDo: string;
  daThanhToan: boolean;
  /** Link "Đặt lại" (huỷ do quá hạn thanh toán); null thì không hiện nút. */
  nutDatLai: string | null;
};

export type DuLieuEmailDaNhanThanhToan = {
  cuaHang: ThongTinCuaHang;
  maDon: string;
  /** Link tuyệt đối tới /don-hang/<token>. */
  linkDon: string;
  /** Số tiền đã nhận, VND. */
  soTien: number;
};

export type DuLieuEmailDaGiao = {
  cuaHang: ThongTinCuaHang;
  maDon: string;
  /** Link tuyệt đối tới /don-hang/<token>. */
  linkDon: string;
  /** Link tuyệt đối tới trang chính sách Đổi trả & hoàn tiền. */
  linkDoiTra: string;
  /** Link tuyệt đối tới trang Giải quyết khiếu nại. */
  linkKhieuNai: string;
};

export type DuLieuEmailDaHoanTien = {
  cuaHang: ThongTinCuaHang;
  maDon: string;
  /** Link tuyệt đối tới /don-hang/<token>. */
  linkDon: string;
  /** Số tiền đã hoàn, VND. */
  soTien: number;
};

/** Email tổng kết cuối ngày gửi admin ([P2] mục 9.1). Không có dữ liệu cá nhân của khách. */
export type DuLieuEmailTongKetNgay = {
  cuaHang: ThongTinCuaHang;
  /** Ngày được tổng kết theo giờ Việt Nam, dạng "dd/mm/yyyy". */
  ngay: string;
  soDonMoi: number;
  doanhThu: { tien: number; soDon: number };
  viecCanXuLy: { choXacNhan: number; dangChuanBi: number; canKiemTra: number; giaoDichChuaKhop: number; choHoanTien: number };
  /** Ngưỡng tồn kho đang cấu hình. */
  nguongSapHet: number;
  sapHetHang: { dacSanTen: string; quyCachTen: string; tonKho: number }[];
  /** Link tuyệt đối tới /admin. */
  linkAdmin: string;
};
