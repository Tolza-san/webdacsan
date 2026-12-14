import type { Metadata } from "next";
import Link from "next/link";
import { Anh } from "@/components/cua-hang/anh";
import { ChonMien } from "@/components/cua-hang/chon-mien";
import { NhanNho } from "@/components/cua-hang/nhan-nho";
import { MIEN, type Mien } from "@/lib/dia-gioi";
import { TEN_MIEN, tongHopDiaDanh } from "@/lib/danh-muc-hang/xem";
import { layDanhMucHang } from "@/lib/doc-du-lieu";
import { JsonLd } from "@/components/cua-hang/json-ld";
import { getEnv } from "@/lib/env";
import { openGraphTrang } from "@/lib/seo";
import { jsonLdBreadcrumb } from "@/lib/seo/json-ld";

export const metadata: Metadata = {
  title: "Địa danh",
  description: "Đặc sản theo địa danh ba miền Bắc, Trung, Nam.",
  alternates: { canonical: "/dia-danh" },
  openGraph: openGraphTrang("/dia-danh"),
};

/** Tổng hợp Địa danh: máy tính 3 cột Bắc/Trung/Nam; điện thoại chọn miền. */
export default async function TongHopDiaDanh() {
  const theoMien = tongHopDiaDanh(await layDanhMucHang());

  const danhSach = (mien: Mien) =>
    theoMien[mien].length === 0 ? (
      <p className="text-sm text-stone-600">Chưa có đặc sản.</p>
    ) : (
      <div className="space-y-3">
        {theoMien[mien].map(({ diaDanh, mon }) => (
          <Link key={diaDanh.slug} href={`/dia-danh/${diaDanh.slug}`} className="block bg-cream-deep p-4 hover:bg-cream-deep/70">
            <p className="font-heading text-xl">{diaDanh.ten}</p>
            <p className="text-xs text-stone-600">
              {diaDanh.moTaNgan} · {mon.length} món
            </p>
            <div className="mt-3 flex gap-2">
              {mon.slice(0, 4).map((m) => (
                <Anh key={m.slug} src={m.anh.url} alt="" co="nho" className="h-16 w-14" />
              ))}
            </div>
          </Link>
        ))}
      </div>
    );

  return (
    <>
      <JsonLd data={jsonLdBreadcrumb(getEnv().APP_URL, [{ ten: "Địa danh", duongDan: "/dia-danh" }])} />
      <div className="px-4 pt-5 md:bg-cream-deep md:py-14 md:text-center">
        <NhanNho>Ba miền</NhanNho>
        <h1 className="font-heading text-3xl md:mt-2 md:text-5xl">Địa danh</h1>
      </div>
      <div className="mx-auto mt-10 hidden khung-cua-hang grid-cols-3 gap-8 px-4 md:grid">
        {MIEN.map((m) => (
          <section key={m}>
            <h2 className="mb-4 border-b border-stone-300 pb-2 font-heading text-2xl">{TEN_MIEN[m]}</h2>
            {danhSach(m)}
          </section>
        ))}
      </div>
      <div className="md:hidden">
        <ChonMien khoi={{ bac: danhSach("bac"), trung: danhSach("trung"), nam: danhSach("nam") }} />
      </div>
    </>
  );
}
