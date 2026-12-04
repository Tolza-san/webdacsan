import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { FormDacSan } from "@/components/admin/san-pham/form-dac-san";
import { getDb } from "@/db";
import { taiDanhMucHang } from "@/lib/danh-muc-hang/tai";
import { dacSanThanhDauVao, quyCachDaDung } from "@/lib/quan-tri/dac-san";
import { yeuCauAdmin } from "@/lib/quyen";

export const metadata: Metadata = { title: "Sửa Đặc sản" };

export default function TrangSuaDacSan({ params }: PageProps<"/admin/dac-san/[id]">) {
  return (
    <>
      <p className="text-sm">
        <Link href="/admin/dac-san" className="text-muted-foreground hover:underline">
          ← Đặc sản
        </Link>
      </p>
      <Suspense fallback={<p className="text-muted-foreground">Đang tải…</p>}>
        <NoiDung params={params} />
      </Suspense>
    </>
  );
}

async function NoiDung({ params }: Pick<PageProps<"/admin/dac-san/[id]">, "params">) {
  await yeuCauAdmin();
  const { id } = await params;
  const db = getDb();
  const dm = await taiDanhMucHang(db);
  const ds = dm.dacSan.find((d) => String(d.id) === id);
  if (!ds) notFound();
  const daDung = await quyCachDaDung(db, ds.quyCach.map((q) => q.id));
  return (
    <>
      <div className="mb-6 flex flex-wrap items-baseline gap-3">
        <h1 className="text-2xl font-semibold">{ds.ten}</h1>
        <Link href={`/dac-san/${ds.slug}`} target="_blank" className="text-sm text-muted-foreground underline-offset-4 hover:underline">
          Xem trên web ↗
        </Link>
      </div>
      <FormDacSan
        // Lưu xong, trang render lại với dữ liệu mới: đổi key để form nhận id của Quy cách vừa thêm.
        key={`${ds.capNhatLuc.getTime()}-${ds.quyCach.map((q) => q.id).join(".")}`}
        id={ds.id}
        giaTriDau={dacSanThanhDauVao(ds)}
        diaDanh={dm.diaDanh.map(({ id, ten }) => ({ id, ten }))}
        danhMuc={dm.danhMuc.map(({ id, ten }) => ({ id, ten }))}
        quyCachDaDung={[...daDung]}
        coTheXoa={daDung.size === 0}
      />
    </>
  );
}
