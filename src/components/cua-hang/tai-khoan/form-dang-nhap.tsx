"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { duongQuayLaiAnToan } from "@/lib/tai-khoan/duong-dan";
import { CHO_GUI_LAI_GIAY, thongBaoLoiGuiMa, useDemNguoc } from "@/lib/tai-khoan/dung-otp";

/**
 * Đăng nhập Tài khoản khách bằng OTP qua email (mục 8): đăng nhập cũng là đăng ký.
 * Ở local mã luôn là 000000 (cũng hiện trong /dev/hop-thu).
 * Giới hạn gửi mã (mỗi email 3 mã/15 phút, mỗi IP 10 mã/giờ) kiểm ở server; nút "Gửi lại mã" chờ 60 giây.
 */
export function FormDangNhapKhach({ coGoogle }: { coGoogle: boolean }) {
  const router = useRouter();
  const tiep = duongQuayLaiAnToan(useSearchParams().get("tiep"));
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [daGui, setDaGui] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const [dangXuLy, setDangXuLy] = useState(false);
  const [guiLaiLuc, setGuiLaiLuc] = useState<number | null>(null);
  // Số lần gửi mã thành công: câu báo đổi theo lần gửi để "Gửi lại mã" thành công cũng được đọc lên.
  const [lanGui, setLanGui] = useState(0);
  const conCho = useDemNguoc(guiLaiLuc);
  const idEmail = useId();
  const idMa = useId();
  const idLoi = useId();
  const idDaGui = useId();
  const oEmail = useRef<HTMLInputElement>(null);
  const oMa = useRef<HTMLInputElement>(null);
  const daDoiBuoc = useRef(false);

  // Đổi bước thì đưa focus tới ô nhập của bước mới (không làm ở lần render đầu).
  useEffect(() => {
    if (!daDoiBuoc.current) {
      daDoiBuoc.current = true;
      return;
    }
    (daGui ? oMa : oEmail).current?.focus();
  }, [daGui]);

  async function guiMa(e?: React.FormEvent) {
    e?.preventDefault();
    setDangXuLy(true);
    setLoi(null);
    const { error } = await authClient.emailOtp.sendVerificationOtp({ email: email.trim(), type: "sign-in" });
    setDangXuLy(false);
    if (error) {
      setLoi(thongBaoLoiGuiMa(error));
    } else {
      setOtp("");
      setLanGui((n) => n + 1);
      setDaGui(true);
      setGuiLaiLuc(Date.now() + CHO_GUI_LAI_GIAY * 1000);
    }
  }

  async function xacNhan(e: React.FormEvent) {
    e.preventDefault();
    setDangXuLy(true);
    setLoi(null);
    const { error } = await authClient.signIn.emailOtp({ email: email.trim(), otp: otp.trim() });
    if (error) {
      setDangXuLy(false);
      setLoi(error.status === 429 ? "Bạn thử quá nhanh. Vui lòng chờ khoảng 1 phút rồi thử lại." : "Mã không đúng hoặc đã hết hạn. Vui lòng kiểm tra lại hoặc gửi mã mới.");
      return;
    }
    router.push(tiep);
    router.refresh();
  }

  async function dangNhapGoogle() {
    setLoi(null);
    const { error } = await authClient.signIn.social({ provider: "google", callbackURL: tiep });
    if (error) setLoi("Không đăng nhập được bằng Google. Vui lòng thử lại hoặc dùng mã qua email.");
  }

  const moTaLoi = loi ? idLoi : undefined;

  return (
    <div className="mt-8 space-y-6">
      {!daGui ? (
        <form onSubmit={guiMa} className="space-y-4">
          <div>
            <label htmlFor={idEmail} className="mb-1 block text-sm">
              Email
            </label>
            <input
              ref={oEmail}
              id={idEmail}
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={loi ? true : undefined}
              aria-describedby={moTaLoi}
              className="o-nhap"
            />
          </div>
          <button type="submit" disabled={dangXuLy} className="w-full bg-son-mai px-7 py-3 text-[#f1e3c6] disabled:bg-stone-300 disabled:text-stone-800">
            {dangXuLy ? "Đang gửi…" : "Gửi mã"}
          </button>
        </form>
      ) : (
        <form onSubmit={xacNhan} className="space-y-4">
          <p id={idDaGui} className="text-sm text-stone-700" role="status">
            {lanGui > 1 ? `Đã gửi mã mới (lần ${lanGui}) tới ` : "Chúng tôi đã gửi mã 6 số tới "}
            <strong>{email}</strong>. Mã có hiệu lực 10 phút.
          </p>
          <div>
            <label htmlFor={idMa} className="mb-1 block text-sm">
              Mã đăng nhập
            </label>
            <input
              ref={oMa}
              id={idMa}
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              maxLength={6}
              required
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
              aria-invalid={loi ? true : undefined}
              aria-describedby={moTaLoi ? `${idDaGui} ${moTaLoi}` : idDaGui}
              className="o-nhap tracking-[0.4em]"
            />
          </div>
          <button type="submit" disabled={dangXuLy} className="w-full bg-son-mai px-7 py-3 text-[#f1e3c6] disabled:bg-stone-300 disabled:text-stone-800">
            {dangXuLy ? "Đang kiểm tra…" : "Đăng nhập"}
          </button>
          <div className="flex justify-between gap-4 text-sm">
            <button
              type="button"
              className="min-h-11 underline"
              onClick={() => {
                setLoi(null);
                setDaGui(false);
              }}
            >
              Đổi email
            </button>
            {/* aria-disabled thay cho disabled để nút vẫn nhận focus, đọc được thời gian chờ. */}
            <button
              type="button"
              aria-disabled={conCho > 0 || dangXuLy}
              onClick={() => conCho === 0 && !dangXuLy && guiMa()}
              className="min-h-11 underline aria-disabled:text-stone-500 aria-disabled:no-underline"
            >
              {conCho > 0 ? `Gửi lại mã sau ${conCho} giây` : "Gửi lại mã"}
            </button>
          </div>
        </form>
      )}

      {loi && (
        <p id={idLoi} role="alert" className="text-sm text-red-700">
          {loi}
        </p>
      )}

      {coGoogle && !daGui && (
        <>
          <p className="flex items-center gap-3 text-xs uppercase tracking-[0.3em] text-stone-500" aria-hidden>
            <span className="h-px flex-1 bg-stone-300" />
            hoặc
            <span className="h-px flex-1 bg-stone-300" />
          </p>
          <button type="button" onClick={dangNhapGoogle} className="w-full border border-son-mai px-7 py-3">
            Tiếp tục với Google
          </button>
        </>
      )}
    </div>
  );
}
