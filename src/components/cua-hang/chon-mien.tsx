"use client";

import { useState } from "react";
import type { Mien } from "@/lib/dia-gioi";
import { cn } from "@/lib/utils";

const NHAN: Record<Mien, string> = { bac: "Bắc", trung: "Trung", nam: "Nam" };

/** Điện thoại (M2): nhóm nút bật/tắt Bắc | Trung | Nam; mỗi miền là một khối đã dựng sẵn ở server. */
export function ChonMien({ khoi }: { khoi: Record<Mien, React.ReactNode> }) {
  const [mien, setMien] = useState<Mien>("bac");
  return (
    <section aria-label="Địa danh theo miền">
      <div role="group" aria-label="Chọn miền" className="mx-4 mt-3 grid grid-cols-3 rounded-full bg-cream-deep p-1 text-sm">
        {(Object.keys(NHAN) as Mien[]).map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={mien === m}
            onClick={() => setMien(m)}
            className={cn("min-h-11 rounded-full", mien === m && "bg-son-mai text-white")}
          >
            {NHAN[m]}
          </button>
        ))}
      </div>
      <div className="mt-4 px-4">{khoi[mien]}</div>
    </section>
  );
}
