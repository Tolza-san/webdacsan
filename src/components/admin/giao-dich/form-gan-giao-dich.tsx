"use client";

import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { toast } from "sonner";
import { ganGiaoDichVaoDon } from "@/app/admin/(co-quyen)/giao-dich/hanh-dong";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { dinhDangTien } from "@/lib/dinh-dang";

/** Ô "Gán vào đơn" cho một Giao dịch chưa khớp (mục 6.2). Dùng được trên điện thoại. */
export function FormGanGiaoDich({ giaoDichId, soTien }: { giaoDichId: number; soTien: number }) {
  const router = useRouter();
  const id = useId();
  const [maDon, setMaDon] = useState("");
  const [loi, setLoi] = useState<string | null>(null);
  const [dangGan, batDau] = useTransition();

  return (
    <form
      noValidate
      className="grid gap-1"
      onSubmit={(e) => {
        e.preventDefault();
        batDau(async () => {
          const kq = await ganGiaoDichVaoDon({ giaoDichId, maDon });
          if (kq.ok) {
            setLoi(null);
            toast.success(kq.thongBao, { action: { label: "Mở đơn", onClick: () => router.push(`/admin/don-hang/${kq.maDon}`) } });
            router.refresh();
          } else {
            setLoi(kq.loi);
            toast.error(kq.loi);
          }
        });
      }}
    >
      <Label htmlFor={id} className="sr-only">
        Mã đơn để gán giao dịch {dinhDangTien(soTien)}
      </Label>
      <div className="flex gap-2">
        <Input
          id={id}
          value={maDon}
          onChange={(e) => setMaDon(e.target.value.toUpperCase())}
          placeholder="Mã đơn"
          maxLength={8}
          autoComplete="off"
          className="w-32 font-mono"
          aria-invalid={loi ? true : undefined}
          aria-describedby={loi ? `${id}-loi` : undefined}
        />
        <Button type="submit" size="sm" disabled={dangGan || maDon.trim().length !== 8}>
          {dangGan ? "Đang gán…" : "Gán"}
        </Button>
      </div>
      {loi && (
        <p id={`${id}-loi`} className="text-xs text-destructive">
          {loi}
        </p>
      )}
    </form>
  );
}
