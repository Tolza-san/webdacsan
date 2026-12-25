"use client";

import { ChevronDown, MessageCircle, Send, X } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { TinXem } from "@/lib/hoi-thoai/hoi-thoai";
import { dinhDangGio, dinhDangNgay } from "@/lib/dinh-dang";
import { cn } from "@/lib/utils";
import { NutLienKetNgoai, type LienKetNgoai } from "./lien-ket-ngoai";

/**
 * Nhắn tin cho Cửa hàng (Hội thoại, ticket 20). Máy tính: bong bóng góc phải dưới; điện thoại: icon trên
 * header (không thêm gì vào đáy màn hình, nơi đã có thanh tab và thanh Mua nhanh). Hai nút cùng mở một khung.
 * Khung đang mở thì hỏi tin mới mỗi 4 giây (tab bị ẩn thì dừng); đóng khung thì không hỏi nữa.
 */

const SU_KIEN_MO = "mo-hoi-thoai";
const CHU_KY_MS = 4_000;
const TEN = "Nhắn tin cho Cửa hàng";

function moKhung(e: React.MouseEvent<HTMLElement>) {
  window.dispatchEvent(new CustomEvent<HTMLElement>(SU_KIEN_MO, { detail: e.currentTarget }));
}

/** Icon trên header điện thoại (header đã ẩn ở máy tính). */
export function NutHoiThoaiHeader() {
  return (
    <button type="button" onClick={moKhung} aria-label={TEN} aria-haspopup="dialog" className="grid size-11 place-items-center text-[#f1e3c6]">
      <MessageCircle aria-hidden className="size-5" strokeWidth={1.75} />
    </button>
  );
}

/** Gắn một lần ở layout cửa hàng: bong bóng (máy tính) và khung chat. */
export function HoiThoai({ lienKet }: { lienKet: LienKetNgoai }) {
  const [nutMo, setNutMo] = useState<HTMLElement | null>(null);
  // Bản nháp giữ ở đây: đóng khung (Esc) rồi mở lại vẫn còn chữ đang gõ dở.
  const [nhap, setNhap] = useState("");
  useEffect(() => {
    const mo = (e: Event) => setNutMo((e as CustomEvent<HTMLElement>).detail);
    window.addEventListener(SU_KIEN_MO, mo);
    return () => window.removeEventListener(SU_KIEN_MO, mo);
  }, []);

  return (
    <>
      {/* Bong bóng ẩn (không gỡ) khi khung mở, để đóng khung trả tiêu điểm về đúng nút. */}
      <button
        type="button"
        onClick={moKhung}
        aria-label={TEN}
        aria-haspopup="dialog"
        className={cn(
          "fixed right-6 bottom-6 z-20 hidden size-14 place-items-center rounded-full bg-son-mai text-gold shadow-lg ring-1 ring-gold/40 transition-transform hover:scale-105 print:hidden",
          !nutMo && "md:grid",
        )}
      >
        <MessageCircle aria-hidden className="size-6" strokeWidth={1.75} />
      </button>
      {nutMo && (
        <KhungHoiThoai
          lienKet={lienKet}
          chu={nhap}
          setChu={setNhap}
          dong={() => {
            setNutMo(null);
            requestAnimationFrame(() => nutMo.focus());
          }}
        />
      )}
    </>
  );
}

type TrangThai = { loai: "dang_tai" } | { loai: "tat" } | { loai: "loi" } | { loai: "san_sang" };

function KhungHoiThoai({
  dong,
  chu,
  setChu,
  lienKet,
}: {
  dong: () => void;
  chu: string;
  setChu: (v: string) => void;
  lienKet: LienKetNgoai;
}) {
  const idTieuDe = useId();
  // Điện thoại: khung phủ kín màn hình nên là hộp thoại modal (nền inert, Tab không lọt ra sau).
  // Máy tính: khung nổi ở góc, trang phía sau vẫn dùng được (không modal).
  const [laModal] = useState(() => window.matchMedia("(max-width: 767px)").matches);
  const khung = useRef<HTMLElement>(null);
  const lanDau = useRef(true);
  const [thongBao, setThongBao] = useState("");
  const [trangThai, setTrangThai] = useState<TrangThai>({ loai: "dang_tai" });
  const [tin, setTin] = useState<TinXem[]>([]);
  const [daXemDen, setDaXemDen] = useState(0);
  const [lienHe, setLienHe] = useState<string | null>(null);
  const [dangGui, setDangGui] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const oNhap = useRef<HTMLTextAreaElement>(null);
  const cuoiDs = useRef<HTMLDivElement>(null);
  const idCuoi = useRef(0);

  /** Thêm tin (bỏ trùng: tin vừa gửi có thể về lại qua lần hỏi định kỳ). */
  const themTin = useCallback((moi: TinXem[]) => {
    if (moi.length === 0) return;
    setTin((cu) => {
      const co = new Set(cu.map((t) => t.id));
      return [...cu, ...moi.filter((t) => !co.has(t.id))].sort((a, b) => a.id - b.id);
    });
    idCuoi.current = Math.max(idCuoi.current, ...moi.map((t) => t.id));
  }, []);

  const hoi = useCallback(async () => {
    try {
      const res = await fetch(`/api/hoi-thoai?sau=${idCuoi.current}`, { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      const d = (await res.json()) as { bat: false } | { bat: true; tin: TinXem[]; daXemDen: number; lienHe: string | null };
      if (!d.bat) return setTrangThai({ loai: "tat" });
      // Trình đọc màn hình chỉ đọc tin mới của Cửa hàng (không đọc lại lịch sử lúc mở, không đọc tin khách vừa gửi).
      const moiCuaHang = d.tin.findLast((t) => t.tu === "cua_hang");
      if (!lanDau.current && moiCuaHang) setThongBao(`Cửa hàng: ${moiCuaHang.noiDung}`);
      lanDau.current = false;
      themTin(d.tin);
      setDaXemDen(d.daXemDen);
      setLienHe(d.lienHe);
      setTrangThai({ loai: "san_sang" });
    } catch {
      // Lỗi mạng khi đang hỏi định kỳ: giữ nguyên tin đã có, lần sau hỏi lại.
      setTrangThai((tt) => (tt.loai === "dang_tai" ? { loai: "loi" } : tt));
    }
  }, [themTin]);

  useEffect(() => {
    // Lần đầu hỏi ngay (qua setTimeout 0 để state chỉ đổi khi có phản hồi), rồi mỗi 4 giây.
    const dau = setTimeout(() => void hoi(), 0);
    const hen = setInterval(() => {
      if (document.visibilityState === "visible") void hoi();
    }, CHU_KY_MS);
    return () => {
      clearTimeout(dau);
      clearInterval(hen);
    };
  }, [hoi]);

  useEffect(() => {
    oNhap.current?.focus();
    const phim = (e: KeyboardEvent) => e.key === "Escape" && dong();
    window.addEventListener("keydown", phim);
    return () => window.removeEventListener("keydown", phim);
  }, [dong]);

  useEffect(() => {
    cuoiDs.current?.scrollIntoView({ block: "end" });
  }, [tin.length]);

  useEffect(() => {
    if (!laModal) return;
    const nen = [...document.body.children].filter((e): e is HTMLElement => e instanceof HTMLElement && e !== khung.current && !e.inert);
    for (const e of nen) e.inert = true;
    return () => {
      for (const e of nen) e.inert = false;
    };
  }, [laModal]);

  async function gui() {
    const noiDung = chu.trim();
    if (!noiDung || dangGui) return;
    setDangGui(true);
    setLoi(null);
    try {
      const res = await fetch("/api/hoi-thoai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ loai: "tin", noiDung }),
      });
      const d = (await res.json()) as { ok: true; tin: TinXem } | { ok?: false; loi: string };
      if (d.ok) {
        themTin([d.tin]);
        setChu("");
      } else setLoi(d.loi);
    } catch {
      setLoi("Chưa gửi được. Kiểm tra kết nối mạng rồi thử lại.");
    } finally {
      setDangGui(false);
      oNhap.current?.focus();
    }
  }

  // "Đã xem" chỉ hiện dưới tin khách mới nhất mà Cửa hàng đã xem.
  const idDaXem = tin.findLast((t) => t.tu === "khach" && t.id <= daXemDen)?.id;

  return createPortal(
    <section
      ref={khung}
      role="dialog"
      aria-modal={laModal || undefined}
      aria-labelledby={idTieuDe}
      className="fixed inset-0 z-50 flex flex-col bg-cream text-navy md:inset-auto md:right-6 md:bottom-6 md:h-[min(34rem,calc(100svh-3rem))] md:w-96 md:rounded-xl md:shadow-2xl md:ring-1 md:ring-stone-300 print:hidden"
    >
      <header className="flex items-center gap-3 bg-son-mai py-2 pr-1.5 pl-4 text-[#f1e3c6] md:rounded-t-xl">
        <div className="min-w-0 flex-1">
          <h2 id={idTieuDe} className="font-heading text-lg text-gold">
            {TEN}
          </h2>
          <p className="text-xs">Cửa hàng trả lời trong giờ 8:00–20:00 hằng ngày</p>
        </div>
        <button type="button" onClick={dong} aria-label="Đóng" className="grid size-11 place-items-center">
          <X aria-hidden className="size-5" />
        </button>
      </header>
      {(lienKet.zalo || lienKet.facebook) && (
        <div className="flex items-center gap-x-3 border-b border-stone-200 px-4 text-sm text-stone-700">
          <span>Hoặc nhắn qua:</span>
          <NutLienKetNgoai lienKet={lienKet} mauHang className="text-navy" />
        </div>
      )}

      <div className="flex-1 overflow-y-auto px-4 py-4">
        {trangThai.loai === "dang_tai" && <p className="text-sm text-stone-600">Đang tải…</p>}
        {trangThai.loai === "loi" && <p className="text-sm text-stone-600">Chưa tải được tin nhắn. Kiểm tra kết nối mạng.</p>}
        {trangThai.loai === "tat" && <p className="text-sm text-stone-600">Cửa hàng đang tạm tắt nhắn tin.</p>}
        {trangThai.loai === "san_sang" && tin.length === 0 && (
          <p className="text-sm text-stone-700">Bạn cần tư vấn Đặc sản, Hộp quà hay phí ship? Cứ nhắn cho Cửa hàng nhé.</p>
        )}
        <p role="status" className="sr-only">
          {thongBao}
        </p>
        <ol aria-label="Tin nhắn" className="space-y-3">
          {tin.map((t, i) => {
            const ngay = dinhDangNgay(new Date(t.luc));
            const doiNgay = i === 0 || dinhDangNgay(new Date(tin[i - 1].luc)) !== ngay;
            return (
              <li key={t.id} className={cn("flex flex-col", t.tu === "khach" ? "items-end" : "items-start")}>
                {doiNgay && <p className="mb-2 self-center text-xs text-stone-600">{ngay}</p>}
                <span className="sr-only">{t.tu === "khach" ? "Bạn:" : "Cửa hàng:"}</span>
                <p
                  className={cn(
                    "max-w-[85%] rounded-2xl px-3 py-2 text-sm break-words whitespace-pre-wrap",
                    t.tu === "khach" ? "rounded-br-sm bg-navy text-cream" : "rounded-bl-sm bg-white ring-1 ring-stone-200",
                  )}
                >
                  {t.noiDung}
                </p>
                <span className="mt-0.5 text-xs text-stone-600">
                  {dinhDangGio(new Date(t.luc))}
                  {t.id === idDaXem && " · Đã xem"}
                </span>
              </li>
            );
          })}
        </ol>
        <div ref={cuoiDs} />
      </div>

      {trangThai.loai === "san_sang" && tin.length > 0 && <LienHe daLuu={lienHe} luu={setLienHe} />}

      {trangThai.loai !== "tat" && (
        <form
          className="border-t border-stone-300 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]"
          onSubmit={(e) => {
            e.preventDefault();
            void gui();
          }}
        >
          {loi && (
            <p role="alert" className="mb-2 text-sm text-red-700">
              {loi}
            </p>
          )}
          <div className="flex items-end gap-2">
            <textarea
              ref={oNhap}
              value={chu}
              onChange={(e) => setChu(e.target.value)}
              onKeyDown={(e) => {
                // Enter gửi, Shift+Enter xuống dòng; đang gõ dấu tiếng Việt (IME) thì Enter để bộ gõ xử lý.
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  void gui();
                }
              }}
              rows={1}
              maxLength={1_000}
              aria-label="Tin nhắn"
              placeholder="Nhập tin nhắn…"
              className="max-h-32 min-h-11 flex-1 resize-none rounded-2xl border border-stone-300 bg-white px-3 py-2.5 text-base [field-sizing:content]"
            />
            <button
              type="submit"
              aria-label="Gửi"
              disabled={dangGui || !chu.trim()}
              className="grid size-11 shrink-0 place-items-center rounded-full bg-son-mai text-gold disabled:opacity-50"
            >
              <Send aria-hidden className="size-5" strokeWidth={1.75} />
            </button>
          </div>
        </form>
      )}
    </section>,
    document.body,
  );
}

/** Ô tuỳ chọn để khách để lại SĐT hoặc email (hiện khi đã có tin nhắn). */
function LienHe({ daLuu, luu }: { daLuu: string | null; luu: (v: string | null) => void }) {
  const id = useId();
  const [gt, setGt] = useState(daLuu ?? "");
  const [tb, setTb] = useState<{ loi: boolean; chu: string } | null>(null);
  const [dangLuu, setDangLuu] = useState(false);

  async function gui(e: React.FormEvent) {
    e.preventDefault();
    setDangLuu(true);
    try {
      const res = await fetch("/api/hoi-thoai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ loai: "lien_he", lienHe: gt }),
      });
      const d = (await res.json()) as { ok: true; lienHe: string | null } | { ok: false; loi: string };
      if (d.ok) {
        luu(d.lienHe);
        setGt(d.lienHe ?? "");
        setTb({ loi: false, chu: d.lienHe ? "Đã lưu. Cửa hàng sẽ liên hệ lại khi cần." : "Đã xoá liên hệ." });
      } else setTb({ loi: true, chu: d.loi });
    } catch {
      setTb({ loi: true, chu: "Chưa lưu được. Thử lại sau." });
    } finally {
      setDangLuu(false);
    }
  }

  return (
    <details className="group border-t border-stone-300 px-4 py-1 text-sm" open={Boolean(tb)}>
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 text-stone-700 [&::-webkit-details-marker]:hidden">
        {daLuu ? `Liên hệ đã để lại: ${daLuu}` : "Để lại SĐT hoặc email để Cửa hàng liên hệ lại"}
        <ChevronDown aria-hidden className="size-4 shrink-0 transition-transform group-open:rotate-180" />
      </summary>
      <form onSubmit={gui} className="flex gap-2 pb-2">
        <label htmlFor={id} className="sr-only">
          SĐT hoặc email
        </label>
        <input
          id={id}
          value={gt}
          onChange={(e) => setGt(e.target.value)}
          maxLength={200}
          autoComplete="tel"
          placeholder="SĐT hoặc email (không bắt buộc)"
          className="min-h-11 min-w-0 flex-1 rounded-md border border-stone-300 bg-white px-3 text-base"
        />
        <button type="submit" disabled={dangLuu} className="min-h-11 rounded-md border border-navy px-3 font-medium disabled:opacity-50">
          Lưu
        </button>
      </form>
      {tb && (
        <p role={tb.loi ? "alert" : "status"} className={cn("pb-2", tb.loi ? "text-red-700" : "text-emerald-800")}>
          {tb.chu}
        </p>
      )}
    </details>
  );
}
