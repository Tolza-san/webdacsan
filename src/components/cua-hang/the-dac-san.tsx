import Link from "next/link";
import type { TheDacSan as DuLieuThe } from "@/lib/danh-muc-hang/xem";
import { dinhDangTien } from "@/lib/dinh-dang";
import { cn } from "@/lib/utils";
import { Anh } from "./anh";

/** Thẻ ảnh dọc 4:5 của một Đặc sản: dùng trong băng cuộn ngang và lưới. */
export function TheDacSan({ dacSan, className }: { dacSan: DuLieuThe; className?: string }) {
  return (
    <Link href={`/dac-san/${dacSan.slug}`} className={cn("group block", className)}>
      <Anh src={dacSan.anh.url} alt="" className="aspect-[4/5] group-hover:opacity-90" />
      <p className="mt-3 text-[11px] uppercase tracking-widest text-bronze-dam">{dacSan.diaDanhTen}</p>
      <p className="font-heading text-base leading-snug md:text-lg">{dacSan.ten}</p>
      <p className="mt-1 text-sm">
        {dacSan.nhieuQuyCach && "Từ "}
        {dinhDangTien(dacSan.giaTu)}
        {dacSan.hetHang && <span className="ml-2 text-stone-600">· Hết hàng</span>}
      </p>
    </Link>
  );
}

export function LuoiDacSan({ dacSan }: { dacSan: DuLieuThe[] }) {
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-4 md:gap-x-6 md:gap-y-10">
      {dacSan.map((d) => (
        <TheDacSan key={d.slug} dacSan={d} />
      ))}
    </div>
  );
}
