import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { TrinhSoanChinhSach } from "@/components/admin/chinh-sach/trinh-soan";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getDb } from "@/db";
import { TRANG_CHINH_SACH } from "@/lib/chinh-sach";
import { dinhDangGio, dinhDangNgay } from "@/lib/dinh-dang";
import { lichSuPhienBan, linkPhienBan, phienBanHienHanh, trangTuDoanUrl } from "@/lib/quan-tri/chinh-sach";
import { yeuCauAdmin } from "@/lib/quyen";

export const metadata: Metadata = { title: "Soạn chính sách" };

const ngayGio = (d: Date) => `${dinhDangNgay(d)} ${dinhDangGio(d)}`;

export default function TrangSoanChinhSach({ params }: PageProps<"/admin/chinh-sach/[trang]">) {
  return (
    <>
      <p className="text-sm">
        <Link href="/admin/chinh-sach" className="text-muted-foreground hover:underline">
          ← Chính sách
        </Link>
      </p>
      <Suspense fallback={<p className="text-muted-foreground">Đang tải…</p>}>
        <NoiDung params={params} />
      </Suspense>
    </>
  );
}

async function NoiDung({ params }: Pick<PageProps<"/admin/chinh-sach/[trang]">, "params">) {
  await yeuCauAdmin();
  const trang = trangTuDoanUrl((await params).trang);
  if (!trang) notFound();
  const t = TRANG_CHINH_SACH.find((x) => x.trang === trang)!;
  const db = getDb();
  const [hienHanh, lichSu] = await Promise.all([phienBanHienHanh(db, trang), lichSuPhienBan(db, trang)]);
  return (
    <>
      <h1 className="mb-1 text-2xl font-semibold">{t.tieuDe}</h1>
      <p className="mb-6 text-sm text-muted-foreground">
        {hienHanh
          ? `Hiện hành: phiên bản ${hienHanh.soPhienBan}, hiệu lực từ ${ngayGio(hienHanh.ngayHieuLuc)}.`
          : "Chưa có phiên bản nào."}{" "}
        <Link href={t.duongDan} className="underline underline-offset-4">
          Xem trang công khai
        </Link>
      </p>
      {/* key: xuất bản xong thì trình soạn nạp lại nội dung phiên bản mới */}
      <TrinhSoanChinhSach
        key={hienHanh?.soPhienBan ?? 0}
        trang={trang}
        noiDungHienHanh={hienHanh?.noiDung ?? ""}
        soPhienBanMoi={(hienHanh?.soPhienBan ?? 0) + 1}
      />

      <h2 className="mt-10 text-lg font-semibold">Các phiên bản đã xuất bản</h2>
      {lichSu.length === 0 ? (
        <p className="mt-2 text-muted-foreground">Chưa có.</p>
      ) : (
        <Table className="mt-2">
          <TableHeader>
            <TableRow>
              <TableHead className="text-right">Phiên bản</TableHead>
              <TableHead>Hiệu lực từ (giờ VN)</TableHead>
              <TableHead>Trang công khai</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {lichSu.map((b) => {
              const link = linkPhienBan(trang, b.soPhienBan);
              return (
                <TableRow key={b.id}>
                  <TableCell className="text-right tabular-nums">{b.soPhienBan}</TableCell>
                  <TableCell className="text-sm">{ngayGio(b.ngayHieuLuc)}</TableCell>
                  <TableCell>
                    {link ? (
                      <Link href={link} className="underline-offset-4 hover:underline">
                        {link}
                      </Link>
                    ) : b.soPhienBan === hienHanh?.soPhienBan ? (
                      <Link href={t.duongDan} className="underline-offset-4 hover:underline">
                        {t.duongDan}
                      </Link>
                    ) : (
                      <span className="text-sm text-muted-foreground">Không có trang theo phiên bản</span>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </>
  );
}
