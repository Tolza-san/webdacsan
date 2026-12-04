import type { Metadata } from "next";
import { Suspense } from "react";
import { FormHoSo } from "@/components/cua-hang/tai-khoan/form-ho-so";
import { yeuCauKhachDaDongY } from "@/lib/tai-khoan/phien";

export const metadata: Metadata = { title: "Hồ sơ" };

/** Hồ sơ: họ tên, SĐT; không đổi được email (mục 8). [P2] Bật/tắt nhận khuyến mãi. */
export default function TrangHoSo() {
  return (
    <>
      <h1 className="font-heading text-3xl">Hồ sơ</h1>
      <Suspense fallback={<p className="mt-6 text-sm text-stone-600">Đang tải…</p>}>
        <NoiDung />
      </Suspense>
    </>
  );
}

async function NoiDung() {
  const nd = await yeuCauKhachDaDongY("/tai-khoan/ho-so");
  return <FormHoSo email={nd.email} hoTen={nd.hoTen ?? ""} sdt={nd.sdt ?? ""} />;
}
