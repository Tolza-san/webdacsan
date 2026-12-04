import type { TrangChinhSach } from "@/lib/chinh-sach";
import type { Mien } from "@/lib/dia-gioi";
import type { TrangThaiBan } from "../schema";

/**
 * Kiểu của dữ liệu mẫu cho `db:seed`. Tham chiếu giữa các bản ghi dùng slug (không dùng id),
 * hàm seed tự tra id khi chèn. Tiền là số nguyên VND, cân nặng là gram nguyên.
 */

export type AnhMau = { url: string; alt: string };

export type DanhMucMau = { slug: string; ten: string; thuTu: number };

export type DiaDanhMau = {
  slug: string;
  ten: string;
  mien: Mien;
  moTaNgan: string;
  /** Markdown cơ bản, vài đoạn. */
  gioiThieu: string;
  /** Ảnh bìa 16:9. */
  anhBia: string;
  thuTu: number;
};

export type NhanMau = {
  tenHangHoa: string;
  thanhPhan: string;
  xuatXu: string;
  donViChiuTrachNhiem: string;
  diaChiDonVi: string;
  hanSuDung: string;
  huongDanSuDung: string;
  huongDanBaoQuan: string;
  canhBao?: string;
  thongTinDinhDuong?: string;
  soTuCongBo?: string;
};

export type QuyCachMau = {
  slug: string;
  ten: string;
  khoiLuongTinh: string;
  giaBan: number;
  giaGoc?: number;
  canNangGram: number;
  tonKho: number;
  trangThai?: TrangThaiBan;
  anh?: string;
};

export type DacSanMau = {
  slug: string;
  ten: string;
  /** slug của Địa danh. */
  diaDanh: string;
  /** slug của Danh mục. */
  danhMuc: string;
  cauChuyen: string;
  trangThai: TrangThaiBan;
  thuTu: number;
  nhan: NhanMau;
  /** Ảnh đầu là ảnh đại diện (4:5); nên có một ảnh nhãn. */
  anh: AnhMau[];
  quyCach: QuyCachMau[];
};

export type HopQuaMau = {
  slug: string;
  ten: string;
  moTa: string;
  phanTramGiam: number;
  canNangVoGram: number;
  trangThai: TrangThaiBan;
  noiBat: boolean;
  anh: AnhMau[];
  thanhPhan: { dacSan: string; quyCach: string; soLuong: number }[];
};

export type DuLieuMau = {
  danhMuc: DanhMucMau[];
  diaDanh: DiaDanhMau[];
  dacSan: DacSanMau[];
  hopQua: HopQuaMau[];
};

/** Nội dung Markdown của Phiên bản chính sách v1 cho từng trang. */
export type ChinhSachMau = Record<TrangChinhSach, string>;
