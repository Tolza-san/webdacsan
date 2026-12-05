import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CongTacMa } from "@/components/admin/khuyen-mai/cong-tac-ma";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getDb } from "@/db";
import { dinhDangGio, dinhDangNgay, dinhDangTien } from "@/lib/dinh-dang";
import { danhSachMaGiamGia, moTaGiaTri } from "@/lib/quan-tri/ma-giam-gia";
import { yeuCauAdmin } from "@/lib/quyen";

export const metadata: Metadata = { title: "Mã giảm giá" };

const ngayGio = (d: Date) => `${dinhDangNgay(d)} ${dinhDangGio(d)}`;

function hieuLuc(batDau: Date | null, ketThuc: Date | null): string {
  if (batDau && ketThuc) return `${ngayGio(batDau)} – ${ngayGio(ketThuc)}`;
  if (batDau) return `Từ ${ngayGio(batDau)}`;
  if (ketThuc) return `Đến ${ngayGio(ketThuc)}`;
  return "Không giới hạn";
}

export default function TrangMaGiamGia() {
  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Mã giảm giá</h1>
        <Link href="/admin/ma-giam-gia/moi" className={buttonVariants()}>
          Thêm mã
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
  const ds = await danhSachMaGiamGia(getDb());
  if (ds.length === 0) return <p className="mt-6 text-muted-foreground">Chưa có Mã giảm giá.</p>;
  const bayGio = new Date();
  return (
    <>
      <Table className="mt-4">
        <TableHeader>
          <TableRow>
            <TableHead>Mã</TableHead>
            <TableHead>Giảm</TableHead>
            <TableHead className="text-right">Đơn tối thiểu</TableHead>
            <TableHead>Hiệu lực (giờ VN)</TableHead>
            <TableHead className="text-right">Đã dùng</TableHead>
            <TableHead>Mỗi SĐT một lần</TableHead>
            <TableHead>Trạng thái</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {ds.map((m) => (
            <TableRow key={m.id}>
              <TableCell>
                <Link href={`/admin/ma-giam-gia/${m.id}`} className="font-mono font-medium underline-offset-4 hover:underline">
                  {m.ma}
                </Link>
              </TableCell>
              <TableCell>{moTaGiaTri(m)}</TableCell>
              <TableCell className="text-right tabular-nums">{m.donToiThieu === null ? "—" : dinhDangTien(m.donToiThieu)}</TableCell>
              <TableCell className="text-sm">
                {hieuLuc(m.batDau, m.ketThuc)}
                {m.ketThuc && m.ketThuc < bayGio && (
                  <Badge variant="destructive" className="ml-2">
                    Hết hạn
                  </Badge>
                )}
                {m.batDau && m.batDau > bayGio && (
                  <Badge variant="secondary" className="ml-2">
                    Chưa bắt đầu
                  </Badge>
                )}
              </TableCell>
              <TableCell className="text-right tabular-nums">
                {m.daDung} / {m.tongLuotToiDa ?? "∞"}
              </TableCell>
              <TableCell>{m.moiSdtMotLan ? "Có" : "Không"}</TableCell>
              <TableCell>
                <CongTacMa id={m.id} ma={m.ma} trangThai={m.trangThai} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <p className="mt-2 text-xs text-muted-foreground">
        “Đã dùng” đếm các đơn chưa huỷ đang dùng mã. Mã đã có đơn dùng thì không xoá được, chỉ Tắt.
      </p>
    </>
  );
}
