import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getDb } from "@/db";
import { taiDanhMucHang } from "@/lib/danh-muc-hang/tai";
import { chiTietHopQua } from "@/lib/danh-muc-hang/xem";
import { dinhDangTien } from "@/lib/dinh-dang";
import { yeuCauAdmin } from "@/lib/quyen";

export const metadata: Metadata = { title: "Hộp quà" };

export default function TrangDanhSachHopQua() {
  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Hộp quà</h1>
        <Link href="/admin/hop-qua/moi" className={buttonVariants()}>
          Thêm Hộp quà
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
  const ds = [...dm.hopQua].sort((a, b) => b.taoLuc.getTime() - a.taoLuc.getTime() || b.id - a.id);
  if (ds.length === 0) return <p className="mt-6 text-muted-foreground">Chưa có Hộp quà.</p>;
  return (
    <Table className="mt-4">
      <TableHeader>
        <TableRow>
          <TableHead className="w-14">Ảnh</TableHead>
          <TableHead>Tên</TableHead>
          <TableHead className="text-right">Thành phần</TableHead>
          <TableHead className="text-right">Giá hộp</TableHead>
          <TableHead className="text-right">Mua lẻ</TableHead>
          <TableHead className="text-right">Còn bán</TableHead>
          <TableHead>Trạng thái</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {ds.map((h) => {
          const t = chiTietHopQua(dm, h.slug)!;
          return (
            <TableRow key={h.id}>
              <TableCell>
                <div className="relative aspect-[4/5] w-10 overflow-hidden rounded bg-muted">
                  {h.anh[0] && <Image src={h.anh[0].url} alt="" fill sizes="40px" unoptimized className="object-cover" />}
                </div>
              </TableCell>
              <TableCell>
                <Link href={`/admin/hop-qua/${h.id}`} className="font-medium underline-offset-4 hover:underline">
                  {h.ten}
                </Link>
                <div className="text-xs text-muted-foreground">{h.slug}</div>
              </TableCell>
              <TableCell className="text-right tabular-nums">{h.thanhPhan.length}</TableCell>
              <TableCell className="text-right tabular-nums">{dinhDangTien(t.gia)}</TableCell>
              <TableCell className="text-right text-muted-foreground tabular-nums">{dinhDangTien(t.giaMuaLe)}</TableCell>
              <TableCell className="text-right tabular-nums">{t.soHopConBan}</TableCell>
              <TableCell className="space-x-1">
                {h.trangThai === "dang_ban" ? <Badge>Đang bán</Badge> : <Badge variant="secondary">Ẩn</Badge>}
                {h.noiBat && <Badge variant="outline">Nổi bật</Badge>}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
