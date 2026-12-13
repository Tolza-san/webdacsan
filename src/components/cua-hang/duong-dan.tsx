import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Breadcrumb hiển thị (Trang chủ › … › trang hiện tại), cùng danh sách mục với JSON-LD BreadcrumbList.
 * Chỉ hiện trên máy tính: điện thoại đã có thanh tab đáy và nhãn Địa danh phía trên tên món,
 * thêm một dòng nữa sẽ đẩy nút mua xuống thấp.
 */
export function DuongDan({ muc, className }: { muc: { ten: string; duongDan: string }[]; className?: string }) {
  const tatCa = [{ ten: "Trang chủ", duongDan: "/" }, ...muc];
  return (
    <nav aria-label="Đường dẫn" className={cn("hidden text-sm text-stone-600 md:block", className)}>
      <ol className="flex flex-wrap items-center gap-1.5">
        {tatCa.map((m, i) => {
          const cuoi = i === tatCa.length - 1;
          return (
            <li key={m.duongDan} className="flex items-center gap-1.5">
              {i > 0 && <ChevronRight aria-hidden className="size-3.5 shrink-0" />}
              {cuoi ? (
                <span aria-current="page" className="text-navy">
                  {m.ten}
                </span>
              ) : (
                <Link href={m.duongDan} className="hover:text-son-mai hover:underline">
                  {m.ten}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
