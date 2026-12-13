"use client";

import { ShoppingBag } from "lucide-react";
import { moNganKeo, tongSoLuong, useGio, useLanThem } from "@/lib/gio/kho-gio";
import { cn } from "@/lib/utils";

/**
 * Máy tính: nút giỏ trên header, mở ngăn kéo giỏ. Là nút tròn vàng đồng icon xanh than
 * (7.6:1) để nổi hơn các mục chữ kem bên cạnh; số đếm đè góc nên nút không rộng ra khi có hàng.
 * Không kèm chữ "Giỏ": header giới hạn max-w-6xl, từ 1280px thêm chữ sẽ đè tên cửa hàng ở giữa.
 * Số đếm nảy một lần mỗi khi thêm vào giỏ (key đổi → phần tử dựng lại → chạy lại animation).
 */
export function NutGioHeader() {
  const n = tongSoLuong(useGio());
  const lanThem = useLanThem();
  return (
    <button
      type="button"
      onClick={() => moNganKeo(true)}
      aria-label={`Giỏ · ${n} sản phẩm`}
      aria-haspopup="dialog"
      className="relative grid size-9 place-items-center rounded-full bg-gold text-navy hover:brightness-110"
    >
      <ShoppingBag aria-hidden className="size-4.5" strokeWidth={2} />
      {n > 0 && (
        <span
          key={lanThem}
          aria-hidden
          className={cn(
            "absolute -top-1.5 -right-2 h-4.5 min-w-4.5 rounded-full bg-navy px-1 text-center text-[11px] leading-4.5 font-bold text-gold ring-2 ring-son-mai",
            lanThem > 0 && "motion-safe:animate-nay",
          )}
        >
          {n}
        </span>
      )}
    </button>
  );
}

/** Điện thoại: số trên tab Giỏ, to hơn số thường và nảy một lần mỗi khi thêm vào giỏ. */
export function HuyHieuGio() {
  const n = tongSoLuong(useGio());
  const lanThem = useLanThem();
  if (n === 0) return null;
  return (
    <span
      key={lanThem}
      className={cn(
        "absolute -top-2 -right-3.5 h-4.5 min-w-4.5 rounded-full bg-gold px-1 text-center text-[11px] leading-4.5 font-bold text-navy ring-2 ring-son-mai",
        lanThem > 0 && "motion-safe:animate-nay",
      )}
    >
      {n}
      <span className="sr-only"> sản phẩm trong giỏ</span>
    </span>
  );
}
