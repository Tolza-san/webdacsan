import { cn } from "@/lib/utils";

/** Nhãn nhỏ viết hoa giãn chữ màu đồng (mục 11, 14). */
export function NhanNho({ children, className }: { children: React.ReactNode; className?: string }) {
  return <p className={cn("text-xs uppercase tracking-[0.3em] text-bronze-dam", className)}>{children}</p>;
}
