import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getDb } from "@/db";
import { dinhDangNgay, dinhDangTien } from "@/lib/dinh-dang";
import { TEN_TRANG_THAI_DON, TEN_TRANG_THAI_THANH_TOAN } from "@/lib/don-hang/nhan";
import { yeuCauKhachDaDongY } from "@/lib/tai-khoan/phien";
import { lichSuDon } from "@/lib/tai-khoan/tai-khoan";

export const metadata: Metadata = { title: "Đơn hàng của bạn" };

/** Lịch sử đơn: mọi đơn có email trùng email tài khoản, kể cả đơn đặt trước khi có tài khoản (mục 8). */
export default function TrangDonCuaToi() {
  return (
    <>
      <h1 className="font-heading text-3xl">Đơn hàng</h1>
      <Suspense fallback={<p className="mt-6 text-sm text-stone-600">Đang tải…</p>}>
        <NoiDung />
      </Suspense>
    </>
  );
}

async function NoiDung() {
  const nd = await yeuCauKhachDaDongY("/tai-khoan");
  const ds = await lichSuDon(getDb(), nd.email);
  return (
    <>
      <p className="mt-2 text-sm text-stone-600">
        Mọi đơn đặt bằng email <strong>{nd.email}</strong>.
      </p>
      {ds.length === 0 ? (
        <div className="mt-8 border border-stone-200 bg-cream-deep p-6">
          <p>Bạn chưa có đơn hàng nào.</p>
          <Link href="/" className="mt-4 inline-block bg-son-mai px-6 py-2.5 text-[#f1e3c6]">
            Xem đặc sản
          </Link>
        </div>
      ) : (
        <ul className="mt-6 divide-y divide-stone-200 border-y border-stone-200">
          {ds.map((d) => (
            <li key={d.token} className="flex flex-wrap items-center gap-x-6 gap-y-2 py-4">
              <div className="min-w-40 flex-1">
                <Link href={`/don-hang/${d.token}`} className="font-medium underline-offset-2 hover:underline">
                  {d.maDon}
                </Link>
                <p className="text-xs text-stone-600">Đặt ngày {dinhDangNgay(d.taoLuc)}</p>
              </div>
              <div className="flex flex-wrap gap-2 text-xs">
                <span className="bg-cream-deep px-2.5 py-1">{TEN_TRANG_THAI_DON[d.trangThaiDon]}</span>
                <span className="bg-cream-deep px-2.5 py-1">{TEN_TRANG_THAI_THANH_TOAN[d.trangThaiThanhToan]}</span>
              </div>
              <p className="w-28 text-right font-medium">{dinhDangTien(d.tongTien)}</p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
