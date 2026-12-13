"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Children, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Dải thẻ cuộn ngang: vuốt được, kèm nút ‹ › và chấm vị trí cho người không vuốt được
 * (chuột, chế độ điện thoại của DevTools, bàn phím). Mỗi phần tử con là một thẻ.
 * `theoTrang` (máy tính, thấy nhiều thẻ cùng lúc): mỗi lần bấm trượt gần một khung nhìn,
 * nút ẩn khi đã tới mép (cả hai cùng ẩn nếu thẻ vừa đủ chỗ), không có chấm vị trí.
 */
export function DaiTruot({
  children,
  ten,
  className,
  doCaoNut = "top-1/2",
  theoTrang = false,
}: {
  children: React.ReactNode;
  /** Tên dải cho trình đọc màn hình, ví dụ "Hộp quà". */
  ten: string;
  className?: string;
  /** Vị trí dọc của nút ‹ ›, mặc định giữa dải. */
  doCaoNut?: string;
  theoTrang?: boolean;
}) {
  const dai = useRef<HTMLDivElement>(null);
  const nutTruoc = useRef<HTMLButtonElement>(null);
  const nutSau = useRef<HTMLButtonElement>(null);
  const [dangXem, setDangXem] = useState(0);
  // Thẻ đang trượt tới sau khi bấm nút: bấm liên tiếp khi dải còn trượt vẫn đi tiếp từ đây.
  const dich = useRef<number | null>(null);
  const soThe = Children.count(children);
  // Chế độ theoTrang: dải đang ở mép trái/phải. Trước khi đo coi như ở cả hai mép (chưa hiện nút).
  const [mep, setMep] = useState({ dau: true, cuoi: true });
  const dichPx = useRef<number | null>(null);

  function doMep(el: HTMLDivElement) {
    const dau = el.scrollLeft <= 1;
    const cuoi = el.scrollLeft >= el.scrollWidth - el.clientWidth - 1;
    setMep((m) => (m.dau === dau && m.cuoi === cuoi ? m : { dau, cuoi }));
  }

  useEffect(() => {
    const el = dai.current;
    if (!theoTrang || !el) return;
    doMep(el);
    const quanSat = new ResizeObserver(() => doMep(el));
    quanSat.observe(el);
    const hetTruot = () => (dichPx.current = null);
    el.addEventListener("scrollend", hetTruot);
    return () => {
      quanSat.disconnect();
      el.removeEventListener("scrollend", hetTruot);
    };
  }, [theoTrang]);

  function denTrang(huong: 1 | -1) {
    const el = dai.current;
    if (!el) return;
    const toiDa = el.scrollWidth - el.clientWidth;
    // Bấm liên tiếp khi dải còn trượt thì đi tiếp từ đích trước, không từ vị trí đang trượt dở.
    const dich = Math.min(Math.max((dichPx.current ?? el.scrollLeft) + huong * el.clientWidth * 0.8, 0), toiDa);
    dichPx.current = dich;
    const dangFocus = document.activeElement;
    if (dich <= 1 && dangFocus === nutTruoc.current) nutSau.current?.focus();
    if (dich >= toiDa - 1 && dangFocus === nutSau.current) nutTruoc.current?.focus();
    const giam = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: dich, behavior: giam ? "auto" : "smooth" });
  }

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
    // Tới đầu/cuối thì nút đang bấm bị ẩn (disabled): chuyển focus sang nút bên kia trước,
    // để người dùng bàn phím không bị rơi focus về đầu trang (WCAG 2.4.3).
    const dangFocus = document.activeElement;
    if (i === 0 && dangFocus === nutTruoc.current) nutSau.current?.focus();
    if (i === soThe - 1 && dangFocus === nutSau.current) nutTruoc.current?.focus();
    setDangXem(i);
    const giam = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: the.offsetLeft - (el.clientWidth - the.offsetWidth) / 2, behavior: giam ? "auto" : "smooth" });
  }

  const nut = cn(
    "absolute -translate-y-1/2 grid place-items-center text-navy ring-1 ring-navy/10 transition-opacity motion-reduce:transition-none disabled:pointer-events-none disabled:opacity-0 focus-visible:outline-2 focus-visible:outline-son-mai",
    theoTrang
      ? "h-24 w-12 rounded-md bg-white/90 shadow-md hover:bg-white"
      : "size-11 rounded-full bg-white/60 backdrop-blur-sm hover:bg-white/80",
  );

  return (
    <div role="region" aria-roledescription="dải trượt" aria-label={ten} className="relative">
      <div
        ref={dai}
        className={cn("no-scrollbar relative flex snap-x snap-mandatory overflow-x-auto", className)}
        onScroll={(e) => {
          if (theoTrang) return doMep(e.currentTarget);
          const gan = theGanGiuaNhat(e.currentTarget);
          if (dich.current !== null) {
            if (gan === dich.current) dich.current = null;
            return;
          }
          setDangXem(gan);
        }}
        // Người dùng tự vuốt/cuộn thì bỏ đích của nút.
        onPointerDown={() => (dich.current = dichPx.current = null)}
        onWheel={() => (dich.current = dichPx.current = null)}
      >
        {children}
      </div>
      {theoTrang && soThe > 1 && (
        <>
          <button
            ref={nutTruoc}
            type="button"
            aria-label={`${ten} trước`}
            disabled={mep.dau}
            onClick={() => denTrang(-1)}
            className={cn(nut, doCaoNut, "left-2")}
          >
            <ChevronLeft aria-hidden className="size-6" />
          </button>
          <button
            ref={nutSau}
            type="button"
            aria-label={`${ten} sau`}
            disabled={mep.cuoi}
            onClick={() => denTrang(1)}
            className={cn(nut, doCaoNut, "right-2")}
          >
            <ChevronRight aria-hidden className="size-6" />
          </button>
        </>
      )}
      {!theoTrang && soThe > 1 && (
        <>
          <button
            ref={nutTruoc}
            type="button"
            aria-label={`${ten} trước`}
            disabled={dangXem === 0}
            onClick={() => den(-1)}
            className={cn(nut, doCaoNut, "left-2")}
          >
            <ChevronLeft aria-hidden className="size-5" />
          </button>
          <button
            ref={nutSau}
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
          {/* Chấm vị trí: chỉ đổi màu và phóng to bằng transform (không đổi bề ngang), tắt chuyển động khi được yêu cầu. */}
          <div aria-hidden className="mt-3 flex justify-center gap-2">
            {Array.from({ length: soThe }, (_, i) => (
              <span
                key={i}
                className={cn(
                  "size-1.5 rounded-full transition-[transform,background-color] duration-200 motion-reduce:transition-none",
                  i === dangXem ? "scale-150 bg-son-mai" : "bg-stone-400",
                )}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
