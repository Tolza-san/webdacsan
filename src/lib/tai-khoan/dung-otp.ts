"use client";

import { useEffect, useState } from "react";

/** Mã lỗi server trả khi vượt giới hạn gửi OTP (khớp MA_LOI_GIOI_HAN_OTP ở lib/auth.ts). */
const MA_LOI_GIOI_HAN_OTP = "GIOI_HAN_OTP";

/** "Gửi lại mã" chờ 60 giây (mục 8). */
export const CHO_GUI_LAI_GIAY = 60;

/** Đếm ngược tới mốc `den` (ms), trả số giây còn lại; 0 là đã hết. */
export function useDemNguoc(den: number | null): number {
  const [bayGio, setBayGio] = useState(() => Date.now());
  useEffect(() => {
    if (den === null) return;
    const id = setInterval(() => setBayGio(Date.now()), 1000);
    return () => clearInterval(id);
  }, [den]);
  // bayGio có thể cũ tới 1 giây lúc vừa đặt mốc: chặn trên để không hiện quá 60.
  return den === null ? 0 : Math.min(CHO_GUI_LAI_GIAY, Math.max(0, Math.ceil((den - bayGio) / 1000)));
}

/** Thông báo cho lỗi gửi mã: lỗi giới hạn của cửa hàng có câu riêng (kèm thời gian chờ). */
export function thongBaoLoiGuiMa(error: { status: number; code?: string; message?: string }): string {
  if (error.code === MA_LOI_GIOI_HAN_OTP && error.message) return error.message;
  if (error.status === 429) return "Bạn yêu cầu mã quá nhanh. Vui lòng chờ khoảng 1 phút rồi thử lại.";
  return "Không gửi được mã. Vui lòng kiểm tra email và thử lại.";
}
