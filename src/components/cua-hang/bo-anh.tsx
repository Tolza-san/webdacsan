"use client";

import { X } from "lucide-react";
import Image from "next/image";
import { useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Anh } from "./anh";

/**
 * Ảnh trang Đặc sản trên điện thoại (mục 11.2): khung 4:3, vuốt ngang xem mọi ảnh (gồm ảnh nhãn),
 * chạm để xem cả tấm vì khung 4:3 cắt bớt ảnh gốc 4:5.
 */
export function BoAnh({ anh, className }: { anh: { url: string; alt: string }[]; className?: string }) {
  const [dangXem, setDangXem] = useState(0);
  const [anhMo, setAnhMo] = useState<number | null>(null);
  const hop = useRef<HTMLDialogElement>(null);
  const moRong = anhMo === null ? undefined : anh[anhMo];

  return (
    <div role="region" aria-roledescription="bộ ảnh" aria-label="Ảnh sản phẩm" className={cn("relative", className)}>
      <div
        className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        onScroll={(e) => setDangXem(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
      >
        {anh.map((a, i) => (
          <button
            key={a.url}
            type="button"
            aria-label={`Ảnh ${i + 1}/${anh.length}, xem cả ảnh: ${a.alt}`}
            onClick={() => {
              setAnhMo(i);
              hop.current?.showModal();
            }}
            className="w-full shrink-0 snap-center focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-son-mai"
          >
            <Anh src={a.url} alt="" co="lon" uuTien={i === 0} className="aspect-[4/3]" />
          </button>
        ))}
      </div>
      {anh.length > 1 && (
        <span aria-hidden className="pointer-events-none absolute top-3 right-3 rounded-full bg-black/65 px-2.5 py-1 text-xs text-white">
          {dangXem + 1}/{anh.length}
        </span>
      )}
      <dialog
        ref={hop}
        aria-label="Ảnh phóng to"
        onClose={() => setAnhMo(null)}
        className="m-0 h-dvh max-h-none w-screen max-w-none bg-black"
      >
        {/* Chỉ tải ảnh lớn khi mở. */}
        {moRong && (
          <Image
            src={moRong.url}
            alt={moRong.alt}
            fill
            sizes="(min-width: 768px) 50vw, 100vw"
            unoptimized={moRong.url.endsWith(".svg")}
            className="object-contain"
          />
        )}
        <button
          type="button"
          aria-label="Đóng"
          onClick={() => hop.current?.close()}
          className="fixed top-3 right-3 rounded-full bg-white p-3 text-navy"
        >
          <X aria-hidden className="size-5" />
        </button>
      </dialog>
    </div>
  );
}
