import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { FormHopQua } from "@/components/admin/san-pham/form-hop-qua";
import { getDb } from "@/db";
import { taiDanhMucHang } from "@/lib/danh-muc-hang/tai";
import { hopQuaDaCoTrongDon, hopQuaThanhDauVao, luaChonQuyCach } from "@/lib/quan-tri/hop-qua";
import { yeuCauAdmin } from "@/lib/quyen";

export const metadata: Metadata = { title: "Sửa Hộp quà" };

export default function TrangSuaHopQua({ params }: PageProps<"/admin/hop-qua/[id]">) {
  return (
    <>
      <p className="text-sm">
        <Link href="/admin/hop-qua" className="text-muted-foreground hover:underline">
          ← Hộp quà
        </Link>
      </p>
      <Suspense fallback={<p className="text-muted-foreground">Đang tải…</p>}>
        <NoiDung params={params} />
      </Suspense>
    </>
  );
}

async function NoiDung({ params }: Pick<PageProps<"/admin/hop-qua/[id]">, "params">) {
  await yeuCauAdmin();
  const { id } = await params;
  const db = getDb();
  const dm = await taiDanhMucHang(db);
  const hq = dm.hopQua.find((h) => String(h.id) === id);
  if (!hq) notFound();
  const daCoTrongDon = await hopQuaDaCoTrongDon(db, hq.id);
  return (
    <>
      <div className="mb-6 flex flex-wrap items-baseline gap-3">
        <h1 className="text-2xl font-semibold">{hq.ten}</h1>
        <Link href={`/hop-qua/${hq.slug}`} target="_blank" className="text-sm text-muted-foreground underline-offset-4 hover:underline">
          Xem trên web ↗
        </Link>
      </div>
      <FormHopQua
        key={hq.capNhatLuc.getTime()}
        id={hq.id}
        giaTriDau={hopQuaThanhDauVao(hq)}
        luaChon={luaChonQuyCach(dm)}
        hopNoiBatKhac={dm.hopQua.find((h) => h.noiBat && h.id !== hq.id)?.ten ?? null}
        coTheXoa={!daCoTrongDon}
      />
    </>
  );
}
