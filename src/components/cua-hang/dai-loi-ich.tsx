import { PackageCheck, Truck, WalletCards } from "lucide-react";
import { dinhDangTien } from "@/lib/dinh-dang";
import { cn } from "@/lib/utils";

/**
 * Dải lợi ích ở đầu trang chủ: Ship từ … · Miễn phí từ … · Kiểm hàng khi nhận.
 * Số tiền lấy từ Cấu hình (cùng nguồn với dòng ship ở trang Đặc sản); tắt miễn phí ship thì bỏ vế đó.
 * Máy tính: một hàng giữa băng mảnh. Điện thoại: 3 cột đều nhau, icon trên chữ nhỏ, mỗi ý tối đa 2 dòng.
 */
export function DaiLoiIch({
  phiShipTu,
  nguongMienPhi,
  className,
}: {
  phiShipTu: number;
  nguongMienPhi: number | null;
  className?: string;
}) {
  const y: { icon: typeof Truck; chu: string }[] = [
    { icon: Truck, chu: `Ship từ ${dinhDangTien(phiShipTu)}` },
    ...(nguongMienPhi !== null ? [{ icon: WalletCards, chu: `Miễn phí ship từ ${dinhDangTien(nguongMienPhi)}` }] : []),
    { icon: PackageCheck, chu: "Kiểm hàng khi nhận" },
  ];
  return (
    <ul
      aria-label="Lợi ích khi mua"
      className={cn(
        "flex justify-center bg-cream-deep text-stone-700 max-md:gap-2 max-md:px-3 max-md:py-2.5 max-md:text-xs md:gap-10 md:py-2 md:text-sm",
        className,
      )}
    >
      {y.map(({ icon: Icon, chu }) => (
        <li key={chu} className="flex items-center gap-1.5 max-md:flex-1 max-md:flex-col max-md:gap-1 max-md:text-center">
          <Icon aria-hidden className="size-4 shrink-0 text-bronze-dam" strokeWidth={1.75} />
          {chu}
        </li>
      ))}
    </ul>
  );
}
