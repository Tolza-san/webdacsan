import type { Metadata } from "next";
import Link from "next/link";
import { Anh } from "@/components/cua-hang/anh";
import { DaiTruot } from "@/components/cua-hang/dai-truot";
import { GiaHopQua } from "@/components/cua-hang/gia-hop-qua";
import { NhanNho } from "@/components/cua-hang/nhan-nho";
import { TheDacSan } from "@/components/cua-hang/the-dac-san";
import { trangChu } from "@/lib/danh-muc-hang/xem";
import { layCauHinh, layDanhMucHang } from "@/lib/doc-du-lieu";
import { JsonLd } from "@/components/cua-hang/json-ld";
import { getEnv } from "@/lib/env";
import { openGraphTrang } from "@/lib/seo";
import { jsonLdToChuc, jsonLdWebSite } from "@/lib/seo/json-ld";

// Tiêu đề và mô tả lấy từ layout gốc (tên + khẩu hiệu cửa hàng).
export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: openGraphTrang("/"),
};

/** Trang chủ (mục 11.2): máy tính theo C, điện thoại theo M2. */
export default async function TrangChu() {
  const [dm, cauHinh] = await Promise.all([layDanhMucHang(), layCauHinh()]);
  const { hopQuaNoiBat, hopQuaKhac, bangDanhMuc, goiY } = trangChu(dm);
  const goc = getEnv().APP_URL;
  const { tenCuaHang, khauHieu } = cauHinh;
  const tatCaHop = hopQuaNoiBat ? [hopQuaNoiBat, ...hopQuaKhac] : hopQuaKhac;

  return (
    <>
      {/* Trang chủ không có BreadcrumbList: chỉ một cấp. Logo = apple-icon 180px (Google cần ≥ 112px). */}
      <JsonLd
        data={[
          jsonLdToChuc({ goc, tenCuaHang, logo: "/apple-icon", email: cauHinh.phapLyEmail, sdt: cauHinh.phapLySdt }),
          jsonLdWebSite({ goc, tenCuaHang, khauHieu }),
        ]}
      />
      <h1 className="sr-only">Quà biếu đặc sản ba miền</h1>
      {/* ---------- Máy tính (C) ---------- */}
      <div className="hidden md:block">
        {hopQuaNoiBat && (
          <section className="grid min-h-[520px] grid-cols-2">
            {/* Ảnh LCP: cùng ảnh và cùng sizes với thẻ đầu bản điện thoại nên chỉ tải trước một lần. */}
            <Anh src={hopQuaNoiBat.anh.url} alt={hopQuaNoiBat.anh.alt} co="lon" uuTien className="min-h-[320px]" />
            <div className="flex flex-col justify-center bg-cream-deep px-16 py-12">
              <NhanNho>Quà biếu</NhanNho>
              <h2 className="mt-3 font-heading text-5xl leading-tight">{hopQuaNoiBat.ten}</h2>
              <p className="mt-4 text-stone-600">{hopQuaNoiBat.moTa}</p>
              <div className="mt-6">
                <GiaHopQua hop={hopQuaNoiBat} lon />
              </div>
              <div className="mt-6 flex gap-3">
                <Link href={`/hop-qua/${hopQuaNoiBat.slug}`} className="bg-son-mai px-7 py-3 text-[#f1e3c6] hover:bg-son-mai/90">
                  Xem hộp quà
                </Link>
                <Link href="/hop-qua" className="border border-son-mai px-7 py-3 hover:bg-son-mai/5">
                  Mọi hộp quà
                </Link>
              </div>
            </div>
          </section>
        )}

        {hopQuaKhac.length > 0 && (
          <section className="mx-auto mt-16 grid max-w-6xl grid-cols-2 gap-6 px-4">
            {hopQuaKhac.map((h) => (
              <Link key={h.slug} href={`/hop-qua/${h.slug}`} className="flex items-center gap-5 bg-cream-deep p-5 hover:bg-cream-deep/70">
                <Anh src={h.anh.url} alt="" co="nho" className="size-32 shrink-0" />
                <div>
                  <p className="font-heading text-2xl">{h.ten}</p>
                  <p className="text-sm text-stone-600">{h.moTa}</p>
                  <div className="mt-2">
                    <GiaHopQua hop={h} />
                  </div>
                </div>
              </Link>
            ))}
          </section>
        )}

        {bangDanhMuc.map(({ danhMuc, dacSan }) => (
          <section key={danhMuc.slug} className="mx-auto mt-16 max-w-6xl px-4">
            <div className="flex items-baseline justify-between border-b border-stone-300 pb-2">
              <h2 className="font-heading text-3xl">{danhMuc.ten}</h2>
              <Link href={`/danh-muc/${danhMuc.slug}`} className="text-sm underline">
                Xem tất cả
              </Link>
            </div>
            <div className="no-scrollbar mt-6 flex gap-6 overflow-x-auto pb-2">
              {dacSan.map((d) => (
                <TheDacSan key={d.slug} dacSan={d} className="w-56 shrink-0" />
              ))}
            </div>
          </section>
        ))}
      </div>

      {/* ---------- Điện thoại (M2) ---------- */}
      <div className="md:hidden">
        {tatCaHop.length > 0 && (
          <section className="pt-4">
            <NhanNho className="px-4">Quà biếu</NhanNho>
            {/* Nút ‹ › nằm giữa phần ảnh (cao 13rem) của thẻ. */}
            <DaiTruot ten="Hộp quà" className="mt-2 gap-3 px-4" doCaoNut="top-[calc(0.5rem+6.5rem)]">
              {tatCaHop.map((h, i) => (
                <Link key={h.slug} href={`/hop-qua/${h.slug}`} className="w-[85%] shrink-0 snap-center bg-cream-deep">
                  <Anh src={h.anh.url} alt="" co="lon" uuTien={i === 0} className="h-52" />
                  <div className="p-4">
                    <p className="font-heading text-xl">{h.ten}</p>
                    <GiaHopQua hop={h} />
                  </div>
                </Link>
              ))}
            </DaiTruot>
          </section>
        )}
        <nav aria-label="Danh mục" className="no-scrollbar mt-6 flex gap-2 overflow-x-auto px-4">
          {bangDanhMuc.map(({ danhMuc }) => (
            <Link key={danhMuc.slug} href={`/danh-muc/${danhMuc.slug}`} className="flex min-h-11 shrink-0 items-center rounded-full bg-cream-deep px-4 text-sm">
              {danhMuc.ten}
            </Link>
          ))}
        </nav>
        <section className="mt-6 px-4">
          <h2 className="font-heading text-2xl">Gợi ý cho bạn</h2>
          <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-6">
            {goiY.map((d) => (
              <TheDacSan key={d.slug} dacSan={d} />
            ))}
          </div>
        </section>
      </div>

      {tatCaHop.length === 0 && bangDanhMuc.length === 0 && (
        <p className="mx-auto max-w-xl px-4 py-24 text-center text-stone-600">
          Cửa hàng chưa có sản phẩm. Ở máy phát triển, chạy <code>pnpm db:reset</code> để có dữ liệu mẫu.
        </p>
      )}
    </>
  );
}
