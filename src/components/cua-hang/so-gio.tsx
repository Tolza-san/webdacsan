"use client";

import { ShoppingBag } from "lucide-react";
import { moNganKeo, tongSoLuong, useGio } from "@/lib/gio/kho-gio";

/** Máy tính: nút giỏ (icon + số) trên header, mở ngăn kéo giỏ. */
export function NutGioHeader() {
  const n = tongSoLuong(useGio());
  return (
    <button
      type="button"
      onClick={() => moNganKeo(true)}
      aria-label={`Giỏ · ${n} sản phẩm`}
      aria-haspopup="dialog"
      className="relative -m-2 p-2 hover:text-gold"
    >
      <ShoppingBag aria-hidden className="size-5" strokeWidth={1.75} />
      {n > 0 && (
        <span
          aria-hidden
          className="absolute top-0 -right-1 h-4 min-w-4 rounded-full bg-gold px-1 text-center text-[10px] leading-4 font-semibold text-navy"
        >
          {n}
        </span>
      )}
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
