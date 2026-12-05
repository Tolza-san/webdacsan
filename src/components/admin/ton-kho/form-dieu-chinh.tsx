"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { dieuChinh } from "@/app/admin/(co-quyen)/ton-kho/hanh-dong";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type LyDo = "nhap_hang" | "kiem_ke" | "hong";
const LUA_CHON: { ma: LyDo; ten: string; nhanSo: string }[] = [
  { ma: "nhap_hang", ten: "Nhập hàng (cộng thêm)", nhanSo: "Số lượng nhập" },
  { ma: "kiem_ke", ten: "Kiểm kê (đặt đúng số đếm được)", nhanSo: "Số đếm được" },
  { ma: "hong", ten: "Hỏng / mất (trừ đi)", nhanSo: "Số lượng hỏng/mất" },
];

/** Nút + hộp thoại điều chỉnh tồn kho của một Quy cách. */
export function NutDieuChinh({ quyCachId, ten, tonKho }: { quyCachId: number; ten: string; tonKho: number }) {
  const [mo, setMo] = useState(false);
  const [lyDo, setLyDo] = useState<LyDo>("nhap_hang");
  const [so, setSo] = useState("");
  const [ghiChu, setGhiChu] = useState("");
  const [loi, setLoi] = useState<string | null>(null);
  const [dangLuu, batDau] = useTransition();
  const lc = LUA_CHON.find((x) => x.ma === lyDo)!;
  const n = Number(so);
  const soMoi = so === "" || !Number.isInteger(n) ? null : lyDo === "nhap_hang" ? tonKho + n : lyDo === "hong" ? tonKho - n : n;

  return (
    <>
      <Button type="button" variant="outline" size="sm" onClick={() => setMo(true)} aria-label={`Điều chỉnh tồn kho ${ten}`}>
        Điều chỉnh
      </Button>
      <Dialog
        open={mo}
        onOpenChange={(v) => {
          setMo(v);
          if (!v) {
            setSo("");
            setGhiChu("");
            setLoi(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Điều chỉnh tồn kho</DialogTitle>
            <DialogDescription>
              {ten} · đang có {tonKho}
            </DialogDescription>
          </DialogHeader>
          <form
            id={`dieu-chinh-${quyCachId}`}
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              batDau(async () => {
                const kq = await dieuChinh({ quyCachId, lyDo, soLuong: n, ghiChu: ghiChu || undefined });
                if (!kq.ok) {
                  setLoi(kq.loi);
                  return;
                }
                toast.success(`Đã cập nhật: ${ten} còn ${kq.soMoi}.`);
                setMo(false);
              });
            }}
          >
            <fieldset className="space-y-1.5">
              <legend className="text-sm font-medium">Lý do</legend>
              {LUA_CHON.map((x) => (
                <label key={x.ma} className="flex items-center gap-2 text-sm">
                  <input type="radio" name="lyDo" value={x.ma} checked={lyDo === x.ma} onChange={() => setLyDo(x.ma)} />
                  {x.ten}
                </label>
              ))}
            </fieldset>
            <div className="space-y-1.5">
              <Label htmlFor={`so-${quyCachId}`}>{lc.nhanSo}</Label>
              <Input id={`so-${quyCachId}`} inputMode="numeric" required value={so} onChange={(e) => setSo(e.target.value.replace(/\D/g, ""))} />
              {soMoi !== null && (
                <p className={soMoi < 0 ? "text-destructive text-sm" : "text-muted-foreground text-sm"} aria-live="polite">
                  {tonKho} → {soMoi}
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`ghi-chu-${quyCachId}`}>Ghi chú (không bắt buộc)</Label>
              <Input id={`ghi-chu-${quyCachId}`} maxLength={200} value={ghiChu} onChange={(e) => setGhiChu(e.target.value)} placeholder="vd. Lô nhập 05/12" />
            </div>
            {loi && (
              <p role="alert" className="text-destructive text-sm">
                {loi}
              </p>
            )}
          </form>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setMo(false)}>
              Thôi
            </Button>
            <Button type="submit" form={`dieu-chinh-${quyCachId}`} disabled={dangLuu || soMoi === null || soMoi < 0}>
              Lưu
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
