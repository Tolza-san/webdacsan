"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { xuatBanChinhSach } from "@/app/admin/(co-quyen)/chinh-sach/hanh-dong";
import { Markdown } from "@/components/cua-hang/markdown";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { DO_DAI_TOI_DA_CHINH_SACH as DO_DAI_TOI_DA, type TrangChinhSach } from "@/lib/chinh-sach";

/** Soạn Markdown, xem trước bằng đúng bộ hiển thị của cửa hàng, rồi xuất bản thành phiên bản mới. */
export function TrinhSoanChinhSach(props: { trang: TrangChinhSach; noiDungHienHanh: string; soPhienBanMoi: number }) {
  const { trang, noiDungHienHanh, soPhienBanMoi } = props;
  const [noiDung, datNoiDung] = useState(noiDungHienHanh);
  const [moXacNhan, datMoXacNhan] = useState(false);
  const [dangGui, batDau] = useTransition();

  const nd = noiDung.trim();
  const lyDoKhoa = !nd
    ? "Nội dung đang trống."
    : nd.length > DO_DAI_TOI_DA
      ? `Nội dung quá dài (tối đa ${DO_DAI_TOI_DA.toLocaleString("vi-VN")} ký tự).`
      : nd === noiDungHienHanh.trim()
        ? "Chưa có thay đổi so với phiên bản hiện hành."
        : null;

  function xuatBan() {
    batDau(async () => {
      const kq = await xuatBanChinhSach(trang, noiDung);
      if (!kq.ok) return void toast.error(kq.loi);
      datMoXacNhan(false);
      // updateTag trong action đã vẽ lại trang này với phiên bản mới.
      toast.success(`Đã xuất bản phiên bản ${kq.soPhienBan}.`);
    });
  }

  return (
    <div className="space-y-4">
      <Tabs defaultValue="soan">
        <TabsList>
          <TabsTrigger value="soan">Soạn</TabsTrigger>
          <TabsTrigger value="xem-truoc">Xem trước</TabsTrigger>
        </TabsList>
        <TabsContent value="soan" className="mt-3 space-y-1.5">
          <Label htmlFor="noi-dung-chinh-sach">Nội dung (Markdown)</Label>
          <Textarea
            id="noi-dung-chinh-sach"
            value={noiDung}
            onChange={(e) => datNoiDung(e.target.value)}
            spellCheck={false}
            aria-describedby="goi-y-markdown"
            className="max-h-[70vh] min-h-96 font-mono text-sm"
          />
          <p id="goi-y-markdown" className="text-xs text-muted-foreground">
            `## Tiêu đề`, `- gạch đầu dòng`, `**đậm**`, `[chữ](https://…)`. Không nhận HTML. {nd.length.toLocaleString("vi-VN")} /{" "}
            {DO_DAI_TOI_DA.toLocaleString("vi-VN")} ký tự.
          </p>
        </TabsContent>
        <TabsContent value="xem-truoc" className="mt-3">
          <div className="rounded-lg border bg-white p-6">
            {nd ? <Markdown>{noiDung}</Markdown> : <p className="text-muted-foreground">Chưa có nội dung.</p>}
          </div>
        </TabsContent>
      </Tabs>

      <div className="flex flex-wrap items-center gap-3">
        <Button disabled={lyDoKhoa !== null || dangGui} onClick={() => datMoXacNhan(true)}>
          Xuất bản phiên bản {soPhienBanMoi}
        </Button>
        {lyDoKhoa && <span className="text-sm text-muted-foreground">{lyDoKhoa}</span>}
      </div>

      <Dialog open={moXacNhan} onOpenChange={(v) => !dangGui && datMoXacNhan(v)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Xuất bản phiên bản {soPhienBanMoi}?</DialogTitle>
            <DialogDescription>
              Phiên bản này có hiệu lực ngay và thay phiên bản hiện hành trên trang công khai. Sau khi xuất bản sẽ không
              sửa hay xoá được; muốn đổi thì xuất bản phiên bản mới.
              {/* Tài khoản khách đồng ý theo phiên bản của 2 trang này (lib/tai-khoan: trangThaiDongY). */}
              {(trang === "dieu_khoan" || trang === "bao_mat") &&
                " Khách có tài khoản sẽ phải đồng ý lại ở lần mở tài khoản kế tiếp."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" disabled={dangGui} onClick={() => datMoXacNhan(false)}>
              Thôi
            </Button>
            <Button disabled={dangGui} onClick={xuatBan}>
              {dangGui ? "Đang xuất bản…" : "Xuất bản"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
