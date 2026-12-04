"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { thaoTacDon } from "@/app/admin/(co-quyen)/don-hang/hanh-dong";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { HANG_VAN_CHUYEN, TEN_THAO_TAC, type HangVanChuyen, type LoaiThaoTac, type ThaoTac } from "@/lib/don-hang/may-trang-thai";

/** Thao tác chỉ cần một bước xác nhận (không nhập gì thêm): tiêu đề, mô tả, chữ trên nút xác nhận. */
const XAC_NHAN: Partial<Record<LoaiThaoTac, { tieuDe: string; moTa: string; nut: string }>> = {
  nhan_tien: {
    tieuDe: "Xác nhận đã nhận tiền?",
    moTa: "Chỉ xác nhận khi đã thấy tiền về tài khoản. Đơn chuyển sang Đang chuẩn bị · Đã thanh toán và khách nhận email “Đã nhận thanh toán”.",
    nut: "Đã nhận tiền",
  },
  khoi_phuc: {
    tieuDe: "Khôi phục đơn đã huỷ?",
    moTa: "Dùng khi tiền về sau khi đơn bị huỷ. Đơn quay lại Đang chuẩn bị · Đã thanh toán, tồn kho được trừ lại (tối đa xuống 0) và gỡ cờ Cần kiểm tra.",
    nut: "Khôi phục đơn",
  },
  go_co: {
    tieuDe: "Gỡ cờ Cần kiểm tra?",
    moTa: "Đánh dấu đã xử lý xong khoản chuyển khoản lệch (ví dụ đã hoàn tiền ngoài web hoặc đã liên hệ khách). Trạng thái đơn không đổi.",
    nut: "Đã xử lý",
  },
};

/** Các nút thao tác hợp lệ với trạng thái hiện tại (mục 5.3). Dùng được trên điện thoại. */
export function BangThaoTac({ maDon, thaoTac, tongTien }: { maDon: string; thaoTac: LoaiThaoTac[]; tongTien: number }) {
  const router = useRouter();
  const [dangChay, batDau] = useTransition();
  const [mo, setMo] = useState<LoaiThaoTac | null>(null);
  const [hang, setHang] = useState<HangVanChuyen>("GHN");
  const [maVanDon, setMaVanDon] = useState("");
  const [lyDo, setLyDo] = useState("");
  const [congLai, setCongLai] = useState(true);
  const [soTien, setSoTien] = useState(String(tongTien));
  const [ghiChu, setGhiChu] = useState("");

  function chay(t: ThaoTac) {
    batDau(async () => {
      const kq = await thaoTacDon(maDon, t);
      if (kq.ok) {
        toast.success(`Đã thực hiện: ${TEN_THAO_TAC[t.loai]}`);
        if (kq.canhBao) toast.warning(kq.canhBao, { duration: 15_000 });
        setMo(null);
        router.refresh();
      } else toast.error(kq.loi);
    });
  }

  const xacNhan = mo ? XAC_NHAN[mo] : undefined;

  if (thaoTac.length === 0) return <p className="text-sm text-muted-foreground">Không còn thao tác nào cho đơn này.</p>;

  return (
    <div className="flex flex-wrap gap-2">
      {thaoTac.map((t) => (
        <Button
          key={t}
          variant={t === "admin_huy" ? "destructive" : t === "go_co" ? "outline" : "default"}
          size="lg"
          disabled={dangChay}
          onClick={() => (t === "xac_nhan" || t === "da_giao" ? chay({ loai: t }) : setMo(t))}
        >
          {TEN_THAO_TAC[t]}
        </Button>
      ))}

      {xacNhan && (
        <Dialog open onOpenChange={(v) => !v && setMo(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{xacNhan.tieuDe}</DialogTitle>
              <DialogDescription>{xacNhan.moTa}</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" disabled={dangChay} onClick={() => setMo(null)}>
                Thôi
              </Button>
              <Button
                disabled={dangChay}
                onClick={() => (mo === "nhan_tien" || mo === "khoi_phuc" || mo === "go_co") && chay({ loai: mo })}
              >
                {dangChay ? "Đang xử lý…" : xacNhan.nut}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      <Dialog open={mo === "giao_hang"} onOpenChange={(v) => !v && setMo(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Giao cho hãng vận chuyển</DialogTitle>
            <DialogDescription>Tạo vận đơn trên app của hãng trước, rồi nhập Mã vận đơn ở đây.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="grid gap-1.5">
              <Label htmlFor="hang">Hãng</Label>
              <select id="hang" value={hang} onChange={(e) => setHang(e.target.value as HangVanChuyen)} className="h-9 rounded-lg border bg-background px-2">
                {HANG_VAN_CHUYEN.map((h) => <option key={h}>{h}</option>)}
              </select>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="ma-van-don">Mã vận đơn</Label>
              <Input id="ma-van-don" value={maVanDon} onChange={(e) => setMaVanDon(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button disabled={dangChay || !maVanDon.trim()} onClick={() => chay({ loai: "giao_hang", hangVanChuyen: hang, maVanDon })}>
              Xác nhận đang giao
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={mo === "admin_huy"} onOpenChange={(v) => !v && setMo(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Huỷ đơn {maDon}</DialogTitle>
            <DialogDescription>Khách sẽ nhận email “Đơn hàng đã bị huỷ” kèm lý do.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="grid gap-1.5">
              <Label htmlFor="ly-do">Lý do (bắt buộc)</Label>
              <Textarea id="ly-do" value={lyDo} onChange={(e) => setLyDo(e.target.value)} placeholder="Ví dụ: Giao không thành công" />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={congLai} onChange={(e) => setCongLai(e.target.checked)} />
              Cộng lại tồn kho (bỏ chọn nếu hàng hoàn về bị hỏng)
            </label>
          </div>
          <DialogFooter>
            <Button variant="destructive" disabled={dangChay || !lyDo.trim()} onClick={() => chay({ loai: "admin_huy", lyDo, congLaiTonKho: congLai })}>
              Huỷ đơn
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={mo === "hoan_tien"} onOpenChange={(v) => !v && setMo(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Đã hoàn tiền</DialogTitle>
            <DialogDescription>Ghi lại sau khi đã chuyển khoản hoàn cho khách.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="grid gap-1.5">
              <Label htmlFor="so-tien">Số tiền hoàn (đ)</Label>
              <Input id="so-tien" inputMode="numeric" value={soTien} onChange={(e) => setSoTien(e.target.value.replace(/\D/g, ""))} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="ghi-chu-hoan">Ghi chú</Label>
              <Input id="ghi-chu-hoan" value={ghiChu} onChange={(e) => setGhiChu(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button disabled={dangChay || !soTien} onClick={() => chay({ loai: "hoan_tien", soTienHoan: Number(soTien), ghiChu })}>
              Lưu
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/** "Sao chép thông tin giao" (mục 7): tên, SĐT, địa chỉ đầy đủ, tiền COD cần thu, cân nặng. */
export function NutSaoChepThongTinGiao({ noiDung }: { noiDung: string }) {
  return (
    <Button
      variant="outline"
      onClick={async () => {
        await navigator.clipboard.writeText(noiDung);
        toast.success("Đã sao chép thông tin giao");
      }}
    >
      Sao chép thông tin giao
    </Button>
  );
}
