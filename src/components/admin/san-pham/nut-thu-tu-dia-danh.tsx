"use client";

import { ArrowDownIcon, ArrowUpIcon } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";
import { doiThuTuDiaDanhHanhDong } from "@/app/admin/(co-quyen)/dia-danh/hanh-dong";
import { Button } from "@/components/ui/button";

/** Nút lên/xuống đổi thứ tự Địa danh (thay cho kéo thả, P2). */
export function NutThuTuDiaDanh({ id, ten, dau, cuoi }: { id: number; ten: string; dau: boolean; cuoi: boolean }) {
  const [dangGui, batDau] = useTransition();
  const doi = (huong: "len" | "xuong") =>
    batDau(async () => {
      const kq = await doiThuTuDiaDanhHanhDong(id, huong);
      if (!kq.ok) toast.error(kq.loi);
    });
  return (
    <div className="flex gap-0.5">
      <Button type="button" size="icon-sm" variant="ghost" aria-label={`Đưa ${ten} lên`} disabled={dau || dangGui} onClick={() => doi("len")}>
        <ArrowUpIcon />
      </Button>
      <Button type="button" size="icon-sm" variant="ghost" aria-label={`Đưa ${ten} xuống`} disabled={cuoi || dangGui} onClick={() => doi("xuong")}>
        <ArrowDownIcon />
      </Button>
    </div>
  );
}
