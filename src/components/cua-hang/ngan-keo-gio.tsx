"use client";

import { useEffect, useRef } from "react";
import { moNganKeo, tongSoLuong, useGio, useNganKeo } from "@/lib/gio/kho-gio";
import { NoiDungGio } from "./noi-dung-gio";

/** Máy tính (C): ngăn kéo giỏ trượt từ phải, dùng <dialog> gốc (bẫy focus, Esc để đóng). */
export function NganKeoGio({ nguongMienPhi }: { nguongMienPhi: number | null }) {
  const mo = useNganKeo();
  const n = tongSoLuong(useGio());
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (mo && !d.open) d.showModal();
    if (!mo && d.open) d.close();
  }, [mo]);

  return (
    <dialog
      ref={ref}
      aria-label="Giỏ quà"
      onClose={() => moNganKeo(false)}
      onClick={(e) => e.target === e.currentTarget && moNganKeo(false)}
      className="m-0 ml-auto h-dvh max-h-dvh w-full max-w-md bg-cream p-0 text-navy backdrop:bg-black/40"
    >
      {mo && (
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-stone-200 p-5">
            <h2 className="font-heading text-2xl">Giỏ quà ({n})</h2>
            <button type="button" aria-label="Đóng giỏ" onClick={() => moNganKeo(false)} className="-mr-2 inline-flex size-11 items-center justify-center text-2xl">
              ×
            </button>
          </div>
          <div className="flex flex-1 flex-col overflow-y-auto p-5">
            <NoiDungGio nguongMienPhi={nguongMienPhi} />
          </div>
        </div>
      )}
    </dialog>
  );
}
