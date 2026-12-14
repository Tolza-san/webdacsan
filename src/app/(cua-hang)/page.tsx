import type { Metadata } from "next";
import Link from "next/link";
import { Anh } from "@/components/cua-hang/anh";
import { DaiLoiIch } from "@/components/cua-hang/dai-loi-ich";
import { DaiTruot } from "@/components/cua-hang/dai-truot";
import { KhoiDiaDanh } from "@/components/cua-hang/khoi-dia-danh";
import { GiaHopQua } from "@/components/cua-hang/gia-hop-qua";
import { NhanNho } from "@/components/cua-hang/nhan-nho";
import { TheDacSan } from "@/components/cua-hang/the-dac-san";
import { tongHopDiaDanh, trangChu } from "@/lib/danh-muc-hang/xem";
import { layCauHinh, layDanhMucHang } from "@/lib/doc-du-lieu";
import { JsonLd } from "@/components/cua-hang/json-ld";
import { getEnv } from "@/lib/env";
import { phiShipThapNhat } from "@/lib/phi-ship-hien-thi";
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
  const theoMien = tongHopDiaDanh(dm);
  // Máy tính: khối Địa danh chen sau 2 băng Danh mục đầu. Điện thoại: sau 6 món Gợi ý đầu (ngắt lưới dài).
  const sauBang = Math.min(2, bangDanhMuc.length);
  const GOI_Y_DAU = 6;

  const bang = (ds: typeof bangDanhMuc) =>
    ds.map(({ danhMuc, dacSan }) => (
      <section key={danhMuc.slug} className="mx-auto mt-12 khung-cua-hang px-4">
        <div className="flex items-baseline justify-between border-b border-stone-300 pb-2">
          <h2 className="font-heading text-3xl">{danhMuc.ten}</h2>
          <Link href={`/danh-muc/${danhMuc.slug}`} className="text-sm underline">
            Xem tất cả
          </Link>
        </div>
        <div className="no-scrollbar mt-6 flex gap-6 overflow-x-auto pb-2">
          {dacSan.map((d) => (
            // Từ 1280px (khung nới tới 1440px): 4 thẻ lấp đầy bề ngang khung thay vì để trống bên phải.
            <TheDacSan key={d.slug} dacSan={d} className="w-56 shrink-0 xl:w-[calc((100%-4.5rem)/4)]" />
          ))}
        </div>
      </section>
    ));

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
      <DaiLoiIch phiShipTu={phiShipThapNhat(cauHinh.bangPhiShip)} nguongMienPhi={cauHinh.nguongMienPhi} />
      {/* ---------- Máy tính (C) ---------- */}
      <div className="hidden md:block">
        {tatCaHop.length > 0 && (
          // pt-6 (không phải pt-10) để bù chỗ cho dải lợi ích: tiêu đề danh mục đầu vẫn ló vào màn hình đầu ở 1440×900.
          <section aria-labelledby="tieu-de-hop-qua" className="mx-auto khung-cua-hang pt-6">
            <div className="mx-4 flex items-baseline justify-between border-b border-stone-300 pb-2">
              <h2 id="tieu-de-hop-qua" className="font-heading text-3xl">
                Hộp quà biếu
              </h2>
              <Link href="/hop-qua" className="text-sm underline">
                Mọi hộp quà
              </Link>
            </div>
            {/* Mọi hộp quà chung một dải; hộp nổi bật đứng đầu. Thẻ rộng bằng 1/2.5 khung để luôn lộ nửa thẻ sau, báo còn kéo sang được. */}
            <DaiTruot ten="Hộp quà" theoTrang className="mt-4 gap-6 scroll-px-4 px-4 pb-2">
              {tatCaHop.map((h, i) => (
                <Link
                  key={h.slug}
                  href={`/hop-qua/${h.slug}`}
                  className="group flex w-[calc((100%-3rem)/2.5)] shrink-0 snap-start flex-col bg-cream-deep"
                >
                  <div className="p-6">
                    <NhanNho>{h === hopQuaNoiBat ? "Nổi bật" : "Quà biếu"}</NhanNho>
                    <h3 className="mt-2 font-heading text-3xl leading-tight group-hover:underline">{h.ten}</h3>
                    <p className="mt-2 line-clamp-2 text-sm text-stone-600">{h.moTa}</p>
                    <div className="mt-3">
                      <GiaHopQua hop={h} />
                    </div>
                  </div>
                  {/* Ảnh LCP (thẻ đầu): cùng ảnh và cùng sizes với thẻ đầu bản điện thoại nên chỉ tải trước một lần.
                      Màn hình cao ≥ 780px: ảnh thấp lại theo màn hình để tiêu đề Danh mục đầu luôn ló lên ~90px
                      (kể cả khi có dải "Cửa hàng sắp mở bán"); thấp hơn thì ảnh vuông và chính thẻ bị mép dưới cắt ngang. */}
                  <Anh
                    src={h.anh.url}
                    alt=""
                    co="lon"
                    uuTien={i === 0}
                    className="mt-auto aspect-square [@media(min-height:780px)]:max-h-[calc(100svh-34rem)]"
                  />
                </Link>
              ))}
            </DaiTruot>
          </section>
        )}

        {bang(bangDanhMuc.slice(0, sauBang))}
        <div className="mx-auto mt-12 khung-cua-hang">
          <KhoiDiaDanh theoMien={theoMien} kieu="may-tinh" />
        </div>
        {bang(bangDanhMuc.slice(sauBang))}
      </div>

      {/* ---------- Điện thoại (M2) ---------- */}
      <div className="md:hidden">
        {tatCaHop.length > 0 && (
          // Ảnh thẻ cao 9–13rem theo màn hình: máy màn thấp (iPhone 14, Galaxy S9+) vẫn thấy đầu "Gợi ý cho bạn"
          // trên thanh tab, kể cả khi có dải "Cửa hàng sắp mở bán".
          <section className="pt-4 [--cao-anh:clamp(9rem,calc(100svh-32rem),13rem)]">
            <NhanNho className="px-4">Quà biếu</NhanNho>
            {/* Nút ‹ › nằm giữa phần ảnh của thẻ. */}
            <DaiTruot ten="Hộp quà" className="mt-2 gap-3 px-4" doCaoNut="top-[calc(0.5rem+var(--cao-anh)/2)]">
              {tatCaHop.map((h, i) => (
                <Link key={h.slug} href={`/hop-qua/${h.slug}`} className="w-[85%] shrink-0 snap-center bg-cream-deep">
                  <Anh src={h.anh.url} alt="" co="lon" uuTien={i === 0} className="h-(--cao-anh)" />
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
        {goiY.length > 0 && (
          <section className="mt-6 px-4">
            <h2 className="font-heading text-2xl">Gợi ý cho bạn</h2>
            <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-6">
              {goiY.slice(0, GOI_Y_DAU).map((d) => (
                <TheDacSan key={d.slug} dacSan={d} />
              ))}
            </div>
          </section>
        )}
        <div className="mt-10">
          <KhoiDiaDanh theoMien={theoMien} kieu="dien-thoai" />
        </div>
        {goiY.length > GOI_Y_DAU && (
          <section className="mt-10 px-4">
            <h2 className="font-heading text-2xl">Thêm gợi ý</h2>
            <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-6">
              {goiY.slice(GOI_Y_DAU).map((d) => (
                <TheDacSan key={d.slug} dacSan={d} />
              ))}
            </div>
          </section>
        )}
        {/* Cuối trang: lối đi tiếp thay vì hết trang. */}
        <nav aria-label="Khám phá thêm" className="mt-10 grid gap-3 px-4">
          <Link href="/dia-danh" className="flex min-h-11 items-center justify-center bg-son-mai px-6 text-[#f1e3c6]">
            Khám phá theo Địa danh
          </Link>
          <Link href="/hop-qua" className="flex min-h-11 items-center justify-center border border-son-mai px-6">
            Mọi hộp quà
          </Link>
        </nav>
      </div>

      {tatCaHop.length === 0 && bangDanhMuc.length === 0 && (
        <p className="mx-auto max-w-xl px-4 py-24 text-center text-stone-600">
          Cửa hàng chưa có sản phẩm. Ở máy phát triển, chạy <code>pnpm db:reset</code> để có dữ liệu mẫu.
        </p>
      )}
    </>
  );
}
