"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { giaLapSePay } from "@/app/dev/hanh-dong";
import { Button } from "@/components/ui/button";
import { CHENH_LECH_GIA_LAP } from "@/lib/dev/gia-lap-sepay";
import { dinhDangTien } from "@/lib/dinh-dang";

/**
 * Giả lập SePay (mục 15.2, chỉ ngoài production): các nút gọi chính endpoint webhook với khoá hợp lệ.
 * Trang cha chỉ render khi devToolsEnabled; action kiểm tra lại.
 */
export function GiaLapSePay({ maDon, tongTien, coKhoa, coGiaoDich }: { maDon: string; tongTien: number; coKhoa: boolean; coGiaoDich: boolean }) {
  const router = useRouter();
  const [dangChay, batDau] = useTransition();
  const chay = (loai: "du" | "thieu" | "thua" | "gui_lai") =>
    batDau(async () => {
      const kq = await giaLapSePay({ maDon, loai });
      if (kq.ok) toast.success(kq.thongBao);
      else toast.error(kq.loi);
      router.refresh();
    });

  if (!coKhoa) {
    return (
      <p className="text-sm">
        Chưa đặt <code>SEPAY_WEBHOOK_KEY</code>. Thêm dòng <code>SEPAY_WEBHOOK_KEY=khoa-dev-bat-ky</code> vào <code>.env.local</code> rồi khởi
        động lại dev server.
      </p>
    );
  }
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" disabled={dangChay} onClick={() => chay("du")}>
          Nhận đủ ({dinhDangTien(tongTien)})
        </Button>
        <Button variant="outline" disabled={dangChay} onClick={() => chay("thieu")}>
          Nhận thiếu ({dinhDangTien(Math.max(0, tongTien - CHENH_LECH_GIA_LAP))})
        </Button>
        <Button variant="outline" disabled={dangChay} onClick={() => chay("thua")}>
          Nhận thừa ({dinhDangTien(tongTien + CHENH_LECH_GIA_LAP)})
        </Button>
        <Button variant="outline" disabled={dangChay || !coGiaoDich} onClick={() => chay("gui_lai")}>
          Gửi lại giao dịch vừa gửi
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">Gọi POST /api/webhook/sepay với header Apikey hợp lệ, như SePay thật.</p>
    </div>
  );
}
