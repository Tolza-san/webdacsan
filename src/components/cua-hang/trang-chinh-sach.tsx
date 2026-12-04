import { notFound } from "next/navigation";
import type { TrangChinhSach } from "@/lib/chinh-sach";
import { TRANG_CHINH_SACH } from "@/lib/chinh-sach";
import { dinhDangNgay } from "@/lib/dinh-dang";
import { layChinhSach } from "@/lib/doc-du-lieu";
import { Markdown } from "./markdown";

/** Trang chính sách: hiện Phiên bản chính sách hiện hành kèm "Cập nhật ngày…" (mục 10.3). */
export async function NoiDungChinhSach({ trang }: { trang: TrangChinhSach }) {
  const ban = await layChinhSach(trang);
  const thongTin = TRANG_CHINH_SACH.find((t) => t.trang === trang)!;
  if (!ban) notFound();
  return (
    <article className="mx-auto max-w-3xl px-4 py-10 md:py-16">
      <h1 className="font-heading text-3xl md:text-5xl">{thongTin.tieuDe}</h1>
      <p className="mt-3 text-sm text-stone-600">
        Phiên bản {ban.soPhienBan} · Cập nhật ngày {dinhDangNgay(ban.ngayHieuLuc)}
      </p>
      <div className="mt-8">
        <Markdown>{ban.noiDung}</Markdown>
      </div>
    </article>
  );
}
