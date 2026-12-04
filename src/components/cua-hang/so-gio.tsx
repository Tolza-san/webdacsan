"use client";

import { moNganKeo, tongSoLuong, useGio } from "@/lib/gio/kho-gio";

/** Máy tính: nút "Giỏ · N" trên header, mở ngăn kéo giỏ. */
export function NutGioHeader() {
  const n = tongSoLuong(useGio());
  return (
    <button type="button" onClick={() => moNganKeo(true)} className="hover:underline">
      Giỏ · {n}
    </button>
  );
}

/** Điện thoại: số trên tab Giỏ. */
export function HuyHieuGio() {
  const n = tongSoLuong(useGio());
  if (n === 0) return null;
  return (
    <span className="absolute -top-1 -right-2 size-4 rounded-full bg-gold text-center text-[9px] leading-4 text-navy">
      {n}
      <span className="sr-only"> sản phẩm trong giỏ</span>
    </span>
  );
}
