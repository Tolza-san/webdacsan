"use client";

import { useEffect, useRef } from "react";

/**
 * Trang Tìm kiếm: điền từ khoá của URL vào ô tìm kiếm (ô nằm ngoài phần kết quả nên không biết từ khoá).
 * Lần đầu, nếu khách đã kịp gõ trước khi kết quả tới thì giữ chữ của khách. Chưa có từ khoá thì focus sẵn.
 */
export function DongBoTuKhoa({ idO, tuKhoa }: { idO: string; tuKhoa: string }) {
  const lanDau = useRef(true);
  useEffect(() => {
    const o = document.getElementById(idO);
    if (!(o instanceof HTMLInputElement)) return;
    const daGo = lanDau.current && o.value !== "";
    lanDau.current = false;
    if (!daGo) o.value = tuKhoa;
    if (!tuKhoa && document.activeElement !== o) o.focus();
  }, [idO, tuKhoa]);
  return null;
}
