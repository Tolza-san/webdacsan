import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { NutThuTuDiaDanh } from "@/components/admin/san-pham/nut-thu-tu-dia-danh";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getDb } from "@/db";
import { taiDanhMucHang } from "@/lib/danh-muc-hang/tai";
import { TEN_MIEN } from "@/lib/danh-muc-hang/xem";
import { yeuCauAdmin } from "@/lib/quyen";

export const metadata: Metadata = { title: "Địa danh" };

export default function TrangDanhSachDiaDanh() {
  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Địa danh</h1>
        <Link href="/admin/dia-danh/moi" className={buttonVariants()}>
          Thêm Địa danh
        </Link>
      </div>
      <Suspense fallback={<p className="mt-6 text-muted-foreground">Đang tải…</p>}>
        <DanhSach />
      </Suspense>
    </>
  );
}

async function DanhSach() {
  await yeuCauAdmin();
  const dm = await taiDanhMucHang(getDb());
  if (dm.diaDanh.length === 0) return <p className="mt-6 text-muted-foreground">Chưa có Địa danh.</p>;
  return (
    <>
      <Table className="mt-4">
        <TableHeader>
          <TableRow>
            <TableHead className="w-24">Thứ tự</TableHead>
            <TableHead className="w-24">Ảnh bìa</TableHead>
            <TableHead>Tên</TableHead>
            <TableHead>Miền</TableHead>
            <TableHead className="text-right">Đặc sản</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {dm.diaDanh.map((d, i) => (
            <TableRow key={d.id}>
              <TableCell>
                <NutThuTuDiaDanh id={d.id} ten={d.ten} dau={i === 0} cuoi={i === dm.diaDanh.length - 1} />
              </TableCell>
              <TableCell>
                <div className="relative aspect-video w-20 overflow-hidden rounded bg-muted">
                  {d.anhBia && <Image src={d.anhBia} alt="" fill sizes="80px" unoptimized className="object-cover" />}
                </div>
              </TableCell>
              <TableCell>
                <Link href={`/admin/dia-danh/${d.id}`} className="font-medium underline-offset-4 hover:underline">
                  {d.ten}
                </Link>
                <div className="text-xs text-muted-foreground">{d.slug}</div>
              </TableCell>
              <TableCell>{TEN_MIEN[d.mien]}</TableCell>
              <TableCell className="text-right tabular-nums">{dm.dacSan.filter((x) => x.diaDanhId === d.id).length}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <p className="mt-2 text-xs text-muted-foreground">Địa danh không có trạng thái Ẩn: tự không hiện ra ngoài khi không còn Đặc sản đang bán.</p>
    </>
  );
}
