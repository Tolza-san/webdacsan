"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";

/** Đăng nhập admin bằng OTP qua email (mục 8). Ở dev, mã nằm trong /dev/hop-thu; ở local là 000000. */
export function FormDangNhap() {
  const khongCoQuyen = useSearchParams().get("loi") === "khong-co-quyen";
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [daGui, setDaGui] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const [dangXuLy, setDangXuLy] = useState(false);

  async function guiMa(e: React.FormEvent) {
    e.preventDefault();
    setDangXuLy(true);
    setLoi(null);
    const { error } = await authClient.emailOtp.sendVerificationOtp({ email: email.trim(), type: "sign-in" });
    setDangXuLy(false);
    if (error) setLoi(error.status === 429 ? "Bạn yêu cầu mã quá nhanh. Vui lòng chờ khoảng 1 phút rồi thử lại." : "Không gửi được mã. Vui lòng thử lại.");
    else setDaGui(true);
  }

  async function xacNhan(e: React.FormEvent) {
    e.preventDefault();
    setDangXuLy(true);
    setLoi(null);
    const { error } = await authClient.signIn.emailOtp({ email: email.trim(), otp: otp.trim() });
    setDangXuLy(false);
    if (error) setLoi("Mã không đúng hoặc đã hết hạn.");
    else {
      router.push("/admin");
      router.refresh();
    }
  }

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>Đăng nhập quản trị</CardTitle>
        <CardDescription>{daGui ? `Nhập mã 6 số đã gửi tới ${email}.` : "Nhận mã đăng nhập qua email."}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {khongCoQuyen && (
          <Alert variant="destructive">
            <AlertDescription>Tài khoản này không có quyền quản trị.</AlertDescription>
          </Alert>
        )}
        {!daGui ? (
          <form onSubmit={guiMa} className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <Button type="submit" disabled={dangXuLy} className="w-full">
              Gửi mã
            </Button>
          </form>
        ) : (
          <form onSubmit={xacNhan} className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="otp">Mã đăng nhập</Label>
              <Input id="otp" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required value={otp} onChange={(e) => setOtp(e.target.value)} />
            </div>
            <Button type="submit" disabled={dangXuLy} className="w-full">
              Đăng nhập
            </Button>
            <Button type="button" variant="ghost" className="w-full" onClick={() => setDaGui(false)}>
              Đổi email
            </Button>
          </form>
        )}
        {loi && <p role="alert" className="text-sm text-destructive">{loi}</p>}
      </CardContent>
    </Card>
  );
}
