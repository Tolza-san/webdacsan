import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DanhDauDaXem, FormTraLoi, ThongBaoTinMoi } from "@/components/admin/hoi-thoai/tra-loi";
import { TuLamMoi } from "@/components/admin/hoi-thoai/tu-lam-moi";
import { getDb } from "@/db";
import { dinhDangGio, dinhDangNgay } from "@/lib/dinh-dang";
import { chiTietHoiThoai, tenKhach } from "@/lib/hoi-thoai/hoi-thoai";
import { yeuCauAdmin } from "@/lib/quyen";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Hội thoại" };

export default function TrangChiTietHoiThoai({ params }: PageProps<"/admin/hoi-thoai/[id]">) {
  return (
    <>
      <p className="text-sm">
        <Link href="/admin/hoi-thoai" className="text-muted-foreground hover:underline">
          ← Hội thoại
        </Link>
      </p>
      <Suspense fallback={<p className="text-muted-foreground">Đang tải…</p>}>
        <NoiDung params={params} />
      </Suspense>
    </>
  );
}

async function NoiDung({ params }: Pick<PageProps<"/admin/hoi-thoai/[id]">, "params">) {
  await yeuCauAdmin();
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  const ht = await chiTietHoiThoai(getDb(), Number(id));
  if (!ht) notFound();
  const tinKhachCuoi = ht.tin.findLast((t) => t.tu === "khach")?.id ?? 0;
  return (
    <>
      <TuLamMoi giay={4} />
      {tinKhachCuoi > 0 && <DanhDauDaXem id={ht.id} denId={tinKhachCuoi} />}
      <ThongBaoTinMoi soTinKhach={ht.tin.filter((t) => t.tu === "khach").length} />
      <h1 className="text-2xl font-semibold">{tenKhach(ht)}</h1>
      <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        <dt className="text-muted-foreground">Tài khoản</dt>
        <dd>{ht.email ?? "Chưa đăng nhập"}</dd>
        <dt className="text-muted-foreground">Liên hệ để lại</dt>
        <dd>{ht.lienHe ?? "Chưa để lại"}</dd>
        <dt className="text-muted-foreground">Bắt đầu</dt>
        <dd>
          {dinhDangNgay(ht.taoLuc)} {dinhDangGio(ht.taoLuc)}
        </dd>
      </dl>

      <ol aria-label="Tin nhắn" className="mt-6 max-w-2xl space-y-3">
        {ht.tin.map((t) => (
          <li key={t.id} className={cn("flex flex-col", t.tu === "cua_hang" ? "items-end" : "items-start")}>
            <span className="sr-only">{t.tu === "khach" ? "Khách:" : "Cửa hàng:"}</span>
            <p
              className={cn(
                "max-w-[85%] rounded-lg px-3 py-2 text-sm break-words whitespace-pre-wrap",
                t.tu === "cua_hang" ? "bg-primary text-primary-foreground" : "bg-muted",
              )}
            >
              {t.noiDung}
            </p>
            <span className="mt-0.5 text-xs text-muted-foreground">
              {dinhDangNgay(new Date(t.luc))} {dinhDangGio(new Date(t.luc))}
            </span>
          </li>
        ))}
      </ol>

      <FormTraLoi id={ht.id} />
    </>
  );
}
