"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Children, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Dải thẻ cuộn ngang: vuốt được, kèm nút ‹ › và chấm vị trí cho người không vuốt được
 * (chuột, chế độ điện thoại của DevTools, bàn phím). Mỗi phần tử con là một thẻ.
 */
export function DaiTruot({
  children,
  ten,
  className,
  doCaoNut = "top-1/2",
}: {
  children: React.ReactNode;
  /** Tên dải cho trình đọc màn hình, ví dụ "Hộp quà". */
  ten: string;
  className?: string;
  /** Vị trí dọc của nút ‹ ›, mặc định giữa dải. */
  doCaoNut?: string;
}) {
  const dai = useRef<HTMLDivElement>(null);
  const [dangXem, setDangXem] = useState(0);
  // Thẻ đang trượt tới sau khi bấm nút: bấm liên tiếp khi dải còn trượt vẫn đi tiếp từ đây.
  const dich = useRef<number | null>(null);
  const soThe = Children.count(children);

  function theGanGiuaNhat(el: HTMLDivElement) {
    const giua = el.scrollLeft + el.clientWidth / 2;
    let gan = 0;
    let khoangCach = Infinity;
    Array.from(el.children).forEach((c, i) => {
      const the = c as HTMLElement;
      const d = Math.abs(the.offsetLeft + the.offsetWidth / 2 - giua);
      if (d < khoangCach) {
        khoangCach = d;
        gan = i;
      }
    });
    return gan;
  }

  function den(buoc: number) {
    const i = Math.min(Math.max((dich.current ?? dangXem) + buoc, 0), soThe - 1);
    const el = dai.current;
    const the = el?.children[i] as HTMLElement | undefined;
    if (!el || !the) return;
    dich.current = i;
    setDangXem(i);
    const giam = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: the.offsetLeft - (el.clientWidth - the.offsetWidth) / 2, behavior: giam ? "auto" : "smooth" });
  }

  const nut =
    "absolute -translate-y-1/2 grid size-11 place-items-center rounded-full bg-white/45 text-navy/70 backdrop-blur-sm transition-opacity hover:bg-white/70 hover:text-navy disabled:pointer-events-none disabled:opacity-0 focus-visible:outline-2 focus-visible:outline-son-mai";

  return (
    <div role="region" aria-roledescription="dải trượt" aria-label={ten} className="relative">
      <div
        ref={dai}
        className={cn("no-scrollbar relative flex snap-x snap-mandatory overflow-x-auto", className)}
        onScroll={(e) => {
          const gan = theGanGiuaNhat(e.currentTarget);
          if (dich.current !== null) {
            if (gan === dich.current) dich.current = null;
            return;
          }
          setDangXem(gan);
        }}
        // Người dùng tự vuốt/cuộn thì bỏ đích của nút.
        onPointerDown={() => (dich.current = null)}
        onWheel={() => (dich.current = null)}
      >
        {children}
      </div>
      {soThe > 1 && (
        <>
          <button
            type="button"
            aria-label={`${ten} trước`}
            disabled={dangXem === 0}
            onClick={() => den(-1)}
            className={cn(nut, doCaoNut, "left-2")}
          >
            <ChevronLeft aria-hidden className="size-5" />
          </button>
          <button
            type="button"
            aria-label={`${ten} sau`}
            disabled={dangXem === soThe - 1}
            onClick={() => den(1)}
            className={cn(nut, doCaoNut, "right-2")}
          >
            <ChevronRight aria-hidden className="size-5" />
          </button>
          <p aria-live="polite" className="sr-only">
            {ten} {dangXem + 1} trên {soThe}
          </p>
          <div aria-hidden className="mt-3 flex justify-center gap-1.5">
            {Array.from({ length: soThe }, (_, i) => (
              <span
                key={i}
                className={cn("h-1.5 rounded-full transition-all", i === dangXem ? "w-5 bg-son-mai" : "w-1.5 bg-stone-300")}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
