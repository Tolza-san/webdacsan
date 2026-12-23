"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { anDanhHoaKhach } from "@/app/admin/(co-quyen)/khach-hang/hanh-dong";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/** Ẩn danh hoá một khách (mục 10.5): xác nhận bằng cách gõ lại email. Không đảo ngược được. */
export function NutAnDanh({ email }: { email: string }) {
  const [mo, setMo] = useState(false);
  const [goLai, setGoLai] = useState("");
  const [loi, setLoi] = useState<string | null>(null);
  const [dangXuLy, batDau] = useTransition();
  const khop = goLai.trim().toLowerCase() === email.toLowerCase();

  return (
    <>
      <Button type="button" variant="ghost" size="sm" className="text-destructive" onClick={() => setMo(true)} aria-label={`Ẩn danh hoá ${email}`}>
        Ẩn danh hoá
      </Button>
      <Dialog
        open={mo}
        onOpenChange={(v) => {
          setMo(v);
          if (!v) {
            setGoLai("");
            setLoi(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ẩn danh hoá khách</DialogTitle>
            <DialogDescription>Chỉ làm khi khách yêu cầu xoá dữ liệu. Không hoàn tác được.</DialogDescription>
          </DialogHeader>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            <li>Xoá hẳn tài khoản và Sổ địa chỉ (nếu có).</li>
            <li>Đơn đã kết thúc: thay tên, SĐT, email, địa chỉ bằng &ldquo;Đã ẩn danh&rdquo;; giữ Mã đơn, hàng, tiền, ngày, tỉnh nhận.</li>
            <li>Đơn chưa kết thúc: tự ẩn danh khi đơn kết thúc.</li>
            <li>Xoá hẳn Hội thoại của tài khoản, hoặc có liên hệ để lại trùng email hay SĐT của khách.</li>
          </ul>
          <div className="space-y-1.5">
            <Label htmlFor="go-lai-email">
              Gõ lại email <strong>{email}</strong> để xác nhận
            </Label>
            <Input id="go-lai-email" autoComplete="off" value={goLai} onChange={(e) => setGoLai(e.target.value)} />
          </div>
          {loi && (
            <Alert variant="destructive">
              <AlertDescription>{loi}</AlertDescription>
            </Alert>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setMo(false)}>
              Thôi
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={!khop || dangXuLy}
              onClick={() =>
                batDau(async () => {
                  const kq = await anDanhHoaKhach(email, goLai);
                  if (!kq.ok) {
                    setLoi(kq.loi);
                    return;
                  }
                  setMo(false);
                  toast.success(
                    `Đã ẩn danh ${kq.daAnDanh} đơn${kq.choKetThuc ? `; ${kq.choKetThuc} đơn chưa kết thúc sẽ tự ẩn danh khi kết thúc` : ""}${kq.daXoaTaiKhoan ? "; đã xoá tài khoản" : ""}${kq.hoiThoaiDaXoa ? `; đã xoá ${kq.hoiThoaiDaXoa} hội thoại` : ""}.`,
                    { duration: 10_000 },
                  );
                })
              }
            >
              Ẩn danh hoá
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
