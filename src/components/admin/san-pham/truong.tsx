import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

/** Lớp CSS cho <select> gốc, cùng kiểu với Input của shadcn. */
export const LOP_SELECT =
  "h-8 w-full rounded-lg border border-input bg-transparent px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30";

/** Một ô trong form: nhãn, ô nhập, gợi ý. */
export function Truong({
  id,
  nhan,
  goiY,
  batBuoc,
  className,
  children,
}: {
  id: string;
  nhan: string;
  goiY?: React.ReactNode;
  batBuoc?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor={id}>
        {nhan}
        {batBuoc && <span className="text-destructive" aria-hidden>*</span>}
      </Label>
      {children}
      {goiY && <p className="text-xs text-muted-foreground">{goiY}</p>}
    </div>
  );
}

/** Khối có tiêu đề trong form dài. */
export function KhoiForm({ tieuDe, moTa, children }: { tieuDe: string; moTa?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4 rounded-xl border p-4 md:p-6">
      <div>
        <h2 className="font-semibold">{tieuDe}</h2>
        {moTa && <p className="text-sm text-muted-foreground">{moTa}</p>}
      </div>
      {children}
    </section>
  );
}

/** Số nguyên từ ô nhập: rỗng hoặc sai thành NaN (Zod báo lỗi), bỏ dấu chấm/phẩy/khoảng trắng nghìn. */
export function docSo(s: string): number {
  const t = s.replace(/[.,\s]/g, "");
  return t === "" ? Number.NaN : Number(t);
}
