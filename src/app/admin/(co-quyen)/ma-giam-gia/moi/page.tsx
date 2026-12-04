import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FormMaGiamGia } from "@/components/admin/khuyen-mai/form-ma-giam-gia";
import { yeuCauAdmin } from "@/lib/quyen";

export const metadata: Metadata = { title: "Thêm Mã giảm giá" };

export default function TrangThemMaGiamGia() {
  return (
    <>
      <p className="text-sm">
        <Link href="/admin/ma-giam-gia" className="text-muted-foreground hover:underline">
          ← Mã giảm giá
        </Link>
      </p>
      <h1 className="mb-6 text-2xl font-semibold">Thêm Mã giảm giá</h1>
      <Suspense fallback={<p className="text-muted-foreground">Đang tải…</p>}>
        <NoiDung />
      </Suspense>
    </>
  );
}

async function NoiDung() {
  await yeuCauAdmin();
  return (
    <FormMaGiamGia
      id={null}
      giaTriDau={{
        ma: "",
        loai: "phan_tram",
        giaTri: "",
        mucTran: "",
        donToiThieu: "",
        batDau: "",
        ketThuc: "",
        tongLuotToiDa: "",
        moiSdtMotLan: false,
        trangThai: "bat",
      }}
    />
  );
}
