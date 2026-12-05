"use client";

import { ImagePlusIcon } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { xuLyVaTaiAnh } from "@/lib/anh/xu-ly-anh";

/** Nút chọn ảnh: cắt giữa theo tỉ lệ, nén ở trình duyệt, tải lên, trả URL qua `onTaiXong`. */
export function NutTaiAnh({
  tiLe,
  nhieu = false,
  chu = "Thêm ảnh",
  onTaiXong,
}: {
  tiLe: number;
  nhieu?: boolean;
  chu?: string;
  onTaiXong: (urls: string[]) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [dangTai, setDangTai] = useState(false);

  async function chon(e: React.ChangeEvent<HTMLInputElement>) {
    const teps = [...(e.target.files ?? [])];
    e.target.value = "";
    if (teps.length === 0) return;
    setDangTai(true);
    const urls: string[] = [];
    for (const tep of teps) {
      try {
        urls.push(await xuLyVaTaiAnh(tep, tiLe));
      } catch (loi) {
        toast.error(`${tep.name}: ${loi instanceof Error ? loi.message : "Tải ảnh thất bại."}`);
      }
    }
    setDangTai(false);
    if (urls.length > 0) onTaiXong(urls);
  }

  return (
    <>
      <input
        ref={ref}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple={nhieu}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={chon}
      />
      <Button type="button" variant="outline" disabled={dangTai} onClick={() => ref.current?.click()}>
        <ImagePlusIcon />
        {dangTai ? "Đang xử lý ảnh…" : chu}
      </Button>
    </>
  );
}
