"use client";

import { ArrowDownIcon, ArrowUpIcon, Trash2Icon } from "lucide-react";
import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { taoAlt } from "@/lib/anh/khung-cat";
import { NutTaiAnh } from "./nut-tai-anh";

export type AnhForm = { url: string; alt: string };

/** Đổi chỗ phần tử i với i±1 (dùng cho nút lên/xuống). */
export function doiCho<T>(ds: readonly T[], i: number, huong: -1 | 1): T[] {
  const j = i + huong;
  if (j < 0 || j >= ds.length) return [...ds];
  const moi = [...ds];
  [moi[i], moi[j]] = [moi[j], moi[i]];
  return moi;
}

/**
 * Danh sách ảnh có thứ tự; ảnh đầu là ảnh đại diện. Thứ tự đổi bằng nút lên/xuống (kéo thả: P2).
 * Alt tự sinh từ tên khi thêm, sửa được.
 */
export function DanhSachAnh({
  anh,
  onChange,
  ten,
  tiLe,
  toiDa = 12,
}: {
  anh: AnhForm[];
  onChange: (anh: AnhForm[]) => void;
  ten: string;
  tiLe: number;
  toiDa?: number;
}) {
  return (
    <div className="space-y-3">
      {anh.length === 0 && <p className="text-sm text-muted-foreground">Chưa có ảnh.</p>}
      <ol className="space-y-2">
        {anh.map((a, i) => (
          <li key={a.url} className="flex items-center gap-3 rounded-lg border p-2">
            <div className="relative aspect-[4/5] w-14 shrink-0 overflow-hidden rounded bg-muted">
              <Image src={a.url} alt="" fill sizes="56px" unoptimized className="object-cover" />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                Ảnh {i + 1}
                {i === 0 && <Badge variant="secondary">Ảnh đại diện</Badge>}
              </div>
              <Input
                aria-label={`Mô tả (alt) ảnh ${i + 1}`}
                value={a.alt}
                onChange={(e) => onChange(anh.map((x, j) => (j === i ? { ...x, alt: e.target.value } : x)))}
              />
            </div>
            <div className="flex shrink-0 gap-1">
              <Button type="button" size="icon-sm" variant="ghost" aria-label={`Đưa ảnh ${i + 1} lên`} disabled={i === 0} onClick={() => onChange(doiCho(anh, i, -1))}>
                <ArrowUpIcon />
              </Button>
              <Button type="button" size="icon-sm" variant="ghost" aria-label={`Đưa ảnh ${i + 1} xuống`} disabled={i === anh.length - 1} onClick={() => onChange(doiCho(anh, i, 1))}>
                <ArrowDownIcon />
              </Button>
              <Button type="button" size="icon-sm" variant="ghost" aria-label={`Bỏ ảnh ${i + 1}`} onClick={() => onChange(anh.filter((_, j) => j !== i))}>
                <Trash2Icon />
              </Button>
            </div>
          </li>
        ))}
      </ol>
      {anh.length < toiDa && (
        <NutTaiAnh
          tiLe={tiLe}
          nhieu
          onTaiXong={(urls) =>
            onChange([...anh, ...urls.map((url, k) => ({ url, alt: taoAlt(ten, anh.length + k) }))].slice(0, toiDa))
          }
        />
      )}
      <p className="text-xs text-muted-foreground">
        Ảnh được cắt giữa theo tỉ lệ {tiLe > 1 ? "16:9" : "4:5"} và nén trước khi tải lên (cạnh dài tối đa 2.000px). Nên có ảnh nhãn thật.
      </p>
    </div>
  );
}
