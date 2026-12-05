"use client";

import type { TrangThaiBan } from "@/db/schema";
import { cn } from "@/lib/utils";

/** Công tắc Đang bán / Ẩn (nhóm radio). `khoaDangBan`: chưa đủ điều kiện thì không chọn Đang bán được. */
export function CongTacTrangThai({
  giaTri,
  onChange,
  khoaDangBan = false,
}: {
  giaTri: TrangThaiBan;
  onChange: (v: TrangThaiBan) => void;
  khoaDangBan?: boolean;
}) {
  const muc: { v: TrangThaiBan; chu: string; khoa: boolean }[] = [
    { v: "dang_ban", chu: "Đang bán", khoa: khoaDangBan },
    { v: "an", chu: "Ẩn", khoa: false },
  ];
  return (
    <div role="radiogroup" aria-label="Trạng thái" className="inline-flex rounded-lg border p-0.5">
      {muc.map((m) => (
        <button
          key={m.v}
          type="button"
          role="radio"
          aria-checked={giaTri === m.v}
          disabled={m.khoa}
          onClick={() => onChange(m.v)}
          className={cn(
            "rounded-md px-3 py-1.5 text-sm disabled:cursor-not-allowed disabled:opacity-50",
            giaTri === m.v ? "bg-primary text-primary-foreground" : "hover:bg-muted",
          )}
        >
          {m.chu}
        </button>
      ))}
    </div>
  );
}
