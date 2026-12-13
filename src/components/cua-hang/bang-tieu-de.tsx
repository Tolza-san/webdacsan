import Link from "next/link";
import { cn } from "@/lib/utils";
import { NhanNho } from "./nhan-nho";

/** Băng tiêu đề trang danh sách + nút chuyển Danh mục (máy tính C: băng nền kem; điện thoại M2: chip). */
export function BangTieuDe({
  nhan,
  tieuDe,
  cacDanhMuc,
  danhMucDangChon,
}: {
  nhan: string;
  tieuDe: string;
  cacDanhMuc: { slug: string; ten: string }[];
  danhMucDangChon?: string;
}) {
  return (
    <div className="px-4 pt-5 md:bg-cream-deep md:py-14 md:text-center">
      <NhanNho>{nhan}</NhanNho>
      <h1 className="font-heading text-3xl md:mt-2 md:text-5xl">{tieuDe}</h1>
      <nav aria-label="Danh mục" className="no-scrollbar mt-3 flex gap-2 overflow-x-auto text-sm md:mt-6 md:flex-wrap md:justify-center">
        {cacDanhMuc.map((d) => (
          <Link
            key={d.slug}
            href={`/danh-muc/${d.slug}`}
            aria-current={d.slug === danhMucDangChon ? "page" : undefined}
            className={cn(
              "flex min-h-11 shrink-0 items-center rounded-full bg-cream-deep px-4 md:min-h-0 md:rounded-none md:border md:border-son-mai/30 md:bg-transparent md:py-1.5 md:hover:bg-son-mai md:hover:text-white",
              d.slug === danhMucDangChon && "bg-son-mai text-white md:bg-son-mai",
            )}
          >
            {d.ten}
          </Link>
        ))}
      </nav>
    </div>
  );
}
