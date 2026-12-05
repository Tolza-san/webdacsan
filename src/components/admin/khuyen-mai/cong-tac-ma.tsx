"use client";

import { useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import { doiTrangThaiMaHanhDong } from "@/app/admin/(co-quyen)/ma-giam-gia/hanh-dong";
import { Switch } from "@/components/ui/switch";

/** Công tắc Bật/Tắt Mã giảm giá ngay trong danh sách. */
export function CongTacMa({ id, ma, trangThai }: { id: number; ma: string; trangThai: "bat" | "tat" }) {
  const router = useRouter();
  const [dangDoi, batDau] = useTransition();
  const [bat, datBat] = useOptimistic(trangThai === "bat");

  return (
    <div className="flex items-center gap-2">
      <Switch
        checked={bat}
        disabled={dangDoi}
        aria-label={`Bật mã ${ma}`}
        onCheckedChange={(moi) =>
          batDau(async () => {
            datBat(moi);
            const kq = await doiTrangThaiMaHanhDong(id, moi ? "bat" : "tat");
            if (!kq.ok) return void toast.error(kq.loi);
            toast.success(moi ? `Đã bật mã ${ma}.` : `Đã tắt mã ${ma}.`);
            router.refresh();
          })
        }
      />
      <span className="text-sm text-muted-foreground" aria-hidden>
        {bat ? "Bật" : "Tắt"}
      </span>
    </div>
  );
}
