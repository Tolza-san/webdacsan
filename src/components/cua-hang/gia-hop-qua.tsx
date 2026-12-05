import type { TheHopQua } from "@/lib/danh-muc-hang/xem";
import { dinhDangTien } from "@/lib/dinh-dang";

/** Giá hộp + giá "mua lẻ" gạch ngang. */
export function GiaHopQua({ hop, lon = false }: { hop: TheHopQua; lon?: boolean }) {
  return (
    <p className="flex flex-wrap items-baseline gap-x-3">
      <span className={lon ? "font-heading text-3xl" : "font-semibold"}>{dinhDangTien(hop.gia)}</span>
      {hop.tietKiem > 0 && (
        <span className="text-sm text-stone-600">
          mua lẻ <s>{dinhDangTien(hop.giaMuaLe)}</s>
        </span>
      )}
    </p>
  );
}
