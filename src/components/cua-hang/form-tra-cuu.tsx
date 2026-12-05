"use client";

import { useActionState } from "react";
import { traCuuDon } from "@/app/(cua-hang)/tra-cuu-don/hanh-dong";

export function FormTraCuu() {
  const [trangThai, guiDi, dangGui] = useActionState(traCuuDon, { loi: null });
  return (
    <form action={guiDi} className="mt-8 space-y-4">
      <div>
        <label htmlFor="ma-don" className="mb-1 block text-sm">Mã đơn</label>
        <input id="ma-don" name="maDon" required placeholder="DS…" autoCapitalize="characters" className="o-nhap uppercase" />
      </div>
      <div>
        <label htmlFor="sdt" className="mb-1 block text-sm">Số điện thoại đặt hàng</label>
        <input id="sdt" name="sdt" type="tel" inputMode="tel" autoComplete="tel" required className="o-nhap" />
      </div>
      {trangThai.loi && <p role="alert" className="text-sm text-red-700">{trangThai.loi}</p>}
      <button type="submit" disabled={dangGui} className="bg-son-mai px-7 py-3 text-[#f1e3c6] disabled:bg-stone-300 disabled:text-stone-800">
        {dangGui ? "Đang tìm…" : "Tra cứu"}
      </button>
    </form>
  );
}
