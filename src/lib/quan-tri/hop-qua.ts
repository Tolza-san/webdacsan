import { and, eq, inArray, ne } from "drizzle-orm";
import type { Db } from "@/db";
import { anhHopQua, dongDon, hopQua, quyCach, thanhPhanHopQua } from "@/db/schema";
import type { DanhMucHang, HopQuaDay } from "@/lib/danh-muc-hang/tai";
import { ghiSlugCu, slugDaDung, xoaSlugCu } from "./chung";
import type { HopQuaDauVao, KetQuaGhi, KetQuaXoa } from "./dau-vao";

/**
 * Ghi Hộp quà (Form Hộp quà, mục 12). Quy tắc:
 * - `noiBat`: mỗi lúc chỉ một hộp; chọn hộp này thì bỏ các hộp khác trong cùng transaction.
 * - Đang bán cần ít nhất 1 ảnh (giống Đặc sản).
 * - Hộp đã có trong đơn thì chỉ ẩn được. Slug đổi thì lưu slug cũ.
 */

export function hopQuaThanhDauVao(hq: HopQuaDay): HopQuaDauVao {
  return {
    ten: hq.ten,
    slug: hq.slug,
    moTa: hq.moTa,
    phanTramGiam: hq.phanTramGiam,
    canNangVoGram: hq.canNangVoGram,
    trangThai: hq.trangThai,
    noiBat: hq.noiBat,
    anh: hq.anh.map(({ url, alt }) => ({ url, alt })),
    thanhPhan: hq.thanhPhan.map(({ quyCachId, soLuong }) => ({ quyCachId, soLuong })),
    seoTitle: hq.seoTitle,
    seoDesc: hq.seoDesc,
  };
}

export async function hopQuaDaCoTrongDon(db: Db, id: number): Promise<boolean> {
  const r = await db.select({ id: dongDon.id }).from(dongDon).where(eq(dongDon.hopQuaId, id)).limit(1);
  return r.length > 0;
}

export async function luuHopQua(db: Db, id: number | null, dv: HopQuaDauVao): Promise<KetQuaGhi> {
  if (dv.trangThai === "dang_ban" && dv.anh.length === 0) {
    return { ok: false, loi: "Chưa đủ thông tin để Đang bán.", thieu: ["Ít nhất 1 ảnh"] };
  }
  if (await slugDaDung(db, hopQua, dv.slug, id)) return { ok: false, loi: `Slug "${dv.slug}" đã có Hộp quà khác dùng.` };
  const ids = dv.thanhPhan.map((t) => t.quyCachId);
  const coThat = await db.select({ id: quyCach.id }).from(quyCach).where(inArray(quyCach.id, ids));
  if (coThat.length !== new Set(ids).size) return { ok: false, loi: "Có thành phần trỏ tới Quy cách không tồn tại." };

  let truoc: { slug: string } | undefined;
  if (id !== null) {
    [truoc] = await db.select({ slug: hopQua.slug }).from(hopQua).where(eq(hopQua.id, id));
    if (!truoc) return { ok: false, loi: "Không tìm thấy Hộp quà." };
  }

  const giaTri = {
    slug: dv.slug,
    ten: dv.ten,
    moTa: dv.moTa,
    phanTramGiam: dv.phanTramGiam,
    canNangVoGram: dv.canNangVoGram,
    trangThai: dv.trangThai,
    noiBat: dv.noiBat,
    seoTitle: dv.seoTitle,
    seoDesc: dv.seoDesc,
  };

  const idMoi = await db.transaction(async (tx) => {
    let hqId: number;
    if (id === null) {
      [{ id: hqId }] = await tx.insert(hopQua).values(giaTri).returning({ id: hopQua.id });
    } else {
      hqId = id;
      await tx.update(hopQua).set(giaTri).where(eq(hopQua.id, id));
      await ghiSlugCu(tx, "hop_qua", id, truoc!.slug, dv.slug);
    }
    if (dv.noiBat) {
      await tx.update(hopQua).set({ noiBat: false }).where(and(eq(hopQua.noiBat, true), ne(hopQua.id, hqId)));
    }
    await tx.delete(anhHopQua).where(eq(anhHopQua.hopQuaId, hqId));
    if (dv.anh.length > 0) {
      await tx.insert(anhHopQua).values(dv.anh.map((a, thuTu) => ({ hopQuaId: hqId, url: a.url, alt: a.alt, thuTu })));
    }
    await tx.delete(thanhPhanHopQua).where(eq(thanhPhanHopQua.hopQuaId, hqId));
    await tx.insert(thanhPhanHopQua).values(dv.thanhPhan.map((t) => ({ hopQuaId: hqId, ...t })));
    return hqId;
  });
  return { ok: true, id: idMoi };
}

export async function xoaHopQua(db: Db, id: number): Promise<KetQuaXoa> {
  if (await hopQuaDaCoTrongDon(db, id)) {
    return { ok: false, loi: "Hộp quà đã có trong đơn nên chỉ ẩn được, không xoá được. Hãy chuyển sang Ẩn." };
  }
  await db.transaction(async (tx) => {
    await tx.delete(thanhPhanHopQua).where(eq(thanhPhanHopQua.hopQuaId, id));
    await tx.delete(anhHopQua).where(eq(anhHopQua.hopQuaId, id));
    await xoaSlugCu(tx, "hop_qua", id);
    await tx.delete(hopQua).where(eq(hopQua.id, id));
  });
  return { ok: true };
}

/** Mọi Quy cách để chọn làm thành phần, sắp theo tên Đặc sản (Form Hộp quà). */
export function luaChonQuyCach(dm: DanhMucHang) {
  return dm.dacSan
    .flatMap((ds) =>
      ds.quyCach.map((q) => ({
        id: q.id,
        dacSanTen: ds.ten,
        quyCachTen: q.ten,
        giaBan: q.giaBan,
        tonKho: q.tonKho,
        canNangGram: q.canNangGram,
        dangBan: q.trangThai === "dang_ban" && ds.trangThai === "dang_ban",
      })),
    )
    .sort((a, b) => a.dacSanTen.localeCompare(b.dacSanTen, "vi") || a.quyCachTen.localeCompare(b.quyCachTen, "vi"));
}
