"use client";

import { useId, useOptimistic, useTransition } from "react";
import { doiNhanKhuyenMai } from "@/app/(cua-hang)/tai-khoan/hanh-dong";

/** Bật/tắt nhận email khuyến mãi (mục 8). Lưu ngay khi bấm. */
export function CongTacKhuyenMai({ dangBat }: { dangBat: boolean }) {
  const id = useId();
  const [bat, datBat] = useOptimistic(dangBat);
  const [dangLuu, batDau] = useTransition();
  return (
    <div className="mt-10 max-w-md border-t border-stone-200 pt-6">
      <h2 className="font-heading text-xl">Email khuyến mãi</h2>
      <label htmlFor={id} className="mt-3 flex items-start gap-3">
        <input
          id={id}
          type="checkbox"
          role="switch"
          checked={bat}
          aria-describedby={`${id}-mo`}
          onChange={(e) => {
            const moi = e.target.checked;
            batDau(async () => {
              datBat(moi);
              await doiNhanKhuyenMai(moi);
            });
          }}
          className="mt-1 size-4 shrink-0"
        />
        <span>Tôi muốn nhận email khuyến mãi</span>
      </label>
      <p id={`${id}-mo`} className="mt-1 text-xs text-stone-600" role="status">
        {dangLuu ? "Đang lưu…" : bat ? "Đang nhận. Bỏ chọn để ngừng nhận bất cứ lúc nào." : "Đang không nhận."}
      </p>
    </div>
  );
}
