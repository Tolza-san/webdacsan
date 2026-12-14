"use client";

import { Search } from "lucide-react";
import Form from "next/form";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { locGoiY, TU_KHOA_DAI_TOI_DA, type MucGoiY } from "@/lib/tim-kiem";
import { cn } from "@/lib/utils";

// Danh sách gợi ý tải một lần cho cả trang (dùng chung giữa ô trên header và ô trên trang Tìm kiếm).
let taiChiMuc: Promise<MucGoiY[]> | null = null;
function layChiMuc() {
  taiChiMuc ??= fetch("/api/tim-kiem/goi-y")
    .then((r) => (r.ok ? (r.json() as Promise<MucGoiY[]>) : []))
    .catch(() => {
      taiChiMuc = null; // mạng lỗi: lần chạm sau thử lại; ô vẫn tìm được bằng Enter
      return [];
    });
  return taiChiMuc;
}

/**
 * Ô tìm kiếm gửi sang /tim-kiem?q=… (next/form: chuyển trang phía trình duyệt, vẫn chạy khi chưa có JS),
 * kèm gợi ý khi gõ theo mẫu combobox của WAI-ARIA: ↑/↓ chọn, Enter mở mục đang chọn (không chọn thì
 * tìm như thường), Esc đóng. `nen="toi"` cho header đỏ sơn mài, `nen="sang"` cho trang Tìm kiếm.
 */
export function OTimKiem({
  id,
  nen,
  nhan = "Tìm sản phẩm",
  className,
}: {
  id?: string;
  nen: "toi" | "sang";
  /** Tên landmark search; hai ô trên cùng trang phải khác tên. */
  nhan?: string;
  className?: string;
}) {
  const router = useRouter();
  const idDs = useId();
  // Ô nhập không do React giữ giá trị: chữ gõ trước khi trang chạy xong JS không bị xoá,
  // và trang Tìm kiếm điền từ khoá vào ô từ ngoài (DongBoTuKhoa). giaTri chỉ là bản sao để lọc gợi ý.
  const [giaTri, setGiaTri] = useState("");
  const [chiMuc, setChiMuc] = useState<MucGoiY[]>([]);
  const [moRong, setMoRong] = useState(false);
  const [chon, setChon] = useState(-1);

  const goiY = moRong ? locGoiY(chiMuc, giaTri) : [];
  const hien = goiY.length > 0;

  // Báo số gợi ý cho trình đọc màn hình chỉ khi số đó đổi, và chờ khách ngừng gõ một chút (không đọc mỗi phím).
  const [baoGoiY, setBaoGoiY] = useState("");
  useEffect(() => {
    const hen = setTimeout(() => setBaoGoiY(goiY.length > 0 ? `${goiY.length} gợi ý, dùng phím mũi tên để chọn` : ""), 600);
    return () => clearTimeout(hen);
  }, [goiY.length]);

  function dong() {
    setMoRong(false);
    setChon(-1);
  }
  function di(m: MucGoiY) {
    dong();
    router.push(m.duongDan);
  }

  return (
    <Form action="/tim-kiem" role="search" aria-label={nhan} className={cn("relative", className)}>
      <Search
        aria-hidden
        className={cn(
          "pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2",
          nen === "toi" ? "text-[#f1e3c6]/70" : "text-stone-500",
        )}
      />
      <input
        type="search"
        name="q"
        role="combobox"
        aria-label="Từ khoá"
        aria-autocomplete="list"
        aria-expanded={hien}
        aria-controls={idDs}
        aria-activedescendant={hien && chon >= 0 ? `${idDs}-${chon}` : undefined}
        autoComplete="off"
        id={id}
        maxLength={TU_KHOA_DAI_TOI_DA}
        enterKeyHint="search"
        placeholder={nen === "toi" ? "Tìm sản phẩm…" : "Tìm đặc sản, hộp quà…"}
        onFocus={(e) => {
          setGiaTri(e.currentTarget.value);
          void layChiMuc().then(setChiMuc);
        }}
        onChange={(e) => {
          setGiaTri(e.target.value);
          setMoRong(true);
          setChon(-1);
        }}
        onBlur={dong}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            const ds = locGoiY(chiMuc, giaTri);
            if (ds.length === 0) return;
            e.preventDefault();
            setMoRong(true);
            setChon((c) => (e.key === "ArrowDown" ? (c + 1) % ds.length : c <= 0 ? ds.length - 1 : c - 1));
          } else if (e.key === "Enter") {
            if (hien && chon >= 0) {
              e.preventDefault();
              di(goiY[chon]);
            } else dong(); // để form tìm như thường
          } else if (e.key === "Escape" && hien) {
            e.preventDefault();
            dong();
          }
        }}
        className={cn(
          // Điện thoại cỡ 16px: dưới mức này iPhone tự phóng to trang khi chạm vào ô.
          "w-full rounded-full py-2 pr-4 pl-9 text-base outline-hidden md:text-sm focus-visible:ring-2",
          nen === "toi"
            ? "bg-white/10 text-[#f1e3c6] placeholder:text-[#f1e3c6]/60 focus-visible:bg-white/15 focus-visible:ring-gold [&::-webkit-search-cancel-button]:invert [&::-webkit-search-cancel-button]:cursor-pointer"
            : "min-h-11 border border-stone-300 bg-white text-navy placeholder:text-stone-500 focus-visible:ring-son-mai",
        )}
      />
      <ul
        id={idDs}
        role="listbox"
        aria-label="Gợi ý"
        hidden={!hien}
        className={cn(
          "absolute top-full z-40 mt-1.5 max-h-80 overflow-auto rounded-xl border border-stone-200 bg-white py-1 text-navy shadow-lg",
          nen === "toi" ? "left-0 w-80" : "inset-x-0",
        )}
      >
        {goiY.map((m, i) => (
          <li
            key={m.duongDan}
            id={`${idDs}-${i}`}
            role="option"
            aria-selected={i === chon}
            // Giữ focus ở ô nhập khi bấm chuột/chạm, để không đóng danh sách trước khi kịp mở mục.
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => di(m)}
            // Rê chuột chỉ tô nền (hover), không đổi mục đang chọn: đổi aria-activedescendant theo chuột làm trình đọc màn hình đọc liên tục.
            className={cn("flex min-h-11 cursor-pointer items-center justify-between gap-3 px-4 text-sm hover:bg-cream-deep", i === chon && "bg-cream-deep")}
          >
            <span>{m.ten}</span>
            <span className="shrink-0 text-xs text-stone-600">
              {m.loai}
              {m.phu && ` · ${m.phu}`}
            </span>
          </li>
        ))}
      </ul>
      <p aria-live="polite" className="sr-only">
        {baoGoiY}
      </p>
    </Form>
  );
}
