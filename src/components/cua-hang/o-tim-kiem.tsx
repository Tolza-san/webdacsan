import { Search } from "lucide-react";
import Form from "next/form";
import { TU_KHOA_DAI_TOI_DA } from "@/lib/danh-muc-hang/xem";
import { cn } from "@/lib/utils";

/**
 * Ô tìm kiếm gửi sang /tim-kiem?q=… (next/form: chuyển trang phía trình duyệt, vẫn chạy khi chưa có JS).
 * `nen="toi"` cho header đỏ sơn mài, `nen="sang"` cho trang Tìm kiếm.
 */
export function OTimKiem({
  macDinh,
  tuDongFocus = false,
  nen,
  className,
}: {
  macDinh?: string;
  tuDongFocus?: boolean;
  nen: "toi" | "sang";
  className?: string;
}) {
  return (
    <Form action="/tim-kiem" role="search" aria-label="Tìm sản phẩm" className={cn("relative", className)}>
      <Search
        aria-hidden
        className={cn(
          "pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2",
          nen === "toi" ? "text-[#f1e3c6]/70" : "text-stone-500",
        )}
      />
      <input
        // Đổi từ khoá (bấm link/quay lại) thì ô hiện đúng từ khoá mới.
        key={macDinh}
        type="search"
        name="q"
        defaultValue={macDinh}
        autoFocus={tuDongFocus}
        maxLength={TU_KHOA_DAI_TOI_DA}
        enterKeyHint="search"
        aria-label="Từ khoá"
        placeholder={nen === "toi" ? "Tìm sản phẩm…" : "Tìm đặc sản, hộp quà…"}
        className={cn(
          "w-full rounded-full py-2 pr-4 pl-9 text-sm outline-none focus-visible:ring-2",
          nen === "toi"
            ? "bg-white/10 text-[#f1e3c6] placeholder:text-[#f1e3c6]/60 focus-visible:bg-white/15 focus-visible:ring-gold"
            : "border border-stone-300 bg-white text-navy placeholder:text-stone-500 focus-visible:ring-son-mai",
        )}
      />
    </Form>
  );
}
