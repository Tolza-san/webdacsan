"use client";

import { useActionState, useId, useState } from "react";
import { luuHoSo } from "@/app/(cua-hang)/tai-khoan/hanh-dong";

export function FormHoSo({ email, hoTen, sdt }: { email: string; hoTen: string; sdt: string }) {
  const [trangThai, guiDi, dangGui] = useActionState(luuHoSo, { loi: null });
  const id = useId();
  // Ô có kiểm soát: React tự reset form sau action, kể cả khi báo lỗi.
  const [ten, setTen] = useState(hoTen);
  const [so, setSo] = useState(sdt);
  const moTaLoi = trangThai.loi ? `${id}-loi` : undefined;
  return (
    <form action={guiDi} className="mt-6 max-w-md space-y-4">
      <div>
        <label htmlFor={`${id}-email`} className="mb-1 block text-sm">
          Email
        </label>
        <input id={`${id}-email`} type="email" value={email} readOnly aria-describedby={`${id}-email-mo`} className="o-nhap bg-stone-100 text-stone-700" />
        <p id={`${id}-email-mo`} className="mt-1 text-xs text-stone-600">
          Không đổi được email.
        </p>
      </div>
      <div>
        <label htmlFor={`${id}-ten`} className="mb-1 block text-sm">
          Họ tên
        </label>
        <input id={`${id}-ten`} name="hoTen" required minLength={2} maxLength={100} autoComplete="name" value={ten} onChange={(e) => setTen(e.target.value)} aria-describedby={moTaLoi} className="o-nhap" />
      </div>
      <div>
        <label htmlFor={`${id}-sdt`} className="mb-1 block text-sm">
          Số điện thoại (không bắt buộc)
        </label>
        <input id={`${id}-sdt`} name="sdt" type="tel" inputMode="tel" autoComplete="tel" maxLength={20} value={so} onChange={(e) => setSo(e.target.value)} aria-describedby={moTaLoi} className="o-nhap" />
      </div>
      {trangThai.loi && (
        <p id={moTaLoi} role="alert" className="text-sm text-red-700">
          {trangThai.loi}
        </p>
      )}
      {trangThai.daLuu && !dangGui && (
        <p role="status" className="text-sm text-emerald-800">
          Đã lưu hồ sơ.
        </p>
      )}
      <button type="submit" disabled={dangGui} className="bg-son-mai px-7 py-3 text-[#f1e3c6] disabled:bg-stone-300 disabled:text-stone-800">
        {dangGui ? "Đang lưu…" : "Lưu"}
      </button>
    </form>
  );
}
