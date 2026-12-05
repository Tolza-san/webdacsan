"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { batDauCaiHaiBuoc, tatHaiBuocCuaToi, xacMinhPhien, xacNhanCaiHaiBuoc } from "@/app/admin/xac-minh/hanh-dong";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";

/** Xác minh 2 bước bằng app TOTP (mục 8): nhập mã khi đăng nhập, cài đặt, tắt. */

function NutDangXuat() {
  const router = useRouter();
  return (
    <Button
      type="button"
      variant="ghost"
      className="w-full"
      onClick={async () => {
        await authClient.signOut();
        router.push("/admin/dang-nhap");
      }}
    >
      Đăng xuất
    </Button>
  );
}

/** Bước 2 khi đăng nhập: mã 6 số từ app, hoặc mã dự phòng. */
export function FormXacMinh() {
  const router = useRouter();
  const [ma, setMa] = useState("");
  const [loi, setLoi] = useState<string | null>(null);
  const [dangXuLy, batDau] = useTransition();

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        batDau(async () => {
          const kq = await xacMinhPhien(ma);
          if (!kq.ok) {
            setLoi(kq.loi);
            return;
          }
          if (kq.dungMaDuPhong) toast.warning(`Đã dùng một mã dự phòng. Còn ${kq.conMaDuPhong} mã.`, { duration: 10_000 });
          router.push("/admin");
          router.refresh();
        });
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor="ma-2-buoc">Mã xác minh</Label>
        <Input
          id="ma-2-buoc"
          autoComplete="one-time-code"
          autoFocus
          required
          maxLength={9}
          value={ma}
          onChange={(e) => setMa(e.target.value)}
          aria-invalid={loi ? true : undefined}
          aria-describedby="goi-y-2-buoc"
        />
        <p id="goi-y-2-buoc" className="text-muted-foreground text-xs">
          Mã 6 số trong app xác thực, hoặc một mã dự phòng (dạng xxxx-xxxx).
        </p>
      </div>
      {loi && (
        <Alert variant="destructive">
          <AlertDescription>{loi}</AlertDescription>
        </Alert>
      )}
      <Button type="submit" disabled={dangXuLy} className="w-full">
        {dangXuLy ? "Đang kiểm tra…" : "Xác minh"}
      </Button>
      <NutDangXuat />
    </form>
  );
}

/**
 * Cài đặt: quét mã QR → nhập mã đầu tiên → lưu 10 mã dự phòng.
 * `sauKhiXong`: vào trang quản trị (trang bắt buộc cài) hoặc tải lại (tab Cài đặt).
 */
export function CaiDatHaiBuoc({ sauKhiXong, coDangXuat = false }: { sauKhiXong: "vao_admin" | "tai_lai"; coDangXuat?: boolean }) {
  const router = useRouter();
  const [buoc, setBuoc] = useState<{ loai: "dau" } | { loai: "quet"; khoa: string; anhQr: string } | { loai: "xong"; maDuPhong: string[] }>({ loai: "dau" });
  const [ma, setMa] = useState("");
  const [loi, setLoi] = useState<string | null>(null);
  const [dangXuLy, batDau] = useTransition();

  if (buoc.loai === "dau") {
    return (
      <div className="space-y-3">
        <p className="text-sm">
          Cần một app xác thực trên điện thoại (Google Authenticator, Microsoft Authenticator, 1Password…). Mỗi lần đăng nhập, sau mã qua email bạn nhập thêm mã 6 số từ app.
        </p>
        {loi && (
          <Alert variant="destructive">
            <AlertDescription>{loi}</AlertDescription>
          </Alert>
        )}
        <Button
          type="button"
          disabled={dangXuLy}
          className="w-full"
          onClick={() =>
            batDau(async () => {
              const kq = await batDauCaiHaiBuoc();
              if (kq.ok) setBuoc({ loai: "quet", khoa: kq.khoa, anhQr: kq.anhQr });
              else setLoi(kq.loi);
            })
          }
        >
          Bắt đầu cài đặt
        </Button>
        {coDangXuat && <NutDangXuat />}
      </div>
    );
  }

  if (buoc.loai === "quet") {
    return (
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          batDau(async () => {
            const kq = await xacNhanCaiHaiBuoc(ma);
            if (kq.ok) {
              setLoi(null);
              setBuoc({ loai: "xong", maDuPhong: kq.maDuPhong });
            } else setLoi(kq.loi);
          });
        }}
      >
        <p className="text-sm">1. Mở app xác thực, chọn thêm tài khoản, quét mã QR này:</p>
        {/* eslint-disable-next-line @next/next/no-img-element -- ảnh data URL sinh ở server */}
        <img src={buoc.anhQr} alt="Mã QR để thêm tài khoản vào app xác thực" width={220} height={220} className="mx-auto" />
        <p className="text-muted-foreground text-xs">
          Không quét được? Nhập khoá thủ công: <code className="break-all font-mono select-all">{buoc.khoa}</code>
        </p>
        <div className="space-y-1.5">
          <Label htmlFor="ma-cai-dat">2. Nhập mã 6 số app đang hiện</Label>
          <Input
            id="ma-cai-dat"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            required
            value={ma}
            onChange={(e) => setMa(e.target.value.replace(/\D/g, ""))}
            aria-invalid={loi ? true : undefined}
          />
        </div>
        {loi && (
          <Alert variant="destructive">
            <AlertDescription>{loi}</AlertDescription>
          </Alert>
        )}
        <Button type="submit" disabled={dangXuLy} className="w-full">
          Xác nhận và bật
        </Button>
      </form>
    );
  }

  return (
    <div className="space-y-3">
      <Alert>
        <AlertDescription>
          Đã bật xác minh 2 bước. Lưu 10 mã dự phòng dưới đây ở nơi an toàn: khi mất điện thoại, mỗi mã đăng nhập được một lần. Mã chỉ hiện lần này.
        </AlertDescription>
      </Alert>
      <ul className="grid grid-cols-2 gap-2 rounded-md border p-3 font-mono text-sm">
        {buoc.maDuPhong.map((m) => (
          <li key={m}>{m}</li>
        ))}
      </ul>
      <Button
        type="button"
        variant="outline"
        className="w-full"
        onClick={async () => {
          await navigator.clipboard.writeText(buoc.maDuPhong.join("\n"));
          toast.success("Đã chép 10 mã.");
        }}
      >
        Chép mã
      </Button>
      <Button
        type="button"
        className="w-full"
        onClick={() => {
          if (sauKhiXong === "vao_admin") router.push("/admin");
          router.refresh();
        }}
      >
        Tôi đã lưu mã
      </Button>
    </div>
  );
}

/** Tắt (chỉ ngoài production): nhập mã hiện tại để chắc là chính chủ. */
export function FormTatHaiBuoc() {
  const router = useRouter();
  const [ma, setMa] = useState("");
  const [loi, setLoi] = useState<string | null>(null);
  const [dangXuLy, batDau] = useTransition();
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        batDau(async () => {
          const kq = await tatHaiBuocCuaToi(ma);
          if (!kq.ok) {
            setLoi(kq.loi);
            return;
          }
          toast.success("Đã tắt xác minh 2 bước.");
          router.refresh();
        });
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor="ma-tat">Mã hiện tại (hoặc mã dự phòng) để tắt</Label>
        <Input id="ma-tat" autoComplete="one-time-code" maxLength={9} required value={ma} onChange={(e) => setMa(e.target.value)} />
      </div>
      {loi && (
        <Alert variant="destructive">
          <AlertDescription>{loi}</AlertDescription>
        </Alert>
      )}
      <Button type="submit" variant="destructive" disabled={dangXuLy}>
        Tắt xác minh 2 bước
      </Button>
    </form>
  );
}
