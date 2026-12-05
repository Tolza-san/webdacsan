"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { khachHuyDon } from "@/app/(cua-hang)/don-hang/[token]/hanh-dong";

/** Nút Huỷ đơn của khách, có bước xác nhận. */
export function NutHuyDon({ token }: { token: string }) {
  const router = useRouter();
  const [hoi, setHoi] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const [dangHuy, batDau] = useTransition();
  // Mở hộp xác nhận thì focus vào lựa chọn an toàn; đóng thì trả focus về nút Huỷ đơn (WCAG 2.4.3).
  const nutMo = useRef<HTMLButtonElement>(null);
  const nutKhong = useRef<HTMLButtonElement>(null);
  const daMo = useRef(false);
  useEffect(() => {
    if (hoi) nutKhong.current?.focus();
    else if (daMo.current) nutMo.current?.focus();
    daMo.current ||= hoi;
  }, [hoi]);

  if (!hoi) {
    return (
      <button ref={nutMo} type="button" onClick={() => setHoi(true)} className="px-6 py-3 text-red-800 underline">
        Huỷ đơn
      </button>
    );
  }
  return (
    <div role="alertdialog" aria-labelledby="hoi-huy" className="w-full border border-red-200 bg-red-50 p-4">
      <p id="hoi-huy">Bạn chắc chắn muốn huỷ đơn này?</p>
      <div className="mt-3 flex gap-3">
        <button
          type="button"
          disabled={dangHuy}
          onClick={() =>
            batDau(async () => {
              const kq = await khachHuyDon(token);
              if (kq.ok) router.refresh();
              else setLoi(kq.loi);
            })
          }
          className="bg-red-800 px-5 py-2 text-white disabled:opacity-60"
        >
          {dangHuy ? "Đang huỷ…" : "Huỷ đơn"}
        </button>
        <button ref={nutKhong} type="button" onClick={() => setHoi(false)} className="px-5 py-2 underline">
          Không huỷ
        </button>
      </div>
      {loi && <p role="alert" className="mt-2 text-sm text-red-800">{loi}</p>}
    </div>
  );
}
