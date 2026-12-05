"use client";

import { moNganKeo, tongSoLuong, useGio } from "@/lib/gio/kho-gio";

/** Máy tính: nút "Giỏ · N" trên header, mở ngăn kéo giỏ. */
export function NutGioHeader() {
  const n = tongSoLuong(useGio());
  return (
    <button type="button" onClick={() => moNganKeo(true)} aria-label={`Giỏ · ${n} sản phẩm`} aria-haspopup="dialog" className="hover:underline">
      Giỏ · {n}
    </button>
  );
}

/** Điện thoại: số trên tab Giỏ. */
export function HuyHieuGio() {
  const n = tongSoLuong(useGio());
  if (n === 0) return null;
  return (
    <span className="absolute -top-1.5 -right-3 h-4 min-w-4 rounded-full bg-gold px-1 text-center text-[10px] leading-4 font-semibold text-navy">
      {n}
      <span className="sr-only"> sản phẩm trong giỏ</span>
    </span>
  );
}
