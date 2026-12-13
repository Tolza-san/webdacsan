"use client";

import Link from "next/link";
import { useState } from "react";
import type { DongGio } from "@/lib/dat-don/dong-gio";
import { moNganKeo, themVaoGio } from "@/lib/gio/kho-gio";
import { cn } from "@/lib/utils";

/**
 * Thêm vào giỏ. Máy tính: mở ngăn kéo giỏ. Điện thoại: hiện dòng "Đã thêm · Xem giỏ"
 * (giỏ là một trang riêng ở tab Giỏ, mục 11.2).
 */
export function NutThemVaoGio({
  dong,
  disabled,
  children,
  className,
}: {
  dong: DongGio;
  disabled?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  // Đếm số lần thêm để nội dung vùng thông báo đổi mỗi lần, trình đọc màn hình đọc lại (WCAG 4.1.3).
  const [lanThem, setLanThem] = useState(0);
  return (
    <div className={cn("flex flex-col", className)}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          themVaoGio(dong);
          if (window.matchMedia("(min-width: 768px)").matches) moNganKeo(true);
          else setLanThem((n) => n + 1);
        }}
        className="h-full min-h-11 w-full rounded-[inherit] bg-son-mai px-7 tracking-wide text-[#f1e3c6] disabled:bg-stone-300 disabled:text-stone-800"
      >
        {children}
      </button>
      {/* Vùng thông báo luôn có mặt (chỉ đổi nội dung) để chắc chắn được đọc. */}
      <p role="status" className="text-center text-sm not-empty:mt-2 md:hidden">
        {lanThem > 0 && (
          <>
            {lanThem > 1 ? `Đã thêm vào giỏ (lần ${lanThem})` : "Đã thêm vào giỏ"} ·{" "}
            <Link href="/gio-hang" className="underline">
              Xem giỏ
            </Link>
          </>
        )}
      </p>
    </div>
  );
}
