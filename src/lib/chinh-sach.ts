/**
 * Các trang chính sách (mục 10.3 của đặc tả). Trang "Tra cứu đơn hàng" là chức năng,
 * không có Phiên bản chính sách, nên chỉ có trong danh sách link ở footer.
 */
export const TRANG_CHINH_SACH = [
  { trang: "gioi_thieu", duongDan: "/gioi-thieu", tieuDe: "Giới thiệu & liên hệ" },
  { trang: "dieu_khoan", duongDan: "/chinh-sach/dieu-khoan", tieuDe: "Điều khoản giao dịch chung" },
  { trang: "bao_mat", duongDan: "/chinh-sach/bao-mat", tieuDe: "Bảo mật dữ liệu cá nhân" },
  { trang: "van_chuyen", duongDan: "/chinh-sach/van-chuyen", tieuDe: "Chính sách vận chuyển" },
  { trang: "thanh_toan", duongDan: "/chinh-sach/thanh-toan", tieuDe: "Chính sách thanh toán" },
  { trang: "doi_tra", duongDan: "/chinh-sach/doi-tra", tieuDe: "Đổi trả & hoàn tiền" },
  { trang: "khieu_nai", duongDan: "/chinh-sach/khieu-nai", tieuDe: "Giải quyết khiếu nại" },
] as const;

export type TrangChinhSach = (typeof TRANG_CHINH_SACH)[number]["trang"];

export const LINK_FOOTER = [
  ...TRANG_CHINH_SACH.map(({ duongDan, tieuDe }) => ({ duongDan, tieuDe })),
  { duongDan: "/tra-cuu-don", tieuDe: "Tra cứu đơn hàng" },
];

/** Tìm trang theo đoạn URL sau `/chinh-sach/`. */
export function trangTheoDuongDan(duongDan: string) {
  return TRANG_CHINH_SACH.find((t) => t.duongDan === duongDan);
}

/** Độ dài tối đa nội dung một Phiên bản chính sách (dùng chung cho form admin và server). */
export const DO_DAI_TOI_DA_CHINH_SACH = 100_000;
