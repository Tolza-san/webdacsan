import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getDb } from "@/db";
import { locDon, SO_DON_MOI_TRANG, TAB_DON, type TabDon } from "@/lib/don-hang/danh-sach";
import { TEN_TRANG_THAI_DON, TEN_TRANG_THAI_THANH_TOAN } from "@/lib/don-hang/nhan";
import { dinhDangTien } from "@/lib/dinh-dang";
import { quetDonQuaHanVaThongBao } from "@/lib/quan-tri/quet-qua-han";
import { yeuCauAdmin } from "@/lib/quyen";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Đơn hàng" };

const GIO_VN = new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

export default function TrangDanhSachDon({ searchParams }: PageProps<"/admin/don-hang">) {
  return (
    <>
      <h1 className="text-2xl font-semibold">Đơn hàng</h1>
      <Suspense fallback={<p className="mt-6 text-muted-foreground">Đang tải…</p>}>
        <DanhSach searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function DanhSach({ searchParams }: Pick<PageProps<"/admin/don-hang">, "searchParams">) {
  await yeuCauAdmin();
  const sp = await searchParams;
  const mot = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  const tab = (TAB_DON.some((t) => t.ma === mot("tab")) ? mot("tab") : "cho_xac_nhan") as TabDon;
  const boLoc = { tab, q: mot("q"), tu: mot("tu"), den: mot("den"), trang: Number(mot("trang") ?? 1) || 1 };
  // Quét trước khi dùng (mục 5.4): huỷ đơn VietQR quá hạn trước khi đếm và liệt kê.
  await quetDonQuaHanVaThongBao();
  const kq = await locDon(getDb(), boLoc);
  const link = (sua: Record<string, string | number | undefined>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...boLoc, ...sua })) if (v !== undefined && v !== "" && !(k === "trang" && v === 1)) p.set(k, String(v));
    return `/admin/don-hang?${p}`;
  };

  return (
    <div className="mt-4 space-y-4">
      <nav aria-label="Lọc theo trạng thái" className="flex gap-1 overflow-x-auto border-b">
        {TAB_DON.map((t) => (
          <Link
            key={t.ma}
            href={link({ tab: t.ma, trang: 1 })}
            aria-current={t.ma === tab ? "page" : undefined}
            className={cn("shrink-0 border-b-2 px-3 py-2 text-sm", t.ma === tab ? "border-foreground font-medium" : "border-transparent text-muted-foreground")}
          >
            {t.ten} <span className="text-xs">({kq.soTheoTab[t.ma]})</span>
          </Link>
        ))}
      </nav>

      <form className="flex flex-wrap items-end gap-2" action="/admin/don-hang">
        <input type="hidden" name="tab" value={tab} />
        <label className="grid gap-1 text-sm">
          Tìm
          <Input name="q" defaultValue={boLoc.q} placeholder="Mã đơn, SĐT, tên, email" className="w-64" />
        </label>
        <label className="grid gap-1 text-sm">
          Từ ngày
          <Input type="date" name="tu" defaultValue={boLoc.tu} />
        </label>
        <label className="grid gap-1 text-sm">
          Đến ngày
          <Input type="date" name="den" defaultValue={boLoc.den} />
        </label>
        <button type="submit" className="h-8 rounded-lg border px-3 text-sm hover:bg-muted">
          Lọc
        </button>
      </form>

      {kq.don.length === 0 ? (
        <p className="text-muted-foreground">Không có đơn nào.</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Mã đơn</TableHead>
              <TableHead>Thời điểm</TableHead>
              <TableHead>Khách</TableHead>
              <TableHead>Tỉnh</TableHead>
              <TableHead className="text-right">Tổng</TableHead>
              <TableHead>Thanh toán</TableHead>
              <TableHead>Trạng thái</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {kq.don.map((d) => (
              <TableRow key={d.id}>
                <TableCell>
                  <Link href={`/admin/don-hang/${d.maDon}`} className="font-mono font-medium underline-offset-4 hover:underline">
                    {d.maDon}
                  </Link>
                  {d.canKiemTra && <Badge variant="destructive" className="ml-2">Cần kiểm tra</Badge>}
                </TableCell>
                <TableCell className="whitespace-nowrap">{GIO_VN.format(d.taoLuc)}</TableCell>
                <TableCell>
                  {d.hoTen}
                  <span className="block text-xs text-muted-foreground">{d.sdt}</span>
                </TableCell>
                <TableCell>{d.tinhTen.replace(/^(Thành phố|Tỉnh) /, "")}</TableCell>
                <TableCell className="text-right">{dinhDangTien(d.tongTien)}</TableCell>
                <TableCell>{d.phuongThuc === "cod" ? "COD" : "VietQR"}</TableCell>
                <TableCell className="space-x-1 whitespace-nowrap">
                  <Badge variant="secondary">{TEN_TRANG_THAI_DON[d.trangThaiDon]}</Badge>
                  <Badge variant="outline">{TEN_TRANG_THAI_THANH_TOAN[d.trangThaiThanhToan]}</Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      {kq.tong > SO_DON_MOI_TRANG && (
        <div className="flex items-center gap-3 text-sm">
          {kq.trang > 1 && <Link href={link({ trang: kq.trang - 1 })} className="underline">‹ Trang trước</Link>}
          <span>Trang {kq.trang} / {Math.ceil(kq.tong / SO_DON_MOI_TRANG)}</span>
          {kq.trang * SO_DON_MOI_TRANG < kq.tong && <Link href={link({ trang: kq.trang + 1 })} className="underline">Trang sau ›</Link>}
        </div>
      )}
    </div>
  );
}
