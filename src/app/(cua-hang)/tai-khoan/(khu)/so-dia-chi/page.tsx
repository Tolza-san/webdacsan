import type { Metadata } from "next";
import { Suspense } from "react";
import { SoDiaChi } from "@/components/cua-hang/tai-khoan/so-dia-chi";
import { getDb } from "@/db";
import { danhSachTinh } from "@/lib/dia-gioi";
import { yeuCauKhachDaDongY } from "@/lib/tai-khoan/phien";
import { danhSachDiaChi } from "@/lib/tai-khoan/tai-khoan";

export const metadata: Metadata = { title: "Sổ địa chỉ" };

/** Sổ địa chỉ: nhiều địa chỉ, đúng một mặc định (mục 8). */
export default function TrangSoDiaChi() {
  return (
    <>
      <h1 className="font-heading text-3xl">Sổ địa chỉ</h1>
      <p className="mt-2 text-sm text-stone-600">Địa chỉ mặc định được tự điền khi bạn đặt hàng.</p>
      <Suspense fallback={<p className="mt-6 text-sm text-stone-600">Đang tải…</p>}>
        <NoiDung />
      </Suspense>
    </>
  );
}

async function NoiDung() {
  const nd = await yeuCauKhachDaDongY("/tai-khoan/so-dia-chi");
  const ds = await danhSachDiaChi(getDb(), nd.id);
  return (
    <SoDiaChi
      ds={ds.map(({ id, nguoiNhan, sdt, tinhMa, tinhTen, xaMa, xaTen, diaChiChiTiet, macDinh }) => ({
        id,
        nguoiNhan,
        sdt,
        tinhMa,
        tinhTen,
        xaMa,
        xaTen,
        diaChiChiTiet,
        macDinh,
      }))}
      danhSachTinh={danhSachTinh()}
    />
  );
}
