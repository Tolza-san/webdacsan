"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { layXa } from "@/app/(cua-hang)/hanh-dong";
import { suaNguoiNhanDon } from "@/app/admin/(co-quyen)/don-hang/hanh-dong";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type GiaTri = { hoTen: string; sdt: string; tinhMa: string; xaMa: string; diaChiChiTiet: string; ghiChu: string };

/** Sửa người nhận (trước khi giao). Đổi tỉnh: phí ship giữ nguyên, có cảnh báo nếu phí theo bảng khác. */
export function FormNguoiNhan({ maDon, giaTri, danhSachTinh }: { maDon: string; giaTri: GiaTri; danhSachTinh: { ma: string; ten: string }[] }) {
  const router = useRouter();
  const [v, setV] = useState(giaTri);
  const [dsXa, setDsXa] = useState<{ ma: string; ten: string }[]>([]);
  const [dangLuu, batDau] = useTransition();

  useEffect(() => {
    let con = true;
    layXa(v.tinhMa).then((x) => con && setDsXa(x));
    return () => {
      con = false;
    };
  }, [v.tinhMa]);

  const o = (k: keyof GiaTri, nhan: string) => (
    <div className="grid gap-1.5">
      <Label htmlFor={`nn-${k}`}>{nhan}</Label>
      <Input id={`nn-${k}`} value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} />
    </div>
  );

  return (
    <form
      className="grid gap-3 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        batDau(async () => {
          const kq = await suaNguoiNhanDon(maDon, v);
          if (!kq.ok) return void toast.error(kq.loi);
          if (kq.canhBao) toast.warning(kq.canhBao, { duration: 10_000 });
          else toast.success("Đã lưu người nhận");
          router.refresh();
        });
      }}
    >
      {o("hoTen", "Họ tên")}
      {o("sdt", "Số điện thoại")}
      <div className="grid gap-1.5">
        <Label htmlFor="nn-tinh">Tỉnh/Thành</Label>
        <select id="nn-tinh" value={v.tinhMa} onChange={(e) => setV({ ...v, tinhMa: e.target.value, xaMa: "" })} className="h-8 rounded-lg border bg-background px-2 text-sm">
          {danhSachTinh.map((t) => <option key={t.ma} value={t.ma}>{t.ten}</option>)}
        </select>
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="nn-xa">Phường/Xã</Label>
        <select id="nn-xa" value={v.xaMa} onChange={(e) => setV({ ...v, xaMa: e.target.value })} className="h-8 rounded-lg border bg-background px-2 text-sm">
          <option value="">Chọn Phường/Xã</option>
          {dsXa.map((x) => <option key={x.ma} value={x.ma}>{x.ten}</option>)}
        </select>
      </div>
      {o("diaChiChiTiet", "Số nhà, tên đường")}
      {o("ghiChu", "Ghi chú")}
      <div className="sm:col-span-2">
        <Button type="submit" disabled={dangLuu || !v.xaMa}>Lưu người nhận</Button>
      </div>
    </form>
  );
}
