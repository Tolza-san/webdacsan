import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getDb } from "@/db";
import { taiDanhMucHang } from "@/lib/danh-muc-hang/tai";
import { dinhDangTien } from "@/lib/dinh-dang";
import { yeuCauAdmin } from "@/lib/quyen";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Đặc sản" };

export default function TrangDanhSachDacSan({ searchParams }: PageProps<"/admin/dac-san">) {
  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Đặc sản</h1>
        <Link href="/admin/dac-san/moi" className={buttonVariants()}>
          Thêm Đặc sản
        </Link>
      </div>
      <Suspense fallback={<p className="mt-6 text-muted-foreground">Đang tải…</p>}>
        <DanhSach searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function DanhSach({ searchParams }: Pick<PageProps<"/admin/dac-san">, "searchParams">) {
  await yeuCauAdmin();
  const sp = await searchParams;
  const locDanhMuc = typeof sp["danh-muc"] === "string" ? sp["danh-muc"] : undefined;
  const dm = await taiDanhMucHang(getDb());
  const viTriDm = new Map(dm.danhMuc.map((d, i) => [d.id, i]));
  const tenDm = new Map(dm.danhMuc.map((d) => [d.id, d]));
  const tenDd = new Map(dm.diaDanh.map((d) => [d.id, d.ten]));
  // Theo Danh mục, rồi thuTu trong Danh mục, rồi mới nhất (mục 12).
  const ds = dm.dacSan
    .filter((d) => !locDanhMuc || tenDm.get(d.danhMucId)?.slug === locDanhMuc)
    .sort(
      (a, b) =>
        (viTriDm.get(a.danhMucId) ?? 0) - (viTriDm.get(b.danhMucId) ?? 0) ||
        a.thuTu - b.thuTu ||
        b.taoLuc.getTime() - a.taoLuc.getTime() ||
        b.id - a.id,
    );

  return (
    <div className="mt-4 space-y-4">
      <nav aria-label="Lọc theo Danh mục" className="flex flex-wrap gap-1 text-sm">
        {[{ slug: undefined, ten: "Tất cả" }, ...dm.danhMuc].map((d) => (
          <Link
            key={d.slug ?? "tat-ca"}
            href={d.slug ? `/admin/dac-san?danh-muc=${d.slug}` : "/admin/dac-san"}
            aria-current={d.slug === locDanhMuc ? "page" : undefined}
            className={cn("rounded-md border px-2.5 py-1", d.slug === locDanhMuc ? "bg-muted font-medium" : "text-muted-foreground hover:bg-muted")}
          >
            {d.ten}
          </Link>
        ))}
      </nav>
      {ds.length === 0 ? (
        <p className="text-muted-foreground">Chưa có Đặc sản.</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-14">Ảnh</TableHead>
              <TableHead>Tên</TableHead>
              <TableHead>Danh mục</TableHead>
              <TableHead>Địa danh</TableHead>
              <TableHead className="text-right">Thứ tự</TableHead>
              <TableHead className="text-right">Quy cách</TableHead>
              <TableHead className="text-right">Giá từ</TableHead>
              <TableHead className="text-right">Tồn kho</TableHead>
              <TableHead>Trạng thái</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {ds.map((d) => {
              const dangBan = d.quyCach.filter((q) => q.trangThai === "dang_ban");
              return (
                <TableRow key={d.id}>
                  <TableCell>
                    <div className="relative aspect-[4/5] w-10 overflow-hidden rounded bg-muted">
                      {d.anh[0] && <Image src={d.anh[0].url} alt="" fill sizes="40px" unoptimized className="object-cover" />}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Link href={`/admin/dac-san/${d.id}`} className="font-medium underline-offset-4 hover:underline">
                      {d.ten}
                    </Link>
                    <div className="text-xs text-muted-foreground">{d.slug}</div>
                  </TableCell>
                  <TableCell>{tenDm.get(d.danhMucId)?.ten}</TableCell>
                  <TableCell>{tenDd.get(d.diaDanhId)}</TableCell>
                  <TableCell className="text-right tabular-nums">{d.thuTu}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {dangBan.length}/{d.quyCach.length}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {dangBan.length > 0 ? dinhDangTien(Math.min(...dangBan.map((q) => q.giaBan))) : "–"}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{dangBan.reduce((t, q) => t + q.tonKho, 0)}</TableCell>
                  <TableCell>
                    {d.trangThai === "dang_ban" ? <Badge>Đang bán</Badge> : <Badge variant="secondary">Ẩn</Badge>}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
