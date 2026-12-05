import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getDb } from "@/db";
import { dinhDangTien } from "@/lib/dinh-dang";
import { layCauHinh } from "@/lib/doc-du-lieu";
import { quetDonQuaHanVaThongBao } from "@/lib/quan-tri/quet-qua-han";
import { sapHetHang, tinhDoanhThu, viecCanXuLy } from "@/lib/quan-tri/tong-quan";
import { yeuCauAdmin } from "@/lib/quyen";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Tổng quan" };

/** Tổng quan (mục 12): Việc cần xử lý, cảnh báo sắp hết hàng, Doanh thu. */
export default function TongQuan() {
  return (
    <>
      <h1 className="text-2xl font-semibold">Tổng quan</h1>
      <Suspense fallback={<p className="mt-6 text-muted-foreground">Đang tải…</p>}>
        <NoiDung />
      </Suspense>
    </>
  );
}

async function NoiDung() {
  await yeuCauAdmin();
  await connection();
  // Như danh sách đơn: huỷ đơn VietQR quá hạn trước khi đếm (mục 5.4).
  await quetDonQuaHanVaThongBao();
  const db = getDb();
  const cauHinh = await layCauHinh();
  const [viec, doanhThu, sapHet] = await Promise.all([
    viecCanXuLy(db),
    tinhDoanhThu(db, new Date()),
    sapHetHang(db, cauHinh.nguongSapHet),
  ]);

  const oViec = [
    { ten: "COD chờ xác nhận", so: viec.choXacNhan, href: "/admin/don-hang?tab=cho_xac_nhan" },
    { ten: "Đang chuẩn bị", so: viec.dangChuanBi, href: "/admin/don-hang?tab=dang_chuan_bi" },
    { ten: "Cần kiểm tra", so: viec.canKiemTra, href: "/admin/don-hang?tab=can_kiem_tra", gap: true },
    { ten: "Giao dịch chưa khớp", so: viec.giaoDichChuaKhop, href: "/admin/giao-dich", gap: true },
    { ten: "Chờ hoàn tiền", so: viec.choHoanTien, href: "/admin/don-hang?tab=cho_hoan_tien", gap: true },
  ];
  const oDoanhThu = [
    { ten: "Hôm nay", ...doanhThu.homNay },
    { ten: "7 ngày", ...doanhThu.bayNgay },
    { ten: "30 ngày", ...doanhThu.baMuoiNgay },
  ];

  return (
    <div className="mt-6 space-y-8">
      <section aria-labelledby="viec-can-xu-ly">
        <h2 id="viec-can-xu-ly" className="text-lg font-medium">
          Việc cần xử lý
        </h2>
        <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {oViec.map((o) => (
            <li key={o.ten}>
              <Link
                href={o.href}
                className={cn(
                  "block rounded-lg border p-4 transition-colors hover:bg-muted",
                  o.gap && o.so > 0 && "border-destructive/50 bg-destructive/5",
                )}
              >
                <span className="block text-sm text-muted-foreground">{o.ten}</span>
                <span className="mt-1 block text-3xl font-semibold tabular-nums">{o.so}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="doanh-thu">
        <h2 id="doanh-thu" className="text-lg font-medium">
          Doanh thu
        </h2>
        <p className="text-sm text-muted-foreground">
          Tổng tiền các đơn Đã thanh toán, tính theo ngày thanh toán (giờ Việt Nam); đơn đã hoàn tiền không tính.
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {oDoanhThu.map((o) => (
            <Card key={o.ten}>
              <CardHeader>
                <CardDescription>{o.ten}</CardDescription>
                <CardTitle className="text-2xl tabular-nums">{dinhDangTien(o.tien)}</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">{o.soDon} đơn</CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section aria-labelledby="sap-het-hang">
        <h2 id="sap-het-hang" className="text-lg font-medium">
          Sắp hết hàng
        </h2>
        <p className="text-sm text-muted-foreground">
          Quy cách đang bán có tồn kho ≤ {cauHinh.nguongSapHet} (đổi ngưỡng trong{" "}
          <Link href="/admin/cai-dat" className="underline">
            Cài đặt
          </Link>
          ).
        </p>
        {sapHet.length === 0 ? (
          <p className="mt-3 text-sm">Không có Quy cách nào sắp hết.</p>
        ) : (
          <Table className="mt-3">
            <TableHeader>
              <TableRow>
                <TableHead>Đặc sản</TableHead>
                <TableHead>Quy cách</TableHead>
                <TableHead className="text-right">Tồn kho</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sapHet.map((q) => (
                <TableRow key={q.quyCachId}>
                  <TableCell>
                    <Link href={`/admin/dac-san/${q.dacSanId}`} className="underline">
                      {q.dacSanTen}
                    </Link>
                  </TableCell>
                  <TableCell>{q.quyCachTen}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {q.tonKho === 0 ? <Badge variant="destructive">Hết hàng</Badge> : q.tonKho}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </section>
    </div>
  );
}
