"use client";

import Link from "next/link";
import { useState } from "react";
import type { DongGio } from "@/lib/dat-don/gio";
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
  const [daThem, setDaThem] = useState(false);
  return (
    <div className={cn("flex flex-col", className)}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          themVaoGio(dong);
          if (window.matchMedia("(min-width: 768px)").matches) moNganKeo(true);
          else setDaThem(true);
        }}
        className="h-full min-h-11 w-full rounded-[inherit] bg-son-mai px-7 tracking-wide text-[#f1e3c6] disabled:bg-stone-300 disabled:text-stone-800"
      >
        {children}
      </button>
      {daThem && (
        <p role="status" className="mt-2 text-center text-sm md:hidden">
          Đã thêm vào giỏ ·{" "}
          <Link href="/gio-hang" className="underline">
            Xem giỏ
          </Link>
        </p>
      )}
    </div>
  );
}
