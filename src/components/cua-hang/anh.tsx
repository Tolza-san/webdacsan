import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * Ảnh sản phẩm/hộp quà/địa danh. Chỉ dùng vài bộ `sizes` cố định để giới hạn số lượt
 * tối ưu ảnh trên Vercel Hobby (mục 13). Ảnh giữ chỗ là SVG nên không đi qua bộ tối ưu.
 */
const SIZES = {
  the: "(min-width: 768px) 25vw, 50vw",
  lon: "(min-width: 768px) 50vw, 100vw",
  nho: "96px",
} as const;

export function Anh({
  src,
  alt,
  co = "the",
  uuTien = false,
  className,
}: {
  src: string;
  alt: string;
  co?: keyof typeof SIZES;
  uuTien?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("relative overflow-hidden bg-cream-deep", className)}>
      {src && (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={SIZES[co]}
          preload={uuTien}
          unoptimized={src.endsWith(".svg")}
          className="object-cover"
        />
      )}
    </div>
  );
}
