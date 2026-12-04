"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { luuMaGiamGiaHanhDong, xoaMaGiamGiaHanhDong } from "@/app/admin/(co-quyen)/ma-giam-gia/hanh-dong";
import { KhoiForm } from "@/components/admin/san-pham/truong";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { LoiTruong, NhapMaGiamGia } from "@/lib/quan-tri/ma-giam-gia";
import type { LoaiMaGiamGia } from "@/lib/tien/ma-giam-gia";
import { cn } from "@/lib/utils";

const LOAI: { v: LoaiMaGiamGia; chu: string; moTa: string }[] = [
  { v: "phan_tram", chu: "Giảm theo %", moTa: "Giảm % tiền hàng, có thể đặt mức tối đa." },
  { v: "so_tien", chu: "Giảm số tiền", moTa: "Giảm một số tiền cố định." },
  { v: "mien_ship", chu: "Miễn ship", moTa: "Phí ship bằng 0." },
];

type Khoa = keyof NhapMaGiamGia;

/** Cùng giá trị MA_DAI_TOI_DA ở lib/quan-tri/ma-giam-gia (không import để khỏi kéo Drizzle vào bundle trình duyệt). */
const MA_DAI_TOI_DA = 20;

/** Một ô có nhãn, gợi ý và lỗi gắn với ô qua aria-describedby. */
function O({
  id,
  nhan,
  goiY,
  loi,
  batBuoc,
  children,
}: {
  id: string;
  nhan: string;
  goiY?: string;
  loi?: string;
  batBuoc?: boolean;
  children: (a: { id: string; "aria-invalid"?: true; "aria-describedby"?: string }) => React.ReactNode;
}) {
  const moTa = [goiY && `${id}-goi-y`, loi && `${id}-loi`].filter(Boolean).join(" ") || undefined;
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>
        {nhan}
        {batBuoc && (
          <span className="text-destructive" aria-hidden>
            *
          </span>
        )}
      </Label>
      {children({ id, "aria-invalid": loi ? true : undefined, "aria-describedby": moTa })}
      {goiY && (
        <p id={`${id}-goi-y`} className="text-xs text-muted-foreground">
          {goiY}
        </p>
      )}
      {loi && (
        <p id={`${id}-loi`} className="text-xs text-destructive">
          {loi}
        </p>
      )}
    </div>
  );
}

/**
 * Form Mã giảm giá (mục 3.2, 12). `daDuocDung`: mã đã có đơn dùng thì khoá mã / loại / giá trị
 * và không xoá được (server cũng chặn).
 */
export function FormMaGiamGia({
  id,
  giaTriDau,
  daDung = 0,
  daDuocDung = false,
}: {
  id: number | null;
  giaTriDau: NhapMaGiamGia;
  daDung?: number;
  daDuocDung?: boolean;
}) {
  const router = useRouter();
  const [dangLuu, batDauLuu] = useTransition();
  const [f, setF] = useState(giaTriDau);
  const [loi, setLoi] = useState<LoiTruong>({});

  const doi =
    (k: Khoa) =>
    (e: React.ChangeEvent<HTMLInputElement>) =>
      setF((cu) => ({ ...cu, [k]: e.target.value }));

  function luu(e: React.FormEvent) {
    e.preventDefault();
    setLoi({});
    const guiDi: NhapMaGiamGia = {
      ...f,
      giaTri: f.loai === "mien_ship" ? "" : f.giaTri,
      mucTran: f.loai === "phan_tram" ? f.mucTran : "",
    };
    batDauLuu(async () => {
      const kq = await luuMaGiamGiaHanhDong(id, guiDi);
      if (!kq.ok) {
        setLoi(kq.loi);
        toast.error(kq.loi._ ?? "Kiểm tra lại các ô báo lỗi.");
        return;
      }
      toast.success("Đã lưu Mã giảm giá.");
      if (id === null) router.push(`/admin/ma-giam-gia/${kq.id}`);
      else router.refresh();
    });
  }

  function xoa() {
    if (id === null || !confirm(`Xoá mã "${f.ma}"?`)) return;
    batDauLuu(async () => {
      const kq = await xoaMaGiamGiaHanhDong(id);
      if (!kq.ok) return void toast.error(kq.loi);
      toast.success("Đã xoá Mã giảm giá.");
      router.push("/admin/ma-giam-gia");
    });
  }

  return (
    <form onSubmit={luu} noValidate className="max-w-3xl space-y-6">
      {daDuocDung && (
        <Alert>
          <AlertDescription>
            Mã này đã được dùng trong đơn hàng nên không đổi được mã, loại và giá trị giảm, cũng không xoá được. Vẫn sửa được thời
            gian hiệu lực, giới hạn lượt, đơn tối thiểu, mức tối đa và trạng thái. Muốn ngừng dùng thì Tắt mã.
          </AlertDescription>
        </Alert>
      )}

      <KhoiForm tieuDe="Mã và mức giảm">
        <O id="ma" nhan="Mã" batBuoc loi={loi.ma} goiY={`Chữ cái không dấu và chữ số, 3–${MA_DAI_TOI_DA} ký tự. Khách nhập không phân biệt hoa thường.`}>
          {(a) => (
            <Input
              {...a}
              value={f.ma}
              required
              maxLength={MA_DAI_TOI_DA}
              autoComplete="off"
              spellCheck={false}
              disabled={daDuocDung}
              className="max-w-xs font-mono uppercase"
              onChange={(e) => setF({ ...f, ma: e.target.value.toUpperCase() })}
            />
          )}
        </O>

        <fieldset className="space-y-2" aria-describedby={loi.loai ? "loai-loi" : undefined}>
          <legend className="text-sm font-medium">Loại</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {LOAI.map((l) => (
              <label
                key={l.v}
                className={cn(
                  "flex cursor-pointer gap-2 rounded-lg border p-3 text-sm has-[:checked]:border-primary has-[:checked]:bg-primary/5 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60",
                )}
              >
                <input
                  type="radio"
                  name="loai"
                  value={l.v}
                  checked={f.loai === l.v}
                  disabled={daDuocDung}
                  onChange={() => setF({ ...f, loai: l.v })}
                  className="mt-0.5 accent-primary"
                />
                <span>
                  <span className="font-medium">{l.chu}</span>
                  <span className="block text-xs text-muted-foreground">{l.moTa}</span>
                </span>
              </label>
            ))}
          </div>
          {loi.loai && (
            <p id="loai-loi" className="text-xs text-destructive">
              {loi.loai}
            </p>
          )}
        </fieldset>

        {f.loai !== "mien_ship" && (
          <div className="grid gap-4 sm:grid-cols-2">
            <O
              id="gia-tri"
              nhan={f.loai === "phan_tram" ? "Phần trăm giảm (%)" : "Số tiền giảm (đ)"}
              batBuoc
              loi={loi.giaTri}
              goiY={f.loai === "phan_tram" ? "Số nguyên từ 1 đến 100." : "Bội số của 1.000đ, ví dụ 30.000."}
            >
              {(a) => (
                <Input {...a} inputMode="numeric" value={String(f.giaTri)} required disabled={daDuocDung} onChange={doi("giaTri")} />
              )}
            </O>
            {f.loai === "phan_tram" && (
              <O id="muc-tran" nhan="Giảm tối đa (đ)" loi={loi.mucTran} goiY="Để trống nếu không giới hạn. Bội số của 1.000đ.">
                {(a) => <Input {...a} inputMode="numeric" value={String(f.mucTran ?? "")} onChange={doi("mucTran")} />}
              </O>
            )}
          </div>
        )}
      </KhoiForm>

      <KhoiForm tieuDe="Điều kiện" moTa="Để trống ô nào thì không giới hạn theo ô đó.">
        <div className="grid gap-4 sm:grid-cols-2">
          <O id="don-toi-thieu" nhan="Đơn tối thiểu (đ)" loi={loi.donToiThieu} goiY="Tiền hàng tối thiểu để dùng mã. Bội số của 1.000đ.">
            {(a) => <Input {...a} inputMode="numeric" value={String(f.donToiThieu ?? "")} onChange={doi("donToiThieu")} />}
          </O>
          <O
            id="tong-luot"
            nhan="Tổng lượt tối đa"
            loi={loi.tongLuotToiDa}
            goiY={id === null ? "Số đơn tối đa được dùng mã." : `Đã dùng ${daDung} lượt; không đặt nhỏ hơn số này.`}
          >
            {(a) => <Input {...a} inputMode="numeric" value={String(f.tongLuotToiDa ?? "")} onChange={doi("tongLuotToiDa")} />}
          </O>
          <O id="bat-dau" nhan="Bắt đầu (giờ Việt Nam)" loi={loi.batDau}>
            {(a) => <Input {...a} type="datetime-local" value={f.batDau} onChange={doi("batDau")} />}
          </O>
          <O id="ket-thuc" nhan="Kết thúc (giờ Việt Nam)" loi={loi.ketThuc}>
            {(a) => <Input {...a} type="datetime-local" value={f.ketThuc} onChange={doi("ketThuc")} />}
          </O>
        </div>
        <div className="flex items-center gap-2">
          <Checkbox id="moi-sdt" checked={f.moiSdtMotLan} onCheckedChange={(v) => setF({ ...f, moiSdtMotLan: v === true })} />
          <Label htmlFor="moi-sdt">Mỗi số điện thoại chỉ dùng một lần</Label>
        </div>
      </KhoiForm>

      <KhoiForm tieuDe="Trạng thái">
        <div className="flex items-center gap-3">
          <Switch
            id="trang-thai"
            checked={f.trangThai === "bat"}
            onCheckedChange={(bat) => setF({ ...f, trangThai: bat ? "bat" : "tat" })}
          />
          <Label htmlFor="trang-thai">{f.trangThai === "bat" ? "Bật: khách dùng được" : "Tắt: khách nhập sẽ báo không tồn tại"}</Label>
        </div>
      </KhoiForm>

      {loi._ && (
        <Alert variant="destructive" aria-live="polite">
          <AlertDescription>{loi._}</AlertDescription>
        </Alert>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" disabled={dangLuu}>
          {dangLuu ? "Đang lưu…" : id === null ? "Tạo mã" : "Lưu"}
        </Button>
        {id !== null &&
          (daDuocDung ? (
            <span className="text-xs text-muted-foreground">Mã đã được dùng: không xoá được, chỉ Tắt.</span>
          ) : (
            <Button type="button" variant="destructive" disabled={dangLuu} onClick={xoa}>
              Xoá
            </Button>
          ))}
      </div>
    </form>
  );
}
