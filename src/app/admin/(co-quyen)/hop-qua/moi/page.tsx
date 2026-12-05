import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FormHopQua } from "@/components/admin/san-pham/form-hop-qua";
import { getDb } from "@/db";
import { taiDanhMucHang } from "@/lib/danh-muc-hang/tai";
import { luaChonQuyCach } from "@/lib/quan-tri/hop-qua";
import { yeuCauAdmin } from "@/lib/quyen";

export const metadata: Metadata = { title: "Thêm Hộp quà" };

export default function TrangThemHopQua() {
  return (
    <>
      <p className="text-sm">
        <Link href="/admin/hop-qua" className="text-muted-foreground hover:underline">
          ← Hộp quà
        </Link>
      </p>
      <h1 className="mb-6 text-2xl font-semibold">Thêm Hộp quà</h1>
      <Suspense fallback={<p className="text-muted-foreground">Đang tải…</p>}>
        <NoiDung />
      </Suspense>
    </>
  );
}

async function NoiDung() {
  await yeuCauAdmin();
  const dm = await taiDanhMucHang(getDb());
  return (
    <FormHopQua
      id={null}
      giaTriDau={{
        ten: "",
        slug: "",
        moTa: "",
        phanTramGiam: 10,
        canNangVoGram: 200,
        trangThai: "an",
        noiBat: false,
        anh: [],
        thanhPhan: [],
        seoTitle: null,
        seoDesc: null,
      }}
      luaChon={luaChonQuyCach(dm)}
      hopNoiBatKhac={dm.hopQua.find((h) => h.noiBat)?.ten ?? null}
      coTheXoa={false}
    />
  );
}
