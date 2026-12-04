"use client";

import { useId, useState, useTransition } from "react";
import { toast } from "sonner";
import { chayQuetQuaHan, giaLapGiaoDichKhongKhop, luiThoiDiemDat25Gio, type KetQuaDev } from "@/app/dev/hanh-dong";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/** Chạy một action dev, báo kết quả bằng toast và dòng trạng thái (aria-live). */
function useChayDev() {
  const [dangChay, batDau] = useTransition();
  const [ketQua, setKetQua] = useState<KetQuaDev | null>(null);
  const chay = (hanhDong: () => Promise<KetQuaDev>) =>
    batDau(async () => {
      const kq = await hanhDong();
      setKetQua(kq);
      if (kq.ok) toast.success(kq.thongBao);
      else toast.error(kq.loi);
    });
  const trangThai = (
    <p role="status" className={ketQua && !ketQua.ok ? "text-sm text-destructive" : "text-sm text-muted-foreground"}>
      {ketQua ? (ketQua.ok ? ketQua.thongBao : ketQua.loi) : null}
    </p>
  );
  return { dangChay, chay, trangThai };
}

export function NutGiaoDichKhongKhop() {
  const { dangChay, chay, trangThai } = useChayDev();
  const id = useId();
  const [soTien, setSoTien] = useState("270000");
  return (
    <form
      className="space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        chay(() => giaLapGiaoDichKhongKhop({ soTien: Number(soTien) }));
      }}
    >
      <div className="flex flex-wrap items-end gap-2">
        <div className="grid gap-1.5">
          <Label htmlFor={id}>Số tiền (đ)</Label>
          <Input id={id} inputMode="numeric" className="w-40" value={soTien} onChange={(e) => setSoTien(e.target.value.replace(/\D/g, ""))} />
        </div>
        <Button type="submit" disabled={dangChay || !soTien}>
          Giao dịch không khớp mã đơn nào
        </Button>
      </div>
      {trangThai}
    </form>
  );
}

export function NutChayQuetQuaHan() {
  const { dangChay, chay, trangThai } = useChayDev();
  return (
    <div className="space-y-2">
      <Button disabled={dangChay} onClick={() => chay(chayQuetQuaHan)}>
        Chạy ngay
      </Button>
      {trangThai}
    </div>
  );
}

export function FormLuiThoiGian() {
  const { dangChay, chay, trangThai } = useChayDev();
  const id = useId();
  const [maDon, setMaDon] = useState("");
  return (
    <form
      className="space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        chay(() => luiThoiDiemDat25Gio({ maDon }));
      }}
    >
      <div className="flex flex-wrap items-end gap-2">
        <div className="grid gap-1.5">
          <Label htmlFor={id}>Mã đơn</Label>
          <Input
            id={id}
            value={maDon}
            onChange={(e) => setMaDon(e.target.value.toUpperCase())}
            placeholder="DSXXXXXX"
            maxLength={8}
            autoComplete="off"
            className="w-40 font-mono"
            required
          />
        </div>
        <Button type="submit" disabled={dangChay || maDon.trim().length !== 8}>
          Lùi thời điểm đặt 25 giờ
        </Button>
      </div>
      {trangThai}
    </form>
  );
}
