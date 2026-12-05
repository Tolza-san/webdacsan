import { z } from "zod";
import type { DanhMucHang } from "@/lib/danh-muc-hang/tai";
import { chiTietHopQua } from "@/lib/danh-muc-hang/xem";
import { SO_LUONG_TOI_DA } from "@/lib/tien/tinh-tien-don";

/**
 * Giỏ hàng nằm ở trình duyệt (localStorage) và chỉ lưu slug + số lượng. Giá, tồn kho,
 * trạng thái luôn do server tính lại từ danh mục hàng hiện tại (mục 5.2).
 */
export const dongGioSchema = z.discriminatedUnion("loai", [
  z.object({ loai: z.literal("quy_cach"), dacSan: z.string().max(200), quyCach: z.string().max(200), soLuong: z.number().int() }),
  z.object({ loai: z.literal("hop_qua"), hopQua: z.string().max(200), soLuong: z.number().int() }),
]);
export const gioSchema = z.array(dongGioSchema).max(50);
export type DongGio = z.infer<typeof dongGioSchema>;

export const khoaDong = (d: DongGio) => (d.loai === "quy_cach" ? `qc:${d.dacSan}/${d.quyCach}` : `hq:${d.hopQua}`);

export type DongDaDinhGia = {
  khoa: string;
  loai: DongGio["loai"];
  ten: string;
  tenQuyCach: string | null;
  donGia: number;
  soLuong: number;
  canNangGram: number;
  /** Số lượng tối đa mua được cho riêng dòng này (≤ 20). */
  toiDa: number;
  href: string;
  anh: { url: string; alt: string };
  quyCachId: number | null;
  hopQuaId: number | null;
  /** Hộp quà: thành phần cho 1 hộp. */
  thanhPhan: { dacSan: string; quyCach: string; quyCachId: number; soLuong: number }[] | null;
};

export type LoiDong = {
  khoa: string;
  ten: string;
  loai: "khong_ton_tai" | "ngung_ban" | "het_hang" | "khong_du_hang" | "so_luong_khong_hop_le";
  conLai?: number;
};

export const THONG_BAO_LOI_DONG: Record<LoiDong["loai"], (l: LoiDong) => string> = {
  khong_ton_tai: (l) => `${l.ten}: không còn trên cửa hàng.`,
  ngung_ban: (l) => `${l.ten}: tạm ngừng bán.`,
  het_hang: (l) => `${l.ten}: đã hết hàng.`,
  khong_du_hang: (l) => `${l.ten}: chỉ còn ${l.conLai} sản phẩm.`,
  so_luong_khong_hop_le: (l) => `${l.ten}: số lượng phải từ 1 đến ${SO_LUONG_TOI_DA}.`,
};

/** Định giá giỏ. Dòng lỗi không có trong `dong`; nơi gọi hiển thị `loi` cho khách. */
export function dinhGiaGio(dm: DanhMucHang, gio: readonly DongGio[]): { dong: DongDaDinhGia[]; loi: LoiDong[] } {
  const dong: DongDaDinhGia[] = [];
  const loi: LoiDong[] = [];
  // Quy cách theo id: tồn kho và trạng thái bán (cả Đặc sản lẫn Quy cách đang bán).
  const quyCachTheoId = new Map(
    dm.dacSan.flatMap((ds) =>
      ds.quyCach.map((q) => [q.id, { tonKho: q.tonKho, dangBan: ds.trangThai === "dang_ban" && q.trangThai === "dang_ban" }] as const),
    ),
  );

  // Gộp các dòng trùng món: giới hạn 20 áp cho tổng số lượng của một món, không lách được bằng cách lặp dòng.
  const daGop = new Map<string, DongGio>();
  for (const d of gio) {
    const cu = daGop.get(khoaDong(d));
    daGop.set(khoaDong(d), cu ? { ...cu, soLuong: cu.soLuong + d.soLuong } : d);
  }

  for (const d of daGop.values()) {
    const khoa = khoaDong(d);
    if (!Number.isInteger(d.soLuong) || d.soLuong < 1 || d.soLuong > SO_LUONG_TOI_DA) {
      loi.push({ khoa, ten: tenTam(dm, d), loai: "so_luong_khong_hop_le" });
      continue;
    }
    if (d.loai === "quy_cach") {
      const ds = dm.dacSan.find((x) => x.slug === d.dacSan);
      const q = ds?.quyCach.find((x) => x.slug === d.quyCach);
      if (!ds || !q) {
        loi.push({ khoa, ten: d.dacSan, loai: "khong_ton_tai" });
        continue;
      }
      const ten = `${ds.ten} – ${q.ten}`;
      if (ds.trangThai !== "dang_ban" || q.trangThai !== "dang_ban") {
        loi.push({ khoa, ten, loai: "ngung_ban" });
        continue;
      }
      if (q.tonKho <= 0) {
        loi.push({ khoa, ten, loai: "het_hang" });
        continue;
      }
      dong.push({
        khoa,
        loai: "quy_cach",
        ten: ds.ten,
        tenQuyCach: q.ten,
        donGia: q.giaBan,
        soLuong: d.soLuong,
        canNangGram: q.canNangGram,
        toiDa: Math.min(SO_LUONG_TOI_DA, q.tonKho),
        href: `/dac-san/${ds.slug}?quy-cach=${q.slug}`,
        anh: q.anh ? { url: q.anh, alt: ten } : (ds.anh[0] ? { url: ds.anh[0].url, alt: ds.anh[0].alt } : { url: "", alt: ten }),
        quyCachId: q.id,
        hopQuaId: null,
        thanhPhan: null,
      });
    } else {
      const goc = dm.hopQua.find((x) => x.slug === d.hopQua);
      const hop = chiTietHopQua(dm, d.hopQua);
      if (!goc || !hop) {
        loi.push({ khoa, ten: d.hopQua, loai: "khong_ton_tai" });
        continue;
      }
      if (!hop.dangBan) {
        loi.push({ khoa, ten: hop.ten, loai: "ngung_ban" });
        continue;
      }
      if (hop.soHopConBan <= 0) {
        loi.push({ khoa, ten: hop.ten, loai: "het_hang" });
        continue;
      }
      dong.push({
        khoa,
        loai: "hop_qua",
        ten: hop.ten,
        tenQuyCach: null,
        donGia: hop.gia,
        soLuong: d.soLuong,
        canNangGram: hop.canNangGram,
        toiDa: Math.min(SO_LUONG_TOI_DA, hop.soHopConBan),
        href: `/hop-qua/${hop.slug}`,
        anh: hop.anh,
        quyCachId: null,
        hopQuaId: goc.id,
        thanhPhan: goc.thanhPhan.map((tp, i) => ({
          dacSan: hop.thanhPhan[i]?.dacSanTen ?? "",
          quyCach: hop.thanhPhan[i]?.quyCachTen ?? "",
          quyCachId: tp.quyCachId,
          soLuong: tp.soLuong,
        })),
      });
    }
  }

  // Cộng dồn nhu cầu theo Quy cách trên toàn giỏ, so với tồn kho.
  const canTheoQuyCach = new Map<number, number>();
  for (const [quyCachId, soLuong] of dong.flatMap(nhuCauCuaDong)) {
    canTheoQuyCach.set(quyCachId, (canTheoQuyCach.get(quyCachId) ?? 0) + soLuong);
  }
  const thieu = new Set(
    [...canTheoQuyCach].filter(([id, can]) => can > (quyCachTheoId.get(id)?.tonKho ?? 0)).map(([id]) => id),
  );
  if (thieu.size === 0) return { dong, loi };

  const conHopLe: DongDaDinhGia[] = [];
  for (const d of dong) {
    const qcThieu = nhuCauCuaDong(d).filter(([id]) => thieu.has(id));
    if (qcThieu.length === 0) {
      conHopLe.push(d);
      continue;
    }
    const conLai =
      d.loai === "quy_cach"
        ? (quyCachTheoId.get(d.quyCachId!)?.tonKho ?? 0)
        : Math.min(...d.thanhPhan!.map((tp) => Math.floor((quyCachTheoId.get(tp.quyCachId)?.tonKho ?? 0) / tp.soLuong)));
    loi.push({ khoa: d.khoa, ten: d.tenQuyCach ? `${d.ten} – ${d.tenQuyCach}` : d.ten, loai: "khong_du_hang", conLai });
  }
  return { dong: conHopLe, loi };
}

/** Các cặp [quyCachId, số lượng cần] mà một dòng tiêu thụ khỏi tồn kho. */
export function nhuCauCuaDong(d: Pick<DongDaDinhGia, "loai" | "quyCachId" | "soLuong" | "thanhPhan">): [number, number][] {
  return d.loai === "quy_cach"
    ? [[d.quyCachId!, d.soLuong]]
    : d.thanhPhan!.map((tp) => [tp.quyCachId, tp.soLuong * d.soLuong]);
}

function tenTam(dm: DanhMucHang, d: DongGio): string {
  if (d.loai === "hop_qua") return dm.hopQua.find((h) => h.slug === d.hopQua)?.ten ?? d.hopQua;
  return dm.dacSan.find((x) => x.slug === d.dacSan)?.ten ?? d.dacSan;
}
