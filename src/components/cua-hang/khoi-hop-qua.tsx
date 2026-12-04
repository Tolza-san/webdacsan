import Link from "next/link";
import { nhanTonKho, type TheHopQua } from "@/lib/danh-muc-hang/xem";
import { dinhDangTien } from "@/lib/dinh-dang";
import { cn } from "@/lib/utils";
import { Anh } from "./anh";
import { NutThemVaoGio } from "./nut-them-vao-gio";

/** Nút mua Hộp quà. */
export function NutMuaHopQua({ hop, nhanDon, className }: { hop: TheHopQua; nhanDon: boolean; className?: string }) {
  const hetHang = hop.soHopConBan <= 0;
  return (
    <NutThemVaoGio
      dong={{ loai: "hop_qua", hopQua: hop.slug, soLuong: 1 }}
      disabled={!nhanDon || hetHang || !hop.dangBan}
      className={cn("min-h-12", className)}
    >
      {!hop.dangBan ? "Tạm ngừng bán" : !nhanDon ? "Sắp mở bán" : hetHang ? "Hết hàng" : "Thêm vào giỏ"}
    </NutThemVaoGio>
  );
}

export function ThanhPhanHop({ hop }: { hop: TheHopQua }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {hop.thanhPhan.map((tp) => (
        <li key={`${tp.dacSanSlug}-${tp.quyCachTen}`}>
          <Link href={`/dac-san/${tp.dacSanSlug}`} className="flex items-center gap-3 text-sm hover:underline">
            <Anh src={tp.anh.url} alt="" co="nho" className="size-12 shrink-0" />
            <span>
              {tp.soLuong}× {tp.dacSanTen}
              <span className="block text-xs text-stone-600">{tp.quyCachTen}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Dòng giá + mua lẻ + tiết kiệm + tồn kho. */
export function ChiTietGiaHop({ hop, nguongSapHet }: { hop: TheHopQua; nguongSapHet: number }) {
  return (
    <div>
      <p className="font-heading text-3xl">{dinhDangTien(hop.gia)}</p>
      <p className="text-xs text-stone-600">
        {hop.tietKiem > 0 && (
          <>
            mua lẻ <s>{dinhDangTien(hop.giaMuaLe)}</s> · tiết kiệm {dinhDangTien(hop.tietKiem)} ·{" "}
          </>
        )}
        {nhanTonKho(hop.soHopConBan, nguongSapHet).chu}
      </p>
    </div>
  );
}
