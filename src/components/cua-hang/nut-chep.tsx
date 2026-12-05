"use client";

import { useState } from "react";

/** Nút "Chép" cho Số tiền / Nội dung / Số tài khoản (mục 5.5). */
export function NutChep({ giaTri, nhan }: { giaTri: string; nhan: string }) {
  const [daChep, setDaChep] = useState(false);
  return (
    <button
      type="button"
      aria-label={`Chép ${nhan}`}
      onClick={async () => {
        await navigator.clipboard.writeText(giaTri);
        setDaChep(true);
        setTimeout(() => setDaChep(false), 2_000);
      }}
      className="shrink-0 border border-son-mai px-3 py-1 text-sm hover:bg-son-mai/5"
    >
      <span aria-live="polite">{daChep ? "Đã chép" : "Chép"}</span>
    </button>
  );
}
