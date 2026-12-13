"use client";

import { useEffect, useRef } from "react";

/**
 * Trang Tìm kiếm: điền từ khoá của URL vào ô tìm kiếm (ô nằm ngoài phần kết quả nên không biết từ khoá),
 * và ghi câu báo số kết quả vào vùng thông báo cố định `idThongBao` (cũng nằm ngoài phần kết quả).
 *
 * Không ghi đè chữ khách đang gõ dở: ô đã có chữ khác với từ khoá lần trước ta điền, và (lần đầu, khi
 * khách gõ trước lúc kết quả tới) hoặc ô đang được focus. Ô không focus thì luôn theo URL (Back/Forward,
 * tìm từ ô trên header). Chưa có từ khoá thì focus sẵn.
 *
 * Vùng thông báo phải có sẵn trên trang từ trước: vùng live mới chèn cùng nội dung thì trình đọc màn hình
 * không đọc. Xoá rồi mới ghi để câu giống lần trước (tìm lại cùng từ) vẫn được đọc.
 */
export function DongBoTuKhoa({
  idO,
  tuKhoa,
  idThongBao,
  thongBao,
}: {
  idO: string;
  tuKhoa: string;
  idThongBao: string;
  thongBao: string;
}) {
  // Từ khoá ta điền vào ô lần trước; null = chưa điền lần nào.
  const daDien = useRef<string | null>(null);

  useEffect(() => {
    const o = document.getElementById(idO);
    if (!(o instanceof HTMLInputElement)) return;
    const dangGoDo = o.value !== "" && o.value !== daDien.current && (daDien.current === null || document.activeElement === o);
    if (!dangGoDo) o.value = tuKhoa;
    daDien.current = tuKhoa;
    if (!tuKhoa && document.activeElement !== o) o.focus();
  }, [idO, tuKhoa]);

  useEffect(() => {
    const vung = document.getElementById(idThongBao);
    if (!vung) return;
    vung.textContent = "";
    const hen = setTimeout(() => (vung.textContent = thongBao), 150);
    return () => clearTimeout(hen);
  }, [idThongBao, thongBao, tuKhoa]);

  return null;
}
