"use client";

import { useActionState, useEffect, useId, useRef, useState, useTransition } from "react";
import { guiMaXoaTaiKhoan, xacNhanXoa } from "@/app/(cua-hang)/tai-khoan/hanh-dong";

/** Xoá Tài khoản khách: gửi mã qua email → nhập mã → xoá, đăng xuất, sang trang xác nhận (mục 8). */
export function XoaTaiKhoan({ email }: { email: string }) {
  const [daGui, setDaGui] = useState(false);
  const [loiGui, setLoiGui] = useState<string | null>(null);
  const [dangGui, batDau] = useTransition();
  const [trangThai, xacNhan, dangXoa] = useActionState(xacNhanXoa, { loi: null });
  const [ma, setMa] = useState("");
  const id = useId();
  const oMa = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (daGui) oMa.current?.focus();
  }, [daGui]);

  const guiMa = () =>
    batDau(async () => {
      setLoiGui(null);
      const kq = await guiMaXoaTaiKhoan();
      if (kq.ok) setDaGui(true);
      else setLoiGui(kq.loi);
    });

  const moTaLoi = trangThai.loi ? `${id}-loi` : undefined;

  return (
    <div className="mt-6 max-w-md space-y-4">
      {!daGui ? (
        <button type="button" disabled={dangGui} onClick={guiMa} className="bg-red-800 px-6 py-2.5 text-white disabled:opacity-60">
          {dangGui ? "Đang gửi…" : "Gửi mã xác nhận"}
        </button>
      ) : (
        <form action={xacNhan} className="space-y-4">
          <p role="status" className="text-sm text-stone-700">
            Chúng tôi đã gửi mã 6 số tới <strong>{email}</strong>. Mã có hiệu lực 10 phút.
          </p>
          <div>
            <label htmlFor={`${id}-ma`} className="mb-1 block text-sm">
              Mã xác nhận
            </label>
            <input
              ref={oMa}
              id={`${id}-ma`}
              name="ma"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              maxLength={6}
              required
              value={ma}
              onChange={(e) => setMa(e.target.value.replace(/\D/g, ""))}
              aria-invalid={trangThai.loi ? true : undefined}
              aria-describedby={moTaLoi}
              className="o-nhap tracking-[0.4em]"
            />
          </div>
          {trangThai.loi && (
            <p id={moTaLoi} role="alert" className="text-sm text-red-700">
              {trangThai.loi}
            </p>
          )}
          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={dangXoa} className="bg-red-800 px-6 py-2.5 text-white disabled:opacity-60">
              {dangXoa ? "Đang xoá…" : "Xoá vĩnh viễn tài khoản"}
            </button>
            <button type="button" disabled={dangGui} onClick={guiMa} className="px-4 py-2.5 text-sm underline">
              Gửi lại mã
            </button>
          </div>
        </form>
      )}
      {loiGui && (
        <p role="alert" className="text-sm text-red-700">
          {loiGui}
        </p>
      )}
    </div>
  );
}
