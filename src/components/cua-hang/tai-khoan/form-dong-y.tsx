"use client";

import Link from "next/link";
import { useActionState, useId } from "react";
import { dongYLanDau } from "@/app/(cua-hang)/tai-khoan/hanh-dong";
import { MoTheMoi } from "../mo-the-moi";

/**
 * Đồng ý ở lần đăng nhập đầu (mục 8): 2 ô, không tick sẵn. Khi hỏi lại vì chính sách đổi
 * chỉ có ô bắt buộc (nhận khuyến mãi giữ nguyên, đổi ở Hồ sơ).
 */
export function FormDongY({ tiep, hoiLai = false }: { tiep: string; hoiLai?: boolean }) {
  const [trangThai, guiDi, dangGui] = useActionState(dongYLanDau, { loi: null });
  const idLoi = useId();
  return (
    <form action={guiDi} className="mt-8 space-y-5">
      <input type="hidden" name="tiep" value={tiep} />
      <label className="flex items-start gap-3">
        <input
          type="checkbox"
          name="dieuKhoan"
          required
          aria-describedby={trangThai.loi ? idLoi : undefined}
          aria-invalid={trangThai.loi ? true : undefined}
          className="mt-1 size-4 shrink-0"
        />
        <span>
          <span className="sr-only">Bắt buộc: </span>
          Tôi đồng ý với{" "}
          <Link href="/chinh-sach/dieu-khoan" target="_blank" className="underline">
            Điều khoản giao dịch chung<MoTheMoi />
          </Link>{" "}
          và{" "}
          <Link href="/chinh-sach/bao-mat" target="_blank" className="underline">
            Chính sách bảo mật<MoTheMoi />
          </Link>
          <span aria-hidden className="text-red-700">
            {" "}
            *
          </span>
        </span>
      </label>
      {!hoiLai && (
        <label className="flex items-start gap-3">
          <input type="checkbox" name="khuyenMai" className="mt-1 size-4 shrink-0" />
          <span>Tôi muốn nhận email khuyến mãi (không bắt buộc).</span>
        </label>
      )}
      {trangThai.loi && (
        <p id={idLoi} role="alert" className="text-sm text-red-700">
          {trangThai.loi}
        </p>
      )}
      <button type="submit" disabled={dangGui} className="bg-son-mai px-7 py-3 text-[#f1e3c6] disabled:bg-stone-300 disabled:text-stone-800">
        {dangGui ? "Đang lưu…" : "Tiếp tục"}
      </button>
    </form>
  );
}
