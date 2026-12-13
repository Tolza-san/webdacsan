"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { xemGio } from "@/app/(cua-hang)/hanh-dong";
import { THONG_BAO_LOI_DONG } from "@/lib/dat-don/dong-gio";
import type { XemLai } from "@/lib/dat-don/xem-lai";
import { dinhDangTien } from "@/lib/dinh-dang";
import { datSoLuong, moNganKeo, useGio, xoaDong } from "@/lib/gio/kho-gio";
import { Anh } from "./anh";

/** Thanh "Mua thêm Xđ để được miễn phí ship" (mục 11.2). */
export function ThanhMienPhiShip({ tienHang, nguong }: { tienHang: number; nguong: number | null }) {
  if (nguong === null) return null;
  const con = nguong - tienHang;
  return (
    <div className="text-sm">
      <p>{con > 0 ? <>Mua thêm {dinhDangTien(con)} để được miễn phí ship</> : "Đơn của bạn được miễn phí ship"}</p>
      <div className="mt-1.5 h-1.5 bg-stone-200" aria-hidden>
        <div className="h-full bg-gold" style={{ width: `${Math.min(100, (tienHang / nguong) * 100)}%` }} />
      </div>
    </div>
  );
}

/** Định giá giỏ ở server mỗi khi giỏ (hoặc tỉnh nhận) đổi. */
/** `lanTinh`: tăng lên để buộc tính lại (vd. sau khi đặt đơn bị từ chối vì giá vừa đổi). */
export function useXemGio(tinhMa: string | null = null, ma?: string, sdt?: string, lanTinh = 0) {
  const gio = useGio();
  const [xemLai, setXemLai] = useState<XemLai | null>(null);
  const [dangTai, batDau] = useTransition();
  const khoa = JSON.stringify(gio);
  useEffect(() => {
    if (gio.length === 0) return;
    let conHieuLuc = true;
    batDau(async () => {
      const kq = await xemGio(gio, tinhMa, ma, sdt);
      if (conHieuLuc) setXemLai(kq);
    });
    return () => {
      conHieuLuc = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- khoa đại diện cho gio
  }, [khoa, tinhMa, ma, sdt, lanTinh]);
  return { gio, xemLai: gio.length === 0 ? null : xemLai, dangTai };
}

/** Các dòng giỏ + tạm tính + nút Thanh toán. Dùng cho ngăn kéo (máy tính) và trang /gio-hang. */
export function NoiDungGio({ nguongMienPhi, nutThanhToanDinh = false }: { nguongMienPhi: number | null; nutThanhToanDinh?: boolean }) {
  const { gio, xemLai, dangTai } = useXemGio();
  // Xoá một dòng làm mất nút đang focus: chuyển focus về khung giỏ và thông báo (WCAG 2.4.3, 4.1.3).
  const khung = useRef<HTMLDivElement>(null);
  const [thongBao, setThongBao] = useState("");
  const xoa = (khoa: string, ten?: string) => {
    xoaDong(khoa);
    setThongBao(ten ? `Đã xoá ${ten} khỏi giỏ` : "Đã xoá khỏi giỏ");
    khung.current?.focus();
  };

  if (gio.length === 0) {
    return (
      <div className="py-6 text-stone-600">
        <p>Giỏ đang trống.</p>
        <Link href="/hop-qua" onClick={() => moNganKeo(false)} className="mt-4 inline-flex min-h-11 items-center rounded-full bg-son-mai px-6 text-[#f1e3c6] hover:bg-son-mai/90">
          Xem hộp quà
        </Link>
      </div>
    );
  }
  if (!xemLai) return <p className="py-6 text-stone-600">Đang tải giỏ…</p>;

  return (
    <div ref={khung} tabIndex={-1} aria-busy={dangTai} className="flex flex-1 flex-col outline-none">
      <p role="status" className="sr-only">
        {thongBao}
        {thongBao && ". "}Tạm tính {dinhDangTien(xemLai.tienHang)}
      </p>
      {xemLai.loi.length > 0 && (
        <div role="alert" className="mb-4 space-y-2 border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {xemLai.loi.map((l) => (
            <p key={l.khoa} className="flex items-start justify-between gap-3">
              <span>{THONG_BAO_LOI_DONG[l.loai](l)}</span>
              {l.loai !== "khong_du_hang" && (
                <button type="button" onClick={() => xoa(l.khoa)} className="shrink-0 underline">
                  Bỏ khỏi giỏ
                </button>
              )}
            </p>
          ))}
        </div>
      )}
      <ul className="space-y-4">
        {xemLai.dong.map((d) => (
          <li key={d.khoa} className="flex gap-3">
            <Anh src={d.anh.url} alt="" co="nho" className="h-20 w-16 shrink-0" />
            <div className="flex-1 text-sm">
              <Link href={d.href} onClick={() => moNganKeo(false)} className="font-heading text-base hover:underline">
                {d.ten}
              </Link>
              {d.tenQuyCach && <p className="text-xs text-stone-600">{d.tenQuyCach}</p>}
              <div className="mt-2 flex items-center gap-2">
                <button
                  type="button"
                  aria-label={`Giảm số lượng ${d.ten}`}
                  aria-disabled={d.soLuong <= 1}
                  onClick={() => d.soLuong > 1 && datSoLuong(d.khoa, d.soLuong - 1)}
                  className="size-7 border border-stone-500 aria-disabled:opacity-40"
                >
                  −
                </button>
                <span className="w-6 text-center">{d.soLuong}</span>
                <button
                  type="button"
                  aria-label={`Tăng số lượng ${d.ten}`}
                  aria-disabled={d.soLuong >= d.toiDa}
                  onClick={() => d.soLuong < d.toiDa && datSoLuong(d.khoa, d.soLuong + 1)}
                  className="size-7 border border-stone-500 aria-disabled:opacity-40"
                >
                  +
                </button>
                <button type="button" onClick={() => xoa(d.khoa, d.ten)} className="ml-2 text-xs text-stone-600 underline">
                  Xoá
                </button>
              </div>
            </div>
            <p className="text-sm">{dinhDangTien(d.donGia * d.soLuong)}</p>
          </li>
        ))}
      </ul>

      {xemLai.dong.length > 0 && (
        <div
          className={
            nutThanhToanDinh
              ? "fixed inset-x-0 bottom-14 z-30 border-t border-stone-200 bg-cream px-4 py-3 md:static md:mt-6 md:border-0 md:p-0"
              : "mt-auto space-y-3 border-t border-stone-200 pt-5"
          }
        >
          <div className={nutThanhToanDinh ? "hidden md:block md:mb-3" : ""}>
            <ThanhMienPhiShip tienHang={xemLai.tienHang} nguong={nguongMienPhi} />
          </div>
          <div className="flex items-center gap-3">
            <div className="flex-1">
              <p className="text-xs text-stone-600">Tạm tính</p>
              <p className="font-semibold">{dinhDangTien(xemLai.tienHang)}</p>
            </div>
            <Link
              href="/thanh-toan"
              onClick={() => moNganKeo(false)}
              className="rounded-full bg-son-mai px-8 py-3 tracking-wide text-[#f1e3c6] md:rounded-none"
            >
              Thanh toán
            </Link>
          </div>
        </div>
      )}
      {nutThanhToanDinh && (
        <div className="mt-6 md:hidden">
          <ThanhMienPhiShip tienHang={xemLai.tienHang} nguong={nguongMienPhi} />
        </div>
      )}
    </div>
  );
}
