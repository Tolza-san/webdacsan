import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Anh } from "@/components/cua-hang/anh";
import { ChiTietGiaHop, NutMuaHopQua, ThanhPhanHop } from "@/components/cua-hang/khoi-hop-qua";
import { NhanNho } from "@/components/cua-hang/nhan-nho";
import { chiTietHopQua, slugHopQua } from "@/lib/danh-muc-hang/xem";
import { layCauHinh, layDanhMucHang } from "@/lib/doc-du-lieu";
import { catMoTa } from "@/lib/seo";

export async function generateStaticParams() {
  const slugs = slugHopQua(await layDanhMucHang());
  return slugs.length > 0 ? slugs.map((slug) => ({ slug })) : [{ slug: "__trong__" }];
}

export async function generateMetadata({ params }: PageProps<"/hop-qua/[slug]">): Promise<Metadata> {
  const hop = chiTietHopQua(await layDanhMucHang(), (await params).slug);
  if (!hop) return {};
  return {
    title: hop.ten,
    description: catMoTa(hop.moTa),
    robots: hop.dangBan ? undefined : { index: false },
  };
}

export default function TrangChiTietHopQua({ params }: PageProps<"/hop-qua/[slug]">) {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" />}>
      <NoiDung params={params} />
    </Suspense>
  );
}

async function NoiDung({ params }: Pick<PageProps<"/hop-qua/[slug]">, "params">) {
  const [dm, cauHinh] = await Promise.all([layDanhMucHang(), layCauHinh()]);
  const hop = chiTietHopQua(dm, (await params).slug);
  if (!hop) notFound();

  return (
    <div className="mx-auto grid max-w-6xl gap-4 md:grid-cols-2 md:gap-10 md:px-4 md:py-10">
      <Anh src={hop.anh.url} alt={hop.anh.alt} co="lon" uuTien className="aspect-square md:aspect-[4/5]" />
      <div className="px-4 md:px-0">
        <NhanNho>Hộp quà</NhanNho>
        <h1 className="mt-2 font-heading text-2xl md:text-4xl">{hop.ten}</h1>
        <p className="mt-2 text-sm text-stone-600 md:text-base">{hop.moTa}</p>
        <div className="mt-4">
          <ChiTietGiaHop hop={hop} nguongSapHet={cauHinh.nguongSapHet} />
        </div>
        <NutMuaHopQua hop={hop} nhanDon={cauHinh.nhanDon} className="mt-4 w-full rounded-full md:w-auto md:rounded-none" />
        <h2 className="mt-8 font-heading text-lg md:text-2xl">Trong hộp có</h2>
        <div className="mt-3">
          <ThanhPhanHop hop={hop} />
        </div>
      </div>
    </div>
  );
}
