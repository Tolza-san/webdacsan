import type { KetQuaDoiSoat, TrangThaiDon, TrangThaiThanhToan } from "@/db/schema";

/** Nhãn tiếng Việt của trạng thái (theo GLOSSARY.md). */
export const TEN_TRANG_THAI_DON: Record<TrangThaiDon, string> = {
  cho_xac_nhan: "Chờ xác nhận",
  dang_chuan_bi: "Đang chuẩn bị",
  dang_giao: "Đang giao",
  da_giao: "Đã giao",
  da_huy: "Đã huỷ",
};

export const TEN_TRANG_THAI_THANH_TOAN: Record<TrangThaiThanhToan, string> = {
  chua_thanh_toan: "Chưa thanh toán",
  da_thanh_toan: "Đã thanh toán",
  da_hoan_tien: "Đã hoàn tiền",
};

export const TEN_PHUONG_THUC = { cod: "Thanh toán khi nhận hàng (COD)", vietqr: "Chuyển khoản VietQR" } as const;

/** Kết quả đối soát của Giao dịch chuyển khoản (mục 6.2). */
export const TEN_KET_QUA_DOI_SOAT: Record<KetQuaDoiSoat, string> = {
  tu_xac_nhan: "Đã xác nhận",
  can_kiem_tra: "Cần kiểm tra",
  chua_khop: "Chưa khớp",
  trung: "Trùng",
};
