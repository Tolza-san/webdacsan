import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { FormMaGiamGia } from "@/components/admin/khuyen-mai/form-ma-giam-gia";
import { getDb } from "@/db";
import { layMaGiamGia, sangGioVnO } from "@/lib/quan-tri/ma-giam-gia";
import { yeuCauAdmin } from "@/lib/quyen";

export const metadata: Metadata = { title: "Sửa Mã giảm giá" };

export default function TrangSuaMaGiamGia({ params }: PageProps<"/admin/ma-giam-gia/[id]">) {
  return (
    <>
      <p className="text-sm">
        <Link href="/admin/ma-giam-gia" className="text-muted-foreground hover:underline">
          ← Mã giảm giá
        </Link>
      </p>
      <Suspense fallback={<p className="text-muted-foreground">Đang tải…</p>}>
        <NoiDung params={params} />
      </Suspense>
    </>
  );
}

async function NoiDung({ params }: Pick<PageProps<"/admin/ma-giam-gia/[id]">, "params">) {
  await yeuCauAdmin();
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  const m = await layMaGiamGia(getDb(), Number(id));
  if (!m) notFound();
  const so = (n: number | null) => (n === null ? "" : String(n));
  return (
    <>
      <h1 className="mb-1 font-mono text-2xl font-semibold">{m.ma}</h1>
      <p className="mb-6 text-sm text-muted-foreground">
        Đã dùng {m.daDung} / {m.tongLuotToiDa ?? "∞"} lượt (đơn chưa huỷ).
      </p>
      <FormMaGiamGia
        key={m.capNhatLuc.getTime()}
        id={m.id}
        daDung={m.daDung}
        daDuocDung={m.daDuocDung}
        giaTriDau={{
          ma: m.ma,
          loai: m.loai,
          giaTri: m.loai === "mien_ship" ? "" : String(m.giaTri),
          mucTran: so(m.mucTran),
          donToiThieu: so(m.donToiThieu),
          batDau: sangGioVnO(m.batDau),
          ketThuc: sangGioVnO(m.ketThuc),
          tongLuotToiDa: so(m.tongLuotToiDa),
          moiSdtMotLan: m.moiSdtMotLan,
          trangThai: m.trangThai,
        }}
      />
    </>
  );
}
